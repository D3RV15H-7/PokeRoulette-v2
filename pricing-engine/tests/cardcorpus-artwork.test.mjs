import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
const require = createRequire(import.meta.url);
const path = '../assets/variant-artwork/cardcorpus-artwork.js';
const art = require(existsSync(new URL(path,import.meta.url)) ? path : '../'+path);
const target = 'english/jungle';
const id = n => n.toString(16).padStart(32,'0');
const front = (n,of) => ({front:{image:id(n),...(of ? {of:{id:of}} : {})}});
const option = (type='holo',stamp=[],subtype='',foil='') => ({type,stamp,subtype,foil,size:'standard'});
const row = (id,name,printed,extra=[]) => ({id,set:target,language:'en',name,number:{printed,short:printed.split('/')[0]},
  defaultVariant:'unlimited-holo',variants:[
    {id:'unlimited-holo',role:'standard',finish:'holo',edition:'unlimited',picture:front(10)},
    {id:'first-edition-holo',role:'print_run',finish:'holo',edition:'first_edition',editionMark:'first_edition',picture:front(11)},
    ...extra]});
test('resolves the exact standard and First Edition separately', () => {
  const c = row('14','Vaporeon','14/64');
  assert.match(art.exactScan(c,option(),target,true).image,new RegExp(id(10)));
  assert.match(art.exactScan(c,option('holo',['1st-edition']),target,false).image,new RegExp(id(11)));
  assert.equal(art.exactScan(c,option('holo',['1st-edition']),target,true),null);
  assert.equal(art.exactScan(c,option('reverse'),target,false),null);
});
test('refuses borrowed scans, duplicate scans, staff/test variants and unknown stamp types', () => {
  let v = {id:'reverse',role:'parallel',finish:'reverse_holo',picture:front(12,'unlimited-holo')};
  assert.equal(art.exactScan(row('14','Vaporeon','14/64',[v]),option('reverse'),target,false),null);
  v={...v,picture:front(10)};
  assert.equal(art.exactScan(row('14','Vaporeon','14/64',[v]),option(),target,true),null);
  v={...v,picture:front(12)};
  for(const patch of [{role:'test'},{stamp:'staff_prerelease'},{distributions:[{category:'staff'}]},{errorState:'no_set_symbol'},{stamp:'other_event'}]){
    assert.equal(art.exactScan(row('14','Vaporeon','14/64',[{...v,...patch}]),option('reverse'),target,false),null);
  }
  assert.equal(art.exactScan(row('14','Vaporeon','14/64',[v,{...v,id:'other',picture:front(13)}]),option('reverse'),target,false),null);
});
test('matches original set, English, name, card number and denominator; one set request', async () => {
  const c = row('14','Vaporeon','14/64');
  const set = {id:target,language:'en',cards:[c,row('29','Vaporeon','29/64')]};
  let requests=0;
  const resolve=art.createResolver({loadMap:async()=>({base2:target}),fetchSet:async()=>{
    requests++;return set;
  }});
  const card={id:'base2-014',setId:'base2',number:'014/64',name:'Vaporeon'};
  const results=await Promise.all([resolve(card,option(),true),resolve(card,option('holo',['1st-edition']),false)]);
  assert.ok(results.every(Boolean));
  for(const patch of [{name:'Jolteon'},{setId:'base1'},{language:'fr'},{id:'base2-29'},{number:'14/62'}]){
    assert.equal(await resolve({...card,...patch},option(),true),null);
  }
  assert.equal(requests,1);
});
test('rejects equal numbered names and does not collapse lettered printings', () => {
  const c = row('50a','Golduck','50a/147');
  const b = row('50b','Golduck','50b/147');
  const other = row('50a-extra','Golduck','50a/147');
  let idx=art.indexSet({id:target,language:'en',cards:[c,b]},target);
  assert.equal(art.identify(idx,{name:'Golduck'},'50B'),b);
  assert.equal(art.identify(idx,{name:'Golduck'},'50'),null);
  idx=art.indexSet({id:target,language:'en',cards:[c,other]},target);
  assert.equal(art.identify(idx,{name:'Golduck'},'50a'),null);
});
test('preserves Base Set Shadowless and First Edition as different printings', () => {
  const target='english/base-set';
  const c=row('4','Charizard','4/102',[
    {id:'shadowless-holo',role:'print_run',finish:'holo',edition:'shadowless',picture:front(12)}]);
  assert.match(art.exactScan(c,option('holo',[],'shadowless'),target,false).image,new RegExp(id(12)));
  assert.match(art.exactScan(c,option('holo',['1st-edition'],'shadowless'),target,false).image,new RegExp(id(11)));
  assert.equal(art.exactScan(c,option('holo',['1st-edition']),target,false),null);
});
test('retains precise app labels without changing printed ownership keys', () => {
  const print=option('holo',['detective-pikachu']);
  const p=art.uiPrinting({}, {key:'v141:existing',printing:print,label:'Water Web Holo · Stamp (Detective Pikachu)'},()=>null);
  assert.equal(p.foil,'water-web');
  assert.equal(print.foil,'');
  assert.equal(art.uiPrinting({}, {key:'standard',label:'Stamped Holo'},()=>null),null);
});

