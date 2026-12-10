import test from 'node:test';
import assert from 'node:assert/strict';
import {AQUAPOLIS_PRINTINGS,applyAquapolisPrices,fetchAquapolisPrices} from '../scripts/aquapolis-prices.mjs';

const now='2026-12-10T15:00:00Z', updated='2026-12-09T21:00:00Z';
const fixture=()=>{
 const cards={'ecard3-H29':{setId:'ecard3',name:'Steelix',number:'H29',quote:{amount:100}}};
 const cm={updated,catalogue:new Map(),guide:new Map()};
 const tcg={updated,products:[],prices:[]};
 for(const [number,[name,cmId,cmName,tcgId,tcgName,tcgNumber,types]] of Object.entries(AQUAPOLIS_PRINTINGS)){
  cards['ecard2-'+number]={setId:'ecard2',number,name,baseFinish:types[0],quote:null,printingQuotes:[]};
  cm.catalogue.set(cmId,{idProduct:cmId,idExpansion:1537,name:cmName});
  cm.guide.set(cmId,{idProduct:cmId,trend:18,'trend-holo':30});
  tcg.products.push({productId:tcgId,groupId:1397,categoryId:3,name:tcgName,extendedData:[{name:'Number',value:tcgNumber}]});
  for(const type of types)tcg.prices.push({productId:tcgId,subTypeName:{holo:'Holofoil',normal:'Normal',reverse:'Reverse Holofoil'}[type],marketPrice:50});
 }
 return {snapshot:{cards},cm,tcg};
};
const card=(snapshot,n)=>snapshot.cards['ecard2-'+n];
test('Aquapolis Holo, normal and Reverse use the correct, non-crossed product and bucket',()=>{
 const {snapshot,cm,tcg}=fixture();
 const ids=Object.values(AQUAPOLIS_PRINTINGS).map(x=>x[1]);assert.equal(new Set(ids).size,73);
 const holos=Object.entries(AQUAPOLIS_PRINTINGS).filter(([n])=>n.startsWith('H'));assert.equal(holos.length,32);
 for(const [,x] of holos)assert.ok(x[1]>=275041&&x[1]<=275072);
 const extra={printing:{type:'reverse',foil:'cosmos',size:'standard',stamp:['other-release']},quote:null};
 card(snapshot,'41').printingQuotes.push(extra);
 applyAquapolisPrices(snapshot,null,cm,tcg,now);
 assert.equal(card(snapshot,'H29').quote.productId,275070);
 assert.equal(card(snapshot,'H29').printingQuotes.length,1);
 assert.equal(card(snapshot,'41').quote.productId,275113);
 assert.equal(card(snapshot,'41').printingQuotes.find(x=>x.printing.type==='reverse').quote.fieldSuffix,'-holo');
 assert.ok(card(snapshot,'41').printingQuotes.includes(extra));
 assert.equal(card(snapshot,'H25').quote.productId,275057);
 assert.equal(card(snapshot,'H19').quote.productId,275042);
 for(const [n,id] of Object.entries({'50a':275122,'50b':275123,'74a':275148,'74b':275147,'95a':275170,'95b':275169,'103a':275179,'103b':275178}))
  assert.equal(card(snapshot,n).quote.productId,id);
 assert.equal(snapshot.cards['ecard3-H29'].quote.amount,100);
});
test('same-artwork alternate numbers and different market finishes cannot supply a borrowed price',()=>{
 const {snapshot,cm,tcg}=fixture();
 const old=structuredClone(snapshot);applyAquapolisPrices(old,null,cm,tcg,now);
 cm.catalogue.get(275148).name='Different signature';
 const p=tcg.products.find(x=>x.productId===84971);p.extendedData[0].value='074b/147';
 applyAquapolisPrices(snapshot,old,cm,tcg,now);
 assert.equal(card(snapshot,'74a').quote,null);
 assert.equal(card(snapshot,'74b').quote.productId,275147);
 p.extendedData[0].value='074a/147';
 tcg.prices=tcg.prices.filter(x=>x.productId!==84971||x.subTypeName!=='Reverse Holofoil');
 applyAquapolisPrices(snapshot,old,cm,tcg,now);
 assert.equal(card(snapshot,'74a').quote.productId,84971);
 assert.equal(card(snapshot,'74a').printingQuotes.find(x=>x.printing.type==='reverse').quote,null);
 applyAquapolisPrices(snapshot,old,{updated:null,catalogue:new Map()},null,now);
 assert.equal(card(snapshot,'74a').quote.productId,275148);
 assert.ok(card(snapshot,'74a').retained);
});
test('Crystal Nidoking rejects a contradictory cents-only trend without creating a Reverse variant',()=>{
 const {snapshot,cm,tcg}=fixture();
 Object.assign(cm.guide.get(275226),{trend:.02,low:199.9,avg30:845});
 applyAquapolisPrices(snapshot,null,cm,tcg,now);
 assert.equal(card(snapshot,'150').quote.productId,87695);
 assert.equal(card(snapshot,'150').quote.source,'TCGplayer market');
 assert.equal(card(snapshot,'150').printingQuotes.length,1);
 applyAquapolisPrices(snapshot,null,cm,null,now);
 assert.equal(card(snapshot,'150').quote.amount,845);
 assert.equal(card(snapshot,'150').quote.source,'Cardmarket 30-day avg');
});
test('Aquapolis fallback fetch is restricted to group 1397',async()=>{
 const urls=[];
 const fake=async u=>{urls.push(u);return new Response(u.endsWith('.txt')?updated:JSON.stringify({success:true,results:[]}));};
 assert.ok(await fetchAquapolisPrices(fake,now));
 assert.equal(urls.filter(u=>u.includes('/1397/')).length,2);
});
