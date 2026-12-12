import {numberedSmPromoTrainerKitGroup} from './sm-promo-printing-review.mjs';
import {prizePackReviewedRows} from './prize-pack-reviewed-rows.mjs';
import {trendProblem,usableWeekly} from './weekly-market-policy.mjs';
// Reviewed alternate printings catalogued outside their main marketplace expansions.
// IDs and finish buckets are checked against the live source on every refresh.
// Set/card identity: https://pennysleeve.app/sets/english/30th-celebration
const base = 'https://tcgcsv.com';
export const printings = [
 ['057','Zeraora',1840,729907],
 ['114','Kangaskhan',1840,729920],
 ['117','Eevee',1840,729916],
 ['118','Eevee',1840,729819],
 ['126','Poké Pad',1840,729919],
 ['127','Switch',1840,729918],
 ['128','Ultra Ball',1840,729917],
 ['063','Mewtwo',2374,717729],
 ['116','Eevee',2289,717879]
].map(([number,name,group,productId])=>{
 const reverse=group===1840, stamped=group===2374;
 const printing={type:reverse?'reverse':'holo',foil:group===2289?'cosmos':'',subtype:'',size:'standard',
   stamp:reverse?['30th-anniversary']:stamped?['whats-your-favourite']:[]};
 const suffix=reverse?'(30th Celebration) (Reverse Holo)':stamped?"(What's Your Favorite Stamp)":
   '(30th Celebration) (Cosmos Holo)';
 return {number,name,group,productId,printing,title:name+' - '+number+'/128 '+suffix,
   bucket:reverse?'Reverse Holofoil':'Holofoil'};
});
// Distinct from booster Holo and Reverse; use the canonical me06 set
// (not the historic me6 alias shared with 30th Celebration).
// https://www.pokemon.com/us/news/get-kyogre-groudon-and-giratina-pokemon-tcg-promo-cards-at-participating-retailers
export const deltaReignPrintings = [
 ['021','Magmortar',1840,732417,'Magmortar - 021/103'],
 ['075','Kommo-o',1840,732418,'Kommo-o'],
 ['026','Kyogre',2374,728528],
 ['045','Giratina',2374,728590],
 ['053','Groudon',2374,728534]
].map(([number,name,group,productId,productTitle])=>{
 const stamp=group===2374;
 return {number,name,group,productId,title:productTitle || name+" (What's Your Favorite Stamp)",
  bucket:stamp?'Holofoil':'Normal',printing:{type:stamp?'holo':'normal',foil:'',subtype:'',size:'standard',
   stamp:stamp?['whats-your-favourite']:[]}};
});
// Exact Prize Pack Nine and Pikachu Battle Academy printings. Cardmarket
// product IDs for Gengar and Core Memory are independently bound by the
// CardCorpus marketplace map; the other rows use exact TCGplayer SKUs.
const printing = (type,stamp,foil='')=>({type,foil,subtype:'',size:'standard',stamp:[stamp]});
const prize = 'player-rewards-program';
export const perfectOrderStamps = [
 ['050','Gengar',704418,'Normal','',printing('normal',prize),[894139,6616,'Gengar [Infinite Shadow | Mind Jack]']],
 ['070','Core Memory',704406,'Holofoil',' (Cosmos Holo)',printing('normal',prize),[894204,6616,'Core Memory']],
 ['088','Telepathic Psychic Energy',704460,'Normal','',printing('normal',prize)],
 ['088','Telepathic Psychic Energy',704461,'Holofoil',' (Cosmos Holo)',printing('holo',prize,'cosmos')]
].map(([number,name,productId,bucket,suffix,printing,cm])=>({
 number,name,group:22880,productId,bucket,title:name+' - '+number+'/088'+suffix,printing,cm
}));
export const raichuDeckStamps = [[25,219106],[56,219107]].map(([slot,productId])=>({
 number:'SM65',name:'Alolan Raichu',group:2686,productId,bucket:'Normal',
 title:'Alolan Raichu - SM65 (#'+slot+' Pikachu Stamped)',
 printing:printing('normal','battle-academy-pikachu-'+slot)
}));
// The original Vivid Voltage Holo is separate from Battle Academy P60.
const pikachuDeckStamps = [{
 id:'swsh4-43',number:'043',printed:'043/185',name:'Pikachu V',group:3051,productId:268213,bucket:'Holofoil',
 title:'Pikachu V - 043/185 (#60 Pikachu Stamped)',printing:printing('holo','battle-academy-2022-pikachu-60'),
 cm:[674246,6199,'Pikachu V [Charge | Thunderbolt]']
}];
// Exact English Sun & Moon promo alternatives, listed outside SM Promos.
const smPromoExtraPrintings = [
 ['SM01','Rowlet',2374,140167,'Rowlet - SM01 (General Mills Promo)','Holofoil','holo','sequin',''],
 ['SM02','Litten',2374,140164,'Litten - SM02 (General Mills Promo)','Holofoil','holo','sequin',''],
 ['SM03','Popplio',2374,140166,'Popplio - SM03 (General Mills Promo)','Holofoil','holo','sequin',''],
 ['SM04','Pikachu',2374,140165,'Pikachu - SM04 (General Mills)','Holofoil','holo','sequin',''],
 ['SM06','Rockruff',2374,161465,'Rockruff - SM06 (General Mills Promo)','Holofoil','holo','sequin',''],
 ['SM40','Jangmo-o',2374,161466,'Jangmo-o - SM40 (General Mills Promo)','Holofoil','holo','sequin',''],
 ['SM42','Cosmog',2374,161463,'Cosmog - SM42 (General Mills Promo)','Holofoil','holo','sequin',''],
 ['SM86','Pikachu',2374,161464,'Pikachu - SM86 (General Mills Promo)','Holofoil','holo','sequin',''],
 ['SM86','Pikachu',2374,228812,'Pikachu - SM86 (Build-A-Bear Workshop Exclusive)','Normal','normal','','build-a-bear'],
 ['SM186','Flareon',2686,219066,'Flareon - SM186 (#27 Charizard Stamped)','Normal','normal','','battle-academy-charizard-27'],
 ['SM186','Flareon',2686,219067,'Flareon - SM186 (#44 Charizard Stamped)','Normal','normal','','battle-academy-charizard-44']
].map(([number,name,group,productId,title,bucket,type,foil,stamp])=>({
 number,name,group,productId,title,bucket,
 printing:{type,foil,subtype:'',size:'standard',stamp:stamp?[stamp]:[]}
}));
export function applySmPromoExtraPrices(snapshot,previous,feed,now) {
 const {priced,retained}=applyReviewedVariantPrices(snapshot,previous,feed,now,{
   set:'smp',specs:smPromoExtraPrintings,via:'verified exact Sun & Moon promo alternative via TCGCSV'});
 return {smPromoExtraPrices:priced,smPromoExtraPricesRetained:retained};
}
// English SWSH promo numbers are distinct from similarly named expansion cards.
// Prize Pack Series One CM IDs are exact; the corresponding TCGplayer products
// cover the same physical stamp across series, without borrowing the tin price.
export const swshPromoReviewSpecs = [
 ['111','Galarian Rapidash V',22880,476015,'Galarian Rapidash V - SWSH111',printing('holo',prize),[697102,5204,'Galarian Rapidash V [Libra Horn | Psychic]']],
 ['149','Flareon V',22880,475984,'Flareon V - SWSH149',printing('holo',prize),[697074,5204,'Flareon V [Flaming Breath | Scorching Column]']],
 ['150','Vaporeon V',22880,475992,'Vaporeon V - SWSH150',printing('holo',prize),[697081,5204,'Vaporeon V [Triple Draw | Splash Jump]']],
 ['151','Jolteon V',22880,476009,'Jolteon V - SWSH151',printing('holo',prize),[697097,5204,'Jolteon V [Thunder Spear | Pin Missile]']],
 ['195','Leafeon VSTAR',22880,489306,'Leafeon VSTAR - SWSH195',printing('holo',prize)],
 ['197','Glaceon VSTAR',22880,489300,'Glaceon VSTAR - SWSH197',printing('holo',prize)],
 ['028','Duraludon',2374,624648,'Duraludon - SWSH028 (EB Games Exclusive)',printing('holo','eb-games')],
 ['220','Rowlet',2374,490300,'Rowlet - SWSH220 (Cosmos Holo)',printing('holo',null,'cosmos')],
 ['221','Cyndaquil',2545,489390,'Cyndaquil - SWSH221 (Cosmos Holo)',printing('holo',null,'cosmos')],
 ['222','Oshawott',2545,594750,'Oshawott - SWSH222 (Cosmo Holo)',printing('holo',null,'cosmos')],
 ['029','Rayquaza',2374,619563,'Rayquaza - SWSH029 (Pixel Cosmos Holo)',printing('holo',null,'pixel-cosmos')],
 ['152',"Professor's Research",2545,268709,"Professor's Research [Professor Juniper] - SWSH152",printing('holo',null),[611309,2916,"Professor's Research - Professor Juniper"],'Holofoil',true],
 ['178',"Professor's Research",2545,246275,"Professor's Research [Professor Willow] - SWSH178 (with Pokemon Go Code)",printing('normal',null),[569233,2916,"Professor's Research - Professor Willow"],'Normal',true],
 ['178',"Professor's Research",2545,278705,"Professor's Research [Professor Willow] - SWSH178",printing('holo',null),null,'Holofoil',true]
].map(([suffix,name,group,productId,title,p,cm,bucket='Holofoil',resolveExact=false])=>({
 number:'SWSH'+suffix,name,group,productId,title,bucket,printing:{...p,stamp:p.stamp.filter(Boolean)},cm,resolveExact,
 main:resolveExact&&(suffix==='152'||p.type==='normal')
}));
export function applySwshPromoReviewPrices(snapshot,previous,feed,direct,now){
 const {priced,retained}=applyReviewedVariantPrices(snapshot,previous,feed,now,{
   set:'swshp',specs:swshPromoReviewSpecs,via:'verified exact Sword & Shield promo via TCGCSV',direct});
 return {swshPromoReviewedPrices:priced,swshPromoReviewedPricesRetained:retained};
}

