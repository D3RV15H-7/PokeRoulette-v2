import test from 'node:test';
import assert from 'node:assert/strict';
import {applySwshPromoReviewPrices,swshPromoReviewSpecs} from '../scripts/thirtieth-variant-prices.mjs';

test('SWSH review distinguishes exact promo numbers, rejects stamp lookalikes and uses pricepoints only for Pixel Cosmos',()=>{
 const now='2026-12-12T18:00:00.000Z';
 const cards=Object.fromEntries(swshPromoReviewSpecs.map(s=>['swshp-'+s.number,{
  setId:'swshp',name:s.name,number:s.number,quote:{amount:99},printingQuotes:[]
 }]));
 cards['swshp-SWSH152'].identityStatus='conflict';
 cards['swshp-SWSH178'].identityStatus='conflict';
 const byGroup={swshRayPixel:{updated:now,amount:7.23}};
 for(const s of swshPromoReviewSpecs.filter(s=>s.productId!==619563)){
  const data=byGroup[s.group]??={products:[],prices:[],updated:now};
  data.products.push({categoryId:3,groupId:s.group,productId:s.productId,name:s.title,
   extendedData:[{name:'Number',value:s.number==='SWSH150'?'SWSH149':s.number}]});
  data.prices.push({productId:s.productId,subTypeName:s.bucket,marketPrice:5});
 }
 const r=applySwshPromoReviewPrices({cards},null,byGroup,null,now);
 assert.equal(r.swshPromoReviewedPrices,13);
 assert.equal(cards['swshp-SWSH149'].quote.amount,99);
 assert.equal(cards['swshp-SWSH149'].printingQuotes[0].quote.productId,475984);
 assert.deepEqual(cards['swshp-SWSH150'].printingQuotes,[]);
 assert.equal(cards['swshp-SWSH152'].quote.productId,268709);
 assert.equal(cards['swshp-SWSH178'].quote.productId,246275);
 assert.deepEqual(cards['swshp-SWSH178'].printingQuotes.map(x=>x.quote.productId),[246275,278705]);
 assert.equal(cards['swshp-SWSH029'].printingQuotes[0].printing.foil,'pixel-cosmos');
 assert.equal(cards['swshp-SWSH029'].printingQuotes[0].quote.amount,7.23);
});

import fs from 'node:fs';
import vm from 'node:vm';
test('variant viewer keeps the existing anniversary and Pokémon stamp keys and labels Rayquaza as two finishes',()=>{
 const asset='assets/variant-artwork/zoom-variant-artwork.js';
 const source=fs.readFileSync(fs.existsSync(asset)?asset:'../'+asset,'utf8');
 const start=source.indexOf('  const swshPromoRules');
 const end=source.indexOf('  const front = ()',start);
 const normaliseNamedPrinting=p=>({type:p.type,foil:p.foil||'',stamp:p.stamp||[]});
 const namedVariantKey=p=>JSON.stringify(p);
 const scope={normaliseNamedPrinting,namedVariantKey,decodeNamedVariantKey:JSON.parse,
  getNamedCardVariantDefinitions:c=>c?.options||[]};
 vm.runInNewContext(source.slice(start,end),scope);
 const card=(number,name,options)=>({id:'swshp-'+number,number,name,options});
 const ray=scope.getNamedCardVariantDefinitions(card('SWSH029','Rayquaza'));
 assert.deepEqual(Array.from(ray,r=>r.label),['Cosmos Holo (Rebel Clash Blister)','Pixel Cosmos Holo (Sea & Sky)']);
 assert.equal(ray[0].key,'standard');
 assert.equal(ray[0].requiresExactBaseQuote,true);
 assert.equal(ray[1].printing.foil,'pixel-cosmos');
 for(const [n,name,tag,label] of [['SWSH039','Pikachu','25th-celebration','Sequin Holo (25th Anniversary Stamp)'],
  ['SWSH149','Flareon V','player-rewards-program','Holo (Play! Pokémon Stamp)']]){
  const key=namedVariantKey(normaliseNamedPrinting({type:'holo',stamp:[tag]}));
  const out=scope.getNamedCardVariantDefinitions(card(n,name,[{key,label:'Old'}]));
  assert.equal(out[0].key,key);
  assert.equal(out[0].label,label);
 }
});

