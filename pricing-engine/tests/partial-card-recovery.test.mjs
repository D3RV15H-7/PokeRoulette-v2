import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const first=html.indexOf('async function fetchTcgCards(pokeName');
const source=html.slice(first,html.indexOf('\n}',first)+2);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function harness(result,status){
 const partial=Array.from({length:22},(_,i)=>({id:'volcanion-'+i}));
 const statuses=new WeakMap([[partial,{partial:true}],[result,status]]);
 const paints=[],calls=[];
 let resume;
 const ui={tcgStrip:{},tcgCountText:{classList:{add(){}}},dexCardsModal:{style:{}}};
 const ctx={activeTcgRequestId:0,activeTcgSet:null,curId:721,isSpinning:false,memCol:new Set(),
  document:{getElementById:key=>ui[key]},console,setTimeout:f=>f(),tcgCardListStatus:statuses,
  paintCatalogueWhenReady:(_,fn)=>fn(),renderTcgCards:c=>paints.push(c),isCardCollected:()=>false,updateBtn(){},
  isTcgCardListIncomplete:c=>Boolean(statuses.get(c)?.pending||statuses.get(c)?.partial),
  fetchTcgCardsData:async (...args)=>{calls.push(args);if(calls.length===1)return partial;
   return new Promise(resolve=>{resume=()=>resolve(result);});}};
 const fn=runInNewContext(source+'\nfetchTcgCards',ctx);
 return {start:(bypass=false)=>fn('Volcanion','Volcanion',bypass),finish:()=>resume(),partial,paints,calls,ctx};
}
test('usable partial Pokémon results remain visible during one limited automatic refresh',async()=>{
 const full=Array.from({length:23},(_,i)=>({id:'volcanion-'+i}));
 const h=harness(full,{partial:false});const pending=h.start();await flush();
 assert.equal(h.calls.length,2);assert.equal(h.calls[1][2],true);assert.equal(h.calls[1][4],16000);
 assert.deepEqual(h.paints,[h.partial]);
 h.finish();await pending;assert.deepEqual(h.paints,[h.partial,full]);
});
test('no repaint after navigation, stale result or a result that loses visible cards',async()=>{
 const cases=[
  [Array(23).fill({}),{partial:false},ctx=>{ctx.curId=25;}],
  [Array(23).fill({}),{partial:false},ctx=>{ctx.activeTcgSet={id:'xy6'};}],
  [Array(23).fill({}),{stale:true},()=>{}],
  [Array(23).fill({}),{partial:true},()=>{}],
  [Array(21).fill({}),{partial:false},()=>{}]
 ];
 for(const [response,status,navigate] of cases){
  const h=harness(response,status);const pending=h.start();await flush();navigate(h.ctx);h.finish();await pending;
  assert.deepEqual(h.paints,[h.partial]);assert.equal(h.calls.length,2);
 }
 const h=harness([],{});await h.start(true);assert.equal(h.calls.length,1);
});
