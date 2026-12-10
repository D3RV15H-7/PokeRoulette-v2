import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
test('PriceCharting lookup is link-only and scoped to the correct EX Delta Species card',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const c=vm.createContext({});
 for(const name of ['getExDeltaSpeciesReverseNumber','getZoomExactPriceReference']){
  const a=html.indexOf('function '+name+'(');assert.ok(a>=0);
  vm.runInContext(html.slice(a,html.indexOf('\n}',a)+2),c);
 }
 const ref=c.getZoomExactPriceReference({id:'ex11-63',name:'Ditto',number:'63'});
 assert.equal(ref.variant,'Comic-Con');
 assert.equal(ref.url,'https://www.pricecharting.com/game/pokemon-delta-species/ditto-pikachu-comic-con-63');
 assert.equal('price' in ref,false);
 for(const x of [{id:'ex11-39',name:'Ditto',number:'39'},{id:'ex11-63',name:'Ditto',number:'39',setId:'ex11'},
  {id:'neo1-63',name:'Ditto',number:'63',setId:'neo1'},{id:'ex11-63',name:'Pikachu',number:'63'}])
  assert.equal(c.getZoomExactPriceReference(x),null);
});

test('Comic-Con is a distinct non-holo event and inherits only its own older saved tick',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const c=vm.createContext({});
 for(const name of ['normaliseVariantToken','isExcludedCardPrinting','normaliseNamedPrinting','namedVariantKey','decodeNamedVariantKey',
  'getExDeltaSpeciesReverseNumber','getExDeltaEventStamp','isLegacyExDeltaEventPrinting','getLegacyExDeltaEventKey']){
  const a=html.indexOf('function '+name+'(');assert.ok(a>=0);
  vm.runInContext(html.slice(a,html.indexOf('\n}',a)+2),c);
 }
 const ditto={id:'ex11-63',name:'Ditto',number:'63'};
 const key=(type,stamp)=>c.namedVariantKey(c.normaliseNamedPrinting({type,stamp:[stamp]}));
 assert.equal(c.getExDeltaEventStamp(ditto,c.getExDeltaSpeciesReverseNumber(ditto)),'comic-con');
 assert.equal(c.getLegacyExDeltaEventKey(ditto,key('holo','comic-con')),key('normal','comic-con'));
 for(const unrelated of [{id:'ex11-61',number:'61',name:'Ditto'},{id:'neo1-63',number:'63',name:'Ditto'},
  {...ditto,name:'Pikachu'},{...ditto,number:'39'}]){
  assert.equal(c.getLegacyExDeltaEventKey(unrelated,key('holo','comic-con')),'');
 }
 for(const unrelated of [key('holo','set-logo'),key('reverse','set-logo'),key('normal','comic-con'),'standard']){
  assert.equal(c.getLegacyExDeltaEventKey(ditto,unrelated),'');
 }
});
