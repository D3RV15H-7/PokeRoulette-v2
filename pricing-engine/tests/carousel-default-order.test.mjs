import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const h=readFileSync('index.html','utf8');
const sort=h.slice(h.indexOf('function sortSetCardVariantDefinitions('),h.indexOf('function isSimpleStandardPrinting('));
const lookup=h.slice(h.indexOf('function getVerifiedVintageUnlimitedScan('),h.indexOf('function getCardArtworkSources('));
const v = {type:'holo',foil:'',subtype:'',stamp:[]};
test('green, yellow, First Edition blue, other blues, without changing keys',()=>{
  const options=[
    {key:'cosmos',label:'Cosmos Holo',printing:{...v,foil:'cosmos'}},
    {key:'error',label:'Stamp (D Edition Error)',printing:{...v,stamp:['d-edition-error']}},
    {key:'first',label:'Stamp (1st Edition)',printing:{...v,stamp:['1st-edition']}},
    {key:'revFirst',label:'Reverse · Stamp (1st Edition)',printing:{...v,type:'reverse',stamp:['1st-edition']}},
    {key:'standard',label:'Standard'},{key:'reverseHolo',label:'Reverse'},
    {key:'deckReverse',label:'Special deck',printing:{...v,foil:'fixture-reverse'}},
    {key:'non',label:'Non Holo',printing:{...v,type:'normal'}}];
  const sorted=runInNewContext(sort+'sortSetCardVariantDefinitions({},options).map(v=>v.key).join(" ")',
    {options,decodeNamedVariantKey:()=>null,isRegularExpansionReverse:(card,p)=>p?.foil==='fixture-reverse'});
  assert.equal(sorted,'standard reverseHolo revFirst deckReverse first non cosmos error');
});
test('default Unlimited lookup tolerates padded IDs and optional set, but checks English and card identity',()=>{
  const image='5f694b6f41bb78188b3c042a3850bd05';
  const window={pokeRouletteVintageUnlimited:{'base2-33':['33','Butterfree',image]},cardCorpusArtwork:{
    number:n=>String(n??'').split('/')[0].replace(/^0+(?=\d)/,''),
    name:n=>String(n).toLowerCase()
  }};
  const get=card=>runInNewContext(lookup+'getVerifiedVintageUnlimitedScan(card)',{window,card});
  const good={id:'base2-033',number:'033/64',name:'Butterfree'};
  assert.equal(get(good),image);
  for(const patch of [{number:'34'},{id:'base3-33'},{originalSetId:'base3'},{language:'ja'},{name:'Dodrio'}]){
    assert.equal(get({...good,...patch}),'');
  }
});
test('the same default artwork hook is used on all five slots, independent of selected alternates',()=>{
  const renderer=h.slice(h.indexOf('function renderZoomCarousel('),h.indexOf('function commitZoomCarousel('));
  assert.match(renderer,/syncDefault\(slot,null\)/);
  assert.match(renderer,/}\s*window\.zoomVariantArtwork\?\.syncDefault\(slot,card\)/);
  const own='assets/variant-artwork/zoom-variant-artwork.js';
  const code=readFileSync(existsSync(own)?own:'../'+own,'utf8');
  assert.match(code,/const defaults = new WeakMap/);
  assert.match(code,/resolveCorpus\(card,printing,true\)/);
  assert.match(code,/defaults\.get\(slot\) === entry/);
  const clear=code.slice(code.indexOf('const clear ='),code.indexOf('function paint('));
  assert.doesNotMatch(clear,/defaults\.delete|variant-default-ready/);
});
