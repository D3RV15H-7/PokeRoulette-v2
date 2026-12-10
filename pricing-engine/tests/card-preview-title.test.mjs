import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

async function renderer() {
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 let rendered;
 const c=vm.createContext({document:{createElement:()=>({})},renderCardName(node,value){rendered=value;}});
 const a=html.indexOf('function formatCardDisplayName('), b=html.indexOf('function renderCardName(',a);
 assert.ok(a>=0&&b>a);
 vm.runInContext(html.slice(a,b),c);
 const start=html.indexOf('function renderZoomCardIdentity(');
 vm.runInContext(html.slice(start,html.indexOf('\n}',start)+2),c);
 const preview=(raw,expected)=>{
  const card=Object.freeze(raw);
  const el={replaceChildren(){},setAttribute(key,value){assert.equal(key,'aria-label');assert.equal(value,expected);}};
  c.renderZoomCardIdentity(el,card);
  assert.equal(rendered,expected);
 };
 return {preview,exact:vm.runInContext('CARD_PRINTED_TITLE_OVERRIDES',c)};
}

test('whole card names preserve printed suffixes without editing records',async()=>{
 const {preview}=await renderer();
 for(const [name,expected] of [
  ['Jolteon ex','Jolteon ex'],['Flareon ex','Flareon ex'],['Vaporeon ex','Vaporeon ex'],
  ['Mewtwo-EX','Mewtwo EX'],['Pikachu‑EX','Pikachu EX'],['Charizard ex','Charizard ex'],
  ['Mega Lucario ex','Mega Lucario ex'],['Jolteon','Jolteon'],
  ['Banette-GX','Banette GX'],['Vileplume GX','Vileplume GX'],['Mega Lopunny & Jigglypuff-GX','Mega Lopunny & Jigglypuff GX'],
  ['Lugia V','Lugia V'],['Eevee VMAX','Eevee VMAX'],['Arceus VSTAR','Arceus VSTAR'],
  ['Pikachu V-UNION','Pikachu V-UNION'],['Greninja BREAK','Greninja BREAK'],
  ['Palkia & Dialga LEGEND','Palkia & Dialga LEGEND'],['Garchomp C LV.X','Garchomp C LV.X'],
  ['Ho-Oh','Ho-Oh'],['Porygon-Z','Porygon-Z'],['Pal Pad','Pal Pad']
 ]) preview({name},expected);
});

test('LV.X appears only on the exact verified card printing',async()=>{
 const {preview,exact}=await renderer();
 assert.equal(Object.keys(exact).length,48);
 for(const [id,[name,expected]] of Object.entries(exact)){
  const number=id.split('-').at(-1).toUpperCase();
  preview({id,name,number},expected);
  preview({id,name:expected,number},expected); // avoid duplicate suffix
  preview({id,name,number:'0'},name);          // wrong collector number
  preview({id,name:'Different card',number},'Different card');
 }
 preview({id:'dp1-5',number:'5',name:'Infernape'},'Infernape');
 preview({id:'dpp-DP45',number:'DP45',name:'Charizard G'},'Charizard G LV.X');
 preview({id:'other-121',set:{id:'dp1'},number:'121/130',name:'Infernape'},'Infernape LV.X');
 preview({id:'other-121',number:'121',name:'Infernape'},'Infernape');
});
