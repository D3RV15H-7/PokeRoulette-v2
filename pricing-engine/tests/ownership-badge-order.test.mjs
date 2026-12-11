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
    [['stampedReverse'], false, true, false],
    [['reverseHolo','stampedReverse'], false, true, false],
    [['standard','stale'], true, false, false]
  ];
  for (const [owned,base,reverse,alternative] of cases) {
    ctx.paintSetCollectionDots(button,{owned});
    assert.deepEqual(getDots(button), [['base',base],['reverse',reverse],['alternative',alternative]]);
    assert.equal(attributes.get('aria-expanded'),'false');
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
