// Audited XY Black Star Promo bases. English regular-size scans and the exact
// printed number were checked against TCGplayer, excluding Staff. Prerelease
// logos are part of these listed issues, not a generic unstamped Holofoil.
// XY67a is the full-art issue in Alternate Art Promos (not XY67).
// XY176 was checked separately: no supported market quote for the regular issue.
export const XY_PROMO_PRODUCTS = Object.freeze({
 "xyp-XY05":["Xerneas","XY05",1451,90670,"Xerneas - XY05"],
 "xyp-XY06":["Yveltal","XY06",1451,90698,"Yveltal - XY06"],
 "xyp-XY10":["Dragalge","XY10",1451,96371,"Dragalge - XY10 (Prerelease)"],
 "xyp-XY18":["Chesnaught EX","XY18",1451,96380,"Chesnaught EX - XY18"],
 "xyp-XY21":["Bronzong","XY21",1451,96383,"Bronzong - XY21 (Prerelease)"],
 "xyp-XY22":["Darkrai","XY22",1451,96385,"Darkrai - XY22"],
 "xyp-XY30":["Blastoise EX","XY30",1451,96393,"Blastoise EX - XY30"],
 "xyp-XY41":["Kyogre EX","XY41",1451,108591,"Kyogre EX"],
 "xyp-XY44":["M Diancie EX","XY44",1451,96417,"M Diancie EX - XY44"],
 "xyp-XY46":["Altaria","XY46",1451,100503,"Altaria - XY46 (Prerelease)"],
 "xyp-XY51":["Kyogre","XY51",1451,98732,"Kyogre - XY51"],
 "xyp-XY65":["Latios","XY65",1451,102804,"Latios - XY65"],
 "xyp-XY67a":["Jirachi","XY67a",1938,148343,"Jirachi - XY67a"],
 "xyp-XY69":["Rayquaza EX","XY69",1451,108599,"Rayquaza EX (Shiny)"],
 "xyp-XY87":["M Swampert EX","XY87",1451,108617,"M Swampert EX"],
 "xyp-XY94":["Trevenant","XY94",1451,114014,"Trevenant (Prerelease)"],
 "xyp-XY98":["M Aerodactyl EX","XY98",1451,114008,"M Aerodactyl EX"],
 "xyp-XY104":["M Mawile EX","XY104",1451,118860,"M Mawile EX"],
 "xyp-XY119":["Genesect","XY119",1451,125322,"Genesect"],
 "xyp-XY129":["Zygarde","XY129",1451,118868,"Zygarde (Prerelease)"],
 "xyp-XY144":["Yanmega","XY144",1451,129374,"Yanmega (XY Steam Siege Prerelease)"],
 "xyp-XY145":["Volcanion","XY145",1451,129376,"Volcanion (XY Steam Siege Prerelease)"],
 "xyp-XY147":["Hoopa","XY147",1451,129380,"Hoopa (XY Steam Siege Prerelease)"],
 "xyp-XY149":["Xerneas EX","XY149",1451,121952,"Xerneas EX - XY149 (Shiny)"],
 "xyp-XY158":["M Beedrill-EX","XY158",1451,125566,"M Beedrill EX"],
 "xyp-XY164":["Volcanion","XY164",1451,125251,"Volcanion - XY164"],
 "xyp-XY183":["Mewtwo-EX","XY183",1451,125254,"Mewtwo EX - XY183"],
 "xyp-XY185":["Volcanion","XY185",1451,127139,"Volcanion - XY185"],
 "xyp-XY188":["Shaymin","XY188",1451,127136,"Shaymin - XY188"],
 "xyp-XY189":["Victini","XY189",1451,127137,"Victini - XY189"],
 "xyp-XY190":["Manaphy","XY190",1451,127134,"Manaphy - XY190"],
 "xyp-XY195":["Jirachi","XY195",1451,127132,"Jirachi - XY195"],
 "xyp-XY196":["Genesect","XY196",1451,127131,"Genesect - XY196"],
 "xyp-XY197":["Arceus","XY197",1451,127128,"Arceus - XY197"],
 "xyp-XY198":["M Camerupt-EX","XY198",1451,129898,"M Camerupt EX - XY198"],
 "xyp-XY203":["Gym Badge","XY203",1451,127141,"Gym Badge (Brock)"],
 "xyp-XY205":["Gym Badge","XY205",1451,127143,"Gym Badge (Lt. Surge)"],
 "xyp-XY206":["Gym Badge","XY206",1451,127144,"Gym Badge (Erika)"],
 "xyp-XY207":["Gym Badge","XY207",1451,127145,"Gym Badge (Koga)"],
 "xyp-XY208":["Gym Badge","XY208",1451,129720,"Gym Badge (Sabrina)"],
 "xyp-XY210":["Gym Badge","XY210",1451,129719,"Gym Badge (Giovanni)"],
});

const ROOT='https://tcgcsv.com';
const VIA='verified XY promo printing via TCGCSV';
const GROUPS=[1451,1938];
const FRESH_MS=7*86400000;
const fresh=(value,now)=>{
 const t=Date.parse(value), n=Date.parse(now);
 return Number.isFinite(t)&&Number.isFinite(n)&&t<=n+300000&&n-t<=FRESH_MS;
};
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;