test('uses English Nidoran and Unown typography without merging different cards', async () => {
  const t='english/delta-reign';
  const c={...row('055','Nidoran ♀','055/103'),set:t};
  const resolve=art.createResolver({loadMap:async()=>({me06:t}),
    fetchSet:async()=>({id:t,language:'en',cards:[c]})});
  const card={id:'me06-055',setId:'me06',number:'055/103',name:'Nidoran♀'};
  assert.ok(await resolve(card,option(),true));
  assert.equal(await resolve({...card,name:'Nidoran♂'},option(),true),null);
  assert.equal(await resolve({...card,number:'055/104'},option(),true),null);
  assert.equal(art.name('Unown [H]'),art.name('Unown H'));
  assert.notEqual(art.name('Unown [H]'),art.name('Unown [I]'));
  assert.equal(art.name('Espeon ★'),art.name('Espeon ☆'));
});

test('allows an audited app title only within the same numbered printing',async()=>{
 const t='english/diamond-pearl';
 const c={...row('121','Infernape LV.X','121/130'),set:t};
 const resolve=art.createResolver({loadMap:async()=>({dp1:t}),
   fetchSet:async()=>({id:t,language:'en',cards:[c]}),
   displayName: card=>card.id==='dp1-121'&&card.name==='Infernape'?'Infernape LV.X':card.name});
 const card={id:'dp1-121',setId:'dp1',number:'121/130',name:'Infernape'};
 assert.ok(await resolve(card,option(),true));
 assert.equal(await resolve({...card,id:'dp1-5',number:'5/130'},option(),true),null);
 assert.equal(await resolve({...card,name:'Torterra'},option(),true),null);
});

test('preserves e-Reader A/B identity and never upgrades an alternate serial-code photo',async()=>{
 const t='english/aquapolis';
 const e=(suffix,n)=>({id:'50'+suffix,set:t,language:'en',name:'Golduck',
  number:{short:'50'+suffix,printed:'50'+suffix+'/147'},defaultVariant:'non-holo',
  variants:[{id:'non-holo',role:'standard',finish:'non_holo',serialCode:'C-12-'+suffix,eReaderStrip:'dot_code',picture:front(n)},
   {id:'reverse-holo',role:'parallel',finish:'reverse_holo',eReaderStrip:'holo_bars',picture:front(n+1)},
   {id:'different-code',role:'serial_code',finish:'non_holo',serialCode:'C-12-Q',serialCodeVariantOf:{id:'non-holo'},
    eReaderStrip:'dot_code',picture:front(n+2)}]});
 const c=e('a',41), b=e('b',48);
 assert.match(art.exactScan(c,option('normal'),t,true).image,new RegExp(id(41)));
 assert.match(art.exactScan(b,option('normal'),t,true).image,new RegExp(id(48)));
 assert.match(art.exactScan(c,option('reverse'),t,false).image,new RegExp(id(42)));
 assert.equal(art.exactScan(c,option('normal'),'english/jungle',true),null);
 assert.equal(art.exactScan({...c,variants:[c.variants[2]]},option('normal'),t,false),null);
 const resolve=art.createResolver({loadMap:async()=>({ecard2:t}),fetchSet:async()=>({id:t,language:'en',cards:[c,b]})});
 assert.equal(await resolve({id:'ecard2-50a',number:'50b/147',name:'Golduck'},option('normal'),true),null);
});