test('Rayquaza’s exact padded scan fills the ordinary card slot without changing its source',()=>{
 const asset='assets/variant-artwork/zoom-variant-artwork.js';
 const source=fs.readFileSync(fs.existsSync(asset)?asset:'../'+asset,'utf8');
 const start=source.indexOf('  function fitReviewedDefaultFace');
 const end=source.indexOf('  function syncDefault',start);
 const scope=vm.createContext({});
 vm.runInContext(source.slice(start,end),scope);
 const src='https://img.cardcorpus.com/s1/480/8f06de0ca5ec3419ac413117b40e30a6.avif';
 const image={src,naturalWidth:480,naturalHeight:664,style:{}};
 scope.fitReviewedDefaultFace(image,'swshp-swsh029:standard');
 assert.equal(image.src,src);
 assert.equal(image.style.objectFit,'fill');
 const [ox,oy]=image.style.transformOrigin.split(' ').map(parseFloat).map(x=>x/100);
 const [sx,sy]=image.style.transform.slice(6,-1).split(', ').map(Number);
 const map=(p,d,o,s)=>d*o+(p-d*o)*s;
 for(const [x,y,w,h] of [[20,22,440,617]]){
  assert.ok(Math.abs(map(x,480,ox,sx))<1e-8);
  assert.ok(Math.abs(map(y,664,oy,sy))<1e-8);
  assert.ok(Math.abs(map(x+w,480,ox,sx)-480)<1e-8);
  assert.ok(Math.abs(map(y+h,664,oy,sy)-664)<1e-8);
 }
 for(const [key,url,w] of [['swshp-swsh028:standard',src,480],
    ['swshp-swsh029:standard','https://img.cardcorpus.com/different.avif',480],
    ['swshp-swsh029:standard',src,960]]){
  const unrelated={src:url,naturalWidth:w,naturalHeight:664,style:{}};
  scope.fitReviewedDefaultFace(unrelated,key);
  assert.deepEqual(unrelated.style,{});
 }
});

test('Duraludon’s Canadian scan follows the legacy EB Games key and never the Australian row',()=>{
 const folder=fs.existsSync('assets/variant-artwork/zoom-variant-artwork.js')?'assets/variant-artwork/':'../assets/variant-artwork/';
 const source=fs.readFileSync(folder+'zoom-variant-artwork.js','utf8');
 const manifest=JSON.parse(fs.readFileSync(folder+'manifest.json','utf8'));
 const start=source.indexOf('  const swshPromoRules');
 const end=source.indexOf('  const front = ()',start);
 const normaliseNamedPrinting=p=>({type:p.type,foil:p.foil||'',subtype:'',size:'standard',stamp:p.stamp||[]});
 const namedVariantKey=p=>'v141:'+encodeURIComponent(JSON.stringify([p.type,p.foil,p.subtype,p.size,p.stamp]));
 const scope={normaliseNamedPrinting,namedVariantKey,getNamedCardVariantDefinitions:()=>[]};
 vm.runInNewContext(source.slice(start,end),scope);
 const card={id:'swshp-SWSH028',number:'SWSH028',name:'Duraludon'};
 const r=scope.getNamedCardVariantDefinitions(card);
 const ca=namedVariantKey(normaliseNamedPrinting({type:'holo',stamp:['eb-games']}));
 const au=namedVariantKey(normaliseNamedPrinting({type:'holo',stamp:['eb-games-australia']}));
 assert.equal(r.length,4);
 assert.equal(r.find(row=>row.key===ca).label,'Stamp (EB Games Canada)');
 assert.equal(r.find(row=>row.key===au).label,'Stamp (EB Games Australia)');
 assert.equal(manifest.byVariant[card.id.toLowerCase()+':'+ca].image,'https://heycoolbinder.com/api/thumbnail/var%3A40674?v=1791644608&w=720');
 assert.equal(manifest.byVariant[card.id.toLowerCase()+':'+au],undefined);
 assert.equal(scope.getNamedCardVariantDefinitions({...card,id:'xy1-SWSH028'}).length,0);
});
