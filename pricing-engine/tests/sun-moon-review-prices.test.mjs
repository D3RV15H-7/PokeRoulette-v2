import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {SM_BASE_ROWS,ULTRA_PRISM_ROWS} from '../scripts/sun-moon-review-rows.mjs';
import {COSMIC_ECLIPSE_ROWS} from '../scripts/cosmic-eclipse-review-rows.mjs';
import {applySunMoonReviewPrices,ANCIENT_ORIGINS_ROWS} from '../scripts/sun-moon-review-prices.mjs';

const now='2026-12-10T20:30:00Z',updated='2026-12-10T01:30:00Z';
const plain=(type,stamp=[])=>({type,foil:'',subtype:'',size:'standard',stamp});
function fixture(){
 const snapshot={cards:{}},direct={updated,catalogue:new Map(),guide:new Map()},feeds={};
 for(const [sid,rows,group,exp,ids] of [['sm1',SM_BASE_ROWS,1863,1745,[17,162,163,168]],['sm5',ULTRA_PRISM_ROWS,2178,2065,[67,129,168,170]],['sm12',COSMIC_ECLIPSE_ROWS,2534,2644,[29,195,196,197,200,230,232,266]],['xy7',ANCIENT_ORIGINS_ROWS,1576,1660,[11,87,90,93,96,98]]]){
  const f=feeds[sid]={updated,products:[],prices:[]};
  for(const n of ids){
   const [name,cmid,cmt,tid,tt,num,type,rev,base]=rows[n];
   const quote=base?null:{amount:3,currency:'EUR',productId:cmid};
   const printingQuotes=quote?[{printing:plain(type),quote},{printing:plain('holo',['promo']),quote:null}]:[];
   const card=snapshot.cards[sid+'-'+n]={setId:sid,number:String(n),name,quote,printingQuotes};
   if(cmid){
    direct.catalogue.set(cmid,{idProduct:cmid,name:cmt,idExpansion:exp});
    direct.guide.set(cmid,{idProduct:cmid,trend:5,'trend-holo':10,avg30:4,'avg30-holo':8});
   }
   const extendedData=num?[{name:'Number',value:num}]:[{name:'Card Type',value:'Basic '+name}];
   f.products.push({productId:tid,name:tt,groupId:group,categoryId:3,extendedData});
   f.prices.push({productId:tid,subTypeName:type==='holo'?'Holofoil':'Normal',marketPrice:6});
   if(rev)f.prices.push({productId:tid,subTypeName:'Reverse Holofoil',marketPrice:12});
  }
 }
 return {snapshot,direct,feeds};
}
const get=(f,id)=>f.snapshot.cards[id], rev=(f,id)=>get(f,id).printingQuotes.find(r=>r.printing.type==='reverse'&&!r.printing.stamp.length);
test('restores exact base and ordinary reverse, not foil artifacts or deck stamps',()=>{
 const f=fixture();
 applySunMoonReviewPrices(f.snapshot,null,f.direct,f.feeds,now);
 assert.equal(get(f,'sm1-168').quote.productId,127388);
 assert.equal(rev(f,'sm1-168').quote.finishBucket,'Reverse Holofoil');
 assert.equal(get(f,'sm1-162').quote.productId,295475);
 assert.equal(get(f,'sm1-162').baseFinish,'holo');
 assert.equal(rev(f,'sm1-162'),undefined);
 assert.equal(get(f,'sm5-129').quote.productId,316054);
 assert.equal(get(f,'sm5-168').quote.productId,316092);
 assert.equal(rev(f,'sm5-168'),undefined);
 assert.equal(get(f,'sm1-17').quote.amount,3);
 assert.equal(rev(f,'sm1-17').quote.fieldSuffix,'-holo');
 assert.ok(get(f,'sm5-67').printingQuotes.some(r=>r.printing.stamp.includes('promo')&&!r.quote));
 assert.equal(Object.values(SM_BASE_ROWS).filter(r=>r[7]).length,135);
 assert.equal(Object.values(ULTRA_PRISM_ROWS).filter(r=>r[7]).length,125);
});
test('rejects wrong exact number and unnumbered art ID; retains fresh verified reverse without extending date',()=>{
 const f=fixture(),first=structuredClone(f);
 applySunMoonReviewPrices(first.snapshot,null,first.direct,first.feeds,now);
 const id='sm5-129',cm=316054;
 f.direct.catalogue.get(cm).name='Other Card';
 f.feeds.sm5.products.find(p=>p.productId===157746).extendedData[0].value='168/156';
 f.feeds.sm1.products.find(p=>p.productId===127388).extendedData[0].value='Basic Metal Energy';
 applySunMoonReviewPrices(f.snapshot,first.snapshot,f.direct,f.feeds,now);
 assert.equal(get(f,id).quote,null);assert.equal(rev(f,id).quote,null);assert.equal(get(f,'sm1-168').quote,null);
 applySunMoonReviewPrices(f.snapshot,first.snapshot,{catalogue:new Map(),guide:new Map()},null,now);
 assert.deepEqual(rev(f,id).quote,rev(first,id).quote);
 assert.equal(rev(f,id).retained,true);assert.equal(get(f,'sm1-168').quote.updated,updated);
});
test('Cosmic Eclipse keeps exact standard, reverse, character art, full-art and secret identities separate',()=>{
 const f=fixture();
 const alt={setId:'sm12',number:'237',name:'Torkoal',quote:{amount:10,productId:398524},printingQuotes:[]};
 f.snapshot.cards['sm12-237']=alt;
 const existing={printing:plain('reverse'),quote:{amount:2,currency:'EUR',productId:408584,fieldSuffix:'-holo'}};
 f.snapshot.cards['sm12-195'].printingQuotes.push(existing);
 applySunMoonReviewPrices(f.snapshot,null,f.direct,f.feeds,now);
 assert.equal(alt.quote.productId,398524);
 assert.equal(get(f,'sm12-237').reviewedSunMoonPrintings.holoOnly,true);
 assert.equal(get(f,'sm12-29').quote.productId,407794);
 assert.equal(rev(f,'sm12-29').quote.fieldSuffix,'-holo');
 assert.equal(rev(f,'sm12-195'),existing);
 for(const id of ['230','232','266']){
  assert.equal(get(f,'sm12-'+id).baseFinish,'holo');
  assert.equal(rev(f,'sm12-'+id),undefined);
 }
 assert.equal(get(f,'sm12-266').reviewedSunMoonPrintings.gold,true);
 assert.notEqual(get(f,'sm12-196').quote.productId,get(f,'sm12-230').quote.productId);
 assert.notEqual(get(f,'sm12-195').quote.productId,get(f,'sm12-266').quote.productId);
 assert.equal(Object.values(COSMIC_ECLIPSE_ROWS).filter(r=>r[7]).length,193);
});
test('Cosmic Eclipse falls back to the verified numbered TCGplayer product and exact finish',()=>{
 const f=fixture(),id='sm12-29';
 f.direct.catalogue.get(407794).idExpansion=22;
 f.feeds.sm12.prices.push({productId:201206,subTypeName:'Foil',marketPrice:200});
 applySunMoonReviewPrices(f.snapshot,null,f.direct,f.feeds,now);
 assert.equal(get(f,id).quote.productId,201206);
 assert.equal(get(f,id).quote.finishBucket,'Normal');
 assert.equal(rev(f,id).quote.finishBucket,'Reverse Holofoil');
 assert.equal(rev(f,id).quote.amount,12);
});
test('Ancient Origins keeps each numbered full art and both Vespiquen cards distinct',()=>{
 const f=fixture();
 for(const [n, productId] of [[10,284191],[27,284208],[37,284218],[57,284238]]){
  f.snapshot.cards['xy7-'+n]={setId:'xy7',number:String(n),name:'Regular printing',quote:{amount:2,productId},printingQuotes:[]};
 }
 applySunMoonReviewPrices(f.snapshot,null,f.direct,f.feeds,now);
 assert.equal(get(f,'xy7-10').quote.productId,284191);
 assert.equal(get(f,'xy7-11').quote.productId,284192);
 assert.equal(rev(f,'xy7-11').quote.fieldSuffix,'-holo');
 for(const [n,productId] of [[87,284268],[90,284271],[93,284274]]){
  const card=get(f,'xy7-'+n);
  assert.equal(card.quote.productId,productId);
  assert.equal(card.baseFinish,'holo');
  assert.equal(card.reviewedSunMoonPrintings.holoOnly,true);
  assert.equal(rev(f,'xy7-'+n),undefined);
 }
 assert.equal(get(f,'xy7-57').quote.productId,284238);
});
test('Ancient Origins uses only the exact numbered Holofoil fallback when Cardmarket fails validation',()=>{
 const f=fixture();
 f.direct.catalogue.get(284274).idExpansion=999;
 applySunMoonReviewPrices(f.snapshot,null,f.direct,f.feeds,now);
 assert.equal(get(f,'xy7-93').quote.productId,101515);
 assert.equal(get(f,'xy7-93').quote.finishBucket,'Holofoil');
 const bad=fixture();
 bad.direct.catalogue.delete(284274);
 bad.feeds.xy7.products.find(p=>p.productId===101515).extendedData[0].value='57/98';
 applySunMoonReviewPrices(bad.snapshot,null,bad.direct,bad.feeds,now);
 assert.equal(get(bad,'xy7-93').quote,null);
});
test('the two Ancient Origins 2p outliers use their distinct Holofoil markets and recover back to a valid Trend',()=>{
 const f=fixture();
 const exact=[[96,284277,101518,416.91],[98,284279,101520,1102.88]];
 for(const [n,cm,tcg,amount] of exact){
  Object.assign(f.direct.guide.get(cm),{trend:.02,low:60,avg30:500});
  const rows=f.feeds.xy7.prices;
  rows.find(r=>r.productId===tcg&&r.subTypeName==='Holofoil').marketPrice=amount;
  rows.push({productId:tcg,subTypeName:'Normal',marketPrice:2.3});
 }
 applySunMoonReviewPrices(f.snapshot,null,f.direct,f.feeds,now);
 for(const [n,cm,tcg,amount] of exact){
  const card=get(f,'xy7-'+n);
  assert.equal(card.quote.productId,tcg);
  assert.equal(card.quote.amount,amount);
  assert.equal(card.quote.finishBucket,'Holofoil');
  assert.equal(card.reviewedSunMoonPrintings.holoOnly,true);
  assert.equal(rev(f,'xy7-'+n),undefined);
  f.direct.guide.get(cm).trend=330;
 }
 applySunMoonReviewPrices(f.snapshot,null,f.direct,f.feeds,now);
 for(const [n,cm] of exact){
  assert.equal(get(f,'xy7-'+n).quote.productId,cm);
  assert.equal(get(f,'xy7-'+n).quote.source,'Cardmarket trend');
 }
});
test('a missing fallback cannot resurrect a 2p outlier, including after cache restore',()=>{
 const f=fixture(),id='xy7-96',card=get(f,id);
 const bad={amount:.02,currency:'EUR',productId:284277,fieldSuffix:'',updated,
  via:'Cardmarket daily extract',source:'Cardmarket trend'};
 card.quote=bad;card.printingQuotes=[{printing:plain('holo'),quote:bad}];
 const old=structuredClone(f.snapshot);
 f.direct.guide.set(284277,{idProduct:284277,trend:.02,avg30:450});
 // A wrong footer bucket isn't a matching raw Holofoil.
 f.feeds.xy7.prices.find(r=>r.productId===101518).subTypeName='Normal';
 applySunMoonReviewPrices(f.snapshot,old,f.direct,f.feeds,now);
 assert.equal(get(f,id).quote.source,'Cardmarket 30-day avg');
 assert.equal(get(f,id).quote.amount,450);
 f.snapshot=structuredClone(old);
 applySunMoonReviewPrices(f.snapshot,old,{catalogue:new Map(),guide:new Map()},null,now);
 assert.equal(get(f,id).quote,null);
 assert.equal(get(f,id).rejectCachedQuote,true);
 assert.equal(get(f,id).printingQuotes[0].quote,null);
});
test('a verified TCGplayer fallback survives an outage with its original date',()=>{
 const f=fixture(),id='xy7-98';
 f.direct.guide.get(284279).trend=.02;
 applySunMoonReviewPrices(f.snapshot,null,f.direct,f.feeds,now);
 const prev=structuredClone(f.snapshot), q=get(f,id).quote;
 f.snapshot.cards[id].quote={amount:.02,currency:'EUR',productId:284279};
 f.snapshot.cards[id].printingQuotes=[];
 applySunMoonReviewPrices(f.snapshot,prev,{catalogue:new Map(),guide:new Map()},null,now);
 assert.deepEqual(get(f,id).quote,q);
 assert.equal(get(f,id).quote.updated,updated);
 assert.equal(get(f,id).retained,true);
});
test('frontend uses reviewed booster identity only for a matching set and number',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const a=html.indexOf('function getReviewedSunMoonPrintings('),b=html.indexOf('function getNamedCardVariantDefinitions(',a);
 assert.ok(a>=0&&b>a);
 const c=vm.createContext({});vm.runInContext(html.slice(a,b),c);
 const review={base:'holo',reverse:false,gold:true};
 const card={_tcgDexDetailId:'sm5-168',number:'168/156',_reviewedSunMoonPrintings:review};
 assert.equal(c.getReviewedSunMoonPrintings(card),review);
 assert.equal(c.getReviewedSunMoonPrintings({...card,number:'129'}),null);
 assert.equal(c.getReviewedSunMoonPrintings({...card,_tcgDexDetailId:'xy7-93',number:'93/98'}),review);
 assert.equal(c.getReviewedSunMoonPrintings({...card,_tcgDexDetailId:'sm6-168'}),null);
 assert.equal(c.getReviewedSunMoonPrintings({_tcgDexDetailId:'sm12-266',number:'266/236',_reviewedSunMoonPrintings:review}),review);
});