test('allows only exact special foil patterns and refuses a borrowed Reverse on Giratina',()=>{
 const t='english/delta-reign';
 const g={...row('045','Giratina','045/103'),set:t,variants:[
  {id:'holo',role:'standard',finish:'holo',picture:front(61)},
  {id:'reverse-holo',role:'parallel',finish:'reverse_holo',picture:front(61,'holo')},
  {id:'stamp',role:'special',finish:'holo',stamp:'whats_your_favorite_stamp',picture:front(62)}],defaultVariant:'holo'};
 assert.ok(art.exactScan(g,option(),t,true));
 assert.match(art.exactScan(g,option('holo',['whats-your-favourite']),t,false).image,new RegExp(id(62)));
 assert.equal(art.exactScan(g,option('reverse'),t,false),null);
 const pattern={role:'parallel',finish:'energy_symbol',picture:front(23)};
 assert.ok(art.sourceSignature(pattern,'english/ascended-heroes'));
 assert.equal(art.sourceSignature(pattern,'english/black-white'),'');
 assert.notEqual(art.sourceSignature(pattern,'english/ascended-heroes'),
   art.sourceSignature({...pattern,finish:'friend_ball'},'english/ascended-heroes'));
});

test('uses the audited live Delta Reign alias without confusing it with 30th Celebration',async()=>{
 const t='english/delta-reign', c={...row('045','Giratina','045/103'),set:t};
 const resolve=art.createResolver({loadMap:async()=>({me06:t}),fetchSet:async()=>({id:t,language:'en',cards:[c]})});
 const live={id:'me6-45',number:'045',setId:'me6',setName:'Delta Reign',name:'Giratina'};
 const verify=x=>x.name==='Giratina'?45:0;
 const mapped=art.deltaReignArtworkIdentity(live,verify);
 assert.equal(mapped.id,'me06-045');
 assert.equal(mapped.originalSetId,'me06');
 assert.ok(await resolve(mapped,option(),true));
 assert.equal(live.id,'me6-45');
 for(const patch of [{setName:'30th Celebration'},{originalSetId:'30th'},{name:'Rayquaza'},{number:'044'},{id:'me6-44'}]){
  const bad={...live,...patch};assert.equal(art.deltaReignArtworkIdentity(bad,verify),bad);
 }
});

test('looks up Perfect Order Play! artwork in Prize Pack Nine without substituting the base or a similar print', async () => {
  const set = 'english/perfect-order';
  const pack = 'english/play-pokemon-prize-pack-series-nine';
  const c = {...row('012','Decidueye ex','012/088'),set,
    painting:{$kind:'painting',id:'exact-art'},play:{$kind:'play',id:'exact-play'}};
  const reprint = {...c,set:pack, id:'012-decidueye-ex', variants:[
    {id:'holo-play-pokemon-stamp',role:'standard',finish:'holo',stamp:'play_pokemon_stamp',picture:front(20)}
  ]};
  const checked = option('holo',['player-rewards-program']);
  const identity = {id:'me3-12',name:'Decidueye ex',number:'012/088',setId:'me03'};
  const map = {me3:set,me03:set};
  function resolver(cards, requested = []) {
    return art.createResolver({loadMap:async()=>({sets:map,prizePacks:{[set]:{[c.id]:[pack]}}}), fetchSet:async url=>{
      requested.push(url);
      return url.endsWith('/perfect-order.json') ? {id:set,language:'en',cards:[c]} : {id:pack,language:'en',cards};
    }});
  }
  const requests = [];
  const resolve = resolver([reprint],requests);
  assert.match((await resolve(identity,option(),true)).image,new RegExp(id(10)));
  assert.equal(await resolve(identity,checked,true),null);
  assert.equal(await resolve(identity,option('normal',['player-rewards-program']),false),null);
  const got = await resolve(identity,checked,false);
  assert.match(got.image,new RegExp(id(20)));
  assert.ok(got.reference.includes('/'+pack+'/'));
  assert.equal(requests.length,2);
  for (const patch of [{language:'fr'},{number:{printed:'012/098',short:'012'}},
    {painting:{$kind:'painting',id:'different'}},{play:{$kind:'play',id:'different'}},
    {variants:[{...reprint.variants[0],picture:front(21,'borrowed')}]},
    {variants:[{...reprint.variants[0],picture:front(10)}]}]) {
    assert.equal(await resolver([{...reprint,...patch}])(identity,checked,false),null);
  }
  assert.equal(await resolver([reprint,{...reprint,id:'ambiguous'}])(identity,checked,false),null);
});

