import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {EX_DELTA_SPECIES,applyExDeltaSpeciesPrices,fetchExDeltaSpeciesPrices} from '../scripts/ex-delta-species-prices.mjs';

const now='2026-12-10T18:00:00Z',updated='2026-12-09T21:00:00Z';
const printing=(type, stamp=[])=>({type,stamp,size:'standard',foil:'',subtype:''});
function fixture(){
 const cards={}, catalogue=new Map(),guide=new Map(),products=[],prices=[];
 for(const [n,[name,cmName,tcgId,title,printed]] of Object.entries(EX_DELTA_SPECIES)){
  const number=Number(n), type=number<=18||number>=108?'holo':'normal',cmId=276763+number;
  const quote={amount:12,productId:cmId},printingQuotes=[{printing:printing(type),quote}];
  if(number<=107)printingQuotes.push({printing:printing(type,['set-logo']),quote:null});
  cards['ex11-'+n]={setId:'ex11',number:n,name,baseFinish:type,quote,printingQuotes};
  catalogue.set(cmId,{idProduct:cmId,idExpansion:1549,name:cmName});guide.set(cmId,{idProduct:cmId,trend:15,'trend-holo':35});
  products.push({productId:tcgId,categoryId:3,groupId:1429,name:title,extendedData:[{name:'Number',value:printed}]});
  prices.push({productId:tcgId,subTypeName:type==='holo'?'Holofoil':'Normal',marketPrice:27});
  if(number<=107)prices.push({productId:tcgId,subTypeName:'Reverse Holofoil',marketPrice:57});
 }
 return {snapshot:{cards},direct:{updated,catalogue,guide},feed:{updated,products,prices}};
}
const row=(s,n)=>s.cards['ex11-'+n];
const reverse=(s,n)=>row(s,n).printingQuotes.find(r=>r.printing.type==='reverse');
test('the 107 stamped Reverse markets remain distinct from main and other stamps',()=>{
 const {snapshot,direct,feed}=fixture();
 const prerelease={printing:printing('holo',['pre-release']),quote:null};
 const signed={printing:printing('normal',['jun-hasebe']),quote:{amount:123}};
 row(snapshot,49).printingQuotes.push(prerelease);row(snapshot,68).printingQuotes.push(signed);
 applyExDeltaSpeciesPrices(snapshot,null,direct,feed,now);
 assert.equal(Object.values(snapshot.cards).filter(x=>x.printingQuotes.some(y=>y.printing.type==='reverse')).length,107);
 assert.equal(reverse(snapshot,14).quote.amount,35);
 assert.deepEqual(reverse(snapshot,49).printing.stamp,['set-logo']);
 assert.ok(row(snapshot,49).printingQuotes.includes(prerelease));assert.ok(row(snapshot,68).printingQuotes.includes(signed));
 assert.equal(row(snapshot,49).quote.amount,12);
 assert.equal(reverse(snapshot,68).quote.productId,276831);assert.equal(reverse(snapshot,69).quote.productId,276832);
 assert.equal(row(snapshot,36).quote.productId,276799);assert.equal(row(snapshot,37).quote.productId,276800);
 assert.equal(reverse(snapshot,61).quote.productId,276824);assert.equal(reverse(snapshot,63).quote.productId,276826);
 assert.equal(row(snapshot,112).quote.productId,276875);assert.equal(row(snapshot,112).quote.fieldSuffix,'');
 assert.equal(reverse(snapshot,112),undefined);assert.equal(reverse(snapshot,114),undefined);
});
test('rejects wrongly numbered fallback and a false cents trend, keeps only a verified prior finish',()=>{
 const {snapshot,direct,feed}=fixture();
 Object.assign(direct.guide.get(276777),{trend:.02,low:1.99,avg30:20.74});
 applyExDeltaSpeciesPrices(snapshot,null,direct,feed,now);
 assert.equal(row(snapshot,14).quote.productId,88902);
 assert.equal(row(snapshot,14).quote.finishBucket,'Holofoil');assert.equal(reverse(snapshot,14).quote.fieldSuffix,'-holo');
 const old=structuredClone(snapshot);
 direct.catalogue.get(276800).name='Wrong artwork';
 feed.products.find(p=>p.productId===84834).extendedData[0].value='061/113';
 applyExDeltaSpeciesPrices(snapshot,old,direct,feed,now);
 assert.equal(row(snapshot,37).quote,null);assert.equal(reverse(snapshot,37).quote,null);
 applyExDeltaSpeciesPrices(snapshot,old,null,null,now);
 assert.equal(reverse(snapshot,37).quote.productId,276800);
 assert.equal(reverse(snapshot,37).quote.fieldSuffix,'-holo');
});
test('reads only EX Delta Species fallback group',async()=>{
 const urls=[];
 assert.ok(await fetchExDeltaSpeciesPrices(async u=>{urls.push(u);return new Response(u.endsWith('.txt')?updated:JSON.stringify({success:true,results:[]}));},now));
 assert.equal(urls.filter(u=>u.includes('/1429/')).length,2);
});
test('scopes the reverse alias to the exact expansion and current collector number',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const get=name=>{const start=html.indexOf('function '+name+'(');return vm.runInNewContext('('+html.slice(start,html.indexOf('\n}',start)+2)+')');};
 const number=get('getExDeltaSpeciesReverseNumber'), alias=get('isExDeltaSpeciesReverseAlias');
 assert.equal(number({id:'ex11-37',number:'37'}),37);
 assert.equal(number({id:'ex11-37',number:'61',setId:'ex11'}),0);
 assert.equal(number({id:'ex11-112',number:'112'}),0);
 assert.equal(number({id:'me06-37',number:'37',setId:'me06'}),0);
 assert.ok(alias(printing('normal',['set-logo'])));assert.ok(alias(printing('reverse')));
 assert.ok(!alias(printing('holo',['pre-release'])));assert.ok(!alias(printing('normal',['origins'])));
});
