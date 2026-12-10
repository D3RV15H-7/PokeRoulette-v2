import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('card previews preserve printed ex and EX across eras without renaming records',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 let rendered;
 const c=vm.createContext({
  document:{createElement:()=>({})},
  renderCardName(node,value){rendered=value;}
 });
 for(const name of ['cardNameMechanic','formatCardDisplayName','renderZoomCardIdentity']){
  const start=html.indexOf('function '+name+'(');
  assert.ok(start>=0,name);
  vm.runInContext(html.slice(start,html.indexOf('\n}',start)+2),c);
 }
 for(const [name,expected] of [
  ['Jolteon ex','Jolteon ex'],['Flareon ex','Flareon ex'],['Vaporeon ex','Vaporeon ex'],
  ['Mewtwo-EX','Mewtwo EX'],['Pikachu‑EX','Pikachu EX'],['Charizard ex','Charizard ex'],
  ['Mega Lucario ex','Mega Lucario ex'],['Jolteon','Jolteon'],['Banette-GX','Banette'],
  ['Eevee VMAX','Eevee'],['Pal Pad','Pal Pad']
 ]){
  const card=Object.freeze({name});
  const el={replaceChildren(){},setAttribute(key,value){assert.equal(key,'aria-label');assert.equal(value,expected);}};
  c.renderZoomCardIdentity(el,card);
  assert.equal(rendered,expected);
  assert.equal(card.name,name);
 }
});
