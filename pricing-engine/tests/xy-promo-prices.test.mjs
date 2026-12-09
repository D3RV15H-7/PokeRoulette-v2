import test from 'node:test';
import assert from 'node:assert/strict';
import {applyXyPromoPrices,fetchXyPromoPrices,XY_PROMO_PRODUCTS} from '../scripts/xy-promo-prices.mjs';
const now='2026-12-09T00:15:00Z', updated='2026-12-08T20:00:00Z';
const regular='xyp-XY145', alternate='xyp-XY67a';
const card=(id)=>{const [name,number]=XY_PROMO_PRODUCTS[id];return {name,number,setId:'xyp',identityStatus:'conflict',quote:null,printingQuotes:[]};};
const product=(id,patch={})=>{const [,number,groupId,productId,name]=XY_PROMO_PRODUCTS[id];return {categoryId:3,groupId,productId,name,extendedData:[{name:'Number',value:number}],...patch};};
const price=(id,marketPrice=11.23,subTypeName='Holofoil')=>({productId:XY_PROMO_PRODUCTS[id][3],subTypeName,marketPrice});
const group=(products,prices,date=updated)=>({products,prices,updated:date});
const snapshot=()=>({cards:{[regular]:card(regular),[alternate]:card(alternate),'xyp-XY176':{name:'Champions Festival',quote:null},'swsh6-10':{quote:{amount:9}}}});
const run=(s,feed,prev=null)=>{applyXyPromoPrices(s,prev,feed,now,324);return s.cards;};

test('all reviewed product identities are distinct; same-name Volcanion and alt Jirachi stay separate',()=>{
 assert.equal(Object.keys(XY_PROMO_PRODUCTS).length,41);
 assert.equal(new Set(Object.values(XY_PROMO_PRODUCTS).map(r=>r[3])).size,41);
 assert.deepEqual(['145','164','185'].map(n=>XY_PROMO_PRODUCTS['xyp-XY'+n][3]),[129376,125251,127139]);
 assert.deepEqual(XY_PROMO_PRODUCTS[alternate].slice(2,4),[1938,148343]);
 const c=run(snapshot(),{1451:group([product(regular)],[price(regular)]),1938:group([product(alternate)],[price(alternate,18.97)])});
 assert.equal(c[regular].quote.productId,129376);
 assert.equal(c[alternate].quote.productId,148343);
 assert.equal(c[regular].quote.amount,11.23);
 assert.equal(c[regular].baseFinish,'holo');
 assert.equal(c[regular].identityStatus,'verified_tcgplayer');
 assert.deepEqual(c[regular].printingQuotes,[]);
 assert.equal(c['xyp-XY176'].quote,null);
 assert.deepEqual(c['swsh6-10'].quote,{amount:9});
});
test('reject Staff, wrong group/number, duplicate IDs, invalid prices and mismatched artwork titles',()=>{
 const normal=product(regular);
 for(const products of [
  [{...normal,name:normal.name+' [Staff]'}], [{...normal,groupId:1938}],
  [{...normal,extendedData:[{name:'Number',value:'XY164'}]}], [normal,normal],
  [{...normal,name:'Volcanion'}], [{...normal,productId:129377}]
 ])assert.equal(run(snapshot(),{1451:group(products,[price(regular)])})[regular].quote,null);
 for(const prices of [[price(regular,20,'Normal')],[price(regular,null)],[price(regular),price(regular,99)]])
  assert.equal(run(snapshot(),{1451:group([normal],prices)})[regular].quote,null);
 assert.equal(run(snapshot(),{1451:group([normal],[price(regular)],'2026-11-10T00:00:00Z')})[regular].quote,null);
});
test('retain previous exact dated result only when its feed is unavailable, never retain original collision',()=>{
 const previous=snapshot();run(previous,{1451:group([product(regular)],[price(regular)])});
 const r=run(snapshot(),{},previous)[regular];
 assert.equal(r.quote.amount,11.23);assert.equal(r.retained,true);assert.equal(r.quote.updated,updated);
 assert.equal(run(snapshot(),{1451:group([product(regular)],[])},previous)[regular].quote,null);
 previous.cards[regular].quote.productId=129377;
 assert.equal(run(snapshot(),null,previous)[regular].quote,null);
});
test('reviewed numbered Cardmarket pricing retains priority',()=>{
 const s=snapshot();
 Object.assign(s.cards[regular],{identityStatus:'numbered',identityEvidence:{cardId:regular,productId:7,url:'https://example.test/verified'},quote:{source:'Cardmarket trend',currency:'EUR',productId:7,amount:9,updated}});
 assert.equal(run(s,{1451:group([product(regular)],[price(regular)])})[regular].quote.productId,7);
});
test('one stale or unavailable feed does not block the other',async()=>{
 const response=async url=>{
  if(url.endsWith('last-updated.txt'))return new Response(updated);
  if(url.includes('/1938/'))return new Response('',{status:503});
  return Response.json({success:true,results:url.endsWith('products')?[product(regular)]:[price(regular)]});
 };
 const feeds=await fetchXyPromoPrices(response,now);
 assert.deepEqual(Object.keys(feeds),['1451']);
 assert.equal(run(snapshot(),feeds)[regular].quote.amount,11.23);
});
