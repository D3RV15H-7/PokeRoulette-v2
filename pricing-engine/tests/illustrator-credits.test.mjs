import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('index.html','utf8');
const start=source.indexOf('let publishedIllustratorIndex=null,');
const end=source.indexOf('function closeZoomIllustratorGuide()',start);
assert.ok(start>0&&end>start);
const sandbox={normalizePokemonCardName:value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/-/g,' ').trim()};
vm.createContext(sandbox);vm.runInContext(source.slice(start,end),sandbox);
const row=(name,number,setId,artist,extra={})=>({name,number,setId,artist,...extra});
const data={schemaVersion:1,aliases:{old:'real'},cards:{
 'real-001':row('Pikachu','001','real','A. Artist'),
 'real-002':row('Pikachu','002','real','B Artist'),
 'real-001a':row('Pikachu','001a','real','C Artist'),
 'real-003':row('Mew','003','real','A Artist'),
 'other-001':row('Pikachu','001','other','D Artist'),
 'exu-?':row('Unown','?','exu','E Artist'),
 'exu-!':row('Unown','!','exu','F Artist'),
 'amb-01':row('Mew','01','amb','G Artist'),
 'amb-1':row('Mew','1','amb','H Artist')
}};
const index=sandbox.makePublishedIllustratorIndex(data);
const resolve=card=>sandbox.resolvePublishedCardIllustrator(card,index);
test('exact English artist credit is independent of variants and prices',()=>{
 const card={id:'real-001',setId:'real',number:'1',name:'Pikachu'};
 assert.equal(resolve(card).artist,'A. Artist');
 assert.equal(resolve({...card,priceGBP:null,variants:{reverseHolo:true}}).artist,'A. Artist');
 assert.equal(resolve({...card,name:'Raichu'}),null);
 assert.equal(resolve({...card,setId:'other'}),null);
 assert.equal(resolve({...card,language:'ja'}),null);
 assert.equal(resolve({...card,number:'99'}),null);
});
test('canonical aliases preserve collector number, suffix and punctuation',()=>{
 assert.equal(resolve({id:'old-1',number:'1/100',name:'Pikachu',setId:'old'}).artist,'A. Artist');
 assert.equal(resolve({id:'real-001a',number:'001a',name:'Pikachu'}).artist,'C Artist');
 assert.equal(resolve({id:'exu-?',number:'?',name:'Unown'}).artist,'E Artist');
 assert.equal(resolve({id:'exu-!',number:'!',name:'Unown'}).artist,'F Artist');
 assert.equal(resolve({id:'unknown-1',number:'1',name:'Pikachu'}),null);
});
test('artist browsing groups harmless spelling punctuation but not another credit',()=>{
 assert.equal(index.byArtist.get('aartist').length,2);
 assert.equal(index.byArtist.get('bartist').length,1);
 assert.equal(resolve({id:'other-001',number:'1',name:'Pikachu'}).artist,'D Artist');
 assert.equal(resolve({id:'amb-unmatched',setId:'amb',number:'1',name:'Mew'}),null);
});
test('card number opens an accessible fixed-size illustrator panel, not a navigation link',()=>{
 assert.match(source,/<button type="button" class="tcg-zoom-meta" id="tcgZoomMeta"[^>]*aria-controls="tcgIllustratorGuide"[^>]*onclick="toggleZoomIllustratorGuide/);
 assert.match(source,/id="tcgIllustratorGuide" class="tcg-rarity-guide"/);
 assert.match(source,/data-illustrator-open/);
 assert.match(source,/function openIllustratorResult\(entry\)/);
});

test('a legacy me6 provider alias identifies the same numbered Delta Reign artwork',()=>{
 const idx=sandbox.makePublishedIllustratorIndex({schemaVersion:1,aliases:{},cards:{'me06-001':row('Heracross','001','me06','Satoshi Ito')}});
 assert.equal(sandbox.resolvePublishedCardIllustrator({id:'me6-1',setId:'me6',number:'1',name:'Heracross'},idx).artist,'Satoshi Ito');
 assert.equal(sandbox.illustratorIdentity('me6','1','Heracross',idx),sandbox.illustratorIdentity('me06','001','Heracross',idx));
});

function extractPreviewHelper(name){
 const start=source.indexOf('function '+name+'(');assert.ok(start>=0,name);
 return source.slice(start,source.indexOf('\n}',start)+2);
}
test('artist search recognizes source and destination set names without merging cards',()=>{
 vm.runInContext(extractPreviewHelper('filterIllustratorBrowserRows'),sandbox);
 const entry={row:{name:'Shaymin EX',number:'77a',setName:'Roaring Skies'},set:{name:'Yellow A Alternate'},card:{id:'xy6-77a'}};
 const other={row:{name:'Zoroark GX',number:'77a',setName:'Shining Legends'},set:{name:'Yellow A Alternate'},card:{id:'sm35-77a'}};
 assert.equal(sandbox.filterIllustratorBrowserRows([entry,other],'Roaring Skies')[0],entry);
 assert.equal(sandbox.filterIllustratorBrowserRows([entry,other],'Roaring Skies').length,1);
 assert.equal(sandbox.filterIllustratorBrowserRows([entry,other],'Yellow A').length,2);
 assert.equal(sandbox.filterIllustratorBrowserRows([entry,other],'#77a').length,2);
});
test('full size artist preview prioritises large artwork, with exact small fallback',()=>{
 const c={getCardArtworkSources:()=>({large:['large','shared'],small:['small','shared']}),TCG_CARD_ARTWORK_UNAVAILABLE:'unavailable',isTcgCardBackImage:()=>false};
 vm.createContext(c);vm.runInContext(extractPreviewHelper('setIllustratorTileArtwork'),c);
 const img={isConnected:true,naturalWidth:200,naturalHeight:300}, states=[];
 c.setIllustratorTileArtwork(img,{setId:'base1'},'large',s=>states.push(s));
 assert.equal(img.src,'large');img.onerror();assert.equal(img.src,'shared');img.onerror();assert.equal(img.src,'small');img.onload();assert.deepEqual(states,['loaded']);
 img.onerror();assert.equal(img.src,'unavailable');assert.deepEqual(states,['loaded','unavailable']);
 const thumb={isConnected:true};c.setIllustratorTileArtwork(thumb,{setId:'base1'});
 assert.equal(thumb.src,'small');
});
test('artist result tiles open preview and only the Go to set action navigates',()=>{
 assert.match(source,/tile\.addEventListener\('click',\(\)=>openIllustratorPreview\(entry,tile\)\)/);
 assert.match(source,/id="illustratorPreviewGoToSet" onclick="goToIllustratorPreviewSet\(\)">Go to set/);
 assert.match(source,/id="illustratorPreviewBack" onclick="closeIllustratorPreview\(\)"/);
 assert.match(extractPreviewHelper('goToIllustratorPreviewSet'),/openIllustratorResult\(entry\)/);
 assert.doesNotMatch(extractPreviewHelper('openIllustratorPreview'),/fetchCardsForSet|openTcgSet/);
 assert.match(extractPreviewHelper('closeIllustratorPreview'),/scroller.scrollTop=scroll/);
});
