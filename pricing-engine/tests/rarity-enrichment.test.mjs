import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('index.html','utf8');
const start=source.indexOf('let publishedRarityIndex=null;'),end=source.indexOf('function cardRarityDisplay(card) {');
assert.ok(start>0 && end>start);
const sandbox={fetch:async()=>({ok:true,json:async()=>JSON.parse(readFileSync('data/card-rarities-v1.json','utf8'))}),URL,document:{baseURI:'https://pokeroulette.co.uk/'},getRarityScore:()=>10};
vm.createContext(sandbox);vm.runInContext(source.slice(start,end),sandbox);
const record=JSON.parse(readFileSync('data/card-rarities-v1.json','utf8'));
const sample=Object.entries(record.cards).find(([,v])=>v.rarity==='Double rare'&&v.name&&v.number);
assert.ok(sample,'requires real Double Rare from source');
const [id,v]=sample;
test('catalogue has audited card identities',()=>{assert.ok(Object.keys(record.cards).length>=20000);assert.equal(record.schemaVersion,1);});
test('loads published catalogue and exact match',async()=>{await sandbox.loadPublishedCardRarities();const card={id,name:v.name,number:v.number,rarity:'Rare'};assert.equal(sandbox.enrichCardPublishedRarity(card),true);assert.equal(card.rarity,'Double rare');});
test('does not overwrite a different name with the same id',()=>{const card={id,name:'Definitely not the same Pokémon',number:v.number,rarity:'Rare'};assert.equal(sandbox.enrichCardPublishedRarity(card),false);assert.equal(card.rarity,'Rare');});
test('does not overwrite a different printing number',()=>{const card={id,name:v.name,number:'99999',rarity:'Rare'};assert.equal(sandbox.enrichCardPublishedRarity(card),false);});
test('does not invent a rarity for unknown cards',()=>{const card={id:'unknown-001',name:'Unknown',number:'001',rarity:'Unknown'};assert.equal(sandbox.enrichCardPublishedRarity(card),false);assert.equal(card.rarity,'Unknown');});
test('numeric card numbers with leading zeroes match safely',()=>{const candidate=Object.entries(record.cards).find(([,r])=>/^0+\d+$/.test(r.number));assert.ok(candidate);const [k,r]=candidate;const c={id:k,name:r.name,number:String(Number(r.number))};assert.ok(sandbox.enrichCardPublishedRarity(c));});

const metaStart=source.indexOf('const ZOOM_RARITY_GUIDE_ROWS=');
const metaEnd=source.indexOf('function renderZoomCardIdentity(',metaStart);
assert.ok(metaStart>0 && metaEnd>metaStart);
function element(tag){
  return {tag,children:[],attributes:{},listeners:{},style:{setProperty(){}},setAttribute(k,v){this.attributes[k]=v;},removeAttribute(k){delete this.attributes[k];},
    addEventListener(k,fn){this.listeners[k]=fn;},append(...children){this.children.push(...children);},
    replaceChildren(...children){this.children=children;}};
}
Object.assign(sandbox,{
  collectorDisplaySetName:c=>c.setName,
  getCardDisplayNumber:c=>c.number,
  isUnreleasedEnglishPromo:c=>c.unreleased,
});
sandbox.document.createElement=element;
sandbox.document.createElementNS=(_ns,tag)=>element(tag);
sandbox.document.getElementById=()=>null;
vm.runInContext(source.slice(metaStart,metaEnd),sandbox);


