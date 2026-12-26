import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

async function setup() {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const variants = [
    {key:'alt2', label:'Stamped Holo'},
    {key:'stampedReverse', label:'Stamped Reverse'},
    {key:'reverseHolo', label:'Reverse Holo'},
    {key:'standard', label:'Holo'},
    {key:'alt1', label:'Non Holo'}
  ];
  const ctx = vm.createContext({
    getOwnedSetCardVariants: card => card.owned,
    getAvailableSetCardVariants: card => card.options || variants,
    getCardDisplayTitle: () => 'Example',
    decodeNamedVariantKey: () => null, isRegularExpansionReverse: () => false,
    openSetCardVariantSelector: null
  });
  vm.runInContext(html.slice(html.indexOf('const BW_RELEASED_PROMO_TOTAL'),html.indexOf('function getSetCardVariantKey(')),ctx);
  vm.runInContext(html.slice(html.indexOf('function getSetVariantCategory('),
    html.indexOf('function dexCollectionDotMarkup(')), ctx);
  const attributes = new Map();
  const button = {setAttribute:(name,value)=>attributes.set(name,value), removeAttribute:name=>attributes.delete(name)};
  return {ctx, button, attributes};
}
const getDots = button => [...button.innerHTML.matchAll(/class="tcg-collection-dot( checked)?" data-variant-kind="([^"]+)"/g)]
  .map(([,checked,kind])=>[kind, Boolean(checked)]);

test('available Set versions show one dot per colour, filled if any printing in that group is owned', async () => {
  const {ctx,button,attributes} = await setup();
  const cases = [
    [[], false, false, false],
    [['alt2','reverseHolo','standard'], true, true, true],
    [['alt1','alt2'], false, false, true],
    [['stampedReverse'], false, false, true],
    [['reverseHolo','stampedReverse'], false, true, true],
    [['standard','stale'], true, false, false]
  ];
  for (const [owned,base,reverse,alternative] of cases) {
    ctx.paintSetCollectionDots(button,{owned});
    assert.deepEqual(getDots(button), [['base',base],['reverse',reverse],['alternative',alternative]]);
    assert.equal(attributes.get('aria-expanded'),'false');
    assert.deepEqual([...button.innerHTML.matchAll(/data-variant-kind="([^"]+)">(?:<svg[^>]*><path[^>]*\/><\/svg>)?<span class="tcg-collection-dot-more"/g)].map(m=>m[1]), ['alternative']);
    assert.equal(attributes.has('aria-pressed'),false);
  }
  ctx.paintSetCollectionDots(button,{owned:['alt1','alt2']});
  assert.match(attributes.get('aria-label'), /Stamped Holo, Non Holo collected/);
});

test('single-print cards are green, two types show two dots, and artwork-only cards show nothing', async () => {
  const {ctx,button,attributes} = await setup();
  const reverse = {key:'reverseHolo',label:'Cracked Ice Reverse'};
  ctx.paintSetCollectionDots(button,{owned:['reverseHolo'],options:[reverse]});
  assert.deepEqual(getDots(button), [['base',true]]);
  assert.equal(attributes.get('aria-pressed'),'true');
  assert.doesNotMatch(button.innerHTML, /tcg-collection-dot-more/);
  assert.equal(attributes.has('aria-expanded'),false);
  ctx.paintSetCollectionDots(button,{owned:['reverseHolo'],options:[reverse,{key:'standard',label:'Standard'}]});
  assert.deepEqual(getDots(button), [['base',false],['reverse',true]]);
  ctx.paintSetCollectionDots(button,{owned:[],_sharedPriceMissingReason:'unreleased_english_promo'});
  assert.equal(button.hidden,true);
  assert.deepEqual(getDots(button),[]);
});

test('collection dots only render on thumbnails, not the large card preview', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const zoom = html.slice(html.indexOf('id="tcgZoomModal"'), html.indexOf('id="dexCardsModal"'));
  assert.match(zoom, /id="tcgZoomImg"/);
  assert.match(zoom, /id="tcgZoomVariants"/);
  assert.doesNotMatch(zoom, /tcg-collection-dots|tcg-variant-selector/);
  const grid = html.slice(html.indexOf('function renderCurrentSetCards('), html.indexOf('const TCG_SERIES_STATE_KEY'));
  assert.match(grid, /tcg-collection-dots/);
  assert.match(grid, /bindSetCollectionPicker/);
});

