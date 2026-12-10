import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {SM_BASE_ROWS,ULTRA_PRISM_ROWS} from '../scripts/sun-moon-review-rows.mjs';
import {applySunMoonReviewPrices} from '../scripts/sun-moon-review-prices.mjs';

const now='2026-12-10T20:30:00Z',updated='2026-12-10T01:30:00Z';
const plain=(type,stamp=[])=>({type,foil:'',subtype:'',size:'standard',stamp});
function fixture(){
 const snapshot={cards:{}},direct={updated,catalogue:new Map(),guide:new Map()},feeds={};
 for(const [sid,rows,group,exp,ids] of [['sm1',SM_BASE_ROWS,1863,1745,[17,162,163,168]],['sm5',ULTRA_PRISM_ROWS,2178,2065,[67,129,168,170]]]){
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
test('frontend uses reviewed booster identity only for a matching set and number',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const a=html.indexOf('function getReviewedSunMoonPrintings('),b=html.indexOf('function getNamedCardVariantDefinitions(',a);
 assert.ok(a>=0&&b>a);
 const c=vm.createContext({});vm.runInContext(html.slice(a,b),c);
 const review={base:'holo',reverse:false,gold:true};
 const card={_tcgDexDetailId:'sm5-168',number:'168/156',_reviewedSunMoonPrintings:review};
 assert.equal(c.getReviewedSunMoonPrintings(card),review);
 assert.equal(c.getReviewedSunMoonPrintings({...card,number:'129'}),null);
 assert.equal(c.getReviewedSunMoonPrintings({...card,_tcgDexDetailId:'sm6-168'}),null);
});
