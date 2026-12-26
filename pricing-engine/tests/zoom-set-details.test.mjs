import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('index.html','utf8');
const extract=name=>{const start=source.indexOf('function '+name+'(');assert.ok(start>=0,name);return source.slice(start,source.indexOf('\n}',start)+2);};
test('set value counts priced exact printings, not ownership or missing quotes',()=>{
 const c={filterCollectorCards:cards=>cards.filter(card=>!card.excluded),isUnreleasedEnglishPromo:card=>card.unreleased,
 getAvailableSetCardVariants:card=>card.options,getSetVariantCategory:(card,key)=>key==='standard'?'base':key==='reverseHolo'?'reverse':'alternative',
 printingPriceLabel:(card,key)=>card.quotes?.[key]??''};
 vm.createContext(c);
 for(const fn of ['zoomDisplayedPrintingPrice','summarizeZoomSetDetails'])vm.runInContext(extract(fn),c);
 const a={id:'x-1',options:[{key:'standard'},{key:'reverseHolo'},{key:'stamp'}],quotes:{standard:'£1.20',reverseHolo:'£2.01',stamp:'N/A'}};
 const b={id:'x-2',options:[{key:'standard'}],priceGBP:'10.03'};
 const missing={id:'x-3',options:[{key:'standard'}],quotes:{standard:'N/A'},priceGBP:'99'};
 const summary=c.summarizeZoomSetDetails([a,b,a,missing,{...b,id:'x-4',unreleased:true},{...b,id:'x-5',excluded:true}]);
 assert.equal(summary.cards,3);assert.equal(summary.base.total,3);assert.equal(summary.base.priced,2);assert.equal(summary.base.pence,1123);
 assert.equal(summary.reverse.pence,201);assert.equal(summary.alternative.priced,0);assert.equal(summary.all.total,5);assert.equal(summary.all.priced,3);assert.equal(summary.all.pence,1324);
});
test('set details reuses the fixed variant area; set name still navigates only through tooltip',()=>{
 assert.match(source,/id="zoomSetSymbol"[^>]*aria-controls="tcgZoomSetDetails"[^>]*onclick="toggleZoomSetDetails\(event\)"/);
 assert.match(source,/id="tcgZoomSetDetails" class="tcg-rarity-guide"[^>]*hidden/);
 assert.match(source,/#tcgZoomVariants\[data-set-details-open\]\{visibility:hidden;\}/);
 assert.match(extract('toggleZoomSetDetails'),/closeZoomRarityGuide\(\);closeZoomIllustratorGuide\(\);closeZoomSetTooltip\(\)/);
 assert.match(extract('toggleZoomSetDetails'),/zoomSetDetailsState!==state\|\|currentCardsList\[currentZoomIndex\]!==card/);
 assert.match(extract('toggleZoomSetDetails'),/clone=\{\.\.\.entry\}/);
 assert.match(extract('toggleZoomIllustratorGuide'),/source\.textContent='';source\.hidden=true/);
 assert.match(extract('getSetVariantOptionsMarkup'),/zoomDisplayedPrintingPrice\(card,key,count\)/);
});

test('set details title uses equal side columns and is centered independently of the logo and symbol',()=>{
 assert.match(source,/\.zoom-set-details-head\{[^}]*grid-template-columns:54px minmax\(0,1fr\) 54px/);
 assert.match(source,/\.zoom-set-details-title\{[^}]*text-align:center/);
});
