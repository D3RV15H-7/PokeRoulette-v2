import test from 'node:test';
import assert from 'node:assert/strict';
import {indexCardmarket} from '../scripts/cardmarket-source.mjs';
import {buildSnapshot,priceRecord} from '../scripts/update-prices.mjs';

const updated='2026-12-08T01:23:53+0100', now='2026-12-08T12:00:00Z';
const products=[
 ['cel25-2',576747,'Reshiram [Scorching Wind | Black Flame]',0.26],
 ['cel25-10',576755,'Zekrom [Field Crush | White Thunder]',0.21],
 ['cel25cc-CC020',576790,'Reshiram [Outrage | Blue Flare]',17.98],
 ['cel25cc-CC021',576791,'Zekrom [Outrage | Bolt Strike]',18.85],
];
function fixture(){
 return indexCardmarket(
  {version:1,createdAt:updated,priceGuides:products.map(([,idProduct,,trend])=>({idProduct,idCategory:51,trend}))},
  {products:products.map(([,idProduct,name])=>({idProduct,name,idCategory:51,idExpansion:4347}))},
  Date.parse(now),
 );
}
const cards=Object.fromEntries(products.map(([id],i)=>{
 const last=id.lastIndexOf('-'),setId=id.slice(0,last),classic=i>=2;
 return [id,{id,name:i%2?'Zekrom':'Reshiram',localId:id.slice(last+1),
  set:{id:setId,name:classic?'Celebrations Classic Collection':'Celebrations'},
  variants_detailed:[{type:'holo',variantId:'provider',...(classic?{stamp:['25th-celebration']}:{}),
   thirdParty:{cardmarket:products[i%2][1]}}]}];
}));
const previous=Object.fromEntries(products.map(([id],i)=>[id,priceRecord(cards[id],null,now,fixture())]));
for(const [i,old] of [[2,0],[3,1]]) {
 const id=products[i][0];
 const quote=previous[products[old][0]].quote;
 previous[id]={...previous[id],quote,printingQuotes:previous[id].printingQuotes.map(p=>({...p,quote}))};
}
test('a pricing rebuild separates the four Celebrations quotes, including both stamped Classic printings',async()=>{
 const data=fixture();data.sourceMetadata={cards};
 const sets=[...new Map(Object.values(cards).map(c=>[c.set.id,c.set])).values()];
 const fetchImpl=async url=>{
  const path=new URL(url).pathname;
  return Response.json(path.endsWith('/sets')?sets:path.endsWith('/cards')?Object.values(cards).map(({id,name})=>({id,name})):cards[path.split('/').pop()]);
 };
 const snapshot=await buildSnapshot({previous:{schemaVersion:1,generatedAt:now,cards:previous,sets:{}},directData:data,fetchImpl,now});
 for(const [id,product,,amount] of products){
  const row=snapshot.cards[id];
  assert.equal(row.number,cards[id].localId);
  assert.equal(row.quote.productId,product);
  assert.equal(row.quote.amount,amount);
  assert.equal(row.quote.updated,updated);
  assert.equal(row.printingQuotes.length,1);
  assert.deepEqual(row.printingQuotes[0].printing.stamp,id.startsWith('cel25cc-')?['25th-celebration']:[]);
  assert.deepEqual(row.printingQuotes[0].quote,row.quote);
 }
});
test('Classic prices are not copied from the regular card if the verified guide row or printing identity is missing',()=>{
 for(const [id,product] of products.slice(2)){
  const missing=fixture();missing.guide.delete(product);
  assert.equal(priceRecord(cards[id],previous[id],now,missing).quote,null);
  const mismatch=fixture();mismatch.catalogue.get(product).name=products[id.endsWith('020')?0:1][2];
  assert.equal(priceRecord(cards[id],previous[id],now,mismatch).quote,null);
 }
});