test('Dex ring shows availability before ownership and one tick on the selected colours', async()=>{
  const {ctx,button,attributes}=await setup();
  ctx.getOwnedDexPrintingKeys=card=>card.dexOwned;
  const card={variants:{standard:true},owned:['standard'],dexOwned:[],options:[
    {key:'standard',label:'Standard'},{key:'reverseHolo',label:'Reverse Holo'},
    {key:'deck',label:'Non Holo'},{key:'deck2',label:'Cosmos Holo'}]};
  const empty=ctx.getDexThumbnailRing(card);
  assert.match(empty.ring,/var\(--green\) 0deg 120deg,var\(--gold\) 120deg 240deg,#38bdf8 240deg 360deg/);
  assert.equal(empty.fill,'#0a101d');
  assert.equal(empty.extra,'#38bdf8');
  for(const [key,colour] of [['standard','var(--green)'],['reverseHolo','var(--gold)'],['deck','#38bdf8']]){
    card.dexOwned=[key];
    const model=ctx.getDexThumbnailRing(card);
    assert.equal(model.ring,colour);
    assert.equal(model.fill,colour);
    assert.equal(model.hasOwned,true);
    assert.equal(model.allOwned,false);
    assert.equal(model.extra,'');
    ctx.paintDexCollectionDot(button,card);
    assert.match(button.innerHTML,/data-owned="true"/);
    assert.equal([...button.innerHTML.matchAll(/✓/g)].length,1);
    assert.equal(attributes.get('aria-expanded'),'false');
    assert.match(attributes.get('aria-label'),/collected/);
  }
  card.dexOwned=['reverseHolo','deck'];
  const two=ctx.getDexThumbnailRing(card);
  assert.equal(two.ring,'conic-gradient(from 180deg,var(--gold) 0deg 180deg,#38bdf8 180deg 360deg)');
  assert.equal(two.fill,two.ring);
  ctx.paintDexCollectionDot(button,card);
  assert.match(attributes.get('aria-label'),/Reverse Holo, Non Holo collected/);
  assert.doesNotMatch(attributes.get('aria-label'),/Standard collected/);
  assert.equal([...button.innerHTML.matchAll(/✓/g)].length,1);
  card.dexOwned=[];
  ctx.paintDexCollectionDot(button,card);
  assert.match(button.innerHTML,/data-owned="false"/);
  assert.doesNotMatch(button.innerHTML,/✓/);
  assert.equal(ctx.getDexThumbnailRing(card).ring,empty.ring);
});

test('Dex thumbnail controls bind the same version picker in both card grids',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const dex=html.slice(html.indexOf('function renderDexCardsGrid('),html.indexOf('function refreshCurrentCardSearch('));
  const wheel=html.slice(html.indexOf('function renderTcgCards('),html.indexOf('const zoomShareState'));
  for(const source of [dex,wheel]) assert.match(source,/bindDexCollectionPicker\(checkCircle/);
  assert.match(html,/getSetVariantOptionsMarkup\(card,false,getDexThumbnailOptions\(card\),false,null,true\)/);
  assert.match(html,/toggleCardCollection\(card.id,ownerId\(\),variant,true\)/);
});

test('wheel picker survives its own strip scrolling but outside grid scrolling dismisses',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const ctx=vm.createContext({});
 const strip={}, other={}, inside={};
 let closed=0;
 ctx.closeSetCardVariantSelector=()=>closed++;
 ctx.openSetCardVariantSelector={dataset:{dexPicker:'true'},contains:t=>t===inside,closest:s=>s==='#tcgStrip'?strip:null};
 for(const name of ['dismissSetCardVariantsOnScroll','pauseTcgStripOnPress']){
  const start=html.indexOf('function '+name+'(');
  vm.runInContext(html.slice(start,html.indexOf('\n}',start)+2),ctx);
 }
 ctx.dismissSetCardVariantsOnScroll({target:strip});
 ctx.dismissSetCardVariantsOnScroll({target:inside});
 assert.equal(closed,0);
 ctx.dismissSetCardVariantsOnScroll({target:other});
 assert.equal(closed,1);
 ctx.openSetCardVariantSelector={dataset:{},contains:()=>false,closest:()=>null};
 ctx.dismissSetCardVariantsOnScroll({target:strip});
 assert.equal(closed,2);
 const pauses=[];
 ctx.stopTcgAutoplay=reset=>pauses.push(reset);
 ctx.pauseTcgStripOnPress({target:{closest:()=>true}});
 ctx.pauseTcgStripOnPress({target:{closest:()=>null}});
 assert.deepEqual(pauses,[false,true]);
});

