import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {addHolidayCalendarPrices,fetchHolidayCalendarFallback} from '../scripts/holiday-calendar-prices.mjs';

const now='2026-12-08T23:00:00Z', number='63', id='hc24-565437';
const card={id,name:'Pikachu ex',number};
const manifest={supplemental:[{id:'hc24',name:'Holiday Calendar 2024',cards:[card]}]};
const cm={updated:now,catalogue:new Map([[785463,{idExpansion:5318,name:'Pikachu ex [Pika Punch | Dynamic Bolt]'}]]),
 guide:new Map([[785463,{trend:4,'trend-holo':999}],[715538,{trend:900}]])};
const product={productId:565437,categoryId:3,groupId:2374,name:'Pikachu ex (Holiday Calendar)',extendedData:[{name:'Number',value:'063/193'}]};
const price={productId:565437,subTypeName:'Holofoil',marketPrice:10};
const feeds={2374:{updated:now,products:[product],prices:[price]}};
const check=(d,f=feeds,m=manifest,s={sets:{},cards:{}})=>{
 addHolidayCalendarPrices(s,m,d,f,now,324);return s.cards[id];
};
test('exact Cardmarket stamped listing wins; parent and wrong-finish prices cannot substitute',()=>{
 assert.equal(check(cm).quote.amount,4);
 assert.equal(check(cm).quote.productId,785463);
 assert.equal(check(null).quote.productId,565437);
 assert.equal(check(null,{2374:{...feeds[2374],prices:[{...price,subTypeName:'Normal'}]}}).quote,null);
 assert.equal(check(null,{2374:{...feeds[2374],products:[{...product,name:'Pikachu ex'}]}}).quote,null);
 assert.equal(check(null,{2374:{...feeds[2374],products:[{...product,extendedData:[{name:'Number',value:'062/193'}]}]}}).quote,null);
 const unrelatedQuote={amount:9};
 const snapshot={sets:{},cards:{'sv02-063':{name:'Pikachu ex',setId:'sv02',number,quote:unrelatedQuote}}};
 check(cm,feeds,manifest,snapshot);
 assert.equal(snapshot.cards['sv02-063'].quote,unrelatedQuote);
});
test('keeps only a fresh previously verified exact quote on outage',()=>{
 const good=check(cm);
 const saved={sets:{},cards:{[id]:good}};
 const held=check(null,{},manifest,saved);
 assert.equal(held.retained,true);
 assert.equal(held.quote.amount,4);
 const stale={...good,quote:{...good.quote,updated:'2026-10-01T00:00:00Z'}};
 assert.equal(check(null,{},manifest,{sets:{},cards:{[id]:stale}}).quote,null);
 assert.equal(check(null,{},manifest,{sets:{},cards:{[id]:{...good,printingQuotes:[]}}}).quote,null);
});
test('group outages and stale price data are isolated',async ()=>{
 const mock=async url=>{
  if(url.endsWith('last-updated.txt'))return new Response(now);
  if(url.includes('/2545/'))return new Response('',{status:503});
  const isPrices=url.endsWith('/prices');
  return Response.json({success:true,results:isPrices?[price]:[product]},
    {headers:isPrices?{'Last-Modified':'Tue, 08 Dec 2026 20:00:00 GMT'}:{}});
 };
 const f=await fetchHolidayCalendarFallback(mock,now);
 assert.deepEqual(Object.keys(f),['2374']);
 assert.equal(f[2374].updated,'2026-12-08T20:00:00.000Z');
 const failed=await fetchHolidayCalendarFallback(async()=>new Response('2026-10-01T00:00:00Z'),now);
 assert.deepEqual(failed,{});
});
test('all 32 app cards have a single stamped green option and preserve their ownership keys',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const sets=JSON.parse(/^const SUPPLEMENTAL_PROMO_SETS = Object\.freeze\((\[.*\])\);$/m.exec(html)[1]).filter(s=>/^hc2[2-5]$/.test(s.id));
 const names=['getSupplementalPromoCard','normalizePokemonCardName','sharedPriceCanonicalNumber','normaliseNamedPrinting',
  'normaliseVariantToken','isExcludedCardPrinting','getVerifiedHolidayCalendarPrinting','getNamedCardVariantDefinitions',
  'getAvailableSetCardVariants','isExcludedJumboVariantOption','isMissingExpansionSymbolPrinting','isMissingSymbolSetVariant','getVerifiedTrickOrTradeCosmosPrinting','getSetVariantCategory',
  'getCardFingerprint','getSetCardVariantKey','exactBasePrintingQuote'];
 const funcs=names.map(n=>{const i=html.indexOf('function '+n+'(');assert.ok(i>=0,n);return html.slice(i,html.indexOf('\n}',i)+2);});
 const foils=/^const HOLIDAY_CALENDAR_FOILS = .*$/m.exec(html)[0];
 const api=runInNewContext(foils+'\n'+funcs.join('\n')+'\n;({'+names.join(',')+'})',{
   SUPPLEMENTAL_PROMO_BY_CARD:new Map(sets.flatMap(s=>s.cards.map(c=>[c.id,{...c,setId:s.id}]))),decodeNamedVariantKey:()=>null});
 let count=0, cosmos2024=0;
 for(const s of sets)for(const c of s.cards){
  const options=api.getAvailableSetCardVariants(c);
  const [base]=options;
  assert.equal(options.length,1);
  assert.equal(base.key,'standard');
  assert.equal(base.printing.stamp[0],'snowflake');
  assert.match(base.label,/Stamp \(Snowflake\)$/);
  assert.equal(api.getSetVariantCategory(c,base.key,base.label),'base');
  assert.equal(api.getSetCardVariantKey(c,'standard'),'fp_standalone_'+c.id+'__standard');
  const quote={amount:2,currency:'EUR'};
  assert.equal(api.exactBasePrintingQuote({_printingQuotes:[{printing:base.printing,quote}]},base.printing),quote);
  assert.equal(api.exactBasePrintingQuote({_printingQuotes:[{printing:{...base.printing,stamp:[]},quote}]},base.printing),null);
  assert.equal(api.getVerifiedHolidayCalendarPrinting({...c,number:'999'}),null);
  count++;if(s.id==='hc24'&&base.printing.foil==='cosmos')cosmos2024++;
 }
 assert.equal(count,32);assert.equal(cosmos2024,5);
});
