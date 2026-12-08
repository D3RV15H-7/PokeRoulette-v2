import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildSnapshot} from '../scripts/update-prices.mjs';
import {addTrickOrTradePrices} from '../scripts/trick-or-trade-prices.mjs';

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
 assert.equal(snapshot.cards['tot24-568826'],undefined,'ambiguous Darkrai stays out');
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
