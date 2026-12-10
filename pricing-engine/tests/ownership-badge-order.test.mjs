import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('owned printing badges read green, yellow, blue left to right regardless of selection order',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const a=html.indexOf('function paintSetCardOwnershipIndicator(');
  assert.ok(a>=0);
  const setBackdrop=new Map(), classes=new Map();
  const check={dataset:{},style:{setProperty:(k,v)=>setBackdrop.set(k,v),removeProperty:k=>setBackdrop.delete(k)},
    classList:{toggle:(k,v)=>classes.set(k,v)},setAttribute(k,v){this[k]=v}};
  const node={classList:{toggle:(k,v)=>classes.set(k,v)},querySelector:()=>check};
  const variants=[
    {key:'cosmos',label:'Cosmos Holo',category:'alternative'},
    {key:'reverseHolo',label:'Reverse',category:'reverse'},
    {key:'standard',label:'Holo',category:'base'},
    {key:'stampedReverse',label:'Stamped Reverse',category:'reverse'}
  ];
  const ctx=vm.createContext({
    getSetCardOwnershipCategory:card=>card.owned.length>1?'mixed':variants.find(v=>v.key===card.owned[0])?.category || '',
    getOwnedSetCardVariants:card=>card.owned,
    getAvailableSetCardVariants:()=>variants,
    getSetVariantCategory:(_card,key)=>variants.find(v=>v.key===key).category
  });
  vm.runInContext(html.slice(a,html.indexOf('\n}',a)+2),ctx);
  const key='--owned-variant-background';
  for(const [owned,expected] of [
    [['reverseHolo','standard'],['#10b981','#facc15']],
    [['cosmos','reverseHolo','standard'],['#10b981','#facc15','#38bdf8']],
    [['cosmos','reverseHolo'],['#facc15','#38bdf8']],
    [['cosmos','standard'],['#10b981','#38bdf8']],
    [['stampedReverse','reverseHolo','standard'],['#10b981','#facc15','#facc15']]
  ]){
    const card=Object.freeze({owned:Object.freeze(owned)});
    ctx.paintSetCardOwnershipIndicator(node,card);
    assert.equal(check.dataset.variantKind,'mixed');
    const svg=decodeURIComponent(setBackdrop.get(key).split(',')[1].slice(0,-2));
    assert.deepEqual([...svg.matchAll(/<rect x="([^"]+)" width="[^"]+" height="100" fill="([^"]+)"\/>/g)]
      .map(([,x,fill],i)=>[Number(x),fill]),expected.map((fill,i)=>[Number((100*i/expected.length).toFixed(4)),fill]));
    assert.equal([...svg.matchAll(/v100/g)].length,expected.length-1);
    assert.equal(check['aria-label'],[
      ['standard','Holo'],['reverseHolo','Reverse'],['stampedReverse','Stamped Reverse'],['cosmos','Cosmos Holo']
    ].filter(([variant])=>owned.includes(variant)).map(([,label])=>label).join(', ')+' collected');
  }
  ctx.paintSetCardOwnershipIndicator(node,{owned:['standard']});
  assert.equal(setBackdrop.get(key),'var(--green)');
  assert.equal(check.dataset.variantKind,'base');
  ctx.paintSetCardOwnershipIndicator(node,{owned:[]});
  assert.equal(setBackdrop.has(key),false);
  assert.equal(check.dataset.variantKind,undefined);
  assert.equal(classes.get('card-owned'),false);
});