function renderRarityCase(card){
  const meta=element('div');
  const action=element('div');
  sandbox.renderZoomCardMeta(meta,card,action);
  assert.equal(meta.children.length,1);
  assert.equal(meta.children[0].className,'tcg-zoom-meta-number');
  return {meta,action};
}
test('all nine guide symbols use a verified catalogue rarity',async()=>{
  await sandbox.loadPublishedCardRarities();
  const cases=[
    ['common','●','Common'],['uncommon','◆','Uncommon'],['rare','★','Rare'],
    ['double rare','★★','Double Rare'],['ultra rare','★★','Ultra Rare'],
    ['illustration rare','★','Illustration Rare (IR)'],
    ['special illustration rare','★★','Special Illustration Rare (SIR)'],
    ['hyper rare','★★★','Hyper Rare'],
    ['mega hyper rare','✧','Mega Hyper Rare'],
  ];
  for(const [key,symbol,name] of cases){
    const [id,row]=Object.entries(record.cards).find(([,r])=>r.rarity.toLowerCase()===key&&/^(sv|me)\d/.test(r.setId));
    const card={id,name:row.name,number:row.number,setName:'Test Set'};
    const {meta,action}=renderRarityCase(card);
    const [number]=meta.children;
    const [button]=action.children;
    assert.equal(number.textContent,`#${row.number}`);
    assert.equal(button.tag,'button');
    const svg=button.children[0].children[0];
    assert.equal(svg.tag,'svg');
    assert.equal(svg.children.length,[...symbol].length);
    if(symbol==='●'){
      const dot=svg.children[0].children[0];
      assert.equal(dot.tag,'circle');
      assert.equal(dot.attributes.cx,dot.attributes.cy);
    }
    assert.equal(button.attributes['aria-label'],name+'; open rarity guide');
    assert.equal(button.attributes['aria-expanded'],'false');
    const list=element('ul'),guide={hidden:true}, extra={},variants=element('div');
    sandbox.document.getElementById=id=>({tcgRarityGuide:guide,tcgRarityGuideList:list,tcgRarityGuideExtra:extra,
      tcgZoomVariants:variants,zoomRarityAction:{querySelector:()=>button}})[id];
    sandbox.stopZoomAutoplay=()=>{};
    button.listeners.click();
    const expected=sandbox.getZoomSetRarityRows(card,sandbox.resolveZoomRarityGuideRow(card));
    assert.deepEqual(list.children.map(r=>r.children[1].textContent),Array.from(expected,r=>r[0]));
    assert.equal(Object.hasOwn(list.attributes,'data-single-column'),expected.length<=5);
    assert.equal(list.children.filter(r=>Object.hasOwn(r.attributes,'data-key-right')).length,expected.length<=5?0:Math.floor(expected.length/2));
    assert.equal(list.children.find(r=>r.attributes['aria-current']==='true').children[1].textContent,name);
    assert.equal(guide.hidden,false);
    assert.ok(Object.hasOwn(variants.attributes,'inert'));
    assert.equal(button.attributes['aria-expanded'],'true');
    button.listeners.click();
    assert.equal(guide.hidden,true);
    assert.ok(!Object.hasOwn(variants.attributes,'inert'));
    assert.equal(button.attributes['aria-expanded'],'false');
    for(const wrong of [{id:'wrong-set-'+row.number},{name:'Other Card'},{number:'999999'},{unreleased:true}]){
      assert.equal(renderRarityCase({...card,rarity:name,...wrong}).action.children.length,0);
    }
  }
});
test('verified print marks distinguish GX, legacy Ultra and Rainbow Rare even with the same star',async()=>{
  await sandbox.loadPublishedCardRarities();
  for(const [id,label] of [['sm12-4','Rare Holo GX'],['sm12-211','Ultra Rare'],['sm12-258','Rainbow Rare'],['swsh1-138','Holo Rare V'],['xy7-87','Ultra Rare'],['sm10-1','Rare Holo GX'],['sm10-234','Secret Rare'],['sm5-13','Rare Holo GX'],['sm5-139','Ultra Rare'],['sm5-157','Rainbow Rare'],['sm5-173','Secret Rare']]){
    const row=record.cards[id];
    assert.ok(row,'requires exact catalogue record '+id);
    assert.equal(row.printedSymbol,'silver-star');
    assert.match(row.printedSymbolReference,/^https:/);
    const sample={id,name:row.name,number:row.number};
    assert.equal(sandbox.resolveZoomRarityGuideRow(sample).join('|'),label+'|★|silver|legacy silver star');
    assert.equal(sandbox.resolveZoomRarityGuideRow({...sample,number:'999999'}),null);
    assert.equal(sandbox.resolveZoomRarityGuideRow({...sample,name:'Different printing'}),null);
  }
  const [id,unverified]=Object.entries(record.cards).find(([,r])=>r.setId==='sm12'&&r.rarity==='Ultra Rare'&&!r.printedSymbol);
  assert.equal(sandbox.resolveZoomRarityGuideRow({id,name:unverified.name,number:unverified.number})[2],'silver');
});
test('English reference refines broad legacy rarity labels; GX uses the legacy representative mark',async()=>{
  await sandbox.loadPublishedCardRarities();
  const cases=[
    ['sm5-90','Ultra Rare','Rare Holo GX'],
    ['sm2-92','Rare','Rare Holo GX'],
    ['sm2-157','Secret Rare','Rainbow Rare'],
  ];
  for(const [id,original,label] of cases){
    const row=record.cards[id];
    assert.equal(row.rarity,original);
    assert.equal(row.classifiedRarity,label);
    assert.match(row.classificationReference,/github\.com\/PokemonTCG\/pokemon-tcg-data\/blob\/[a-f0-9]{40}\//);
    const card={id,name:row.name,number:row.number};
    assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow(card)).slice(0,3),[label,'★','silver']);
    assert.equal(sandbox.resolveZoomRarityGuideRow({...card,number:'999999'}),null);
    assert.equal(sandbox.resolveZoomRarityGuideRow({...card,name:'Different card'}),null);
  }
  const gx=record.cards['sm5-13'];
  assert.equal(gx.classifiedRarity,undefined,'scan-verified labels stay authoritative');
  assert.equal(gx.printedRarity,'Rare Holo GX');
  assert.ok(!Object.values(record.cards).some(r=>/^(sv|me)/i.test(r.setId)&&r.classifiedRarity));
});

test('legacy Ultra Rare never gets the modern two-silver-star symbol',async()=>{
  await sandbox.loadPublishedCardRarities();
  const [id,row]=Object.entries(record.cards).find(([,r])=>r.rarity.toLowerCase()==='ultra rare'&&/^sm\d/.test(r.setId)&&!r.printedSymbol&&!r.classifiedRarity);
  const {action}=renderRarityCase({id,name:row.name,number:row.number,setName:'Legacy Set'});
  assert.equal(action.children[0].children[0].className,'tcg-rarity-guide-symbol silver');
  assert.equal(action.children[0].children[0].children[0].children.length,1);
  assert.equal(action.children[0].attributes['aria-label'],'Ultra Rare; open rarity guide');
});

