import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {auditPrintingPrices,readSupplementalSets} from '../scripts/audit-printing-prices.mjs';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const sets=readSupplementalSets(html);
const promoEligibility=html.slice(html.indexOf('const BW_RELEASED_PROMO_TOTAL'),html.indexOf('function getSetCardVariantKey('));
function extract(name) {
  const start=html.indexOf('function '+name+'(');
  assert.ok(start>=0,name);
  return html.slice(start, html.indexOf('\n}',start)+2);
}
const names=['getReviewedWizardsMovieNumber','isReviewedIvyPikachu','getReviewedWizardsPrintingOptions','isReviewedFossilAerodactyl','getReviewedFossilAerodactylOptions','isReviewedFossilZapdos','getReviewedFossilZapdosOptions','classicUkPrintingAlias','isAerodactylGalaxyBaseAlias','exactReviewedClassicNumber','isReviewedWizardsReverseOnly','reviewedJungleVariantNumber','isExcludedReviewedVariantPrinting','isExcludedReviewedVariantKey','canonicalJungleScratchPrinting','getSupplementalPromoCard','normalizePokemonCardName','sharedPriceCanonicalNumber',
 'isExcludedCardPrinting','normaliseNamedPrinting','normaliseVariantToken','isExcludedJumboVariantOption','isMissingExpansionSymbolPrinting','isMissingSymbolSetVariant',
 'getVerifiedTrickOrTradeCosmosPrinting','getVerifiedHolidayCalendarPrinting','getNamedCardVariantDefinitions','getAvailableSetCardVariants',
 'getSetVariantCategory','getCardFingerprint','getSetCardVariantKey','exactBasePrintingQuote',
 'isSetCardVariantOwned','getSetVariantDisplayLabel','isHoloBaseCollectionOption','collectionTickMarkup','zoomDisplayedPrintingPrice','getSetVariantOptionsMarkup','escapeSetVariantHtml','getSetVariantLabelMarkup'];
const sandbox={SUPPLEMENTAL_PROMO_BY_CARD:new Map(sets.flatMap(set => set.cards.map(c=>[c.id,{...c,setId:set.id}]))),
 decodeNamedVariantKey:()=>null, memSetCardVariants:new Set(), printingPriceLabel:()=> '£0.30'};
const holidayFoils=/^const HOLIDAY_CALENDAR_FOILS = .*$/m.exec(html)[0];
const api=runInNewContext(promoEligibility+'\n'+holidayFoils+'\n'+names.map(extract).join('\n')+'\n;({'+names.join(',')+'})',sandbox);
test('exact 2024 Cosmos checklist displays one green option using the existing ownership key',()=>{
  const cos=sets.find(s=>s.id==='tot24').cards.filter(c=>c.finish==='holo');
  assert.equal(cos.length,10);
  for(const card of cos) {
    const v=api.getAvailableSetCardVariants(card);
    assert.equal(v.length,1,card.id); assert.equal(v[0].key,'standard');
    assert.equal(v[0].label,'Cosmos Holo'); assert.equal(v[0].requiresExactBaseQuote,true);
    assert.equal(api.getSetVariantCategory(card,'standard',v[0].label),'base');
    const savedKey=api.getSetCardVariantKey(card,'standard');
    assert.equal(savedKey,'fp_standalone_'+card.id+'__standard');
    sandbox.memSetCardVariants.add(savedKey);
    for (const zoom of [false,true]) {
      const markup=api.getSetVariantOptionsMarkup(card,zoom);
      assert.equal((markup.match(/<button /g)||[]).length,1);
      assert.match(markup,/data-variant="standard" data-variant-kind="base" aria-pressed="true" title="Cosmos Holo"/);
      if (zoom) assert.match(markup,/Cosmos Holo.*£0\.30/);
      else assert.doesNotMatch(markup,/£|tcg-version-price/);
    }
    const quote={amount:1,currency:'EUR'};
    const printing={type:'holo',foil:'cosmos',subtype:'',size:'standard',stamp:['trick-or-trade']};
    assert.equal(api.exactBasePrintingQuote({_printingQuotes:[{printing,quote}]},v[0].printing),quote);
    assert.equal(api.exactBasePrintingQuote({_printingQuotes:[{printing:{...printing,foil:''},quote}]},v[0].printing),null);
    assert.equal(api.getVerifiedTrickOrTradeCosmosPrinting({...card,number:'999'}),null);
    assert.equal(api.getVerifiedTrickOrTradeCosmosPrinting({...card,name:'Wrong card'}),null);
  }
  for(const set of sets) for(const card of set.cards) {
    if(set.id!=='tot24'||card.finish!=='holo') assert.equal(api.getVerifiedTrickOrTradeCosmosPrinting(card),null,card.id);
  }
});
test('audit separates potential foil records from missing prices and missing data',()=>{
  const cosmos={type:'holo',foil:'cosmos',size:'standard',stamp:[]};
  const doc={schemaVersion:1,sets:{x:{name:'Example'}},cards:{
    a:{setId:'x',printingQuotes:[{printing:cosmos},{printing:cosmos}]},
    b:{setId:'x',quote:{amount:1}}}};
  const result=auditPrintingPrices(doc,[{id:'x',cards:[{id:'a'},{id:'c'}]}]);
  assert.deepEqual(result.totals,{cards:2,noPrice:1,noPrintingRows:1,detailedFinishCandidates:1,
    soleCosmosCandidates:1,outsideSnapshot:1});
});