export async function fetchXyPromoPrices(fetchImpl=fetch,now=new Date().toISOString()){
 const get=async path=>{
  const r=await fetchImpl(ROOT+path,{signal:AbortSignal.timeout(12000),
   headers:{'User-Agent':'PokeRoulette-daily-price-snapshot/1','Accept':'*/*'}});
  if(!r.ok)throw Error('TCGCSV '+r.status);
  return r;
 };
 let published;
 try{published=(await (await get('/last-updated.txt')).text()).trim();}catch{return {};}
 if(!fresh(published,now))return {};
 const groups=await Promise.allSettled(GROUPS.map(async group=>{
  const prefix='/tcgplayer/3/'+group;
  const [p,m]=await Promise.all([get(prefix+'/products'),get(prefix+'/prices')]);
  const [products,prices]=await Promise.all([p.json(),m.json()]);
  if(!products?.success||!prices?.success||!Array.isArray(products.results)||!Array.isArray(prices.results))
   throw Error('Invalid XY group payload');
  const modified=m.headers.get('last-modified');
  if(modified&&!fresh(modified,now))throw Error('Invalid XY price date');
  const updated=new Date(Math.min(Date.parse(published),modified?Date.parse(modified):Infinity)).toISOString();
  return [group,{updated,products:products.results,prices:prices.results}];
 }));
 return Object.fromEntries(groups.filter(p=>p.status==='fulfilled').map(p=>p.value));
}

export function applyXyPromoPrices(snapshot,previous,feeds,now,modelVersion){
 const quoteIds=new Set(Object.values(XY_PROMO_PRODUCTS).map(row=>row[3]));
 if(quoteIds.size!==Object.keys(XY_PROMO_PRODUCTS).length)throw Error('Duplicated reviewed XY product');
 for(const [id,[name,number,group,productId,title]] of Object.entries(XY_PROMO_PRODUCTS)){
  const card=snapshot.cards[id];
  if(card?.setId!=='xyp'||card.name!==name||card.number!==number)continue;
  // Independently reviewed numbered Cardmarket corrections beat the fallback.
  // Do not trust the root TCGdex marketplace ID: the audit found collisions.
  const oldCm=card.quote;
  if(oldCm?.source==='Cardmarket trend'&&oldCm.currency==='EUR'&&positive(oldCm.amount)&&
    fresh(oldCm.updated,now)&&card.identityStatus==='numbered'&&card.identityEvidence?.cardId===id&&
    card.identityEvidence.productId===oldCm.productId&&card.identityEvidence.url)continue;
  const feed=feeds?.[group];
  const ready=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
  const products=ready?feed.products.filter(p=>p.productId===productId):[];
  const p=products[0],numbers=p?.extendedData?.filter(e=>e.name==='Number')||[];
  const exact=products.length===1&&p.groupId===group&&p.categoryId===3&&p.name===title&&
   !/\bstaff\b/i.test(p.name)&&numbers.length===1&&numbers[0].value===number;
  // A Holofoil market row belongs only to this dedicated product; never use
  // its Normal, Reverse, or another product with the same collector number.
  const prices=exact?feed.prices.filter(q=>q.productId===productId&&q.subTypeName==='Holofoil'):[];
  const amount=prices.length===1?prices[0].marketPrice:null;
  const verified=positive(amount)?{amount,currency:'USD',source:'TCGplayer market',updated:feed.updated,
   priority:1,productId,finishBucket:'holofoil',via:VIA}:null;
  const previousRecord=previous?.cards?.[id];
  const old=previousRecord?.quote;
  const keep=!ready&&previousRecord?.name===name&&previousRecord?.number===number&&previousRecord?.setId==='xyp'&&
   old?.via===VIA&&old.source==='TCGplayer market'&&old.currency==='USD'&&old.productId===productId&&
   old.finishBucket==='holofoil'&&positive(old.amount)&&fresh(old.updated,now);
  const quote=verified||(keep?old:null);
  const reason=quote?null:'verified_printing_quote_unavailable';
  snapshot.cards[id]={...card,baseFinish:'holo',quote,retained:!!keep,noFreshQuote:!!keep,
   checkedAt:keep?previousRecord.checkedAt:now,lastAttemptAt:now,pricingModelVersion:modelVersion,
   rejectCachedQuote:true,identityStatus:quote?'verified_tcgplayer':'unpriced',
   identityEvidence:{cardId:id,productId,groupId:group,url:'https://www.tcgplayer.com/product/'+productId,
    basis:'Reviewed English XY promo artwork, collector number and stamp'},
   noPriceReason:reason,marketMatchReason:reason,
   // These are main-print quotes only: never copy a price onto an alternate.
   printingQuotes:(card.printingQuotes||[]).map(r=>r.quote&&r.quote.productId===productId?{...r,quote:null,reason:'printing_identity_not_verified'}:r)};
 }
}
