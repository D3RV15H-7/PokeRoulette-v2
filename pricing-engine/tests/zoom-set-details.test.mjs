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
 assert.match(extract('toggleZoomSetDetails'),/zoomSetDetailsState===state&&currentCardsList\[currentZoomIndex\]===card/);
 assert.match(extract('loadSetDetailsSummary'),/clone=\{\.\.\.entry\}/);
 assert.match(extract('toggleZoomIllustratorGuide'),/source\.textContent='';source\.hidden=true/);
 assert.match(extract('getSetVariantOptionsMarkup'),/zoomDisplayedPrintingPrice\(card,key,count\)/);
});

test('set details title uses equal side columns and is centered independently of the logo and symbol',()=>{
 assert.match(source,/\.zoom-set-details-head\{[^}]*grid-template-columns:54px minmax\(0,1fr\) 54px/);
 assert.match(source,/\.zoom-set-details-title\{[^}]*text-align:center/);
});

test('set details Cards shows every collectible version including unpriced ones',()=>{
 const elements=Object.fromEntries(['zoomSetDetailsCounts','zoomSetDetailsValues','zoomSetDetailsStatus'].map(id=>[id,{}]));
 const state={set:{id:'me05',name:'Pitch Black'}};
 const summary={cards:120,base:{total:120,priced:120,pence:45527},reverse:{total:74,priced:74,pence:12345},alternative:{total:11,priced:10,pence:18452},all:{total:205,priced:204,pence:76324}};
 const c={zoomSetDetailsState:state,state,summary,document:{getElementById:id=>elements[id]},zoomSetDetailsMoney:pence=>'£'+(pence/100).toFixed(2)};
 vm.createContext(c);
 for(const fn of ['paintSetDetailsContent','paintZoomSetDetails'])vm.runInContext(extract(fn),c);
 c.paintZoomSetDetails(state,null);
 assert.match(elements.zoomSetDetailsCounts.innerHTML,/<small>Cards<\/small><strong>–<\/strong>/);
 c.paintZoomSetDetails(state,summary);
 const counts=elements.zoomSetDetailsCounts.innerHTML;
 for(const [label,n] of [['Cards',205],['Base',120],['Reverse',74],['Alternate',11]])assert.ok(counts.includes('<small>'+label+'</small><strong>'+n+'</strong>'),label);
 assert.match(elements.zoomSetDetailsValues.innerHTML,/204\/205 priced/);
 assert.match(elements.zoomSetDetailsStatus.textContent,/unpriced versions excluded/);
 c.paintZoomSetDetails(state,summary,true);
 assert.match(elements.zoomSetDetailsCounts.innerHTML,/<small>Cards<\/small><strong>205<\/strong>/);
 assert.match(elements.zoomSetDetailsStatus.textContent,/Partial checklist/);
});

test('Sets list uses the same set-details renderer and loader, with independent symbol and navigation buttons',()=>{
 assert.match(extract('renderTcgSets'),/document.createElement\('div'\)/);
 assert.match(extract('renderTcgSets'),/class="tcg-set-open-button"/);
 assert.match(extract('renderTcgSets'),/getSetSymbolMarkup\(set,true\)/);
 assert.match(extract('toggleSetOverviewDetails'),/event.stopPropagation\(\)/);
 assert.match(extract('toggleSetOverviewDetails'),/setOverviewDetailsState\?\.item===item/);
 assert.match(extract('toggleSetOverviewDetails'),/symbol.setAttribute\('aria-expanded','true'\)/);
 assert.match(extract('toggleSetOverviewDetails'),/loadSetDetailsSummary\(set,current\)/);
 assert.match(extract('toggleSetOverviewDetails'),/paintSetDetailsContent\(counts,values,status,result.summary,result.partial\)/);
 assert.match(extract('closeSetOverviewDetails'),/symbol.setAttribute\('aria-expanded','false'\)/);
 assert.match(extract('loadSetDetailsSummary'),/if\(!isCurrent\(\)\)return null/);
 assert.match(extract('openTcgSet'),/closeSetOverviewDetails\(\)/);
});

test('shared summary fetch prices copies and preserves the checklist and cancellation',async()=>{
 const src=[{id:'example-1',priceGBP:'1'},{id:'example-2',priceGBP:'2'}];
 const cache=new Map();
 const c={zoomSetDetailsSummaries:cache,sharedPriceDocument:{generatedAt:'today'},EUR_TO_GBP:.84,USD_TO_GBP:.75,
  setOverviewDetailCards:new Map(),fetchCardsForSet:async()=>src,loadSharedPrices:async()=>({valid:true}),
  validSharedPriceDocument:data=>data.valid,applySharedCardPrice:card=>{card.priceGBP='3';},
  summarizeZoomSetDetails:cards=>({cards:cards.length,sum:cards.reduce((n,card)=>n+Number(card.priceGBP),0)}),
  getDisplayedSetCardTotal:set=>set.total,isTcgCardListIncomplete:()=>false,
  setBoundedCache:(map,key,val)=>map.set(key,val),setTimeout};
 vm.createContext(c);
 vm.runInContext('async '+extract('loadSetDetailsSummary'),c);
 const cancelled=await c.loadSetDetailsSummary({id:'example',total:2},()=>false);
 assert.equal(cancelled,null);assert.equal(cache.size,0);
 const result=await c.loadSetDetailsSummary({id:'example',total:2},()=>true);
 assert.equal(result.summary.sum,6);assert.equal(result.partial,false);
 assert.equal(src[0].priceGBP,'1');assert.equal(src[1].priceGBP,'2');
 assert.equal(await c.loadSetDetailsSummary({id:'example',total:2},()=>true),result);
 const partial=await c.loadSetDetailsSummary({id:'partial',total:3},()=>true);
 assert.equal(partial.partial,true);assert.equal(cache.has('partial'),false);
});

test('Sets list has a fixed tile footprint and shared pinned symbol for both states',()=>{
 assert.match(source,/#setsModal:not\(\.viewing-set\) #setsGrid:not\(\.catalogue-compact\) \.tcg-set-item\{\s*box-sizing:border-box;height:128px!important;min-height:128px!important/);
 assert.match(source,/#setsGrid:not\(\.catalogue-compact\) \.tcg-set-item>\.tcg-set-overview-symbol\{\s*position:absolute!important;grid-column:auto!important;grid-row:auto!important;top:7px!important;right:14px!important/);
 assert.match(source,/\.tcg-set-overview-details\{[^}]*grid-template-rows:24px 33px minmax\(0,1fr\)/);
});
