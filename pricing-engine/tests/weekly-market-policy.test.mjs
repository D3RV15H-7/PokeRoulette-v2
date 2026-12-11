import test from 'node:test';
import assert from 'node:assert/strict';
import {applyWeeklyMarketPolicy,weeklyMarketEvidence,trendProblem,usableWeekly} from '../scripts/weekly-market-policy.mjs';

const now='2026-12-11T00:50:00Z', date='2026-12-09T01:36:00+0100';
const cm=(productId,amount,fieldSuffix='')=>({source:'Cardmarket trend',currency:'EUR',productId,amount,fieldSuffix,updated:date});
const tcg=(productId,amount,finishBucket='Holofoil')=>({source:'TCGplayer market',currency:'USD',productId,amount,finishBucket,updated:date});
const plain=type=>({type,foil:'',subtype:'',size:'standard',stamp:[]});
const r=(printing,quote)=>({printing,quote});
const card=(setId,number,name,quote,rows=[],baseFinish='holo')=>({setId,number:String(number),name,quote,printingQuotes:rows,baseFinish});
const fixture=()=>{
 const ky=tcg(101518,416.91), normal=cm(600,1), reverse=cm(600,.02,'-holo');
 const cards={
  'xy7-96':card('xy7',96,'Primal Kyogre EX',ky,[r(plain('holo'),ky)]),
  'tcg-2':card('tcg',2,'Example',normal,[r(plain('holo'),normal),r(plain('reverse'),reverse)]),
  'tcg-3':card('tcg',3,'Cheap Common',cm(601,.02)),
  'tcg-4':card('tcg',4,'Quarantined',cm(602,.02)),
  'xyp-XY176':card('xyp','XY176','Champions Festival',{...cm(603,100),source:'Cardmarket 30-day avg'}),
 };
 const records=[
  [284277,{trend:.02,avg7:185.35,avg30:598.12,avg1:140,low:51.28}],
  [600,{trend:1,avg7:5,avg30:7,low:.6,'trend-holo':.02,'avg7-holo':12,'avg30-holo':15,'low-holo':5}],
  [601,{trend:.02,avg7:.03,avg30:.03,low:.02}],
  [602,{trend:.02,avg7:0,avg30:325,low:60}],
  [603,{trend:.02,avg7:70,avg30:100,low:20}]
 ];
 return {snapshot:{cards,generatedAt:now},direct:{updated:date,guide:new Map(records),
   catalogue:new Map(records.map(([id])=>[id,id===284277?{idExpansion:1660,name:'Primal Kyogre EX [Tidal Storm]'}:{}]))}};
};
test('app-wide policy uses the approved ordering, exact per-finish bucket and no blanket minimum',()=>{
 const {snapshot,direct}=fixture(),c=snapshot.cards;
 const unresolved=c['tcg-4'];
 unresolved[weeklyMarketEvidence]={quote:unresolved.quote,market:{productId:602,fieldSuffix:''},tcg:tcg(90,355)};
 const pinned=c['xyp-XY176'].quote;
 const stats=applyWeeklyMarketPolicy(snapshot,null,direct,now);
 assert.equal(stats.weeklyFallbacks,2);assert.equal(stats.marketFallbacks,1);
 assert.equal(c['xy7-96'].quote.amount,185.35);
 assert.equal(c['xy7-96'].quote.source,'Cardmarket 7-day avg');
 assert.equal(c['xy7-96'].quote,c['xy7-96'].printingQuotes[0].quote);
 assert.equal(c['tcg-2'].quote.amount,1);
 assert.equal(c['tcg-2'].printingQuotes[1].quote.amount,12);
 assert.equal(c['tcg-2'].printingQuotes[1].quote.fieldSuffix,'-holo');
 assert.equal(c['tcg-3'].quote.amount,.02);
 assert.equal(c['tcg-4'].quote.productId,90);
 assert.equal(c['tcg-4'].quote.pricingPolicy.cardmarketProductId,602);
 assert.equal(c['xyp-XY176'].quote,pinned);
 assert.equal(trendProblem(.02,.03,.03,.02),null);
 assert.equal(trendProblem(200,5,6,1),'trend_far_above_market');
 assert.equal(usableWeekly(.02,30,16,20),false);
});

test('zero uses a corroborated 7-day amount even where a verified TCGplayer fallback exists',()=>{
 const {snapshot,direct}=fixture();
 const c=snapshot.cards['tcg-4'];
 c.quote=tcg(90,70);c[weeklyMarketEvidence]={quote:c.quote,market:{productId:602,fieldSuffix:''}};
 Object.assign(direct.guide.get(602),{trend:0,avg7:38,avg30:45,low:15});
 applyWeeklyMarketPolicy(snapshot,null,direct,now);
 assert.equal(c.quote.amount,38);assert.equal(c.quote.productId,602);
 direct.guide.get(602).trend=40;
 applyWeeklyMarketPolicy(snapshot,null,direct,now);
 assert.equal(c.quote.amount,40);assert.equal(c.quote.source,'Cardmarket trend');
});

