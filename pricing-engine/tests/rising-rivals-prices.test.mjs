import test from 'node:test';
import assert from 'node:assert/strict';
import {applyRisingRivalsPrices,fetchRisingRivalsPrices,RISING_RIVALS_E4} from '../scripts/rising-rivals-prices.mjs';

const now='2026-12-10T09:00:00Z', updated='2026-12-09T20:00:00Z';
const printing=(type,foil='')=>({type,foil,subtype:'',size:'standard',stamp:[]});
function fixtures(){
 const snapshot={cards:{}};
 const cm={updated,catalogue:new Map(),guide:new Map()};
 const tcg={updated,products:[],prices:[]};
 for(const [number,[name,cmId,cmName,tcgId,tcgName,types]] of Object.entries(RISING_RIVALS_E4)){
  snapshot.cards['pl2-'+number]={setId:'pl2',number,name,quote:null,identityStatus:'conflict',
    printingQuotes:types.map(type=>({printing:printing(type),quote:null,reason:'card_identity_blocked'}))};
  cm.catalogue.set(cmId,{idProduct:cmId,idExpansion:1563,name:cmName});
  cm.guide.set(cmId,{idProduct:cmId,trend:2,'trend-holo':9,avg30:3,'avg30-holo':10});
  tcg.products.push({productId:tcgId,categoryId:3,groupId:1367,name:tcgName,extendedData:[{name:'Number',value:number+'/111'}]});
  tcg.prices.push(...types.map(type=>({productId:tcgId,subTypeName:{normal:'Normal',holo:'Holofoil',reverse:'Reverse Holofoil'}[type],marketPrice:type==='reverse'?11:4})));
 }
 return {snapshot,cm,tcg};
}
test('verified E4 records use separate Cardmarket fields and never price an unrelated foil',()=>{
 const {snapshot,cm,tcg}=fixtures();
 snapshot.cards['pl2-19']={setId:'pl2',number:'19',name:'Flareon',quote:{amount:6}};
 snapshot.cards['pl2-60'].printingQuotes.push({printing:printing('reverse','cracked-ice'),quote:null});
 applyRisingRivalsPrices(snapshot,null,cm,tcg,now);
 const f=snapshot.cards['pl2-60'],h=snapshot.cards['pl2-103'];
 assert.equal(f.quote.productId,278634);assert.equal(f.quote.amount,2);
 assert.equal(f.printingQuotes[1].quote.amount,9);assert.equal(f.printingQuotes[1].quote.fieldSuffix,'-holo');
 assert.equal(f.printingQuotes[2].quote,null);
 assert.equal(h.baseFinish,'holo');assert.equal(h.quote.fieldSuffix,'');assert.equal(h.printingQuotes.length,1);
 assert.equal(snapshot.cards['pl2-19'].quote.amount,6);
 assert.equal(Object.values(snapshot.cards).filter(r=>r.quote).length,22);
});
test('uses only exact TCGplayer group, number, product and finish, then exact Cardmarket average',()=>{
 const {snapshot,cm,tcg}=fixtures();
 cm.guide.get(278591)['trend-holo']=null;
 cm.guide.get(278597)['trend-holo']=null;
 tcg.products.find(p=>p.productId===85830).extendedData[0].value='49/111';
 applyRisingRivalsPrices(snapshot,null,cm,tcg,now);
 assert.equal(snapshot.cards['pl2-17'].printingQuotes[1].quote.amount,11);
 assert.equal(snapshot.cards['pl2-17'].printingQuotes[1].quote.source,'TCGplayer market');
 assert.equal(snapshot.cards['pl2-23'].printingQuotes[1].quote.amount,10);
 assert.equal(snapshot.cards['pl2-23'].printingQuotes[1].quote.source,'Cardmarket 30-day avg');
});
test('only retains a recent, exact quote on an outage; rejects changed or ambiguous records',()=>{
 const {snapshot:old,cm,tcg}=fixtures(),{snapshot}=fixtures();
 applyRisingRivalsPrices(old,null,cm,tcg,now);
 const oldMain=old.cards['pl2-17'].quote;
 applyRisingRivalsPrices(snapshot,old,{updated:null,catalogue:new Map()},null,now);
 assert.deepEqual(snapshot.cards['pl2-17'].quote,oldMain);
 assert.equal(snapshot.cards['pl2-17'].retained,true);
 const {snapshot:bad}=fixtures();
 cm.catalogue.get(278591).name='Wrong product title';
 tcg.products.push(tcg.products.find(p=>p.productId===84925));
 applyRisingRivalsPrices(bad,old,cm,tcg,now);
 assert.equal(bad.cards['pl2-17'].quote,null);
 const {snapshot:stale}=fixtures();
 applyRisingRivalsPrices(stale,old,null,null,'2026-12-30T20:00:00Z');
 assert.equal(stale.cards['pl2-17'].quote,null);
});
test('rejects a stale daily TCGplayer feed even when all three requests succeed',async()=>{
 const fake=async path=>path.endsWith('.txt')?new Response(updated):new Response(JSON.stringify({success:true,results:[]}));
 assert.ok(await fetchRisingRivalsPrices(fake,now));
 assert.equal(await fetchRisingRivalsPrices(fake,'2026-12-30T20:00:00Z'),null);
});

