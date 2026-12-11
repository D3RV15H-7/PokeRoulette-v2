import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
const require = createRequire(import.meta.url);
const path = '../assets/variant-artwork/cardcorpus-artwork.js';
const art = require(existsSync(new URL(path,import.meta.url)) ? path : '../'+path);
const target = 'english/jungle';
const id = n => n.toString(16).padStart(32,'0');
const front = (n,of) => ({front:{image:id(n),...(of ? {of:{id:of}} : {})}});
const option = (type='holo',stamp=[],subtype='',foil='') => ({type,stamp,subtype,foil,size:'standard'});
const row = (id,name,printed,extra=[]) => ({id,set:target,language:'en',name,number:{printed,short:printed.split('/')[0]},
  defaultVariant:'unlimited-holo',variants:[
    {id:'unlimited-holo',role:'standard',finish:'holo',edition:'unlimited',picture:front(10)},
    {id:'first-edition-holo',role:'print_run',finish:'holo',edition:'first_edition',editionMark:'first_edition',picture:front(11)},
    ...extra]});
test('resolves the exact standard and First Edition separately', () => {
  const c = row('14','Vaporeon','14/64');
  assert.match(art.exactScan(c,option(),target,true).image,new RegExp(id(10)));
  assert.match(art.exactScan(c,option('holo',['1st-edition']),target,false).image,new RegExp(id(11)));
  assert.equal(art.exactScan(c,option('holo',['1st-edition']),target,true),null);
  assert.equal(art.exactScan(c,option('reverse'),target,false),null);
});
test('refuses borrowed scans, duplicate scans, staff/test variants and unknown stamp types', () => {
  let v = {id:'reverse',role:'parallel',finish:'reverse_holo',picture:front(12,'unlimited-holo')};
  assert.equal(art.exactScan(row('14','Vaporeon','14/64',[v]),option('reverse'),target,false),null);
  v={...v,picture:front(10)};
  assert.equal(art.exactScan(row('14','Vaporeon','14/64',[v]),option(),target,true),null);
  v={...v,picture:front(12)};
  for(const patch of [{role:'test'},{stamp:'staff_prerelease'},{distributions:[{category:'staff'}]},{errorState:'no_set_symbol'},{stamp:'other_event'}]){
    assert.equal(art.exactScan(row('14','Vaporeon','14/64',[{...v,...patch}]),option('reverse'),target,false),null);
  }
  assert.equal(art.exactScan(row('14','Vaporeon','14/64',[v,{...v,id:'other',picture:front(13)}]),option('reverse'),target,false),null);
});
test('matches original set, English, name, card number and denominator; one set request', async () => {
  const c = row('14','Vaporeon','14/64');
  const set = {id:target,language:'en',cards:[c,row('29','Vaporeon','29/64')]};
  let requests=0;
  const resolve=art.createResolver({loadMap:async()=>({base2:target}),fetchSet:async()=>{
    requests++;return set;
  }});
  const card={id:'base2-014',setId:'base2',number:'014/64',name:'Vaporeon'};
  const results=await Promise.all([resolve(card,option(),true),resolve(card,option('holo',['1st-edition']),false)]);
  assert.ok(results.every(Boolean));
  for(const patch of [{name:'Jolteon'},{setId:'base1'},{language:'fr'},{id:'base2-29'},{number:'14/62'}]){
    assert.equal(await resolve({...card,...patch},option(),true),null);
  }
  assert.equal(requests,1);
});
test('rejects equal numbered names and does not collapse lettered printings', () => {
  const c = row('50a','Golduck','50a/147');
  const b = row('50b','Golduck','50b/147');
  const other = row('50a-extra','Golduck','50a/147');
  let idx=art.indexSet({id:target,language:'en',cards:[c,b]},target);
  assert.equal(art.identify(idx,{name:'Golduck'},'50B'),b);
  assert.equal(art.identify(idx,{name:'Golduck'},'50'),null);
  idx=art.indexSet({id:target,language:'en',cards:[c,other]},target);
  assert.equal(art.identify(idx,{name:'Golduck'},'50a'),null);
});
test('preserves Base Set Shadowless and First Edition as different printings', () => {
  const target='english/base-set';
  const c=row('4','Charizard','4/102',[
    {id:'shadowless-holo',role:'print_run',finish:'holo',edition:'shadowless',picture:front(12)}]);
  assert.match(art.exactScan(c,option('holo',[],'shadowless'),target,false).image,new RegExp(id(12)));
  assert.match(art.exactScan(c,option('holo',['1st-edition'],'shadowless'),target,false).image,new RegExp(id(11)));
  assert.equal(art.exactScan(c,option('holo',['1st-edition']),target,false),null);
});
test('retains precise app labels without changing printed ownership keys', () => {
  const print=option('holo',['detective-pikachu']);
  const p=art.uiPrinting({}, {key:'v141:existing',printing:print,label:'Water Web Holo · Stamp (Detective Pikachu)'},()=>null);
  assert.equal(p.foil,'water-web');
  assert.equal(print.foil,'');
  assert.equal(art.uiPrinting({}, {key:'standard',label:'Stamped Holo'},()=>null),null);
});