test('Aurorus legacy rows resolve the two exact retail fronts, never the borrowed Reverse', async () => {
  const set='english/perfect-order';
  const retail=(id, stamp, img, distribution)=>({id,role:'special',finish:'pixel_cosmos_holo',
    ...(stamp ? {stamp} : {}),picture:front(img),distributions:[{id:distribution,category:stamp ? 'retailer_promotion' : 'product_promotion'}]});
  const c={id:'024',set,language:'en',name:'Aurorus',number:{printed:'024/088',short:'024'},defaultVariant:'holo',
    variants:[{id:'holo',role:'standard',finish:'holo',picture:front(1)},
      {id:'reverse',role:'parallel',finish:'reverse_holo',picture:front(1,'holo')},
      retail('pixel-cosmos-holo','',2,'pitch-black-checklane-blister'),
      retail('pixel-cosmos-holo-perfect-order-stamp','perfect_order_stamp',3,'barnes-noble'),
      retail('pixel-cosmos-holo-asia-promo-stamp','asia_promo_stamp',4,'asia')]};
  const card={id:'me03-24',setId:'me03',number:'024/088',name:'Aurorus'};
  const run=(data=c)=>art.createResolver({loadMap:async()=>({me03:set}),fetchSet:async()=>({id:set,language:'en',cards:[data]})});
  const plain=option('holo',[],'','cosmos'),stamped=option('normal',['set-logo']);
  assert.match((await run()(card,plain,false)).image,new RegExp(id(2)));
  assert.match((await run()(card,stamped,false)).image,new RegExp(id(3)));
  assert.match((await run()(card,option(),true)).image,new RegExp(id(1)));
  assert.equal(await run()(card,option('reverse'),false),null);
  assert.equal(await run()(card,stamped,true),null);
  assert.equal(await run()({...card,number:'024/103'},stamped,false),null);
  const wrongDist={...c,variants:c.variants.map((v,i)=>i===3?{...v,distributions:[]}:v)};
  assert.equal(await run(wrongDist)(card,stamped,false),null);
  const borrowed={...c,variants:c.variants.map((v,i)=>i===3?{...v,picture:front(1,'holo')}:v)};
  assert.equal(await run(borrowed)(card,stamped,false),null);
});


test('same rules cover Luxray as well as Aurorus; no substitution for a real Cosmos or shared Reverse', () => {
  const set='english/perfect-order';
  const card={id:'028',set,language:'en',name:'Luxray',number:{printed:'028/088',short:'028'},defaultVariant:'holo',
    variants:[
      {id:'holo',role:'standard',finish:'holo',picture:front(1)},
      {id:'reverse-holo',role:'parallel',finish:'reverse_holo',picture:front(1,'holo')},
      {id:'pixel-cosmos-holo',role:'special',finish:'pixel_cosmos_holo',picture:front(2),
        distributions:[{category:'product_promotion',id:'pitch-black-premium-checklane-blister'}]},
      {id:'pixel-cosmos-holo-perfect-order-stamp',role:'special',finish:'pixel_cosmos_holo',
        stamp:'perfect_order_stamp',picture:front(3),distributions:[{id:'best-buy',category:'retailer_promotion'}]},
      {id:'pixel-cosmos-holo-asia-promo-stamp',role:'special',finish:'pixel_cosmos_holo',
        stamp:'asia_promo_stamp',picture:front(4),distributions:[{category:'event'}]}
    ]};
  const cosmos=option('holo',[],'','cosmos'), pixel=option('holo',[],'','pixel-cosmos');
  assert.match(art.matchScan(card,cosmos,set,false,true).image,new RegExp(id(2)));
  assert.match(art.matchScan(card,option('normal',['set-logo']),set,false,true).image,new RegExp(id(3)));
  assert.equal(art.matchScan(card,option('reverse'),set,false,true),null);
  assert.equal(art.matchScan(card,cosmos,set,false,true,[cosmos,pixel]),null);
  const trueCosmos={id:'cosmos',role:'special',finish:'cosmos_holo',picture:front(1,'holo')};
  assert.equal(art.matchScan({...card,variants:[...card.variants,trueCosmos]},cosmos,set,false,true),null);
  assert.equal(art.matchScan(card,option('normal',['set-logo']),'english/chaos-rising',false,true),null);
});

test('legacy EX stamped reverse aliases are limited to documented booster parallels', () => {
  const reverse={id:'reverse-holo',role:'parallel',finish:'reverse_holo',picture:front(3)};
  const set='english/ex-deoxys', c=row('1','Altaria','1/107',[reverse]);
  const optionStamp=option('normal',['set-logo']);
  assert.match(art.matchScan(c,optionStamp,set,false,true).image,new RegExp(id(3)));
  for(const altered of [null,{...reverse,role:'special'}, {...reverse,picture:front(10,'unlimited-holo')}]) {
    assert.equal(art.matchScan(row('1','Altaria','1/107',altered ? [altered] : []),optionStamp,set,false,true),null);
  }
  assert.equal(art.matchScan(c,optionStamp,'english/ex-ruby-sapphire',false,true),null);
  assert.equal(art.matchScan(c,optionStamp,set,false,true,[option('reverse')]),null);
});

