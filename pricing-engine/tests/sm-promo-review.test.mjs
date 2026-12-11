import test from 'node:test';
import assert from 'node:assert/strict';
import {SM_PROMO_REVIEW_ROWS} from '../scripts/sm-promo-review-rows.mjs';
import {applySunMoonReviewPrices} from '../scripts/sun-moon-review-prices.mjs';
const now='2026-12-11T10:50:00Z',updated='2026-12-10T20:05:21Z';
function fixture(){
 const snapshot={cards:{}},direct={updated,catalogue:new Map(),guide:new Map()},feed={updated,products:[],prices:[]};
 for(const [number,[name,cm,cmt,tcg,title]] of Object.entries(SM_PROMO_REVIEW_ROWS)){
  snapshot.cards['smp-'+number]={setId:'smp',name,number,quote:null,baseFinish:'normal',identityStatus:'conflict',printingQuotes:[
   {printing:{type:'normal',foil:'',subtype:'',size:'standard',stamp:[]},quote:null}]};
  if(cm){
   direct.catalogue.set(cm,{idProduct:cm,idExpansion:1757,name:cmt});
   direct.guide.set(cm,{idProduct:cm,trend:5});
  }
  feed.products.push({productId:tcg,name:title,groupId:1861,categoryId:3,extendedData:[{name:'Number',value:number}]});
  feed.prices.push({productId:tcg,subTypeName:'Holofoil',marketPrice:9});
 }
 return {snapshot,direct,feed};
}
test('seven exact Sun & Moon promos are Holo; only participant prereleases are stamped',()=>{
 const {snapshot,direct,feed}=fixture();
 applySunMoonReviewPrices(snapshot,null,direct,{smp:feed},now);
 for(const [n,[,cm,,tcg,,,,,,stamp]] of Object.entries(SM_PROMO_REVIEW_ROWS)){
  const c=snapshot.cards['smp-'+n];
  assert.equal(c.quote.productId,cm||tcg);
  assert.equal(c.baseFinish,'holo');
  assert.equal(c.printingQuotes.length,1);
  assert.deepEqual(c.printingQuotes[0].printing.stamp,stamp?[stamp]:[]);
  assert.equal(c.reviewedSunMoonPrintings.promo,true);
 }
 assert.notEqual(snapshot.cards['smp-SM30'].quote.productId,snapshot.cards['smp-SM31'].quote.productId);
});
test('does not use staff or nearby numbers; participant quote survives short provider outage',()=>{
 const good=fixture();
 applySunMoonReviewPrices(good.snapshot,null,good.direct,{smp:good.feed},now);
 const {snapshot,direct,feed}=fixture();
 const p=feed.products.find(r=>r.productId===189012);
 p.name+=' [Staff]';
 feed.products.find(r=>r.productId===132239).extendedData[0].value='SM30';
 direct.catalogue.delete(298285);
 applySunMoonReviewPrices(snapshot,good.snapshot,direct,{smp:feed},now);
 assert.equal(snapshot.cards['smp-SM180'].quote,null);
 assert.equal(snapshot.cards['smp-SM31'].quote,null);
 applySunMoonReviewPrices(snapshot,good.snapshot,null,null,now);
 const r=snapshot.cards['smp-SM180'];
 assert.equal(r.quote.updated,updated);
 assert.equal(r.retained,true);
 assert.deepEqual(r.printingQuotes[0].printing.stamp,['pre-release']);
});
