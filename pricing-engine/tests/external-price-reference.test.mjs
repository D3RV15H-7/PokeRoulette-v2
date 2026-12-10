import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
test('variant row eBay links stop autoplay and retain keyboard focus without toggling ownership',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const a=html.indexOf('function renderZoomSetVariants(');
 assert.ok(a>=0);
 let clicks=0,focus=0,stops=0;
 const link={dataset:{ebayVariant:'reverseHolo'},addEventListener(type,fn){assert.equal(type,'click');fn({stopPropagation(){clicks++;}});},
  focus(){focus++;}};
 const container={_variantPreviewCardId:'ex11-63',scrollTop:32,contains:()=>true,style:{},
  classList:{toggle(){}},querySelectorAll:sel=>sel.startsWith('a')?[link]:[]};
 const c=vm.createContext({document:{activeElement:link},requestAnimationFrame:fn=>fn(),fitSetVariantLabels(){},
  getZoomEbayLinksByVariant:()=>new Map([['reverseHolo','<a href="https://www.ebay.co.uk/">eBay</a>']]),
  getSetVariantOptionsMarkup:(_card,_zoom,_options,_readOnly,links)=>links.get('reverseHolo'),
  stopZoomAutoplay(){stops++;}});
 vm.runInContext(html.slice(a,html.indexOf('\n}',a)+2),c);
 c.renderZoomSetVariants(container,{id:'ex11-63'},[{key:'reverseHolo'}]);
 assert.equal(container.innerHTML,'<a href="https://www.ebay.co.uk/">eBay</a>');
 assert.equal(container.scrollTop,32);
 assert.equal(clicks,1); assert.equal(stops,1); assert.equal(focus,1);
 c.renderZoomSetVariants(container,{id:'ex11-64'},[{key:'reverseHolo'}]);
 assert.equal(container.scrollTop,0);
 assert.equal(focus,1,'next card must not reuse the previous row focus');
 assert.doesNotMatch(html,/getZoomExactPriceReference|zoom-price-reference|ditto-pikachu-comic-con-63/i);
});

test('Comic-Con is a distinct non-holo event and inherits only its own older saved tick',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const c=vm.createContext({});
 for(const name of ['normaliseVariantToken','isExcludedCardPrinting','normaliseNamedPrinting','namedVariantKey','decodeNamedVariantKey',
  'getExDeltaSpeciesReverseNumber','getExDeltaEventStamp','isLegacyExDeltaEventPrinting','getLegacyExDeltaEventKey']){
  const a=html.indexOf('function '+name+'(');assert.ok(a>=0);
  vm.runInContext(html.slice(a,html.indexOf('\n}',a)+2),c);
 }
 const ditto={id:'ex11-63',name:'Ditto',number:'63'};
 const key=(type,stamp)=>c.namedVariantKey(c.normaliseNamedPrinting({type,stamp:[stamp]}));
 assert.equal(c.getExDeltaEventStamp(ditto,c.getExDeltaSpeciesReverseNumber(ditto)),'comic-con');
 assert.equal(c.getLegacyExDeltaEventKey(ditto,key('holo','comic-con')),key('normal','comic-con'));
 for(const unrelated of [{id:'ex11-61',number:'61',name:'Ditto'},{id:'neo1-63',number:'63',name:'Ditto'},
  {...ditto,name:'Pikachu'},{...ditto,number:'39'}]){
  assert.equal(c.getLegacyExDeltaEventKey(unrelated,key('holo','comic-con')),'');
 }
 for(const unrelated of [key('holo','set-logo'),key('reverse','set-logo'),key('normal','comic-con'),'standard']){
  assert.equal(c.getLegacyExDeltaEventKey(ditto,unrelated),'');
 }
});
