import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const html=readFileSync('index.html','utf8');
const names=['normaliseVariantToken','isMissingExpansionSymbolPrinting','isMissingSymbolSetVariant',
  'isStoredSetVariantName','getOwnedSetCardVariants','isExcludedCardPrinting','normaliseNamedPrinting','namedVariantKey',
  'decodeNamedVariantKey','shouldKeepNamedPrinting','isExcludedJumboVariantOption','getAvailableSetCardVariants'];
const source=names.map(name=>{
  const i=html.indexOf('function '+name+'(');
  return html.slice(i,html.indexOf('\n}',i)+2);
}).join('\n');
const holo=(subtype='',stamp=[])=>({type:'holo',subtype,foil:'',size:'standard',stamp});
function build(extra={}){
  const memSetCardVariants=new Set();
  const sandbox={
    memSetCardVariants,setVariantOwnershipIndex:null,getCardFingerprint:c=>c.id,
    getNamedCardVariantDefinitions:()=>[],getVerifiedTrickOrTradeCosmosPrinting:()=>false,
    getVerifiedHolidayCalendarPrinting:()=>false,getScarletVioletEnergyVariantNumber:()=>false,
    getVerifiedDeltaReignVariantNumber:()=>false,isMeeAnniversaryEnergyCard:()=>false,
    isThirtyClassicStampedHoloCard:()=>false,getExclusiveExpansionPromoPrinting:()=>null,
    isUnsupportedPlainPrinting:()=>false,sortSetCardVariantDefinitions:(_,x)=>x,
    ...extra
  };
  return {api:runInNewContext(source+'\n;({'+names+'})',sandbox),memSetCardVariants};
}
test('disallow literal missing symbol errors, not other errors or legitimate stamps',()=>{
  const {api}=build();
  for(const p of [holo('missing-expansion-symbol'),holo('no_set_symbol'),{label:'Holo · Missing Expansion Symbol'},
    {errorState:'without-set-symbol'},{variantId:'holo-expansion-symbol-missing'}]){
    assert.equal(api.isMissingExpansionSymbolPrinting(p),true);
  }
  for(const p of [holo(),holo('',['set-logo']),holo('',['1st-edition']),holo('',['d-edition-error']),{name:'Base Set'}]){
    assert.equal(api.isMissingExpansionSymbolPrinting(p),false);
  }
  assert.equal(api.shouldKeepNamedPrinting(holo('missing-expansion-symbol')),false);
});
test('hidden errors cannot reappear through previous ticks; retained keys still decode',()=>{
  const opt={key:'standard',label:'Holo',printing:holo()};
  let supplied=[opt];
  const {api,memSetCardVariants}=build({getNamedCardVariantDefinitions:()=>supplied,playPokemonPrizeFinishLabel:()=>''});
  const card={id:'base2-12',name:'Vaporeon',baseFinish:'holo'};
  const missing=holo('missing-expansion-symbol'),first=holo('',['1st-edition']);
  const old=api.namedVariantKey(missing), firstKey=api.namedVariantKey(first);
  const stored=card.id+'__'+old;
  memSetCardVariants.add(stored);
  memSetCardVariants.add(card.id+'__'+firstKey);
  assert.equal(api.decodeNamedVariantKey(old).subtype,missing.subtype);
  assert.equal(api.isStoredSetVariantName(old),false);
  assert.equal(api.isStoredSetVariantName(firstKey),true);
  assert.deepEqual(Array.from(api.getOwnedSetCardVariants(card)),[firstKey]);
  supplied=[opt,{key:old,label:'Holo · Missing Expansion Symbol',printing:missing},
    {key:firstKey,label:'Stamp (1st Edition)',printing:first}];
  assert.deepEqual(Array.from(api.getAvailableSetCardVariants(card),v=>v.key),['standard',firstKey]);
  assert.ok(memSetCardVariants.has(stored));
});