test('classic UK options replace phantom and out-of-market printings without changing base keys',()=>{
 const ctx=runInNewContext(names.filter(n=>!['getAvailableSetCardVariants','getNamedCardVariantDefinitions'].includes(n))
   .concat(['sortSetCardVariantDefinitions','namedVariantKey']).map(extract).join('\n')+
   '\n;({getReviewedWizardsPrintingOptions,getReviewedFossilZapdosOptions,isExcludedReviewedVariantPrinting,classicUkPrintingAlias})',
   {decodeNamedVariantKey:()=>null});
 const eevee={id:'basep-11',name:'Eevee',number:'11',setId:'basep'};
 const mew={id:'basep-8',name:'Mew',number:'8',setId:'basep'};
 const zap={id:'base3-15',name:'Zapdos',number:'15/62',setId:'base3'};
 assert.equal(ctx.getReviewedWizardsPrintingOptions(eevee)[0].label,'Cosmos Holo');
 assert.equal(ctx.getReviewedWizardsPrintingOptions(eevee)[0].key,'standard');
 assert.equal(ctx.getReviewedWizardsPrintingOptions(mew)[0].label,'Standard');
 assert.equal(ctx.isExcludedReviewedVariantPrinting(mew,{type:'normal',subtype:'glossy'}),true);
 assert.equal(ctx.isExcludedReviewedVariantPrinting(eevee,{type:'normal',stamp:['jr-stamp-rally']}),true);
 const rows=ctx.getReviewedFossilZapdosOptions(zap);
 assert.equal(rows.map(r=>r.label).join('|'),
  'Holo (Evolution Box Error)|Stamp (1st Edition) · Holo (Evolution Box Error)|Cosmos Holo (Tempest Gift Box)|Holo (Corrected Foil)');
 assert.equal(rows[0].primary,true);
 assert.equal(rows[0].printing.subtype,'evolution-box-error');
 assert.equal(rows[3].key,'standard');
 assert.equal(ctx.classicUkPrintingAlias(zap,'standard',null),rows[3].key);
 assert.equal(ctx.classicUkPrintingAlias(zap,rows[0].key,rows[0].printing),rows[0].key);
 const category=runInNewContext(extract('getSetVariantCategory')+';getSetVariantCategory',{isRegularExpansionReverse:()=>false});
 assert.deepEqual(rows.map(r=>category(zap,r.key,r.label,rows)).join('|'),'base|alternative|alternative|alternative');
 assert.equal(ctx.classicUkPrintingAlias(zap,'old',{...rows[1].printing,foil:'galaxy'}),rows[1].key);
 assert.equal(ctx.classicUkPrintingAlias(eevee,'old',ctx.getReviewedWizardsPrintingOptions(eevee)[0].printing),'standard');
 assert.equal(ctx.isExcludedReviewedVariantPrinting(zap,{type:'holo',foil:'cosmos',subtype:'1999-copyright'}),true);
 assert.equal(ctx.getReviewedFossilZapdosOptions({...zap,number:'30/62'}),null);
});