test('Holo base has a foil ring and filled tick, while Standard, reverses and alternates retain their existing colours', async () => {
  const {ctx,button} = await setup();
  const variants = [
    {key:'standard',label:'Standard',printing:{type:'normal'}},
    {key:'reverseHolo',label:'Reverse Holo',printing:{type:'reverse'}},
    {key:'alt1',label:'Cosmos Holo',printing:{type:'holo'}}
  ];
  for (const [base, expected] of [
    [{label:'Standard',printing:{type:'normal'}},false],
    [{label:'Holo'},true],
    [{label:'Cosmos Holo',printing:{type:'holo'}},true],
    [{label:'Stamp (Snowflake)',printing:{type:'holo'}},true],
    [{label:'Non Holo (Deck 17)',printing:{type:'normal'}},false],
    [{label:'Cracked Ice Reverse',printing:{type:'reverse'}},false]
  ]) {
    const options = [{key:'standard',...base},...variants.slice(1)];
    for (const owned of [[],['standard'],['reverseHolo','alt1'],['standard','reverseHolo','alt1']]) {
      ctx.paintSetCollectionDots(button,{options,owned});
      assert.equal(button.innerHTML.includes('data-base-holo="true"'),expected,base.label);
      assert.deepEqual(getDots(button),[['base',owned.includes('standard')],['reverse',owned.includes('reverseHolo')],['alternative',owned.includes('alt1')]]);
      assert.doesNotMatch(button.innerHTML,/data-variant-kind="(?:reverse|alternative)" data-base-holo/);
    }
  }
  ctx.paintSetCollectionDots(button,{owned:[],options:[{key:'standard',label:'Holo'}]});
  assert.match(button.innerHTML,/data-base-holo="true"/);
  ctx.paintSetCollectionDots(button,{owned:['standard'],options:[{key:'standard',label:'Holo'}]});
  assert.match(button.innerHTML,/checked" data-variant-kind="base" data-base-holo="true"><svg class="tcg-collection-tick"/);
});

test('the enlarged price rows and Sets picker share the exact same foil tick and preserve ordinary colours', async () => {
  const {ctx,button} = await setup();
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  for (const name of ['zoomDisplayedPrintingPrice','getSetVariantOptionsMarkup','getSetVariantLabelMarkup','escapeSetVariantHtml']) {
    const start=html.indexOf('function '+name+'(');
    vm.runInContext(html.slice(start,html.indexOf('\n}',start)+2),ctx);
  }
  ctx.isSetCardVariantOwned=(card,key)=>card.owned.includes(key);
  ctx.printingPriceLabel=()=> '£0.04';
  const card={options:[{key:'standard',label:'Holo'},{key:'reverseHolo',label:'Reverse'},{key:'alt1',label:'Cosmos Holo'}],owned:['standard','reverseHolo']};
  ctx.paintSetCollectionDots(button,card);
  const svg=button.innerHTML.match(/<svg class="tcg-collection-tick".*?<\/svg>/)[0];
  assert.equal(button.innerHTML.split(svg).length-1,2);
  for(const zoom of [false,true]){
    const markup=ctx.getSetVariantOptionsMarkup(card,zoom);
    assert.equal(markup.split(svg).length-1,card.options.length);
    assert.equal((markup.match(/data-base-holo="true"/g)||[]).length,1);
    assert.match(markup,/data-variant-kind="base" aria-pressed="true"[^>]*>.*?data-base-holo="true"/);
    assert.match(markup,/data-variant-kind="reverse" aria-pressed="true"/);
    assert.match(markup,/data-variant-kind="alternative" aria-pressed="false"/);
    if(zoom)assert.match(markup,/£0\.04/);
    else assert.doesNotMatch(markup,/£/);
    card.owned=[];
    assert.match(ctx.getSetVariantOptionsMarkup(card,zoom),/class="tcg-(?:zoom-)?variant-circle" data-base-holo="true"/);
    card.owned=['standard','reverseHolo'];
  }
  // The line of maximum sheen is perpendicular to the CSS gradient.
  const angle=Math.atan2(11.4-2.688,11.5-5.4)*180/Math.PI;
  assert.ok(Math.abs(angle-55)<0.01);
  assert.match(html,/--base-holo-sheen: linear-gradient\(125deg/);
  assert.match(html,/\.tcg-collection-dot \.tcg-collection-tick,\s*\.tcg-variant-circle \.tcg-collection-tick,\s*\.tcg-zoom-variant-circle \.tcg-collection-tick\s*\{[^}]*width: \.85em;[^}]*height: \.85em;/);
  for(const normal of ['Standard','Non Holo','Reverse Holo']){
    card.options[0]={key:'standard',label:normal};
    assert.doesNotMatch(ctx.getSetVariantOptionsMarkup(card,true),/data-base-holo/);
  }
});
