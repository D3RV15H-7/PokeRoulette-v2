import test from 'node:test';
import assert from 'node:assert/strict';
import {EX_DELTA_EVENTS,applyExDeltaEventPrices,fetchExDeltaEventPrices} from '../scripts/ex-delta-event-prices.mjs';

const updated='2026-12-09T21:00:00Z',now='2026-12-10T18:00:00Z';
const printing=(type,...stamp)=>({type,stamp,size:'standard',subtype:'',foil:''});
function fixture(){
 const cards={},feeds={};
 for(const [number,[name,stamp,group,productId,title,printed]] of Object.entries(EX_DELTA_EVENTS)){
  const quote={amount:12}, id='ex11-'+number;
  cards[id]={setId:'ex11',name,number,quote,printingQuotes:[
   {printing:printing('normal'),quote},
   {printing:printing('reverse','set-logo'),quote:{amount:60}},
   {printing:printing(number==='49'?'holo':'normal',stamp),quote:null},
  ]};
  const feed=feeds[group]??={updated,products:[],prices:[]};
  feed.products.push({categoryId:3,groupId:group,productId,name:title,extendedData:[{name:'Number',value:printed}]});
  feed.prices.push({productId,subTypeName:'Normal',marketPrice:productId%100});
 }
 cards['ex11-63']={setId:'ex11',name:'Ditto',number:'63',quote:{amount:10},printingQuotes:[{printing:printing('holo','comic-con'),quote:null}]};
 return {snapshot:{cards},feeds};
}
const rows=(s,n)=>s.cards['ex11-'+n].printingQuotes;
test('adds exact event prices without repricing the main, Reverse, or Comic-Con',()=>{
 const {snapshot,feeds}=fixture();
 applyExDeltaEventPrices(snapshot,null,feeds,now);
 for(const [number,[,stamp,,pid]] of Object.entries(EX_DELTA_EVENTS)){
  const a=rows(snapshot,number);
  assert.equal(a.length,3);
  assert.equal(a[0].quote.amount,12);assert.equal(a[1].quote.amount,60);
  assert.deepEqual(a[2].printing,printing('normal',stamp));assert.equal(a[2].quote.productId,pid);
 }
 assert.equal(rows(snapshot,'63')[0].quote,null);
});
test('missing quotes may retain only the same fresh event product, not a title or bucket conflict',()=>{
 const {snapshot,feeds}=fixture();
 applyExDeltaEventPrices(snapshot,null,feeds,now);
 const old=structuredClone(snapshot);
 feeds[1423].products.find(x=>x.productId===236461).name='Wrong stamp';
 feeds[2374].prices.push({...feeds[2374].prices[0]});
 applyExDeltaEventPrices(snapshot,old,feeds,now);
 assert.equal(rows(snapshot,'61').at(-1).quote,null);assert.equal(rows(snapshot,'64').at(-1).quote,null);
 applyExDeltaEventPrices(snapshot,old,null,now);
 assert.equal(rows(snapshot,'61').at(-1).quote.productId,236461);
 assert.equal(rows(snapshot,'61').at(-1).retained,true);
});
test('both exact event groups are fetched independently',async()=>{
 const urls=[];
 const res=await fetchExDeltaEventPrices(async u=>{urls.push(u);return new Response(u.endsWith('.txt')?updated:JSON.stringify({success:true,results:[]}));},now);
 assert.ok(res[1423]&&res[2374]);
 assert.equal(urls.filter(u=>u.includes('/1423/')||u.includes('/2374/')).length,4);
});
