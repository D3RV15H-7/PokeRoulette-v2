import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const html = await readFile(new URL('../index.html',import.meta.url),'utf8');
const start = html.indexOf('const FOSSIL_EDITION_ARTWORK = ');
const end = html.indexOf('function getCardArtworkSources(card)',start);
assert.ok(start>0 && end>start);
const c=vm.createContext({normalizePokemonCardName:x=>String(x).trim().toLowerCase(),decodeNamedVariantKey:()=>null});
vm.runInContext(html.slice(start,end)+'\nthis.rows=FOSSIL_EDITION_ARTWORK',c);
const card=(n,name=c.rows[n][0])=>({id:'base3-'+n,number:n+'/62',setId:'base3',name});
const first=type=>({printing:{type,size:'standard',foil:'',subtype:'',stamp:['1st-edition']}});
test('all 62 English Fossil cards have two independent edition assets',()=>{
 assert.equal(c.rows.length,63);
 const ids=new Set();
 for(let i=1;i<=62;i++){
  const r=c.getFossilEditionPair(card(i));
  assert.equal(r[1],i<=15?'holo':'normal');
  for(const a of r.slice(2)){assert.match(a,/^[a-f0-9]{32}$/);assert.ok(!ids.has(a));ids.add(a);}
  assert.equal(c.getFossilFirstEditionScan(card(i),first(r[1])).image,'https://img.cardcorpus.com/s1/480/'+r[3]+'.avif');
 }
 assert.equal(ids.size,124);
});
test('do not substitute first edition for Unlimited, or reuse same-name #17 for #2',()=>{
 const a=card(2), b=card(17);
 assert.equal(c.getFossilEditionPair(a)[2],'4ae57c08438d41152a12107752361f9e');
 assert.equal(c.getFossilEditionPair(a)[3],'bd23db2b0844169f8e7d56063227c47d');
 assert.notEqual(c.getFossilEditionPair(a)[2],c.getFossilEditionPair(b)[2]);
 for(const x of [{...a,number:'17'},{...a,setId:'base2'},{...a,language:'ja'},{...a,name:'Ditto'},{...a,id:'ex11-2'}])
  assert.equal(c.getFossilEditionPair(x),null);
 for(const p of [{type:'normal'},{size:'jumbo'},{foil:'cosmos'},{stamp:['1st-edition','prerelease']},{stamp:[]}])
  assert.equal(c.getFossilFirstEditionScan(a,{printing:{...first('holo').printing,...p}}),null);
});
