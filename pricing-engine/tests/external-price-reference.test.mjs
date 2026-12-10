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
