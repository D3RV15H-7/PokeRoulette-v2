import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { DELTA_REIGN_ROWS } from '../scripts/delta-reign-review-rows.mjs';
import { applySunMoonReviewPrices } from '../scripts/sun-moon-review-prices.mjs';

const updated='2026-12-11T01:42:31Z', now='2026-12-11T19:55:00Z';
const slot=(type,stamp=[])=>({printing:{type,size:'standard',foil:'',subtype:'',stamp},quote:null});
function fixture() {
 const snapshot={cards:{}}, direct={updated,catalogue:new Map(),guide:new Map()}, feed={updated,products:[],prices:[]};
 for(const [number,[name,cm,cmName,tcg,tcgName,printed,type,reverse]] of Object.entries(DELTA_REIGN_ROWS)){
  snapshot.cards['me06-'+number]={name,number,setId:'me06',quote:null,identityStatus:'conflict',printingQuotes:[slot(type),...(reverse?[slot('reverse')]:[])]};
  direct.catalogue.set(cm,{idProduct:cm,idExpansion:6704,name:cmName});
  direct.guide.set(cm,{idProduct:cm,trend:Number(number)/100,avg7:.6,avg30:.55,avg1:.62,low:.1,'trend-holo':.99});
  feed.products.push({productId:tcg,categoryId:3,groupId:24831,name:tcgName,extendedData:[{name:'Number',value:printed}]});
  feed.prices.push({productId:tcg,subTypeName:type==='holo'?'Holofoil':'Normal',marketPrice:.75});
  if(reverse)feed.prices.push({productId:tcg,subTypeName:'Reverse Holofoil',marketPrice:3});
 }
 return {snapshot,direct,feed};
}
test('Delta Reign: seven separate products, two reverse buckets, no stadium Reverse',()=>{
 const {snapshot,direct,feed}=fixture();
 const stamp=slot('holo',['unrelated']);
 snapshot.cards['me06-090'].printingQuotes.push(stamp);
 applySunMoonReviewPrices(snapshot,null,direct,{me06:feed},now);
 const entries=Object.values(snapshot.cards);
 assert.equal(new Set(entries.map(x=>x.quote.productId)).size,7);
 for(const [number,[,cm,,,,,type,reverse]] of Object.entries(DELTA_REIGN_ROWS)){
  const card=snapshot.cards['me06-'+number];
  assert.equal(card.quote.productId,cm);
  assert.equal(card.quote.fieldSuffix,'');
  assert.equal(card.baseFinish,type);
  assert.equal(card.noPriceReason,null);
  const rows=card.printingQuotes.filter(x=>x.printing.type==='reverse');
  assert.equal(rows.length,reverse?1:0);
  if(reverse){assert.equal(rows[0].quote.productId,cm);assert.equal(rows[0].quote.fieldSuffix,'-holo');assert.equal(rows[0].quote.amount,.99);}
 }
 assert.ok(snapshot.cards['me06-090'].printingQuotes.includes(stamp));
});
test('Delta Reign: 7-day fallback precedes exact TCGplayer and crossed numbers fail closed',()=>{
 const {snapshot,direct,feed}=fixture();
 direct.guide.get(918918).trend=0;
 direct.catalogue.get(918923).idExpansion=999;
 direct.catalogue.get(918924).name='Legendary Lava Tube [Left]';
 feed.products.find(x=>x.productId===726722).extendedData[0].value='094/103';
 applySunMoonReviewPrices(snapshot,null,direct,{me06:feed},now);
 assert.equal(snapshot.cards['me06-090'].quote.source,'Cardmarket 7-day avg');
 assert.equal(snapshot.cards['me06-094'].quote.productId,726550);
 assert.equal(snapshot.cards['me06-095'].quote,null);
});
test('Delta Reign: an omitted exact Reverse row stays priced without copying the main quote',()=>{
 const {snapshot,direct,feed}=fixture();
 const previous=structuredClone(snapshot);
 applySunMoonReviewPrices(previous,null,direct,{me06:feed},now);
 // Recreate a partial feed that has no observation for the Reverse.
 delete direct.guide.get(918918)['trend-holo'];
 direct.guide.get(918918).trend=.55;
 feed.prices=feed.prices.filter(x=>x.productId!==726546||x.subTypeName!=='Reverse Holofoil');
 applySunMoonReviewPrices(snapshot,previous,direct,{me06:feed},now);
 const card=snapshot.cards['me06-090'];
 assert.equal(card.quote.productId,918918);
 assert.equal(card.quote.amount,.55);
 assert.equal(card.printingQuotes.find(x=>x.printing.type==='reverse').quote.amount,.99);
 assert.equal(card.printingQuotes.find(x=>x.printing.type==='reverse').retained,true);
});
test('Delta Reign checklist: 87 regular Reverse Holos and no Legendary Stadium Reverse',()=>{
 const html=readFileSync('index.html','utf8');
 const code=html.slice(html.indexOf('const DELTA_REIGN_DOUBLE_RARE_NUMBERS'),html.indexOf('const DELTA_REIGN_NON_HOLO_DECK_NUMBERS'));
 const numbers=runInNewContext(code+'JSON.stringify(Array.from({length:141},(_,i)=>i+1).filter(deltaReignHasRegularReverse))');
 const reverses=JSON.parse(numbers);
 assert.equal(reverses.length,87);
 assert.equal(reverses.some(n=>n>=94&&n<=99),false);
 for(const n of [90,101])assert.ok(reverses.includes(n));
 assert.match(html,/if \(deltaReignHasRegularReverse\(n\)\)/);
});