const clean = s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
const fresh = (stamp,now)=>{
 const age=Date.parse(now)-Date.parse(stamp);return age>=-3600000 && age<=7*86400000;
};
const valid = n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const identity = p=>JSON.stringify([p?.type,p?.foil||'',p?.subtype||'',p?.size||'standard',p?.stamp||[]]);
export async function fetchReviewedVariantPrices(fetchImpl=fetch,now=new Date().toISOString()){
 const get=async path=>{
  const res=await fetchImpl(base+path,{signal:AbortSignal.timeout(12000),headers:{Accept:'*/*','User-Agent':'PokeRoulette-daily-price-snapshot/1'}});
  if(!res.ok)throw Error('TCGCSV '+res.status);
  return res;
 };
 const groups=[...new Set([...printings,...deltaReignPrintings,...perfectOrderStamps,...raichuDeckStamps,...pikachuDeckStamps,...swshPromoReviewSpecs].map(p=>p.group).concat(numberedSmPromoTrainerKitGroup))];
 const updated=get('/last-updated.txt').then(r=>r.text()).then(t=>t.trim()).catch(()=>null);
 const results=await Promise.all(groups.map(async group=>{
  try{
   const part='/tcgplayer/3/'+group;
   const [time,productsRes,pricesRes]=await Promise.all([updated,get(part+'/products'),get(part+'/prices')]);
   const modified=pricesRes.headers.get('last-modified');
   const [products,prices]=await Promise.all([productsRes.json(),pricesRes.json()]);
   if(!fresh(time,now)||(modified&&!fresh(modified,now))||!products.success||!prices.success||
     !Array.isArray(products.results)||!Array.isArray(prices.results))return null;
   return [group,{products:products.results,prices:prices.results,
     updated:new Date(Math.min(Date.parse(time),modified?Date.parse(modified):Infinity)).toISOString()}];
  }catch{return null;}
 }));
 const feeds=Object.fromEntries(results.filter(Boolean));
 // This exact TCGplayer listing is absent from the current group export.
 // The product-specific pricepoints route is used only for this known SKU.
 if(!feeds[2374]?.products.some(p=>p.productId===619563)){
  try{
   const r=await fetchImpl('https://mpapi.tcgplayer.com/v2/product/619563/pricepoints',{
    signal:AbortSignal.timeout(7000),headers:{Accept:'application/json'}});
   const rows=r.ok?await r.json():null;
   const foil=Array.isArray(rows)?rows.filter(x=>x.printingType==='Foil'):[];
   if(foil.length===1&&valid(foil[0].marketPrice)){
    feeds.swshRayPixel={amount:foil[0].marketPrice,updated:now};
   }
  }catch{}
 }
 return feeds;
}
// Keep the earlier public helper name for existing callers and test fixtures.
export const fetchThirtiethVariantPrices = fetchReviewedVariantPrices;
function applyReviewedVariantPrices(snapshot,previous,feed,now,{set,denominator,specs,via,direct=null}){
 let priced=0,retained=0;
 for(const spec of specs){
  const {number,name,group,productId,printing,title,bucket}=spec;
  const id=spec.id||set+'-'+number, card=snapshot.cards[id];
  const matchesIdentity=c=>c?.setId===set&&String(c.number).split('/')[0].padStart(3,'0')===number&&clean(c.name)===clean(name)&&
   (spec.resolveExact||(c.identityStatus!=='conflict'&&c.noPriceReason!=='identity_conflict'));
  if(!matchesIdentity(card))continue;
  const rows=card.printingQuotes||[], key=identity(printing);
  const matches=rows.filter(r=>identity(r.printing)===key);
  if(matches.length>1)continue;
  const rowQuote=matches[0]?.quote;
  if(rowQuote && rowQuote.source!=='TCGplayer market' && (!spec.cm || rowQuote.productId!==spec.cm[0]))continue;
  const data=feed?.[group], old=previous?.cards?.[id];
  let quote=null,keep=false;
  if(spec.cm && fresh(direct?.updated,now)){
   const [cmId,expansionId,cmName]=spec.cm, product=direct.catalogue?.get(cmId), guide=direct.guide?.get(cmId);
   if(product?.idProduct===cmId&&product.idExpansion===expansionId&&product.name===cmName&&guide?.idProduct===cmId){
    const problem=trendProblem(guide.trend,guide.avg7,guide.avg30,guide.low);
    const field=!problem?'trend':usableWeekly(guide.avg7,guide.avg30,guide.avg1,guide.low)?'avg7':null;
    if(field)quote={amount:guide[field],currency:'EUR',source:field==='trend'?'Cardmarket trend':'Cardmarket 7-day avg',
      updated:direct.updated,via:'Cardmarket daily extract',productId:cmId,fieldSuffix:'',field};
   }
  }
  if(!quote&&data&&fresh(data.updated,now)){
   const products=data.products.filter(p=>p.productId===productId&&p.groupId===group&&p.categoryId===3&&
    clean(p.name)===clean(title)&&p.extendedData?.filter(v=>v.name==='Number'&&v.value===(spec.printed || (denominator ? number+'/'+denominator : number))).length===1);
   const quotes=data.prices.filter(q=>q.productId===productId&&q.subTypeName===bucket);
   if(products.length===1&&quotes.length===1&&valid(quotes[0].marketPrice))
    quote={amount:quotes[0].marketPrice,currency:'USD',source:'TCGplayer market',updated:data.updated,via,
      productId,finishBucket:bucket};
  }else if(!quote&&matchesIdentity(old)){
   const prior=(old.printingQuotes||[]).filter(r=>identity(r.printing)===key);
   const q=prior.length===1?prior[0].quote:null;
   if(q?.via===via&&q.source==='TCGplayer market'&&q.currency==='USD'&&q.productId===productId&&q.finishBucket===bucket&&
     valid(q.amount)&&fresh(q.updated,now)){quote=q;keep=true;}
  }
  if(!quote&&spec.productId===619563&&set==='swshp'&&number==='SWSH029'&&
    fresh(feed?.swshRayPixel?.updated,now)&&valid(feed.swshRayPixel.amount)){
   quote={amount:feed.swshRayPixel.amount,currency:'USD',source:'TCGplayer market',
    updated:feed.swshRayPixel.updated,via:'verified exact Sword & Shield promo via TCGplayer',
    productId:619563,finishBucket:'Holofoil'};
  }
  if(!quote)continue;
  const row={...matches[0],printing,quote,reason:null,retained:keep};
  snapshot.cards[id]={...card,printingQuotesVersion:Math.max(card.printingQuotesVersion||0,252),
    ...(spec.main?{quote,baseFinish:printing.type,identityStatus:'verified',noPriceReason:null,marketMatchReason:'exact_reviewed_promo',rejectCachedQuote:true}:{}),
    printingQuotes:matches.length?rows.map(r=>r===matches[0]?row:r):[...rows,row]};
  priced++;if(keep)retained++;
 }
 return {priced,retained};
}
export function applyThirtiethVariantPrices(snapshot,previous,feed,now){
 const {priced,retained}=applyReviewedVariantPrices(snapshot,previous,feed,now,{
   set:'30th',denominator:'128',specs:printings,via:'verified 30th Celebration variant via TCGCSV'});
 return {thirtiethVariantPrices:priced,thirtiethVariantPricesRetained:retained};
}
export function applyDeltaReignVariantPrices(snapshot,previous,feed,now){
 const {priced,retained}=applyReviewedVariantPrices(snapshot,previous,feed,now,{
   set:'me06',denominator:'103',specs:deltaReignPrintings,via:'verified Delta Reign variant via TCGCSV'});
 return {deltaReignVariantPrices:priced,deltaReignVariantPricesRetained:retained};
}