test('blue stamped labels lead with the documented finish without renaming keys', () => {
  const card = {id:'dp6-2', name:'Dragonite'};
  const base = {key:'standard', label:'Holo'};
  const alt = {key:'national', label:'Stamp (National Championships) · Non Holo'};
  const formatter = runInNewContext(promoEligibility+'\n'+
    ['getSetVariantDisplayLabel','getSetVariantCategory','isHoloBaseCollectionOption','collectionTickMarkup','zoomDisplayedPrintingPrice','getSetVariantOptionsMarkup',
      'getSetVariantLabelMarkup','escapeSetVariantHtml'].map(extract).join('\n') +
    '\n;({getSetVariantDisplayLabel,getSetVariantOptionsMarkup})',
    {decodeNamedVariantKey:()=>null, isRegularExpansionReverse:()=>false,
      isSetCardVariantOwned:(_card,key)=>key===alt.key, printingPriceLabel:()=> '£252.06',
      getAvailableSetCardVariants:()=>[base,alt]});
  const format = (label, key=alt.key) => {
    const row = {key,label};
    const options = key === base.key ? [row] : [base,row];
    return formatter.getSetVariantDisplayLabel(card,row,options);
  };
  assert.equal(format(alt.label), 'Non Holo · Stamp (National Championships)');
  assert.equal(format('Stamp (Prerelease) · Cosmos Holo'), 'Cosmos Holo · Stamp (Prerelease)');
  assert.equal(format('Stamp (Play! Pokémon) · Water Web Holo'), 'Water Web Holo · Stamp (Play! Pokémon)');
  assert.equal(format('Stamp (1st Edition) · Holo (Evolution Box Error)'), 'Holo (Evolution Box Error) · Stamp (1st Edition)');
  assert.equal(format('Stamp (1st Edition) · Stamp (Prerelease) · Galaxy Holo · Deck Copy'),
    'Galaxy Holo · Stamp (1st Edition) · Stamp (Prerelease) · Deck Copy');
  assert.equal(format('Stamp (Pokémon Center NY)'), 'Stamp (Pokémon Center NY)');
  assert.equal(format('Stamp (Expansion Card) · Reverse Holo', 'reverseHolo'), 'Reverse Holo · Stamp (Expansion Card)');
  assert.equal(format('Stamp (Prerelease) · Holo', 'standard'), 'Stamp (Prerelease) · Holo');
  for (const zoom of [false,true]) {
    const markup = formatter.getSetVariantOptionsMarkup(card, zoom);
    assert.match(markup, /data-variant="national" data-variant-kind="alternative" aria-pressed="true" title="Non Holo · Stamp \(National Championships\)"/);
    assert.match(markup, /Non Holo<\/span><span[^>]*>Stamp \(National Championships\)/);
    if (zoom) assert.match(markup, /£252\.06/);
    else assert.doesNotMatch(markup,/£|tcg-version-price/);
  }
  assert.equal(alt.label, 'Stamp (National Championships) · Non Holo');
});

test('stamped alternatives including League and anniversary reverse finishes are blue unless base', () => {
  const card = {id:'dp6-19', name:'Azelf'};
  const base = {key:'standard',label:'Standard'};
  const reverse = {key:'reverseHolo',label:'Reverse Holo',printing:{type:'reverse'}};
  const league = {key:'unchanged-league-printing-key',label:'Crosshatch Holo (Pokémon League)',printing:{type:'reverse',foil:'league'}};
  const rounds = {key:'thirtieth',label:'Reverse · Stamp (30th Anniversary)',printing:{type:'reverse',stamp:['30th-anniversary']}};
  const options = [base,reverse,league,rounds];
  const api = runInNewContext(promoEligibility+'\n'+
    ['getSetVariantCategory','getSetVariantDisplayLabel','getSetCollectionDotGroups'].map(extract).join('\n') +
    '\n;({getSetVariantCategory,getSetCollectionDotGroups})',
    {decodeNamedVariantKey:()=>null, isRegularExpansionReverse:()=>false});
  assert.equal(options.map(row=>api.getSetVariantCategory(card,row.key,row.label,options)).join('|'),
    'base|reverse|alternative|alternative');
  const groups = api.getSetCollectionDotGroups(card,options,new Set([league.key]));
  assert.equal(groups.map(group=>[group.kind,group.checked,group.versions.length].join(':')).join('|'),
    'base:false:1|reverse:false:1|alternative:true:2');
  assert.equal(api.getSetVariantCategory(card,league.key,league.label,[league]),'base');
  const labelled = {key:'legacy',label:'Reverse Holo (Pokemon League)',printing:{type:'reverse'}};
  assert.equal(api.getSetVariantCategory(card,labelled.key,labelled.label,[base,labelled]),'alternative');
  const stamped = {key:'another-league',label:'Reverse Holo',printing:{type:'reverse',stamp:['pokemon-league']}};
  assert.equal(api.getSetVariantCategory(card,stamped.key,stamped.label,[base,stamped]),'alternative');
  for(const stamp of ['30th-anniversary','player-rewards-program','set-logo','pre-release','pokemon-center','w-promo']){
    const row={key:'named-'+stamp,label:'Reverse',printing:{type:'reverse',stamp:[stamp]}};
    assert.equal(api.getSetVariantCategory(card,row.key,row.label,[base,row]),'alternative');
  }
  const exBooster={key:'reverseHolo',label:'Stamped Reverse',printing:{type:'reverse',stamp:['set-logo']}};
  assert.equal(api.getSetVariantCategory(card,exBooster.key,exBooster.label,[base,exBooster]),'reverse');
  const exEvidence=runInNewContext(extract('getSetVariantCategory')+';getSetVariantCategory',{isRegularExpansionReverse:()=>true});
  assert.equal(exEvidence(card,'special','Reverse · Stamp (Expansion Card)',[base,{key:'special',printing:{type:'reverse',stamp:['set-logo']}}]),'reverse');
});