test('cross-pack lookup does not choose between competing images or ignore an unavailable pack', () => {
  const c={...row('12','Test','012/150'),painting:{$kind:'painting',id:'a'},play:{$kind:'play',id:'b'}};
  const indexed = (suffix,n) => {
    const set='english/play-pokemon-prize-pack-series-'+suffix;
    const print={...c,set,variants:[{id:'play',role:'standard',finish:'holo',stamp:'play_pokemon_stamp',picture:front(n)}]};
    return art.indexSet({id:set,language:'en',cards:[print]},set);
  };
  const p=option('holo',['player-rewards-program']);
  assert.equal(art.prizePackScan([indexed('one',3),indexed('two',4)],c,p),null);
  assert.equal(art.prizePackScan([indexed('one',3),null],c,p),null);
  assert.match(art.prizePackScan([indexed('one',3),indexed('two',3)],c,p).image,new RegExp(id(3)));
});

test('matches both 30C alternate scans to their existing rows without changing the key',()=>{
 const set='english/30th-celebration';
 const mewtwo=row('063','Mewtwo','063/128',[
  {id:'cosmos-holo-whats-your-favorite-stamp',role:'special',finish:'cosmos_holo',
   stamp:'whats_your_favorite_stamp',distributions:[{category:'retailer_promotion'}],picture:front(30)}
 ]);
 const eevee=row('116','Eevee','116/128',[
  {id:'cosmos-holo-30th-anniversary-stamp',role:'special',finish:'cosmos_holo',
   stamp:'30th_anniversary_stamp',distributions:[{id:'30th-celebration-two-pack-blister',category:'product_promotion'}],picture:front(31)}
 ]);
 const m=option('holo',['whats-your-favourite']), e=option('holo',[],'','cosmos');
 assert.match(art.matchScan(mewtwo,m,set,false,true).image,new RegExp(id(30)));
 assert.match(art.matchScan(eevee,e,set,false,true).image,new RegExp(id(31)));
 assert.equal(art.matchScan(mewtwo,m,'english/delta-reign',false,true),null);
 assert.equal(art.matchScan({...eevee,number:{printed:'117/128'}},e,set,false,true),null);
 assert.equal(art.matchScan(eevee,e,set,true,true),null);
});

test('Perfect Order Gengar resolves each retailer and Core Memory retains its legacy selection key',()=>{
 const set='english/perfect-order', pack='english/play-pokemon-prize-pack-series-nine';
 const stamp=(id,stamp,n,finish='pixel_cosmos_holo')=>({id,stamp,role:'special',finish,picture:front(n),
  distributions:[{id:id,category:'retailer_promotion'}]});
 const gengar={...row('050','Gengar','050/088',[stamp('gamestop','gamestop_stamp',32),stamp('eb-games','ebgames_stamp',33)]),set};
 assert.match(art.matchScan(gengar,option('holo',['gamestop'],'','cosmos'),set,false,true).image,new RegExp(id(32)));
 assert.match(art.matchScan(gengar,option('holo',['eb-games'],'','cosmos'),set,false,true).image,new RegExp(id(33)));
 assert.equal(art.matchScan({...gengar,name:'Haunter'},option('holo',['gamestop'],'','cosmos'),set,false,true),null);
 const core={...row('070','Core Memory','070/088'),set,painting:{$kind:'painting',id:'A'},play:{$kind:'play',id:'B'}};
 const normal=option('normal',['player-rewards-program']), cosmos=option('holo',['player-rewards-program'],'','cosmos');
 const indexed=extra=>art.indexSet({id:pack,language:'en',cards:[{...core,set:pack,variants:[
   {id:'cosmos',role:'standard',finish:'cosmos_holo',stamp:'play_pokemon_stamp',picture:front(34)},...extra
 ]}]},pack);
 assert.match(art.prizePackScan([indexed([])],core,normal).image,new RegExp(id(34)));
 assert.equal(art.prizePackScan([indexed([])],core,normal,[cosmos]),null);
 assert.equal(art.prizePackScan([indexed([])],{...core,number:{printed:'071/088'}},normal),null);
 assert.match(art.prizePackScan([indexed([{id:'non-holo',role:'parallel',finish:'non_holo',stamp:'play_pokemon_stamp',picture:front(35)}])],core,normal).image,new RegExp(id(35)));
});
