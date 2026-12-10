import test from 'node:test';
import assert from 'node:assert/strict';
import {SKYRIDGE_PRINTINGS,applySkyridgePrices,fetchSkyridgePrices} from '../scripts/skyridge-prices.mjs';

const now='2026-12-10T12:00:00Z', updated='2026-12-10T00:00:00Z';
const fixture=()=>{
 const snapshot={cards:{'ecard2-H11':{setId:'ecard2',number:'H11',name:'Houndoom',quote:{amount:10}}}};
 const cm={updated,catalogue:new Map(),guide:new Map()};
 const tcg={updated,products:[],prices:[]};
 for(const [number,[name,cmId,cmName,tcgId,tcgName,tcgNumber,types]] of Object.entries(SKYRIDGE_PRINTINGS)){
  snapshot.cards['ecard3-'+number]={setId:'ecard3',number,name,quote:null,printingQuotes:[]};
  cm.catalogue.set(cmId,{idProduct:cmId,idExpansion:1538,name:cmName});
  cm.guide.set(cmId,{idProduct:cmId,trend:2,'trend-holo':7});
  tcg.products.push({productId:tcgId,groupId:1372,categoryId:3,name:tcgName,extendedData:[{name:'Number',value:tcgNumber}]});
  for(const type of types)tcg.prices.push({productId:tcgId,subTypeName:{holo:'Holofoil',normal:'Normal',reverse:'Reverse Holofoil'}[type],marketPrice:12});
 }
 return {snapshot,cm,tcg};
};
test('Skyridge H-numbered set and paired standard/reverse families have disjoint exact IDs',()=>{
 const entries=Object.entries(SKYRIDGE_PRINTINGS);
 const holos=entries.filter(([n])=>n.startsWith('H'));
 assert.equal(holos.length,32);
 assert.equal(new Set(holos.map(([,v])=>v[1])).size,32);
 assert.ok(holos.every(([,v])=>v[1]>=275227&&v[1]<=275258&&v.at(-1).join()==='holo'));
 assert.ok(entries.filter(([n])=>!n.startsWith('H')).every(([,v])=>v[1]>275258));
 const {snapshot,cm,tcg}=fixture();
 applySkyridgePrices(snapshot,null,cm,tcg,now);
 const r=n=>snapshot.cards['ecard3-'+n];
 assert.equal(r('H11').quote.productId,275236);
 assert.equal(r('H11').printingQuotes.length,1);
 assert.equal(r('H11').quote.fieldSuffix,'');
 assert.equal(r('12').quote.productId,275270);
 assert.equal(r('12').printingQuotes.find(x=>x.printing.type==='reverse').quote.amount,7);
 assert.equal(r('H17').quote.productId,275234);
 assert.equal(r('H18').quote.productId,275229);assert.equal(r('H19').quote.productId,275228);
 assert.equal(r('6').quote.productId,275264);assert.equal(r('H05').quote.productId,275245);
 assert.equal(snapshot.cards['ecard2-H11'].quote.amount,10);
});
test('strict fallback rejects a wrong collector number, duplicate finish, or ambiguous old quote',()=>{
 const {snapshot,cm,tcg}=fixture();
 const old=structuredClone(snapshot);
 applySkyridgePrices(old,null,cm,tcg,now);
 cm.catalogue.get(275236).name='Other art';
 const match=tcg.products.find(p=>p.productId===86200);
 match.extendedData[0].value='012/144';
 applySkyridgePrices(snapshot,old,cm,tcg,now);
 assert.equal(snapshot.cards['ecard3-H11'].quote,null);
 match.extendedData[0].value='H11/H32';
 applySkyridgePrices(snapshot,old,cm,tcg,now);
 assert.equal(snapshot.cards['ecard3-H11'].quote.productId,86200);
 assert.equal(snapshot.cards['ecard3-H11'].quote.finishBucket,'Holofoil');
 tcg.prices.push(tcg.prices.find(q=>q.productId===86200));
 applySkyridgePrices(snapshot,old,cm,tcg,now);
 assert.equal(snapshot.cards['ecard3-H11'].quote,null);
 applySkyridgePrices(snapshot,old,{updated:null,catalogue:new Map()},null,now);
 assert.equal(snapshot.cards['ecard3-H11'].quote.productId,275236);
 assert.ok(snapshot.cards['ecard3-H11'].retained);
});
test('Reverse-only fixes keep main prices and optional foil rows',()=>{
 const {snapshot,cm,tcg}=fixture(),r=snapshot.cards['ecard3-147'];
 r.quote={amount:230};
 const optional={printing:{type:'holo',foil:'cosmos',size:'standard',stamp:[]},quote:null};
 r.printingQuotes=[optional];
 applySkyridgePrices(snapshot,null,cm,tcg,now);
 const y=snapshot.cards['ecard3-147'];
 assert.equal(y.quote,r.quote);assert.ok(y.printingQuotes.includes(optional));
 assert.equal(y.printingQuotes.find(x=>x.printing.type==='reverse').quote.productId,275405);
});
test('Skyridge feed requests only the reviewed set group',async()=>{
 const urls=[];
 const fake=async u=>{
  urls.push(u);
  return new Response(u.endsWith('.txt')?updated:JSON.stringify({success:true,results:[]}));
 };
 assert.ok(await fetchSkyridgePrices(fake,now));
 assert.ok(urls.filter(u=>u.includes('/1372/')).length===2);
});
test('rejects cent trends contradicted by the same finish, without changing the other finish',()=>{
 const {snapshot,cm,tcg}=fixture();
 const skarmory=snapshot.cards['ecard3-97'], zubat=snapshot.cards['ecard3-118'];
 const normal={printing:{type:'normal',foil:'',subtype:'',size:'standard',stamp:[]},quote:{amount:3.31}};
 const zubatReverse={printing:{type:'reverse',foil:'',subtype:'',size:'standard',stamp:[]},quote:{amount:24.22}};
 skarmory.quote=normal.quote; skarmory.printingQuotes=[normal]; zubat.printingQuotes=[zubatReverse];
 const guide=cm.guide.get(275355);
 Object.assign(guide,{'trend-holo':.02,'low-holo':14.99,'avg30-holo':39.27});
 Object.assign(cm.guide.get(275375),{trend:.02,low:2.95,avg30:14.83});
 const quote=(n,type)=>snapshot.cards['ecard3-'+n].printingQuotes.find(x=>x.printing.type===type)?.quote;
 applySkyridgePrices(snapshot,null,cm,tcg,now);
 assert.equal(quote('97','normal'),normal.quote);
 assert.equal(quote('97','reverse').productId,89236);
 assert.equal(quote('97','reverse').finishBucket,'Reverse Holofoil');
 assert.equal(snapshot.cards['ecard3-118'].quote.productId,90769);
 assert.equal(quote('118','reverse'),zubatReverse.quote);
 const old=structuredClone(snapshot);
 old.cards['ecard3-97'].printingQuotes.find(x=>x.printing.type==='reverse').quote={
  amount:.02,currency:'EUR',source:'Cardmarket trend',updated,productId:275355,fieldSuffix:'-holo',via:'Cardmarket daily extract'
 };
 applySkyridgePrices(snapshot,old,cm,null,now);
 assert.equal(quote('97','reverse').amount,39.27);
 assert.equal(quote('97','reverse').source,'Cardmarket 30-day avg');
 guide['trend-holo']=27;
 applySkyridgePrices(snapshot,old,cm,tcg,now);
 assert.equal(quote('97','reverse').amount,27);
 assert.equal(quote('97','reverse').source,'Cardmarket trend');
});