export function applyAuditedPrizePackPrices(snapshot,previous,feed,direct,now){
 const totals={auditedPrizePackPrices:0,auditedPrizePackPricesRetained:0};
 const bySet=Map.groupBy ? Map.groupBy(prizePackReviewedRows,r=>r.set)
   : new Map([...new Set(prizePackReviewedRows.map(r=>r.set))].map(set=>[set,prizePackReviewedRows.filter(r=>r.set===set)]));
 for(const [set,specs] of bySet){
   const {priced,retained}=applyReviewedVariantPrices(snapshot,previous,feed,now,{
     set,specs,via:'verified Prize Pack variant via TCGCSV',direct});
   totals.auditedPrizePackPrices+=priced;
   totals.auditedPrizePackPricesRetained+=retained;
 }
 return totals;
}

export function applyPrizePackAndBattleAcademyPrices(snapshot,previous,feed,direct,now){
 const counts=[applyReviewedVariantPrices(snapshot,previous,feed,now,{
   set:'me03',denominator:'088',specs:perfectOrderStamps,via:'verified Prize Pack Nine variant via TCGCSV',direct}),
   applyReviewedVariantPrices(snapshot,previous,feed,now,{
   set:'smp',specs:raichuDeckStamps,via:'verified Battle Academy printing via TCGCSV',direct}),
   applyReviewedVariantPrices(snapshot,previous,feed,now,{
   set:'swsh4',specs:pikachuDeckStamps,via:'verified Battle Academy 2022 printing via TCGCSV',direct})];
 return {reviewedStampVariantPrices:counts.reduce((a,b)=>a+b.priced,0),
    reviewedStampVariantPricesRetained:counts.reduce((a,b)=>a+b.retained,0)};
}
