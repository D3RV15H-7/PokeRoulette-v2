import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {BW_PROMOS,UNRELEASED_BW_PROMOS,applyBwPromoPrices,fetchBwPromoPrices} from '../scripts/bw-promo-prices.mjs';

const now='2026-12-10T13:00:00Z', updated='2026-12-09T21:00:00Z';
function fixture(){
 const cards={},products=[],prices=[];
 for(const [number,[name,printed,...ps]] of Object.entries(BW_PROMOS)){
  cards['bwp-'+number]={setId:'bwp',name,number,quote:null};
  for(const [productId,title,finish] of ps){
   products.push({productId,groupId:1407,categoryId:3,name:title,extendedData:[{name:'Number',value:printed}]});
   prices.push({productId,subTypeName:finish.type==='normal'?'Normal':'Holofoil',marketPrice:5+(productId%100)});
  }
 }
 for(const [number,name] of Object.entries(UNRELEASED_BW_PROMOS))cards['bwp-'+number]={setId:'bwp',name,number,quote:{amount:100}};
 cards['bwp-BW23']={setId:'bwp',name:'Reshiram',number:'BW23',quote:{amount:12}};
 return {snapshot:{cards},feed:{updated,products,prices}};
}

test('exact BW promos use separate printing quotes; unreleased promos cannot inherit other prices',()=>{
 const {snapshot,feed}=fixture(), r=n=>snapshot.cards['bwp-'+n];
 applyBwPromoPrices(snapshot,null,feed,now);
 assert.equal(r('BW04').quote.productId,88705);
 assert.equal(r('BW05').quote.productId,90733);
 assert.equal(r('BW20').baseFinish,'holo');
 assert.equal(r('BW19').quote.productId,90752);
 assert.deepEqual(r('BW13').printingQuotes.map(x=>[x.printing.foil,x.quote.productId]),[['cosmos',87475],['cracked-ice',96881]]);
 assert.deepEqual(r('BW33').printingQuotes.map(x=>[x.printing.type,x.printing.foil,x.quote.finishBucket]),[['normal','','Normal'],['holo','cosmos','Holofoil']]);
 assert.deepEqual(r('BW80').printingQuotes.map(x=>x.printing.foil),['tinsel','cosmos']);
 assert.equal(r('BW77').noPriceReason,'unreleased_english_promo');
 assert.equal(r('BW78').quote,null);
 assert.equal(r('BW78').rejectCachedQuote,true);
 assert.equal(r('BW23').quote.amount,12);
});

test('retains only fresh unambiguous exact-finish quotes through an outage',()=>{
 const {snapshot,feed}=fixture(), r=n=>snapshot.cards['bwp-'+n];
 applyBwPromoPrices(snapshot,null,feed,now);
 const old=structuredClone(snapshot);
 applyBwPromoPrices(snapshot,old,null,now);
 assert.equal(r('BW11').quote.productId,87934);assert.equal(r('BW11').retained,true);
 assert.equal(r('BW13').printingQuotes[1].quote.productId,96881);
 const p=feed.products.find(x=>x.productId===88705);p.extendedData[0].value='BW23';
 feed.prices.push(structuredClone(feed.prices.find(x=>x.productId===96881)));
 applyBwPromoPrices(snapshot,old,feed,now);
 assert.equal(r('BW04').quote,null);
 assert.equal(r('BW13').printingQuotes[1].quote,null);
 applyBwPromoPrices(snapshot,old,null,'2026-12-19T13:00:00Z');
 assert.equal(r('BW11').quote,null);
});

test('reads the dedicated Black and White promo group',async()=>{
 const urls=[];
 const fake=async u=>{urls.push(u);return new Response(u.endsWith('.txt')?updated:JSON.stringify({success:true,results:[]}));};
 assert.ok(await fetchBwPromoPrices(fake,now));
 assert.equal(urls.filter(u=>u.includes('/1407/')).length,2);
});

test('BW reviewed variant display makes the real base green and keeps finishes distinct',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const start=html.indexOf('function getReviewedBwPromoOptions(');
 assert.ok(start>=0);
 const fn=vm.runInNewContext('('+html.slice(start,html.indexOf('\n}',start)+2)+')',{
  normaliseNamedPrinting:p=>p,
  namedVariantKey:p=>p.type+':'+p.foil,
  namedPrintingLabel:p=>p.foil+' Holo',
 });
 const {snapshot,feed}=fixture();
 applyBwPromoPrices(snapshot,null,feed,now);
 const card={id:'bwp-BW13',_bwPromoPrintings:snapshot.cards['bwp-BW13'].bwPromoPrintings};
 assert.equal(JSON.stringify(fn(card).map(x=>[x.key,x.requiresExactBaseQuote])),JSON.stringify([['standard',true],['holo:cracked-ice',false]]));
 assert.equal(fn({...card,id:'xyp-XY13'}),null);
});