test('special printed symbols follow the verified set and rarity, not foil or number',async()=>{
  await sandbox.loadPublishedCardRarities();
  const cases=[
    ['sv05-157','ACE SPEC Rare','★','ace-spec'],
    ['sv04.5-092','Shiny Rare','☆','shiny-gold'],
    ['sv04.5-216','Shiny Ultra Rare','☆☆','shiny-gold'],
    ['me02.5-269','Mega Attack Rare','☆☆','mega-attack'],
    ['sv10.5b-172','Black White Rare','★☆','black-white'],
    ['swsh10-046','Radiant Rare','★','silver'],
    ['swsh4-119','Amazing Rare','A','amazing'],
  ];
  for(const [id,label,marks,color] of cases){
    const row=record.cards[id];
    assert.ok(row,'requires exact catalogue record '+id);
    const card={id,name:row.name,number:row.number};
    assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow(card)).slice(0,3),[label,marks,color]);
    assert.equal(sandbox.resolveZoomRarityGuideRow({...card,number:'999999',finish:'Reverse Holo'}),null);
    assert.equal(sandbox.resolveZoomRarityGuideRow({...card,finish:'Reverse Holo'})[1],marks);
  }
  const [id,old]=Object.entries(record.cards).find(([,r])=>r.setId==='sma'&&r.rarity.toLowerCase()==='shiny rare');
  assert.equal(sandbox.resolveZoomRarityGuideRow({id,name:old.name,number:old.number})[2],'ink');
  const [unknownId,unknown]=Object.entries(record.cards).find(([,r])=>r.rarity==='None');
  assert.equal(sandbox.resolveZoomRarityGuideRow({id:unknownId,name:unknown.name,number:unknown.number}),null);
});
test('the key uses the exact printed set, including verified Triumphant Prime and LEGEND marks',async()=>{
  await sandbox.loadPublishedCardRarities();
  const rows=(id,otherSet)=>{
    const row=record.cards[id];
    assert.ok(row,'requires exact catalogue print '+id);
    const card={id,setId:otherSet||row.setId,name:row.name,number:row.number};
    return Array.from(sandbox.getZoomSetRarityRows(card,sandbox.resolveZoomRarityGuideRow(card)),r=>Array.from(r));
  };
  const triumphant=rows('hgss4-1','me06');
  assert.deepEqual(triumphant.map(r=>r[0]),['Common','Uncommon','Rare','Holo Rare','Rare Prime','LEGEND']);
  assert.deepEqual(triumphant.slice(-2).map(r=>r.slice(1,3)),[['★','silver'],['★','gold']]);
  assert.equal(rows('hgss4-91').find(r=>r[0]==='Rare Prime')[2],'silver');
  const delta=rows('me06-141');
  assert.ok(delta.some(r=>r[0]==='Mega Hyper Rare'));
  for (const name of ['Rare Prime','LEGEND','ACE SPEC Rare','Rainbow Rare'])assert.ok(!delta.some(r=>r[0]===name),name);
  const fates=rows('sv04.5-092');
  for (const name of ['Shiny Rare','Shiny Ultra Rare'])assert.ok(fates.some(r=>r[0]===name),name);
  assert.ok(!fates.some(r=>r[0]==='Mega Hyper Rare'));
  const cosmic=rows('sm12-4');
  assert.ok(cosmic.some(r=>r[0]==='Rare Holo GX'));
  assert.ok(cosmic.some(r=>r[0]==='Rainbow Rare'));
  assert.ok(!cosmic.some(r=>r[0]==='Double Rare'));
  assert.equal(cosmic.filter(r=>r[0]==='Ultra Rare').length,1);
});

test('Southern Islands fixed printings do not get a fabricated Common symbol',async()=>{
  await sandbox.loadPublishedCardRarities();
  const rows=Object.entries(record.cards).filter(([,r])=>r.setId==='si1');
  assert.equal(rows.length,18);
  for(const [id,row] of rows){
    assert.equal(sandbox.resolveZoomRarityGuideRow({id,name:row.name,number:row.number}),null);
  }
});
test('exact Delta Reign Energy aliases match only their verified number',async()=>{
  await sandbox.loadPublishedCardRarities();
  for(const [number,name] of [['132','Bubbly W Energy'],['133','Growing G Energy'],['134','Nitro R Energy']]){
    const id='me06-'+number;
    if(!record.cards[id])continue; // The bundled snapshot can predate Delta Reign.
    const row=record.cards[id];
    assert.equal(sandbox.resolvePublishedCardRarity({id,name,number}).rarity,row.rarity);
    assert.equal(sandbox.resolvePublishedCardRarity({id,name,number:'001'}),null);
    assert.equal(sandbox.resolvePublishedCardRarity({id,name:'Different Energy',number}),null);
  }
});

test('Unseen Forces Unown ? resolves the verified Rare star for both ID spellings',async()=>{
  await sandbox.loadPublishedCardRarities();
  const card={id:'exu-%3F',name:'Unown',number:'%3F',setId:'exu'};
  for(const sample of [card,{...card,id:'exu-?',name:'Unown [?]',number:'?/28'}]){
    assert.equal(sandbox.resolvePublishedCardRarity(sample).rarity,'Rare');
    assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow(sample)),['Rare','★','ink','rare']);
  }
  for(const mismatch of [{number:'!'},{setId:'ex10'},{language:'ja'},{name:'Unown O'}]){
    assert.equal(sandbox.resolvePublishedCardRarity({...card,...mismatch}),null);
  }
});

test('the four Detective Pikachu Ultra Rares have one white star without changing regular Rares',async()=>{
  await sandbox.loadPublishedCardRarities();
  for(const n of [5,9,12,17]){
    const id='det1-'+n,row=record.cards[id];
    assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow({id,name:row.name,number:row.number})),[id==='xy10-20'?'Rare Holo EX':id==='sm7.5-11'?'Rare Holo GX':'Ultra Rare','★','silver','legacy silver star']);
  }
  const id='det1-6',row=record.cards[id];
  assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow({id,name:row.name,number:row.number})),['Rare','★','ink','rare']);
});

test('printed XY and Prism stars follow exact artwork even when the rarity label is shared',async()=>{
  await sandbox.loadPublishedCardRarities();
  for(const [id,label,symbol,color] of [
    ['xy12-1','Ultra Rare','silver-star','silver'],
    ['xy12-16','BREAK Rare','silver-star','silver'],
    ['xy10-79','BREAK Rare','silver-star','silver'],
    ['xy12-112','Secret Rare','black-star','ink'],
    ['sm5-136','Prism Star Rare','black-star','ink'],
    ['sm5-77','Prism Star Rare','silver-star','silver'],
    ['sm5-173','Secret Rare','silver-star','silver'],
  ]){
    const row=record.cards[id];
    assert.equal(row.printedSymbol,symbol);
    assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow({id,name:row.name,number:row.number})).slice(0,3),[label,'★',color]);
  }
});