test('RT cards have only a Cracked Ice price; Value Box variants keep main and regular Reverse',async()=>{
 const {applyRisingRivalsCrackedIce,RISING_RIVALS_ICE}=await import('../scripts/rising-rivals-prices.mjs');
 const {snapshot,cm,tcg}=fixtures(), box={updated,products:[],prices:[]};
 const prior={amount:2,currency:'EUR'};
 for(const [number,[name,id,cmId,cmName]] of Object.entries(RISING_RIVALS_ICE)){
  const sole=number.startsWith('RT'), feed=sole?tcg:box;
  feed.products.push({productId:id,categoryId:3,groupId:sole?1367:2374,
   name:sole?name:name+' - '+number+'/111 (Cracked Ice)',
   extendedData:[{name:'Number',value:sole?number:'0'+number+'/111'}]});
  feed.prices.push({productId:id,subTypeName:'Reverse Holofoil',marketPrice:42});
  if(sole){
   snapshot.cards['pl2-'+number]={setId:'pl2',name,number,baseFinish:'holo',quote:prior,
    printingQuotes:['holo','reverse'].map(type=>({printing:printing(type),quote:prior}))};
   cm.catalogue.set(cmId,{idProduct:cmId,idExpansion:1563,name:cmName});
   cm.guide.set(cmId,{idProduct:cmId,trend:3,'trend-holo':9,avg:null,'avg-holo':10});
  }else{
   snapshot.cards['pl2-'+number].quote=prior;
   snapshot.cards['pl2-'+number].printingQuotes[1].quote=prior;
  }
 }
 const before=structuredClone(snapshot);
 applyRisingRivalsCrackedIce(snapshot,null,cm,tcg,box,now);
 for(const id of ['RT1','RT2','RT3','RT4','RT5','RT6']){
  const r=snapshot.cards['pl2-'+id];assert.equal(r.baseFinish,'reverse');assert.equal(r.quote.amount,9);
  assert.equal(r.quote.fieldSuffix,'-holo');assert.equal(r.printingQuotes.length,1);
  assert.equal(r.printingQuotes[0].printing.foil,'cracked-ice');assert.equal(r.printingQuotes[0].quote,r.quote);
 }
 for(const [n,id] of [['60',272511],['62',272510]]){
  const r=snapshot.cards['pl2-'+n];assert.equal(r.quote,prior);
  assert.equal(r.printingQuotes[1].quote,prior);assert.equal(r.printingQuotes[2].quote.productId,id);
 }
 const bad=structuredClone(before);
 box.products.find(p=>p.productId===272510).groupId=1367;
 cm.guide.get(278570).avg=2;
 tcg.prices.push({productId:85380,subTypeName:'Holofoil',marketPrice:42});
 applyRisingRivalsCrackedIce(bad,null,cm,tcg,box,now);
 assert.equal(bad.cards['pl2-RT1'].quote,null);assert.equal(bad.cards['pl2-RT1'].printingQuotes.length,1);
 assert.equal(bad.cards['pl2-62'].printingQuotes[2].quote,null);
 applyRisingRivalsCrackedIce(before,snapshot,{updated:null,catalogue:new Map()},null,null,now);
 assert.equal(before.cards['pl2-RT1'].quote.amount,9);assert.ok(before.cards['pl2-RT1'].retained);
 assert.equal(before.cards['pl2-60'].printingQuotes[2].quote.amount,42);
});
