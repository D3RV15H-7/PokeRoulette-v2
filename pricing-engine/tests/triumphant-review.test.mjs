import test from 'node:test';
import assert from 'node:assert/strict';
import {TRIUMPHANT_ROWS} from '../scripts/triumphant-review-rows.mjs';
import {applySunMoonReviewPrices} from '../scripts/sun-moon-review-prices.mjs';
const now='2026-12-11T09:44:00Z',updated='2026-12-11T02:42:31+0100';
const finish=type=>({type,foil:'',subtype:'',size:'standard',stamp:[]});
const fixture=()=>{
 const snapshot={cards:{}},direct={updated,catalogue:new Map(),guide:new Map()},feed={updated,products:[],prices:[]};
 for(const [number,[name,cm,title,tcg,tcgTitle,printed,type,reverse]] of Object.entries(TRIUMPHANT_ROWS)){
  const quote=reverse?{amount:.19,currency:'EUR',productId:cm}:null;
  snapshot.cards['hgss4-'+number]={setId:'hgss4',name,number,quote,baseFinish:type,identityStatus:reverse?null:'conflict',printingQuotes:[{printing:finish(type),quote}]};
  direct.catalogue.set(cm,{idProduct:cm,idExpansion:1569,name:title});
  direct.guide.set(cm,{idProduct:cm,trend:Number(number),avg30:Number(number),'trend-holo':Number(number)/20});
  feed.products.push({productId:tcg,name:tcgTitle,groupId:1381,categoryId:3,extendedData:[{name:'Number',value:printed}]});
  feed.prices.push({productId:tcg,subTypeName:reverse?'Reverse Holofoil':'Holofoil',marketPrice:Number(number)+1});
 }
 return {snapshot,direct,feed};
};
test('eight original Triumphant holos and two exact reverses are repaired separately',()=>{
 const {snapshot,direct,feed}=fixture(), c=snapshot.cards;
 applySunMoonReviewPrices(snapshot,null,direct,{hgss4:feed},now);
 for(const n of [92,93,95,98,99,100,101,102]){
  const r=c['hgss4-'+n];
  assert.equal(r.quote.amount,n);
  assert.equal(r.quote.productId,279530+n);
  assert.equal(r.identityStatus,'reviewed_triumphant_exact');
  assert.deepEqual(r.printingQuotes.map(x=>x.printing.type),['holo']);
 }
 for(const n of [69,70]){
  const r=c['hgss4-'+n];
  assert.equal(r.quote.amount,.19);
  const reverse=r.printingQuotes.find(p=>p.printing.type==='reverse').quote;
  assert.equal(reverse.amount,n/20);
  assert.equal(reverse.fieldSuffix,'-holo');
 }
});
test('wrong numbered halves are blocked; a fresh verified quote survives an outage without changing its date',()=>{
 const first=fixture();
 applySunMoonReviewPrices(first.snapshot,null,first.direct,{hgss4:first.feed},now);
 const next=fixture();
 applySunMoonReviewPrices(next.snapshot,first.snapshot,null,null,now);
 assert.equal(next.snapshot.cards['hgss4-100'].quote.updated,updated);
 assert.equal(next.snapshot.cards['hgss4-100'].retained,true);
 const bad=fixture();
 bad.direct.catalogue.get(279630).name='Darkrai & Cresselia LEGEND [Top]';
 bad.feed.products.find(r=>r.productId===84704).extendedData[0].value='99/102';
 applySunMoonReviewPrices(bad.snapshot,first.snapshot,bad.direct,{hgss4:bad.feed},now);
 assert.equal(bad.snapshot.cards['hgss4-100'].quote,null);
});
