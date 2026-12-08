import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildSnapshot} from '../scripts/update-prices.mjs';
import {addTrickOrTradePrices,addTrickOrTradeCosmosPrices,fetchTrickOrTradeCosmos} from '../scripts/trick-or-trade-prices.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/price-mapping.json',import.meta.url)));
const now='2026-12-08T19:00:00Z', updated='2026-12-08T01:23:53+0100';
const samples=[
 ['tot22-pikachu',671571,5138,'Pikachu [Energize | Electro Ball]',0.20],
 ['tot23-515654',731939,5405,'Pikachu [Growl | Pika Bolt]',1.53],
 ['tot24-569132',785608,5796,'Pikachu [Growl | Pika Bolt]',2.38],
];
function market(){
 return {updated,catalogue:new Map(samples.map(([,idProduct,idExpansion,name])=>[idProduct,{idProduct,idExpansion,name}])),
  guide:new Map(samples.map(([,id,,,amount])=>[id,id===731939?{trend:9.99,'trend-holo':amount}:{trend:amount}]))};
}
test('shared pricing build gives each stamped Pikachu its own year and finish', async()=>{
 const fetchImpl=async url=>Response.json(url.endsWith('/sets')?[{id:'base',name:'Base Set'}]:
  url.endsWith('/cards')?[{id:'base-1',name:'Alakazam'}]:url.endsWith('/base-1')?
  {id:'base-1',name:'Alakazam',set:{id:'base',name:'Base Set'},localId:'1'}:[]);
 const snapshot=await buildSnapshot({manifest,directData:market(),now,fetchImpl});
 for(const [i,[id,pid,,,amount]] of samples.entries()){
  const r=snapshot.cards[id];
  assert.equal(r.quote.productId,pid);
  assert.equal(r.quote.amount,amount);
  assert.equal(r.quote.updated,updated);
  assert.equal(r.baseFinish,i===0?'normal':'holo');
  assert.deepEqual(r.printingQuotes[0].printing.stamp,['trick-or-trade']);
  assert.equal(r.printingQuotes[0].printing.foil,i===2?'cosmos':'');
  assert.deepEqual(r.printingQuotes[0].quote,r.quote);
 }
 assert.equal(snapshot.cards['tot24-568826'].quote,null,'ambiguous Cardmarket Darkrai remains unpriced without a verified fallback');
 assert.ok(snapshot.cards['base-1']);
});
test('wrong release, duplicate product, and missing Holo Trend cannot fall back to another quote',()=>{
 const data=market();
 data.catalogue.get(671571).idExpansion=5405;
 data.catalogue.set(999999,{...data.catalogue.get(785608),idProduct:999999});
 delete data.guide.get(731939)['trend-holo'];
 const snapshot={cards:{},sets:{}};
 addTrickOrTradePrices(snapshot,manifest,data,now,324);
 for(const [id] of samples)assert.equal(snapshot.cards[id]?.quote,null,id);
});

const cosmosFeed={
 updated,products:[{name:'Darkrai (Cosmos Holo)',productId:568826,categoryId:3,groupId:23561,extendedData:[{name:'Number',value:'136/197'}]}],
 prices:[{productId:568826,subTypeName:'Holofoil',marketPrice:0.39}],
};
test('an exact named and numbered Cosmos Holo uses the TCGplayer fallback without borrowing Cardmarket',()=>{
 const snapshot={cards:{},sets:{}};
 addTrickOrTradeCosmosPrices(snapshot,manifest,cosmosFeed,now,324);
 const r=snapshot.cards['tot24-568826'];
 assert.equal(r.quote.productId,568826);
 assert.equal(r.quote.amount,0.39);
 assert.equal(r.quote.source,'TCGplayer market');
 assert.deepEqual(r.printingQuotes[0].printing,{type:'holo',foil:'cosmos',subtype:'',size:'standard',stamp:['trick-or-trade']});
 const retained={cards:{'tot24-568826':r},sets:{}};
 addTrickOrTradeCosmosPrices(retained,manifest,null,now,324);
 assert.equal(retained.cards['tot24-568826'].retained,true);
 assert.equal(retained.cards['tot24-568826'].quote.updated,updated);
 const preferred={cards:{'tot24-568826':{...r,quote:{source:'Cardmarket trend',productId:12345,amount:1}}},sets:{}};
 addTrickOrTradeCosmosPrices(preferred,manifest,cosmosFeed,now,324);
 assert.equal(preferred.cards['tot24-568826'].quote.productId,12345);
});
test('wrong Cosmos identity, non-Holofoil, duplicates, and stale timestamp are rejected',()=>{
 for(const tweak of [
  d=>d.products[0].name='Darkrai',
  d=>d.products[0].extendedData[0].value='135/197',
  d=>d.products[0].groupId=3179,
  d=>d.prices[0].subTypeName='Normal',
  d=>d.prices.push({...d.prices[0],marketPrice:1}),
  d=>d.updated='2026-11-08T01:23:53Z',
 ]){
  const feed=structuredClone(cosmosFeed);tweak(feed);
  const snapshot={cards:{},sets:{}};
  addTrickOrTradeCosmosPrices(snapshot,manifest,feed,now,324);
  assert.equal(snapshot.cards['tot24-568826'].quote,null);
 }
});
test('the fallback uses the older of the published feed and price response dates',async()=>{
 const get=async url=>url.endsWith('/last-updated.txt')?new Response(updated):url.endsWith('/products')?
  Response.json({success:true,results:cosmosFeed.products}):Response.json({success:true,results:cosmosFeed.prices},
  {headers:{'Last-Modified':'Mon, 07 Dec 2026 20:00:00 GMT'}});
 assert.equal((await fetchTrickOrTradeCosmos(get,now)).updated,'2026-12-07T20:00:00.000Z');
});
