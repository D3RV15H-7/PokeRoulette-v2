import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const catalogue=src("const YELLOW_A_SET_ID","const THIRTIETH_CLASSIC_COLLECTION_COUNT")+
  src("const YELLOW_A_CARD_CATALOGUE","\nfunction isolateNumberedSetVariants");
const saved={id:'xy6-77a',name:'Shaymin-EX',number:'77A',priceGBP:'12.00',baseFinish:'holo'};
const wrong={id:'sm35-77a',name:'Shaymin-EX',number:'77A',priceGBP:'777.00'};
let requests=0;
const sharedResult=new Promise(()=>{});
const window={};
const box={window,localStorage:{getItem:()=>JSON.stringify({data:[saved,wrong]})},
 normalizePokemonCardName:x=>x.toLowerCase().replace(/[^a-z0-9]/g,''),
 normalizeCardNumber:x=>x.toUpperCase(),
 getPokemonIdFromCardName:()=>1,getRarityScore:()=>0,sharedPriceDocument:null,
 loadSharedPrices:()=>{requests++;return sharedResult;},
 applySharedCardPrice:()=>false,paintVisibleCardDetails:()=>{}};
const result=vm.runInNewContext(catalogue+';({fetchYellowAAlternateCards,getYellowAArtworkSources,YELLOW_A_CARD_IDS})',box);
const cards=result.fetchYellowAAlternateCards();
assert.equal(cards.length,79);
assert.equal(new Set(cards.map(c=>c.id)).size,79);
assert.equal(requests,1);
assert.equal(result.fetchYellowAAlternateCards(),cards);
assert.equal(requests,1);
const shaymin=cards.find(c=>c.id==='xy6-77a');
const zoroark=cards.find(c=>c.id==='sm35-77a');
assert.equal(shaymin.number,zoroark.number);
assert.equal(shaymin.sourceSetName,'Roaring Skies');
assert.equal(zoroark.sourceSetName,'Shining Legends');
assert.equal(shaymin.priceGBP,'12.00');
assert.equal(shaymin.baseFinish,'holo');
assert.equal(zoroark.priceGBP,null);
assert.notEqual(shaymin.smallImg,zoroark.smallImg);
assert.equal(result.getYellowAArtworkSources({...shaymin,name:zoroark.name}),null);
assert.equal(result.getYellowAArtworkSources({...shaymin,number:'77'}),null);
for (const card of cards){
 const art=result.getYellowAArtworkSources(card);
 assert.equal(art.small[0],card.smallImg);
 assert.equal(art.large[0],card.largeImg);
 assert.equal(art.small[1],card.largeImg);
}
shaymin.resolvedSmallImg='stale-cache';
const fresh=result.fetchYellowAAlternateCards(true);
assert.equal(fresh.find(c=>c.id===shaymin.id).resolvedSmallImg,undefined);
assert.match(html,/async function fetchCardsForSetOriginal\(setId, forceRefresh = false\) \{\s*if \(setId === YELLOW_A_SET_ID\) return fetchYellowAAlternateCards\(forceRefresh\);/);
console.log('Yellow A: 79 immediate cards, exact numbered artwork, cache identity isolation and stale-art retry passed.');