test('ambiguous listings, identity conflicts and mismatched exact fallback evidence are never borrowed',()=>{
 const {snapshot,direct}=fixture();const c=snapshot.cards;
 c['tcg-9']=card('tcg',9,'Different card',cm(600,.02,'-holo'));
 const bad=c['tcg-4'];
 bad[weeklyMarketEvidence]={quote:cm(603,.02),market:{productId:602,fieldSuffix:''},tcg:tcg(90,355)};
 c['tcg-10']={...card('tcg',10,'Conflict',null),identityStatus:'conflict',
  [weeklyMarketEvidence]:{quote:null,market:{productId:603,fieldSuffix:''},tcg:tcg(601,58)}};
 applyWeeklyMarketPolicy(snapshot,null,direct,now);
 assert.equal(c['tcg-2'].printingQuotes[1].quote.amount,.02);
 assert.equal(c['tcg-9'].quote.amount,.02);
 assert.equal(bad.quote,null);
 assert.equal(c['tcg-10'].quote,null);
});

test('a known weekly estimate is retained on an extract outage, not replaced with cached 2p or re-dated',()=>{
 const staged=fixture();applyWeeklyMarketPolicy(staged.snapshot,null,staged.direct,now);
 const {snapshot}=fixture(), current=snapshot.cards['xy7-96'];current.quote=cm(284277,.02);
 current.printingQuotes[0].quote=current.quote;
 const good=staged.snapshot.cards['xy7-96'].quote;
 applyWeeklyMarketPolicy(snapshot,staged.snapshot,null,now);
 assert.equal(current.quote,good);assert.equal(current.printingQuotes[0].quote,good);
 assert.equal(current.quote.updated,date);
});

test('intermediary refresh dates cannot protect unbound nominal prices on the eight reviewed original printings',()=>{
 const {snapshot,direct}=fixture();
 const quote={source:'Cardmarket trend',currency:'EUR',amount:.02,updated:'2026-12-10T16:27:02Z'};
 snapshot.cards['dp4-5']=card('dp4',5,'Pachirisu',quote);
 snapshot.cards['dp4-6']=card('dp4',6,'Pachirisu',quote);
 direct.catalogue.set(277907,{idExpansion:1558,name:'Pachirisu Lv.30 [Call for Family | Smash Short]'});
 direct.guide.set(277907,{trend:.02,avg7:3.52,avg30:14.31,low:.9});
 applyWeeklyMarketPolicy(snapshot,null,direct,now);
 assert.equal(snapshot.cards['dp4-5'].quote.amount,3.52);
 assert.equal(snapshot.cards['dp4-5'].quote.productId,277907);
 assert.equal(snapshot.cards['dp4-6'].quote,quote);
 // Do not let the repair replace a previously verified product for a
 // genuinely recovered Trend coming from a newer trusted snapshot.
 const newer={...cm(277907,4.10),updated:'2026-12-10T19:00:00Z'};
 snapshot.cards['dp4-5'].quote=newer;
 applyWeeklyMarketPolicy(snapshot,null,direct,now);
 assert.equal(snapshot.cards['dp4-5'].quote,newer);
 direct.catalogue.get(277907).name='Different Pachirisu';
 snapshot.cards['dp4-5'].quote=quote;
 applyWeeklyMarketPolicy(snapshot,null,direct,now);
 assert.equal(snapshot.cards['dp4-5'].quote,quote);
});

test('a raw main quote and its verified mirrored printing count as one slot after a refresh',()=>{
 const {snapshot,direct}=fixture();
 const q={source:'Cardmarket trend',currency:'EUR',amount:.02,updated:'2026-12-10T16:27:02Z'};
 const base=r(plain('normal'),cm(276425,.02));
 const reverse=r({...plain('reverse'),stamp:['set-logo']},cm(276425,514.73,'-holo'));
 const c=snapshot.cards['ex8-22']=card('ex8',22,'Rayquaza',q,[base,reverse],'normal');
 direct.catalogue.set(276425,{idExpansion:1546,name:'Rayquaza [Dragon Aura | Tumbling Attack]'});
 direct.guide.set(276425,{trend:.02,avg7:11.92,avg30:69.55,avg1:8.99,low:.8,'trend-holo':514.73});
 applyWeeklyMarketPolicy(snapshot,null,direct,now);
 assert.equal(c.quote.amount,11.92);
 assert.equal(base.quote,c.quote);
 assert.equal(reverse.quote.amount,514.73);
});