test('era-specific Ultra Rare rules use single silver stars, preserve exact printed exceptions and use the promo emblem',async()=>{
  await sandbox.loadPublishedCardRarities();
  for(const id of ['bw2-97','xy10-20','dc1-6','sm7.5-11','swsh3.5-69','swsh12.5gg-gg35']){
    const row=record.cards[id];if(!row)continue;
    assert.equal(row.rarity,'Ultra Rare',id);
    assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow({id,name:row.name,number:row.number})),[id==='xy10-20'?'Rare Holo EX':id==='sm7.5-11'?'Rare Holo GX':'Ultra Rare','★','silver','legacy silver star']);
    assert.equal(sandbox.resolveZoomRarityGuideRow({id,name:'Wrong card',number:row.number}),null);
  }
  for(const [id,color] of [['hgss1-one','ink'],['hgss2-two','ink'],['hgss3-three','silver'],['cel25-24','silver']]){
    const row=record.cards[id];assert.ok(row,id);
    assert.ok(row.printedSymbol,id);
    assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow({id,name:row.name,number:row.number})).slice(0,3),['Ultra Rare','★',color]);
  }
  assert.deepEqual(Array.from(sandbox.resolveZoomRarityRecord({setId:'sv01',rarity:'Ultra Rare'})).slice(0,3),['Ultra Rare','★★','silver']);
  assert.equal(sandbox.resolveZoomRarityRecord({setId:'swshp',rarity:'Ultra Rare'})[2],'promo');
  assert.deepEqual(Array.from(sandbox.resolveZoomRarityRecord({setId:'sm9',rarity:'Secret Rare'})).slice(0,3),['Secret Rare','★','silver']);
  assert.equal(sandbox.resolveZoomRarityRecord({setId:'sm9',rarity:'None'}),null);
  assert.deepEqual(Array.from(sandbox.resolveZoomRarityRecord({setId:'sm9',rarity:'Ultra Rare',printedSymbol:'black-star',printedRarity:'Ultra Rare'})).slice(0,3),['Ultra Rare','★','ink']);
});

test('legacy Secret and Rainbow Rares use era-appropriate stars without changing the category',async()=>{
  await sandbox.loadPublishedCardRarities();
  for(const [id,label] of [
    ['bw8-136','Secret Rare'],['xy10-125','Secret Rare'],['sm2-169','Secret Rare'],
    ['sm3.5-75','Rainbow Rare'],['sm7.5-71','Rainbow Rare'],['swsh3.5-74','Rainbow Rare'],
    ['swsh10.5-079','Rainbow Rare'],['swsh9-186','Secret Rare'],['sma-sv91','Secret Rare'],
    ['cel25-25','Secret Rare'],['swsh12.5gg-gg67','Secret Rare']
  ]){
    const row=record.cards[id];assert.ok(row,id);
    assert.equal(row.printedSymbol,'silver-star',id);
    assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow({id,name:row.name,number:row.number})).slice(0,3),[label,'★','silver'],id);
  }
  assert.deepEqual(Array.from(sandbox.resolveZoomRarityRecord({setId:'xy12',rarity:'Secret Rare'})).slice(0,3),['Secret Rare','★','ink']);
  assert.deepEqual(Array.from(sandbox.resolveZoomRarityRecord({setId:'swsh7',rarity:'Secret Rare',classifiedRarity:'Rainbow Rare'})).slice(0,3),['Rainbow Rare','★','silver']);
  assert.deepEqual(Array.from(sandbox.resolveZoomRarityRecord({setId:'sv01',rarity:'Hyper Rare'})).slice(0,3),['Hyper Rare','★★★','gold']);
  assert.equal(sandbox.resolveZoomRarityRecord({setId:'swshp',rarity:'Secret Rare'})[2],'promo');
  assert.equal(sandbox.resolveZoomRarityRecord({setId:'sm7',rarity:'None'}),null);
});

test('Sword & Shield rarity classification is tied to the exact print, not the V mechanic',async()=>{
  await sandbox.loadPublishedCardRarities();
  const samples=[
    ['swsh1-34','Holo Rare','ink'],['swsh1-35','Holo Rare','ink'],
    ['swsh1-138','Holo Rare V','silver'],['swsh2-36','Holo Rare VMAX','silver'],
    ['swsh9-123','Holo Rare VSTAR','silver'],['swsh7-95','Holo Rare VMAX','silver'],
    ['swsh12.5-014','Holo Rare VSTAR','silver'],['cel25-7','Holo Rare VMAX','silver'],
    ['swsh12tg-tg12','Ultra Rare','silver'],['swsh12tg-tg20','Ultra Rare','silver'],
    ['swsh10.5-079','Rainbow Rare','silver']
  ];
  for(const [id,label,color] of samples){
    const row=record.cards[id];assert.ok(row,id);
    const card={id,name:row.name,number:row.number};
    assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow(card)).slice(0,3),[label,'★',color],id);
    assert.equal(sandbox.resolveZoomRarityGuideRow({...card,name:'Different printing'}),null);
    const {action}=renderRarityCase(card);
    assert.equal(action.children[0].attributes['aria-label'],label+'; open rarity guide');
    assert.equal(action.children[0].children[0].children[0].children.length,1);
  }
  for(const row of Object.values(record.cards).filter(r=>/^(?:swsh[0-9]|cel25$)/.test(r.setId)&&/^Holo Rare V(?:MAX|STAR)?$/.test(r.rarity))){
    assert.ok(row.printedSymbol,'unresolved title '+row.setId+' '+row.number+' '+row.name);
  }
});

test('ordinary Trainer Gallery and Galarian Gallery cards use exact white-star rarities',async()=>{
  await sandbox.loadPublishedCardRarities();
  const groups=[['swsh9tg',12],['swsh10tg',12],['swsh11tg',11],['swsh12tg',11],['swsh12.5gg',34]];
  for(const [setId,count] of groups){
    const isGG=setId==='swsh12.5gg',label=isGG?'Illustration Rare (IR)':'Trainer Gallery Holo Rare';
    const prefix=isGG?'gg':'tg';
    const rows=[];
    for(let i=1;i<=count;i++){
      const id=setId+'-'+prefix+String(i).padStart(2,'0'),row=record.cards[id];
      assert.ok(row,id);
      const card={id,name:row.name,number:row.number,setName:isGG?'Crown Zenith':'Trainer Gallery'};
      assert.equal(row.printedRarity,label,id);assert.equal(row.printedSymbol,'silver-star',id);
      const rr=sandbox.resolveZoomRarityGuideRow(card);
      assert.deepEqual(Array.from(rr).slice(0,3),[label,'★','silver'],id);
      const guide=Array.from(sandbox.getZoomSetRarityRows(card,rr),r=>r[0]);
      assert.equal(guide.filter(v=>v===label).length,1);
      assert.ok(guide.includes('Ultra Rare'));assert.ok(guide.includes('Secret Rare'));
      rows.push(card);
    }
    const {action}=renderRarityCase(rows[0]);assert.equal(action.children[0].attributes['aria-label'],label+'; open rarity guide');
    assert.equal(action.children[0].children[0].children[0].children.length,1);
  }
  const [id,r]=Object.entries(record.cards).find(([k,v])=>k.startsWith('sv')&&v.rarity.toLowerCase()==='illustration rare'&&sandbox.resolveZoomRarityGuideRow({id:k,name:v.name,number:v.number})?.[2]==='gold');
  assert.equal(sandbox.resolveZoomRarityGuideRow({id,name:r.name,number:r.number})[2],'gold');
});

