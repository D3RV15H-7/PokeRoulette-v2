import test from 'node:test';
import assert from 'node:assert/strict';
import {NEO_DISCOVERY_ROWS} from '../scripts/neo-discovery-review-rows.mjs';
import {applySunMoonReviewPrices} from '../scripts/sun-moon-review-prices.mjs';
const now='2026-12-11T10:01:00Z', updated='2026-12-11T02:42:31+0100';
const row=(type,stamp=[])=>({printing:{type,foil:'',subtype:'',size:'standard',stamp},quote:null});
const fixture=()=>{
 const snapshot={cards:{}},direct={updated,catalogue:new Map(),guide:new Map()},feed={updated,products:[],prices:[]};
 for(const [number,[name,cm,title,tcg,tcgTitle,printed,type]] of Object.entries(NEO_DISCOVERY_ROWS)){
  snapshot.cards['neo2-'+number]={name,setId:'neo2',number,baseFinish:type,quote:null,identityStatus:'conflict',printingQuotes:[row(type),row(type,['1st-edition'])]};
  direct.catalogue.set(cm,{idProduct:cm,idExpansion:1532,name:title});
  direct.guide.set(cm,{idProduct:cm,trend:Number(number),'trend-holo':400,avg7:8,avg30:10,avg1:9,low:1});
  feed.products.push({productId:tcg,categoryId:3,groupId:1434,name:tcgTitle,extendedData:[{name:'Number',value:printed}]});
  feed.prices.push({productId:tcg,subTypeName:type==='holo'?'Unlimited Holofoil':'Unlimited',marketPrice:11},
   {productId:tcg,subTypeName:type==='holo'?'1st Edition Holofoil':'1st Edition',marketPrice:90});
 }
 return {snapshot,direct,feed};
};
test('separates same-name Neo Discovery holos and non-holos and preserves 1st Editions',()=>{
 const {snapshot,direct,feed}=fixture();
 direct.guide.get(274527).trend=.02;
 const first=snapshot.cards['neo2-7'].printingQuotes[1];
 applySunMoonReviewPrices(snapshot,null,direct,{neo2:feed},now);
 const c=snapshot.cards;
 assert.equal(c['neo2-7'].quote.productId,274518);
 assert.equal(c['neo2-26'].quote.productId,274537);
 assert.equal(c['neo2-7'].baseFinish,'holo');
 assert.equal(c['neo2-26'].baseFinish,'normal');
 assert.equal(c['neo2-7'].printingQuotes.find(x=>x.printing.stamp.length),first);
 assert.equal(c['neo2-16'].quote.source,'Cardmarket 7-day avg');
 assert.equal(c['neo2-16'].quote.amount,8);
});
test('fallback requires the exact numbered Unlimited bucket, never First Edition',()=>{
 const {snapshot,direct,feed}=fixture();
 direct.catalogue.clear();
 feed.products.find(p=>p.productId===87065).extendedData[0].value='07/75';
 applySunMoonReviewPrices(snapshot,null,direct,{neo2:feed},now);
 assert.equal(snapshot.cards['neo2-26'].quote,null);
 assert.equal(snapshot.cards['neo2-7'].quote.finishBucket,'Unlimited Holofoil');
 assert.equal(snapshot.cards['neo2-7'].quote.amount,11);
 assert.equal(snapshot.cards['neo2-22'].quote.finishBucket,'Unlimited');
});
