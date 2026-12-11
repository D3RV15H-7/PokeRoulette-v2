import test from 'node:test';
import assert from 'node:assert/strict';
import {NEO_FIRST_EDITION_ROWS,applyNeoDiscoveryFirstEdition} from '../scripts/neo-discovery-first-edition.mjs';
const now='2026-12-11T10:12:00Z',updated='2026-12-10T20:05:21Z';
const printing=(type,stamp=[])=>({type,foil:'',subtype:'',size:'standard',stamp});
function fixture(){
 const snapshot={cards:{}},feed={updated,products:[],prices:[]};
 for(const [n,[name,productId,title,printed,rarity]] of Object.entries(NEO_FIRST_EDITION_ROWS)){
  const type=rarity==='Holo Rare'?'holo':'normal', suffix=type==='holo'?' Holofoil':'';
  const quote={source:'Cardmarket trend',amount:12,currency:'EUR'};
  snapshot.cards['neo2-'+n]={name,number:n,setId:'neo2',baseFinish:type,quote,printingQuotes:[
   {printing:printing(type),quote},{printing:printing(type,['1st-edition']),quote}]};
  feed.products.push({productId,categoryId:3,groupId:1434,name:title,extendedData:[
   {name:'Number',value:printed},{name:'Rarity',value:rarity}]});
  feed.prices.push({productId,subTypeName:'1st Edition'+suffix,marketPrice:30,lowPrice:40},
   {productId,subTypeName:'Unlimited'+suffix,marketPrice:10});
 }
 return {snapshot,feed};
}
test('checks all 75 identities; separate foil, nonfoil and Unlimited values',()=>{
 const {snapshot,feed}=fixture(), before=structuredClone(snapshot);
 assert.deepEqual(applyNeoDiscoveryFirstEdition(snapshot,null,feed,now),{neoDiscoveryFirstEditionPriced:75,neoDiscoveryFirstEditionHeld:0});
 for(const [id,c] of Object.entries(snapshot.cards)){
  const p=before.cards[id];
  assert.deepEqual(c.quote,p.quote);
  assert.deepEqual(c.printingQuotes[0],p.printingQuotes[0]);
  assert.equal(c.printingQuotes[1].quote.finishBucket,c.baseFinish==='holo'?'1st Edition Holofoil':'1st Edition');
  assert.equal(c.printingQuotes[1].quote.amount,30);
 }
 assert.notEqual(snapshot.cards['neo2-7'].printingQuotes[1].quote.productId,snapshot.cards['neo2-26'].printingQuotes[1].quote.productId);
});
test('hold strongly contradictory signals, wrong exact numbers, duplicate quote buckets and wrong finishes',()=>{
 const {snapshot,feed}=fixture();
 const find=(productId,subTypeName)=>feed.prices.find(r=>r.productId===productId&&r.subTypeName===subTypeName);
 find(90137,'1st Edition Holofoil').marketPrice=1;
 feed.products.find(p=>p.productId===87065).extendedData[0].value='07/75';
 feed.prices.push({...find(87856,'1st Edition')});
 find(87064,'1st Edition Holofoil').subTypeName='1st Edition';
 applyNeoDiscoveryFirstEdition(snapshot,null,feed,now);
 for(const i of [7,13,26,60])assert.equal(snapshot.cards['neo2-'+i].printingQuotes[1].quote,null);
 assert.match(snapshot.cards['neo2-13'].printingQuotes[1].reason,/conflicts/);
});
test('retain only exact dated verified First Edition quotes in an outage',()=>{
 const first=fixture();
 applyNeoDiscoveryFirstEdition(first.snapshot,null,first.feed,now);
 const {snapshot}=fixture();
 applyNeoDiscoveryFirstEdition(snapshot,first.snapshot,null,now);
 assert.equal(snapshot.cards['neo2-5'].printingQuotes[1].quote.updated,updated);
 assert.equal(snapshot.cards['neo2-5'].printingQuotes[1].retained,true);
 applyNeoDiscoveryFirstEdition(snapshot,first.snapshot,null,'2026-12-25T00:00:00Z');
 assert.equal(snapshot.cards['neo2-5'].printingQuotes[1].quote,null);
 assert.equal(snapshot.cards['neo2-5'].quote.amount,12);
});
test('temporary GBP estimates cover only the two exact stamped Holos and expire',()=>{
 const {snapshot,feed}=fixture();
 const id='neo2-13',row=()=>snapshot.cards[id].printingQuotes[1];
 feed.prices.find(p=>p.productId===90137&&p.subTypeName==='1st Edition Holofoil').marketPrice=1;
 const valid='2026-12-11T10:36:00Z';
 const existing=snapshot.cards[id].quote;
 applyNeoDiscoveryFirstEdition(snapshot,null,feed,valid);
 assert.equal(row().quote.amount,1295);
 assert.equal(row().quote.currency,'GBP');
 assert.equal(row().quote.condition,'lightly_played');
 assert.equal(snapshot.cards[id].quote,existing);
 assert.equal(snapshot.cards['neo2-1'].printingQuotes[1].quote.source,'TCGplayer market');
 assert.equal(snapshot.cards['neo2-32'].printingQuotes[1].quote.source,'TCGplayer market');
 applyNeoDiscoveryFirstEdition(snapshot,null,null,'2027-01-24T00:00:00Z');
 assert.equal(row().quote,null);
 assert.equal(snapshot.cards['neo2-1'].printingQuotes[1].quote.amount,390);
 assert.equal(snapshot.cards['neo2-7'].printingQuotes[1].quote,null);
 applyNeoDiscoveryFirstEdition(snapshot,null,null,'2027-01-27T00:00:00Z');
 assert.equal(snapshot.cards['neo2-1'].printingQuotes[1].quote,null);
});