test('two-column rarity key mirrors its symbols around the divider and fits long labels',()=>{
  // Keep semantic DOM order; only CSS reverses the visual order.
  assert.match(source,/\.tcg-rarity-guide-list:not\(\[data-single-column\]\)::before\{[\s\S]*?inset-inline-start:50%/);
  assert.match(source,/li:not\(\[data-key-right\]\) > \.tcg-rarity-guide-symbol\{grid-column:2;grid-row:1;justify-self:center/);
  assert.match(source,/li\[data-key-right\] > \.tcg-rarity-guide-symbol\{grid-column:1;grid-row:1;justify-self:center/);
  assert.match(source,/const columnGlyphs=glyphCount\(rows\);[\s\S]*?--rarity-key-left-glyphs',columnGlyphs[\s\S]*?--rarity-key-right-glyphs',columnGlyphs/);
  const label=(natural,width)=>({
    clientWidth:width,style:{fontSize:''},
    get scrollWidth(){return Math.max(width,Math.ceil(natural*(parseFloat(this.style.fontSize)||12)/12));}
  });
  const short=label(48,100),long=label(156,100);
  const list={clientWidth:250,hasAttribute:()=>false,querySelectorAll:()=>[short,long]};
  sandbox.getComputedStyle=()=>({fontSize:'12px'});
  sandbox.fitZoomRarityKeyLabels(list);
  assert.equal(short.style.fontSize,'');
  assert.ok(parseFloat(long.style.fontSize)<12);
  assert.ok(long.scrollWidth<=long.clientWidth);
  list.hasAttribute=()=>true;
  sandbox.fitZoomRarityKeyLabels(list);
  assert.equal(long.style.fontSize,'','single-column legends preserve their original font');
  delete sandbox.getComputedStyle;
});

test('promo emblem replaces the neutral mark for promo cards and retains exact rarity proofs',async()=>{
  await sandbox.loadPublishedCardRarities();
  const sets=['basep','np','dpp','hgssp','bwp','xyp','smp','swshp','svp','mep','miscp'];
  for(const setId of sets){
    for(const [id,row] of Object.entries(record.cards).filter(([,r])=>r.setId===setId)){
      const card={id,name:row.name,number:row.number};
      const active=sandbox.resolveZoomRarityGuideRow(card);
      assert.equal(active[2],'promo',id);
      const names=Array.from(sandbox.getZoomSetRarityRows(card,active),r=>r[0]);
      if(active[3]==='reviewed-collection:yellow-a-alternate')assert.deepEqual(names,['Common','Uncommon','Rare','Holo Rare','Rare Holo GX','Ultra Rare','Promo']);
      else assert.deepEqual(names,['Promo']);
    }
  }
  const row=record.cards['smp-sm01'];
  const card={id:'smp-sm01',name:row.name,number:row.number};
  const {action}=renderRarityCase(card);
  const button=action.children[0];
  assert.equal(button.attributes['aria-label'],'Promo; open rarity guide');
  assert.equal(button.children[0].children[0].src,'assets/set-symbols/sm-black-star-promos.png');
  const list=element('ul'),guide={hidden:true},extra={},variants=element('div');
  sandbox.document.getElementById=id=>({tcgRarityGuide:guide,tcgRarityGuideList:list,tcgRarityGuideExtra:extra,
    tcgZoomVariants:variants,zoomRarityAction:{querySelector:()=>button}})[id];
  sandbox.stopZoomAutoplay=()=>{};
  button.listeners.click();
  assert.equal(extra.hidden,true);
  assert.equal(list.children.length,1);
  assert.equal(list.children[0].children[0].children[0].tag,'img');
  assert.equal(list.children[0].children[1].textContent,'Promo');
  button.listeners.click();
  assert.equal(renderRarityCase({...card,unreleased:true}).action.children.length,0);
  assert.equal(sandbox.resolveZoomRarityGuideRow({...card,number:'wrong'}),null);
  assert.equal(sandbox.resolveZoomRarityGuideRow({id:'mep-new',setId:'mep',name:'New Promo',number:'NEW'})[2],'promo');
  assert.equal(sandbox.resolveZoomRarityGuideRow({id:'ordinary-new',setId:'sv01',name:'Energy',number:'NEW'}),null);
  assert.equal(sandbox.resolveZoomRarityRecord({setId:'swshp',rarity:'Rare',printedSymbol:'black-star',printedRarity:'Rare'})[2],'ink');
});

test('30th Celebration resolves all 161 main and RGB cards to eight real rarity symbols',async()=>{
  await sandbox.loadPublishedCardRarities();
  const expected={
    'Common':['Common','●','ink',68],
    'Rare':['Rare','★','ink',18],
    'Double rare':['Double Rare','★★','ink',12],
    'Illustration rare':['Illustration Rare (IR)','★','gold',18],
    'Special illustration rare':['Special Illustration Rare (SIR)','★★','gold',10],
    'Pikachu Rare':['Pikachu Rare','P','pikachu-rare',30],
    'RGB Rare':['RGB Rare','R','rgb-rare',3],
    'Futuristic Rare':['Futuristic Rare','★',null,2],
  };
  const counts={};
  for(const [id,row] of Object.entries(record.cards).filter(([,r])=>r.setId==='30th')){
    const card={id,name:row.name,number:row.number};
    const [label,glyph,colour]=expected[row.rarity];
    counts[row.rarity]=(counts[row.rarity]||0)+1;
    const active=sandbox.resolveZoomRarityGuideRow(card);
    assert.deepEqual(Array.from(active).slice(0,3),[label,glyph,colour||(row.number==='157'?'future-purple':'future-teal')],id);
    const guide=Array.from(sandbox.getZoomSetRarityRows(card,active));
    assert.equal(guide.length,8,id);
    assert.equal(guide.filter(r=>r[2]==='neutral').length,0,id);
    assert.equal(guide.filter(r=>r[0]===label).length,1,id);
    assert.equal(guide.find(r=>r[0]==='Futuristic Rare')[2],'future-pair',id);
    assert.equal(sandbox.resolveZoomRarityGuideRow({...card,name:'Wrong printing'}),null,id);
  }
  assert.deepEqual(counts,Object.fromEntries(Object.entries(expected).map(([k,v])=>[k,v[3]])));
  for(const [id,colour,label] of [['30th-130','gold','Illustration Rare (IR)'],['30th-023','pikachu-rare','Pikachu Rare'],['30th-r','rgb-rare','RGB Rare'],['30th-157','future-purple','Futuristic Rare'],['30th-158','future-teal','Futuristic Rare']]){
    const row=record.cards[id],card={id,name:row.name,number:row.number};
    const {action}=renderRarityCase(card),btn=action.children[0];
    assert.equal(btn.children[0].className,'tcg-rarity-guide-symbol '+colour);
    assert.equal(btn.attributes['aria-label'],label+'; open rarity guide');
    const list=element('ul'),guide={hidden:true},extra={},variants=element('div');
    sandbox.document.getElementById=id=>({tcgRarityGuide:guide,tcgRarityGuideList:list,tcgRarityGuideExtra:extra,
      tcgZoomVariants:variants,zoomRarityAction:{querySelector:()=>btn}})[id];
    sandbox.stopZoomAutoplay=()=>{};
    btn.listeners.click();
    assert.equal(extra.hidden,true);
    assert.equal(list.children.length,8);
    const future=list.children.find(r=>r.children[1].textContent==='Futuristic Rare').children[0];
    assert.equal(future.className,'tcg-rarity-guide-symbol future-pair');
    assert.deepEqual(future.children[0].children.map(group=>group.children[0].attributes.fill),['#a955d0','none','#15b89b']);
    assert.equal(future.children[0].children[1].children[0].attributes.d,'M4 12 L10 2');
    assert.equal(list.children.find(r=>r.attributes['aria-current']==='true').children[1].textContent,label);
    btn.listeners.click();
  }
  // Classic reprints use a collector-defined badge, not an invented printed rarity.
  assert.deepEqual(Array.from(sandbox.resolveZoomRarityRecord({setId:'30th-c',rarity:'None'})),['Classic Collection','CC','classic-collection','classic collection']);
  assert.equal(sandbox.resolveZoomRarityRecord({setId:'bw1',rarity:'Pikachu Rare'})[2],'neutral');
});

test('Every Dex carousel slot carries its own compact collection button and state',()=>{
  assert.match(source,/zoomContainer\?\.toggleAttribute\('data-dex-view', !activeTcgSet\)/);
  const panel = source.slice(source.indexOf('id="zoomViewArea"'),source.indexOf('<div class="tcg-zoom-jump-row">',source.indexOf('id="zoomViewArea"')));
  assert.equal((panel.match(/class="zoom-dex-action-row" hidden/g)||[]).length,5);
  assert.match(source,/#zoomViewArea \.zoom-dex-action-row\{[^}]*bottom:5px;right:5px;/);
  assert.match(source,/#zoomViewArea \.zoom-dex-action-row \.zoom-check-circle\{\s*min-height:24px/);
  assert.match(source,/function renderZoomCarousel\(\) \{[\s\S]*?const card = currentCardsList\[currentZoomIndex \+ offset\];[\s\S]*?syncZoomDexSlotAction\(slot, card\)/);
  assert.match(source,/function syncZoomDexSlotAction\(slot, card\)[\s\S]*?const owned = !row.hidden && isDexPrintingOwned\(card, selected \|\| getDexBaseVariant\(card\)\)/);
  assert.match(source,/row\.toggleAttribute\('inert', !interactive\)/);
  assert.match(source,/if \(slot && Number\(slot.dataset.offset\) !== 0\) return;/);
  assert.match(source,/height - \(landscape \? 12 : 88\)/);
  assert.match(source,/event.target.closest\?\.\('\.zoom-dex-action-row'\)/);
});

test('both Classic Collection subsets use a CC badge and one labelled key for every reprint',async()=>{
 await sandbox.loadPublishedCardRarities();
 const counts={};
 for(const [id,r] of Object.entries(record.cards).filter(([,r])=>['30th-c','cel25cc'].includes(r.setId))){
  counts[r.setId]=(counts[r.setId]||0)+1;
  const card={id,name:r.name,number:r.number};
  const active=sandbox.resolveZoomRarityGuideRow(card);
  assert.deepEqual(Array.from(active),['Classic Collection','CC','classic-collection','classic collection'],id);
  assert.equal(sandbox.getZoomSetRarityRows(card,active).length,1);
  const {action}=renderRarityCase(card),button=action.children[0];
  assert.equal(button.attributes['aria-label'],'Classic Collection; open rarity guide');
  assert.equal(button.children[0].children[0].children[0].textContent,'CC');
  const list=element('ul'),guide={hidden:true},extra={},variants=element('div');
  sandbox.document.getElementById=id=>({tcgRarityGuide:guide,tcgRarityGuideList:list,tcgRarityGuideExtra:extra,
      tcgZoomVariants:variants,zoomRarityAction:{querySelector:()=>button}})[id];
  sandbox.stopZoomAutoplay=()=>{};
  button.listeners.click();
  assert.equal(extra.hidden,true);
  assert.equal(list.children[0].children[1].textContent,'Classic Collection');
  assert.equal(list.children[0].attributes['aria-current'],'true');
  button.listeners.click();
 }
 assert.deepEqual(counts,{'30th-c':30,cel25cc:25});
 assert.equal(sandbox.resolveZoomRarityGuideRow({id:'cel25c-4',name:'Charizard',number:'4'})[1],'CC');
 assert.equal(sandbox.resolveZoomRarityGuideRow({id:'me55c-1',name:'Charizard',number:'1'})[1],'CC');
 assert.equal(sandbox.resolveZoomRarityGuideRow({id:'unknown-4',name:'Charizard',number:'4',setName:'Celebrations'}),null);
 assert.notEqual(sandbox.resolveZoomRarityRecord({setId:'base1',rarity:'Rare'})[1],'CC');
});

test('reviewed Yellow A, Generations and seasonal cards use the exact printing rarity and group key',async()=>{
 await sandbox.loadPublishedCardRarities();
 const proofs=vm.runInContext('ZOOM_REVIEWED_COLLECTION_RARITIES',sandbox);
 const counts={};
 for(const [id,p] of Object.entries(proofs)){
   counts[p[5]]=(counts[p[5]]||0)+1;
   const card={id,name:p[0],number:p[1],printedNumber:p[9]};
   const row=sandbox.resolveZoomRarityGuideRow(card);
   assert.deepEqual(Array.from(row).slice(0,3),Array.from(p).slice(2,5),id);
   assert.equal(sandbox.resolveZoomRarityGuideRow({...card,name:'Wrong printing'}),null,id);
   assert.equal(sandbox.resolveZoomRarityGuideRow({...card,number:'9999'}),null,id);
   const guide=sandbox.getZoomSetRarityRows(card,row);
   assert.equal(guide.filter(r=>r[0]===p[2]&&(r[2]==='combined'?r[4].some(x=>x[1]===p[3]&&x[2]===p[4]):r[1]===p[3]&&r[2]===p[4])).length,1,id);
   const labels=new Set(Object.values(proofs).filter(v=>v[5]===p[5]).map(v=>v[2]));
   assert.equal(guide.length,labels.size,id);
   assert.ok(guide.every(r=>r[2]!=='neutral'),id);
 }
 assert.deepEqual(counts,{g1:115,hc22:8,hc23:8,hc24:8,hc25:8,'yellow-a-alternate':79,tot22:30,tot23:30,tot24:30});
 for(const [id,name,number,label,colour] of [
  ['g1-73a','Team Flare Grunt','73a','Ultra Rare','silver'],
  ['xy4-65a','Aegislash EX','65a','Ultra Rare','silver'],
  ['sm35-68a','Ultra Ball','68a','Uncommon','ink'],
  ['sm5-153a','Lusamine','153a','Uncommon','ink'],
  ['sm3.5-68a','Ultra Ball','68a','Uncommon','ink']]){
   const row=sandbox.resolveZoomRarityGuideRow({id,name,number});
   assert.equal(row[0],label);assert.equal(row[2],colour);
 }
});

test('Generations distinguishes outline black stars from white EX stars and retains exact Radiant Collection glyphs',()=>{
 for(const [number,name,label,glyph,colour] of [
   ['29','Zapdos','Holo Rare','★','ink'],
   ['25','Articuno','Holo Rare','★','ink'],
   ['28','Jolteon EX','Rare Holo EX','★','silver'],
   ['24','Vaporeon EX','Rare Holo EX','★','silver'],
   ['RC16','Yveltal','Uncommon','◆','silver'],
   ['RC29','Pikachu','Ultra Rare','★','silver'],
 ]){
   const card={id:'g1-'+number,name,number};
   const row=sandbox.resolveZoomRarityGuideRow(card);
   assert.deepEqual(Array.from(row).slice(0,3),[label,glyph,colour]);
   assert.equal(sandbox.resolveZoomRarityGuideRow({...card,printedNumber:number+'/99'}),null);
   const guide=sandbox.getZoomSetRarityRows(card,row);
   assert.ok(guide.some(r=>r[0]==='Holo Rare'&&r[2]==='ink'));
   assert.ok(guide.some(r=>r[0]==='Rare Holo EX'&&r[2]==='silver'));
 }
});

test('rarity key places ordinary EX, GX and V Holo Rare categories before Ultra Rare',()=>{
 const order=vm.runInContext('ZOOM_RARITY_ORDER',sandbox);
 for(const label of ['rare holo ex','rare holo gx','holo rare v','holo rare vmax','holo rare vstar','rare holo v','rare holo vmax','rare holo vstar']){
   assert.ok(order.indexOf(label)>=0 && order.indexOf(label)<order.indexOf('ultra rare'));
 }
 for(const card of [{id:'g1-rc32',name:'Sylveon EX',number:'RC32'},{id:'g1-11',name:'Charizard EX',number:'11'}]){
   const active=sandbox.resolveZoomRarityGuideRow(card);
   const labels=Array.from(sandbox.getZoomSetRarityRows(card,active),r=>r[0]);
   assert.deepEqual(labels,['Common','Uncommon','Rare','Holo Rare','Rare Holo EX','Ultra Rare']);
 }
 assert.ok(order.indexOf('double rare')<order.indexOf('ultra rare'));
 assert.ok(order.indexOf('ultra rare')<order.indexOf('illustration rare (ir)'));
});

test('cross-era rarity refinements use precise English identities and preserve the known scan exceptions',async()=>{
 await sandbox.loadPublishedCardRarities();
 for(const [id,label,mark,colour] of [
  ['base1-4','Holo Rare','★','ink'],['ex12-83','Rare Holo ex','★','silver'],
  ['xy1-1','Rare Holo EX','★','silver'],['bw4-5','Rare Holo EX','★','silver'],
  ['ex12-90','Gold Star Rare','★','gold'],['neo4-107','Shining Rare','★★★','ink'],
  ['dp1-121','Rare Holo Lv.X','★','silver'],['dp7-sh1','Rare','★','ink'],
  ['hgss1-105','Rare Prime','★','silver'],['hgss1-111','LEGEND','★','gold'],
  ['sma-sv1','Shiny Rare','★','ink'],['sma-sv47','Shiny Rare GX','★','silver'],
  ['sma-sv81','Ultra Rare','★','silver'],['swsh4.5sv-sv001','Shiny Rare','★','silver'],
  ['swsh4.5sv-sv107','Shiny Rare VMAX','★','silver'],['swsh12tg-tg24','Ultra Rare','★','silver'],
  ['sm7.5-7','Prism Star Rare','★','ink'],['sm7.5-61','Prism Star Rare','★','ink'],
  ['dp4-58','Uncommon','◆','ink'],['dp4-59','Uncommon','◆','ink'],
  ['pl4-89','Uncommon','◆','ink'],['dp4-40','Uncommon','◆','ink'],
  ['sm2-124','Uncommon','◆','ink'],['sm2-130','Uncommon','◆','ink'],['sm3-116','Uncommon','◆','ink'],
 ]){
   const row=record.cards[id]; assert.ok(row,id);
   const card={id,name:row.name,number:row.number};
   assert.deepEqual(Array.from(sandbox.resolveZoomRarityGuideRow(card)).slice(0,3),[label,mark,colour],id);
   assert.equal(sandbox.resolveZoomRarityGuideRow({...card,name:'Different card'}),null,id);
 }
 assert.equal(sandbox.resolveZoomRarityGuideRow({id:'ex15-56',name:'Nidoran♀ δ',number:'56'})[0],'Common');
});
test('every published rarity key uses a stable ascending category order',async()=>{
 await sandbox.loadPublishedCardRarities();
 const samples=new Map();
 for(const [id,row] of Object.entries(record.cards)){
   if(!samples.has(row.setId))samples.set(row.setId,{id,name:row.name,number:row.number});
 }
 assert.ok(samples.size>=200);
 for(const [setId,card] of samples){
   const row=sandbox.resolveZoomRarityGuideRow(card);
   const rows=sandbox.getZoomSetRarityRows(card,row);
   const order=Array.from(rows,sandbox.zoomRarityOrder);
   assert.deepEqual(order,[...order].sort((a,b)=>a-b),setId);
 }
});


test('same rarity label uses one slash-separated row and keeps the exact card trigger',()=>{
 const cards=[
   {id:'g1-rc16',name:'Yveltal',number:'RC16',color:'silver'},
   {id:'g1-rc15',name:'Meowstic',number:'RC15',color:'ink'},
   {id:'sm5-77',name:record.cards['sm5-77'].name,number:'77',color:'silver'}
 ];
 for(const card of cards){
   const active=sandbox.resolveZoomRarityGuideRow(card);
   assert.equal(active[2],card.color);
   const {action}=renderRarityCase(card),btn=action.children[0];
   assert.equal(btn.children[0].className,'tcg-rarity-guide-symbol '+card.color);
   const list=element('ul'),guide={hidden:true},extra={},variants=element('div');
   sandbox.document.getElementById=id=>({tcgRarityGuide:guide,tcgRarityGuideList:list,tcgRarityGuideExtra:extra,
     tcgZoomVariants:variants,zoomRarityAction:{querySelector:()=>btn}})[id];
   sandbox.stopZoomAutoplay=()=>{};
   btn.listeners.click();
   assert.equal(extra.hidden,true);
   const matches=list.children.filter(r=>r.children[1].textContent===active[0]);
   assert.equal(matches.length,1);
   assert.equal(matches[0].attributes['aria-current'],'true');
   const combined=matches[0].children[0];
   assert.equal(combined.className,'tcg-rarity-guide-symbol combined');
   assert.deepEqual(combined.children.map(c=>c.className),['tcg-rarity-guide-symbol ink','tcg-rarity-key-slash','tcg-rarity-guide-symbol silver']);
   assert.equal(combined.children[1].textContent,'/');
   btn.listeners.click();
 }
});
test('all rarity keys have unique case-insensitive labels',async()=>{
 await sandbox.loadPublishedCardRarities();
 const samples=new Map();
 for(const [id,row] of Object.entries(record.cards)){
   if(!samples.has(row.setId))samples.set(row.setId,{id,name:row.name,number:row.number});
 }
 for(const card of samples.values()){
   const rows=sandbox.getZoomSetRarityRows(card,sandbox.resolveZoomRarityGuideRow(card));
   const labels=Array.from(rows,r=>r[0].toLowerCase());
   assert.equal(labels.length,new Set(labels).size,card.id);
 }
});

test('the viewer puts set mark, number and rarity on the metadata row; the set tooltip navigates',()=>{
 const row=source.slice(source.indexOf('<div class="tcg-zoom-set-link-row">'),source.indexOf('<div class="flat-card-container tcg-carousel-card"'));
 assert.match(row,/<button type="button" class="tcg-zoom-set-symbol" id="zoomSetSymbol"[^>]*onclick="toggleZoomSetDetails\(event\)"[^>]*>/);
 assert.ok(row.indexOf('id="zoomSetSymbol"')<row.indexOf('id="tcgZoomMeta"'));
 assert.ok(row.indexOf('id="tcgZoomMeta"')<row.indexOf('id="zoomRarityAction"'));
 assert.doesNotMatch(row,/openZoomCardSet/);
 assert.match(source,/<div class="zoom-centre-controls">\s*<button[^>]+id="zoomOpenSetBtn"[^>]+onclick="toggleZoomSetTooltip\(event\)"/);
 assert.match(source,/<div class="zoom-set-tooltip" id="zoomSetTooltip" hidden>\s*<button[^>]+id="zoomGoToSetBtn"[^>]+onclick="openZoomCardSet\(event\)"[^>]*>Go to set<\/button>/);
});

test('set name toggles only the tooltip; the tooltip opens only for the current card',()=>{
 const start=source.indexOf('const zoomSetNavigation ='),end=source.indexOf("document.addEventListener('pointerdown',event=>{",start);
 const button=element('button'),tooltip={hidden:true},modal={style:{display:'flex'}};
 let stopped=0;
 const c=vm.createContext({document:{getElementById:id=>({zoomSetTooltip:tooltip,zoomOpenSetBtn:button,tcgZoomModal:modal})[id]},currentCardsList:[{id:'me05-002'}],currentZoomIndex:0,stopZoomAutoplay:()=>stopped++});
 vm.runInContext(source.slice(start,end),c);
 c.toggleZoomSetTooltip({stopPropagation(){}});
 assert.equal(tooltip.hidden,false);assert.equal(button.attributes['aria-expanded'],'true');assert.equal(stopped,1);
 c.toggleZoomSetTooltip({stopPropagation(){}});
 assert.equal(tooltip.hidden,true);assert.equal(button.attributes['aria-expanded'],'false');
 modal.style.display='none';c.toggleZoomSetTooltip();assert.equal(tooltip.hidden,true);
 assert.match(source,/if \(!card \|\| zoomSetTooltipCard !== card.id \|\| document.getElementById\('tcgZoomModal'\)/);
});
