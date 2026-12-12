import {applyThirtiethVariantPrices,applyDeltaReignVariantPrices,applyPrizePackAndBattleAcademyPrices,applyAuditedPrizePackPrices,applySmPromoExtraPrices,applySwshPromoReviewPrices,fetchReviewedVariantPrices} from './thirtieth-variant-prices.mjs';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {selectQuote,baseFinish,clean,normalNumber} from './price-model.mjs';
import {CARDMARKET_URLS,indexCardmarket,directCardmarketQuote,directCardmarketListing,preferDirectQuote,hydrateCardmarketIdentity,verifiedPrintingName} from './cardmarket-source.mjs';
import {auditIdentities,identityPolicy,correctedCard} from './identity-policy.mjs';
import {printingPrices} from './printing-prices.mjs';
import {resolveIdentities} from './resolve-identities.mjs';
import {normalizeMarketplaceName} from './marketplace-identity.mjs';
import {writeCoverageReport} from './coverage-report.mjs';
import {sourceBasePolicy} from './source-base-links.mjs';
import {applyVerifiedProviderFallback,verifiedProviderQuote} from './verified-provider-fallback.mjs';
import {applyWeeklyMarketPolicy,weeklyMarketEvidence} from './weekly-market-policy.mjs';
import {applyDevelopmentFallback} from './development-fallback.mjs';
import {addTrickOrTradePrices,addTrickOrTradeCosmosPrices,fetchTrickOrTradeCosmos} from './trick-or-trade-prices.mjs';
import {addHolidayCalendarPrices,fetchHolidayCalendarFallback} from './holiday-calendar-prices.mjs';
import {applyXyPromoPrices,fetchXyPromoPrices} from './xy-promo-prices.mjs';
import {applyRisingRivalsPrices,fetchRisingRivalsPrices,applyRisingRivalsCrackedIce,fetchRisingRivalsValueBoxPrices} from './rising-rivals-prices.mjs';
import {applySkyridgePrices,fetchSkyridgePrices} from './skyridge-prices.mjs';
import {applyBwPromoPrices,fetchBwPromoPrices} from './bw-promo-prices.mjs';
import {applyAquapolisPrices,fetchAquapolisPrices} from './aquapolis-prices.mjs';
import {applyExDeltaSpeciesPrices,fetchExDeltaSpeciesPrices} from './ex-delta-species-prices.mjs';
import {applyExDeltaEventPrices,fetchExDeltaEventPrices} from './ex-delta-event-prices.mjs';
import {applyNeoDiscoveryFirstEdition} from './neo-discovery-first-edition.mjs';
import {applySmPromoPrintingReview,numberedSmPromoTrainerKitGroup} from './sm-promo-printing-review.mjs';
import {applySunMoonReviewPrices,fetchSunMoonReviewPrices} from './sun-moon-review-prices.mjs';
export const PRICING_MODEL_VERSION=324;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const day=timestamp=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London'}).format(new Date(timestamp));
export async function readJson(path,fallback=null){try{return JSON.parse(await readFile(path,'utf8'));}catch{return fallback;}}
export async function atomicJson(path,data){await mkdir(dirname(path),{recursive:true});const temp=path+'.tmp';await writeFile(temp,JSON.stringify(data));await rename(temp,path);}
export function validSnapshot(s){return s?.schemaVersion===1&&s.cards&&typeof s.cards==='object'&&!Array.isArray(s.cards)&&s.sets&&typeof s.sets==='object';}
export function hasUsablePrices(s){return validSnapshot(s)&&Object.keys(s.cards).length>0&&Object.values(s.cards).some(card=>!!card?.quote);}
export function selectBootstrapSnapshot(previous,bootstrap){
 if(!hasUsablePrices(bootstrap)||Number(bootstrap.pricingModelVersion)<323)return previous;
 if(!hasUsablePrices(previous)||Number(previous.pricingModelVersion||0)<Number(bootstrap.pricingModelVersion))return bootstrap;
 return previous;
}
export function isTransientProviderError(error){return [408,425,429,500,502,503,504].includes(Number(error?.status))||['AbortError','TimeoutError','TypeError'].includes(error?.name)||/fetch failed|ECONNRESET|ETIMEDOUT|EAI_AGAIN/i.test(String(error?.message||''));}
export function retainedSnapshot(previous,now,error){
 if(!hasUsablePrices(previous))throw new Error('Provider unavailable and no verified previous price snapshot exists; refusing to publish empty or unverified prices.');
 const preserved={...previous,generatedAt:now,status:'stale-provider',lastSuccessfulPriceSnapshotAt:previous.status==='stale-provider'?(previous.lastSuccessfulPriceSnapshotAt||previous.generatedAt):previous.generatedAt,providerError:{message:String(error.message||error).slice(0,300),httpStatus:error.status||null,attempts:error.attempts||1,at:now},summary:{...(previous.summary||{}),priceRefreshSkipped:true}};
 delete preserved.diagnostics;
 return preserved;
}
export async function fetchJson(url,{fetchImpl=fetch,retries=2,timeoutMs=15000}={}){
 let last;
 for(let attempt=0;attempt<=retries;attempt++){
  try{
   const response=await fetchImpl(url,{signal:AbortSignal.timeout(timeoutMs),headers:{Accept:'application/json','User-Agent':'PokeRoulette-daily-price-snapshot/1'}});
   if(!response.ok){const error=new Error('HTTP '+response.status);error.status=response.status;error.retryAfter=Math.min(60,Number(response.headers.get('retry-after'))||0);throw error;}
   return await response.json();
  }catch(error){last=error;error.attempts=attempt+1;if(attempt===retries||!isTransientProviderError(error))throw error;await sleep(Math.min(30000,Math.max((error.retryAfter||0)*1000,Math.min(12000,1000*2**attempt))));}
 }
 throw last;
}
function setMetadata(sets,manifest){
 const result={};
 for(const set of sets){
  const aliases=Object.entries(manifest.setAliases||{}).filter(([,canonical])=>canonical===set.id).map(([id])=>id);
  const bundled=(manifest.sets||[]).filter(s=>s.id===set.id||aliases.includes(s.id)||clean(s.name)===clean(set.name));
  result[set.id]={name:set.name,aliases:[...new Set([set.id,...aliases,...bundled.map(s=>s.id)])],names:[...new Set([set.name,...bundled.map(s=>s.name)])]};
 }
 return result;
}
export function priceRecord(card,previous,now,directData=null){
 if(!directData?.updated&&previous?.pricingModelVersion>=253&&previous.quote)return {...previous,lastAttemptAt:now,retained:true,noFreshQuote:true};
 const originalCard=card;
 let policy=identityPolicy(card,directData)||(!directData&&previous?.rejectCachedQuote?{kind:'conflict'}:null);
 card=['corrected','numbered','verified_base','finish_pair'].includes(policy?.kind)?correctedCard(card,policy,directData):hydrateCardmarketIdentity(card,directData);
 if(card._identityMapRejected&&!policy){
  policy=sourceBasePolicy(originalCard,directData)||{kind:'conflict'};
  if(policy.kind==='verified_base')card=correctedCard(originalCard,policy,directData);
 }
 const finish=baseFinish(card);
 const marketListing=policy?.kind==='conflict'?null:directCardmarketListing(card,directData,finish);
 const quote=policy?.kind==='conflict'?null:preferDirectQuote(selectQuote(card,finish),directCardmarketQuote(card,directData,finish,marketListing));
 const anyPricing=card.pricing?.cardmarket||card.pricing?.tcgplayer||(card.variants_detailed||card.variantsDetailed||[]).some(v=>v.pricing?.cardmarket||v.pricing?.tcgplayer);
 const noPriceReason=directData||anyPricing?'source_has_no_supported_market_quote':'source_pricing_empty';
 const marketMatchReason=card._identityMapRejected?'identity_not_verified':card._identitySourceApplied?'market_quote_missing':directData&&!anyPricing?'no_verified_marketplace_link':noPriceReason;
 let record={name:card.name,setId:card.set.id,number:String(card.localId||card.number||String(card.id).split('-').pop()),baseFinish:finish,quote,
  checkedAt:now,lastAttemptAt:now,retained:false,identitySourceApplied:!!card._identitySourceApplied,identityMapVersion:directData?.identities?.sourceSha256||null,cardmarketExtractChecked:directData?.updated||null,pricingModelVersion:PRICING_MODEL_VERSION};
 record.printingQuotes=printingPrices(card,originalCard,directData,policy?.kind==='conflict');
 record.printingQuotesVersion=252;record.rejectCachedQuote=true;
 const rootProduct=directData?.identities?.cards?.[card.id]?.thirdParty?.cardmarket;
 if(record.quote?.via==='Cardmarket daily extract'&&Number(rootProduct)===Number(record.quote.productId)&&record.baseFinish){
  const simple=record.printingQuotes.find(r=>r.printing.type===record.baseFinish&&!r.printing.foil&&!r.printing.subtype&&!r.printing.stamp.length);
  if(simple){simple.quote=record.quote;simple.reason=null;}
  else if(!record.printingQuotes.length)record.printingQuotes.push({printing:{type:record.baseFinish,foil:'',subtype:'',size:'standard',stamp:[]},quote:record.quote,reason:null});
 }
 if(policy){record.identityPolicyVersion=251;record.identityStatus=policy.kind;record.rejectCachedQuote=true;if(policy.kind==='conflict'){record.noPriceReason='identity_conflict';record.marketMatchReason='identity_conflict';}}
 if(['numbered','verified_base'].includes(policy?.kind))record.identityEvidence={url:policy.evidenceUrl,cardId:policy.evidenceCardId||card.id,productId:policy.productId,basis:policy.basis};
 const naming=verifiedPrintingName(card,directData?.catalogue.get(quote?.productId));
 if(naming){record.nameAliases=[naming.productName];record.printedNumber=naming.printedNumber;}
 if(card._independentName&&card._independentName!==card.name)record.nameAliases=[...new Set([...(record.nameAliases||[]),card._independentName])];
 if(['numbered','verified_base'].includes(policy?.kind)&&policy.independentName&&policy.independentName!==card.name)record.nameAliases=[...new Set([...(record.nameAliases||[]),policy.independentName])];
 // A missing field is not proof a previously priced printing has no value.
 // Preserve its real quote and source date, but report the retention explicitly.
 if(!quote&&!record.noPriceReason){record.noPriceReason=noPriceReason;record.marketMatchReason=marketMatchReason;}
 const sameVerifiedProduct=['numbered','corrected','verified_base'].includes(policy?.kind)&&Number(previous?.quote?.productId)===Number(policy.productId);
 if(!quote&&previous?.quote&&['Cardmarket trend','Cardmarket 7-day avg','TCGplayer market'].includes(previous.quote.source)&&(!policy||sameVerifiedProduct)){record.quote=previous.quote;record.checkedAt=previous.checkedAt;record.retained=true;record.noFreshQuote=true;}
 record=applyVerifiedProviderFallback(record,originalCard,now);
 record=applyDevelopmentFallback(record,originalCard,now,directData?.developmentMapping,policy|| (card._identityMapRejected ? {kind:'conflict'} : null));
 if(marketListing){
  const baseVariant=record.printingQuotes.find(row=>row.printing.type===finish&&!row.printing.foil&&!row.printing.subtype&&!row.printing.stamp.length);
  Object.defineProperty(record,weeklyMarketEvidence,{value:{market:marketListing,
   tcg:verifiedProviderQuote(originalCard,finish,now)||baseVariant?.[weeklyMarketEvidence]?.tcg,quote:record.quote},enumerable:false});
 }
 return record;
}
// Per-card pricing exception: use the requested rolling EU product average,
// not Cardmarket Trend or an English-only/stamped-variant valuation.
export function applyChampionsFestivalAverage(snapshot,previous,directData,now){
 const id='xyp-XY176',productId=291974,card=snapshot.cards[id];
 if(card?.setId!=='xyp'||card.number!=='XY176'||card.name!=='Champions Festival')return;
 const source='Cardmarket 30-day avg',via='Cardmarket daily extract (all languages)';
 const fresh=date=>{const age=Date.parse(now)-Date.parse(date);return age>=-3600000&&age<=7*86400000;};
 const positive=amount=>typeof amount==='number'&&Number.isFinite(amount)&&amount>0;
 const product=directData?.catalogue?.get(productId);
 const row=directData?.guide?.get(productId);
 const amount=row?.avg30;
 const verified=product?.idProduct===productId&&product.idExpansion===1612&&
  product.name==='Champions Festival [Duckboat]'&&row?.idProduct===productId&&
  fresh(directData.updated)&&positive(amount);
 const oldRecord=previous?.cards?.[id],old=oldRecord?.quote;
 const keep=!directData&&oldRecord?.setId==='xyp'&&oldRecord?.number==='XY176'&&
  oldRecord?.name==='Champions Festival'&&old?.productId===productId&&old.source===source&&
  old.currency==='EUR'&&old.via===via&&old.field==='avg30'&&positive(old.amount)&&fresh(old.updated);
 const quote=verified?{amount,currency:'EUR',source,updated:directData.updated,
  priority:2,productId,field:'avg30',via}:keep?old:null;
 const reason=quote?null:'cardmarket_30_day_avg_unavailable';
 snapshot.cards[id]={...card,baseFinish:'normal',quote,retained:!!keep,noFreshQuote:!!keep,
  checkedAt:keep?oldRecord.checkedAt:now,lastAttemptAt:now,rejectCachedQuote:true,
  identityStatus:quote?'reviewed_cardmarket_average':'unpriced',
  identityEvidence:{cardId:id,productId,
   url:'https://www.cardmarket.com/en/Pokemon/Products/Singles/XY-Black-Star-Promos/Champions-Festival-V3-XYPR176',
   basis:'XY176 product-level 30-day average; not language, condition or stamp filtered'},
  noPriceReason:reason,marketMatchReason:reason,
  printingQuotes:[{printing:{type:'normal',foil:'',subtype:'',size:'standard',stamp:[]},quote,reason}]};
}

// Numbered Expedition listings with ambiguous Cardmarket product IDs. The
// group, printed number, title and finish must all match the daily feed.
const EXPEDITION_TCG_PRODUCTS={
 7:['Clefable',84342],16:['Machamp',86960],26:['Rapidash',88576],
 27:['Skarmory',89234],28:['Typhlosion',90100],41:['Clefable',84344],
 42:['Cloyster',84372],48:['Gengar',85673],49:['Golem',85824],
 50:['Kingler',86455],51:['Machamp',86962],56:['Mewtwo',87420],
 57:['Ninetales',87766],61:['Raichu',88505],62:['Rapidash',88580],
 63:['Skarmory',89235],65:['Typhlosion',90102],69:['Vileplume',90379],
 105:['Cyndaquil',84548]
};
const expeditionGroup=1375, expeditionVia='verified Expedition printing via TCGCSV';
const expeditionFresh=(updated,now)=>{
 const age=Date.parse(now)-Date.parse(updated);return age>=-3600000&&age<=7*86400000;
};
const expeditionPositive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
export async function fetchExpeditionPrices(fetchImpl=fetch,now=new Date().toISOString()){
 const root='https://tcgcsv.com', group='/tcgplayer/3/'+expeditionGroup;
 const get=async path=>{
  const r=await fetchImpl(root+path,{signal:AbortSignal.timeout(12000),headers:{Accept:'*/*','User-Agent':'PokeRoulette-daily-price-snapshot/1'}});
  if(!r.ok)throw Error('TCGCSV '+r.status);
  return r;
 };
 try{
  const [stamp,p,m]=await Promise.all([get('/last-updated.txt'),get(group+'/products'),get(group+'/prices')]);
  const [updated,products,prices]=await Promise.all([stamp.text().then(t=>t.trim()),p.json(),m.json()]);
  const modified=m.headers.get('last-modified');
  if(!expeditionFresh(updated,now)||(modified&&!expeditionFresh(modified,now))||
   !products?.success||!prices?.success||!Array.isArray(products.results)||!Array.isArray(prices.results))return null;
  return {updated:new Date(Math.min(Date.parse(updated),modified?Date.parse(modified):Infinity)).toISOString(),
   products:products.results,prices:prices.results};
 }catch{return null;}
}
export function applyExpeditionPrices(snapshot,previous,feed,now){
 const ready=expeditionFresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
 for(const [number,[name,productId]] of Object.entries(EXPEDITION_TCG_PRODUCTS)){
  const id='ecard1-'+number,card=snapshot.cards[id];
  if(card?.setId!=='ecard1'||card.number!==number||card.name!==name)continue;
  const finish=Number(number)<=32?'holo':'normal';
  const evidence=card.identityEvidence;
  // Keep an independently numbered Cardmarket correction if one becomes available.
  if(card.quote?.source==='Cardmarket trend'&&card.identityStatus==='numbered'&&evidence?.cardId===id&&
   evidence.productId===card.quote.productId&&evidence.url&&expeditionFresh(card.quote.updated,now))continue;
  const candidates=ready?feed.products.filter(p=>p.productId===productId):[];
  const p=candidates[0],nums=p?.extendedData?.filter(x=>x.name==='Number')||[];
  const exact=candidates.length===1&&p.groupId===expeditionGroup&&p.categoryId===3&&p.name===name+' ('+number+')'&&
   nums.length===1&&String(nums[0].value).replace(/^0+(?=\d)/,'')===number+'/165';
  const old=previous?.cards?.[id];
  const sameOld=old?.setId==='ecard1'&&old.number===number&&old.name===name;
  let retained=false;
  const rows=[[finish,finish==='holo'?'Holofoil':'Normal'],['reverse','Reverse Holofoil']].map(([type,bucket])=>{
   const priceRows=exact?feed.prices.filter(q=>q.productId===productId&&q.subTypeName===bucket):[];
   const amount=priceRows.length===1?priceRows[0].marketPrice:null;
   let quote=expeditionPositive(amount)?{amount,currency:'USD',source:'TCGplayer market',updated:feed.updated,
    priority:1,productId,finishBucket:bucket,via:expeditionVia}:null;
   const oldQuote=sameOld?old.printingQuotes?.find(r=>r.printing?.type===type)?.quote:null;
   if(!ready&&oldQuote?.productId===productId&&oldQuote.finishBucket===bucket&&oldQuote.currency==='USD'&&
    oldQuote.source==='TCGplayer market'&&oldQuote.via===expeditionVia&&expeditionPositive(oldQuote.amount)&&expeditionFresh(oldQuote.updated,now)){
    quote=oldQuote;retained=true;
   }
   return {printing:{type,foil:'',subtype:'',size:'standard',stamp:[]},quote,
    reason:quote?null:'verified_printing_quote_unavailable'};
  });
  const quote=rows[0].quote,reason=rows[0].reason;
  snapshot.cards[id]={...card,baseFinish:finish,quote,printingQuotes:rows,printingQuotesVersion:252,
   retained,noFreshQuote:retained,checkedAt:retained?old.checkedAt:now,lastAttemptAt:now,rejectCachedQuote:true,
   identityStatus:quote?'verified_tcgplayer':'unpriced',
   identityEvidence:{cardId:id,productId,groupId:expeditionGroup,url:'https://www.tcgplayer.com/product/'+productId,
    basis:'Expedition set, exact collector number and separate market finish'},
   noPriceReason:reason,marketMatchReason:reason};
 }
}

// Exact numbered Expedition listings whose verified main records lacked a
// linked Reverse Holo quote. Cardmarket's alternate field for these listings
// is the Reverse Holo (not the main non-holo or illustrated holo finish).
const EXPEDITION_REVERSE_PRODUCTS={
 1:["Alakazam",274876,83497],
 2:["Ampharos",274877,83538],
 3:["Arbok",274878,83566],
 4:["Blastoise",274879,83888],
 9:["Dragonite",274884,84910],
 10:["Dugtrio",274885,84996],
 11:["Fearow",274886,85392],
 12:["Feraligatr",274887,85414],
 13:["Gengar",274888,85671],
 14:["Golem",274889,85821],
 18:["Meganium",274893,87288],
 19:["Mew",274894,87396],
 22:["Pichu",274897,88013],
 23:["Pidgeot",274898,88027],
 24:["Poliwrath",274899,88271],
 25:["Raichu",274900,88501],
 29:["Tyranitar",274904,90115],
 30:["Venusaur",274905,90314],
 33:["Alakazam",274908,83500],
 34:["Ampharos",274909,83539],
 37:["Blastoise",274912,83890],
 38:["Butterfree",274913,84064],
 40:["Charizard",274915,84185],
 43:["Dragonite",274918,84912],
 44:["Dugtrio",274919,84998],
 45:["Fearow",274920,85396],
 55:["Mew",274930,87398],
 58:["Pichu",274933,88015],
 59:["Pidgeot",274934,88029],
 68:["Venusaur",274943,90316]
};
const plainExpeditionReverse=r=>r?.printing?.type==='reverse'&&!r.printing.foil&&
 !r.printing.subtype&&Array.isArray(r.printing.stamp)&&!r.printing.stamp.length&&r.printing.size==='standard';

export function applyExpeditionReversePrices(snapshot,previous,directData,feed,now){
 const tcgReady=expeditionFresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
 const cmReady=expeditionFresh(directData?.updated,now);
 for(const [number,[name,cmId,tcgId]] of Object.entries(EXPEDITION_REVERSE_PRODUCTS)){
  const id='ecard1-'+number,card=snapshot.cards[id];
  if(card?.setId!=='ecard1'||card.number!==number||card.name!==name)continue;
  const rows=card.printingQuotes||[], reverse=rows.filter(plainExpeditionReverse);
  if(reverse.length!==1)continue;
  const current=reverse[0];
  const numbered=directData?.numberedLinks?.get(id);
  const product=directData?.catalogue?.get(cmId), cm=directData?.guide?.get(cmId);
  const cmExact=cmReady&&numbered?.numberedEvidenceVerified===true&&numbered.setId==='ecard1'&&
   String(numbered.number)===number&&numbered.sourceName===name&&numbered.productId===cmId&&
   numbered.expansionId===1536&&product?.idProduct===cmId&&product.idExpansion===1536&&
   product.name===numbered.catalogueName&&cm?.idProduct===cmId;
  let quote=cmExact&&expeditionPositive(cm['trend-holo'])?{
   amount:cm['trend-holo'],currency:'EUR',source:'Cardmarket trend',updated:directData.updated,
   priority:0,productId:cmId,fieldSuffix:'-holo',via:'Cardmarket daily extract'
  }:null;
  if(!quote&&tcgReady){
   const products=feed.products.filter(p=>p.productId===tcgId);
   const p=products[0],nums=p?.extendedData?.filter(x=>x.name==='Number')||[];
   const exact=products.length===1&&p.groupId===expeditionGroup&&p.categoryId===3&&
    p.name===name+' ('+number+')'&&nums.length===1&&String(nums[0].value).replace(/^0+(?=\d)/,'')===number+'/165';
   const matching=exact?feed.prices.filter(r=>r.productId===tcgId&&r.subTypeName==='Reverse Holofoil'):[];
   const amount=matching.length===1?matching[0].marketPrice:null;
   if(expeditionPositive(amount))quote={amount,currency:'USD',source:'TCGplayer market',updated:feed.updated,
    priority:1,productId:tcgId,finishBucket:'Reverse Holofoil',via:expeditionVia};
  }
  const oldRecord=previous?.cards?.[id];
  const old=oldRecord?.name===name&&oldRecord.number===number&&oldRecord.setId==='ecard1'?
    oldRecord.printingQuotes?.find(plainExpeditionReverse)?.quote:null;
  // Preserve only a verified prior finish when its source feed is unavailable.
  let retained=false;
  if(!quote&&old&&expeditionPositive(old.amount)&&expeditionFresh(old.updated,now)&&(
    (!directData&&old.source==='Cardmarket trend'&&old.currency==='EUR'&&old.via==='Cardmarket daily extract'&&old.productId===cmId&&old.fieldSuffix==='-holo')||
    (!tcgReady&&old.source==='TCGplayer market'&&old.currency==='USD'&&old.via===expeditionVia&&old.productId===tcgId&&old.finishBucket==='Reverse Holofoil')
  )){quote=old;retained=true;}
  if(quote)snapshot.cards[id]={...card,printingQuotes:rows.map(r=>r===current?{...r,quote,reason:null,retained}:r)};
 }
}

export async function buildSnapshot({previous=null,manifest={},fetchImpl=fetch,baseUrl='https://api.tcgdex.net/v2/en',directData=null,directError=null,trickOrTradeCosmos=null,holidayFallback=null,xyPromoPrices=null,expeditionPrices=null,risingRivalsPrices=null,risingRivalsValueBoxPrices=null,skyridgePrices=null,bwPromoPrices=null,aquapolisPrices=null,exDeltaSpeciesPrices=null,exDeltaEventPrices=null,sunMoonReviewPrices=null,reviewedVariantPrices=null,workers=4,maxMinutes=240,now=new Date().toISOString(),checkpoint=async()=>{}}={}){
 const start=Date.now(),deadline=start+maxMinutes*60000;
 const get=url=>fetchJson(url,{fetchImpl,retries:4});
 const [sets,catalogue]=await Promise.all([get(baseUrl+'/sets'),get(baseUrl+'/cards')]);
 if(!Array.isArray(sets)||!sets.length||!Array.isArray(catalogue)||!catalogue.length)throw new Error('Invalid or empty provider catalogue; previous snapshot is untouched.');
 const briefs=catalogue.filter(c=>c?.id&&c.name&&!/^(?:[ab]\d|p-[ab]-)/i.test(c.id));
 const releaseNameCounts=new Map();for(const brief of briefs)if(brief.id.startsWith('30th-'))releaseNameCounts.set(clean(brief.name),(releaseNameCounts.get(clean(brief.name))||0)+1);
 const cards=validSnapshot(previous)?{...previous.cards}:{};
 const invalidatedQuotes=new Set();
 // Invalidate suspect saved quotes before network requests so a failed
 // refresh cannot resurrect them from the checkpoint or published snapshot.
 for(const [id,old] of Object.entries(cards)){
  const c={id,name:old.name,localId:old.number,set:{id:old.setId}};
  if(identityPolicy(c,directData)||(directData?.updated&&hydrateCardmarketIdentity(c,directData)._identityMapRejected)){
   cards[id]={...priceRecord(c,null,now,directData),lastAttemptAt:old.lastAttemptAt};
   if(old.quote&&!cards[id].quote)invalidatedQuotes.add(id);
  }
 }
 const snapshot={schemaVersion:1,generatedAt:now,status:'building',provider:'TCGdex + Cardmarket daily extracts',cardmarketExtract:directData?{updated:directData.updated}:null,pricingModelVersion:PRICING_MODEL_VERSION,marketplaceMappingVersion:324,diagnostics:{failedRequests:[],unpriced:[],cardmarketExtract:{available:!!directData,error:directError}},sets:setMetadata(sets,manifest),cards,fx:previous?.fx||null,
  summary:{catalogueCards:briefs.length,requested:0,succeeded:0,failed:0,reused:0,priced:0,unpriced:0,retained:0,pending:0}};
 const summary=snapshot.summary;
 snapshot.diagnostics.identityConflicts=auditIdentities(directData).conflicts;
 summary.identityConflictGroups=snapshot.diagnostics.identityConflicts.length;
 // The live catalogue can lag behind the publisher's own English source.
 // Add those exact identities from the published source, after validating
 // the set, number, name, finish and marketplace product. No guessed prices
 // or individual API requests are required for these omitted entries.
 const catalogueIds=new Set(briefs.map(c=>c.id));
 summary.sourceOnlyCards=0;summary.sourceOnlyPriced=0;
 for(const [id,entry] of Object.entries(directData?.identities?.cards||{})){
  if(catalogueIds.has(id)||!snapshot.sets[entry.setId]||id!==entry.setId+'-'+entry.number||!entry.variants?.length)continue;
  const source={id,name:entry.name,localId:entry.number,set:{id:entry.setId,name:snapshot.sets[entry.setId].name},variants:{},variants_detailed:[{variantId:'generated',type:'normal'}]};
  const hydrated=hydrateCardmarketIdentity(source,directData);
  if(!hydrated._identitySourceApplied||hydrated._identityMapRejected)continue;
  const old=cards[id];
  if(old&&(old.setId!==entry.setId||normalNumber(old.number)!==normalNumber(entry.number)||clean(old.name)!==clean(entry.name)))continue;
  const record=priceRecord(source,old,now,directData);record.catalogueSource='published English identity source';
  cards[id]=record;summary.sourceOnlyCards++;if(record.quote)summary.sourceOnlyPriced++;
 }
 // Restore metadata when a set disappeared temporarily from a catalogue feed.
 for(const [id,set] of Object.entries(previous?.sets||{}))if(!snapshot.sets[id])snapshot.sets[id]=set;
 // The Cardmarket extract already contains every price. Refresh verified
 // identities in bulk from the current source metadata before making any
 // individual provider requests. Missing quotes/printings still get refreshed.
 summary.bulkCardmarketRefreshed=0;
 if(directData?.updated)for(const brief of briefs){
  const raw=directData.sourceMetadata?.cards?.[brief.id];if(!raw||normalizeMarketplaceName(raw.name)!==normalizeMarketplaceName(brief.name))continue;
  const record=priceRecord(structuredClone(raw),cards[brief.id],now,directData);
  if(record.quote?.via!=='Cardmarket daily extract'||record.retained||record.printingQuotes.some(r=>!r.quote))continue;
  cards[brief.id]=record;summary.bulkCardmarketRefreshed++;
 }
 // A cache invalidation is not a provider attempt. Fetch the full card if
 // the bulk Cardmarket pass did not restore its price.
 const pending=briefs.filter(brief=>{const old=cards[brief.id];if(invalidatedQuotes.has(brief.id)&&!old?.quote)return true;if(old?.lastAttemptAt&&!old.error&&(!directData||(old.cardmarketExtractChecked===directData.updated&&old.identityMapVersion===(directData.identities?.sourceSha256||null)))&&(old.pricingModelVersion===PRICING_MODEL_VERSION||(!directData&&old.quote))&&day(old.lastAttemptAt)===day(now)){summary.reused++;return false;}return true;});
 // First fetch new cards; an interrupted initial build can resume next run.
 pending.sort((a,b)=>Number(!!cards[a.id])-Number(!!cards[b.id])||String(cards[a.id]?.checkedAt||'').localeCompare(String(cards[b.id]?.checkedAt||'')));
 let next=0,completedSinceCheckpoint=0;
 async function worker(){
  while(next<pending.length&&Date.now()<deadline){
   const brief=pending[next++];summary.requested++;
   try{
    const card=await get(baseUrl+'/cards/'+encodeURIComponent(brief.id));
    if(card?.id!==brief.id||!card.set?.id||!card.name)throw new Error('Card identity mismatch');
    const previousRecord=cards[brief.id];
    const independentName=directData?.independentNames?.cards?.[card.set.id+'-'+normalNumber(card.localId||card.number)]?.name;
    const sameName=previousRecord&&[previousRecord.name,...(previousRecord.nameAliases||[]),independentName].filter(Boolean).some(name=>normalizeMarketplaceName(name)===normalizeMarketplaceName(card.name));
    if(previousRecord&&(previousRecord.setId!==card.set.id||!sameName||normalNumber(previousRecord.number)!==normalNumber(card.localId||card.number||card.id.split('-').pop())))throw new Error('Changed printing identity requires review');
    cards[brief.id]=priceRecord({...card,_cardmarketNameUnique:releaseNameCounts.get(clean(card.name))===1},previousRecord,now,directData);
    // Separate stamped sets only match their own exact set and card identity.
    // Never price a promotional stamp from its unstamped parent printing.
    const record=cards[brief.id];
    for(const set of manifest.supplemental||[]){
      if(set.id!==card.set.id&&clean(set.name)!==clean(card.set.name))continue;
      const entry=set.cards.find(c=>normalNumber(c.number)===normalNumber(record.number)&&clean(c.name)===clean(card.name));
      if(entry)record.ownershipAliases=[entry.id,...(set.id==='ex5.5'?[]:['fp_standalone_'+entry.id])];
    }
    summary.succeeded++;
    if(!snapshot.sets[card.set.id])snapshot.sets[card.set.id]={name:card.set.name||card.set.id,aliases:[card.set.id],names:[card.set.name||card.set.id]};
   }catch(error){
    summary.failed++;
    const failure={cardId:brief.id,name:brief.name,attemptedAt:new Date().toISOString(),httpStatus:error.status||null,attempts:error.attempts||1,errorType:error.name||'Error',message:String(error.message).slice(0,300),retainedPreviousPrice:!!cards[brief.id]?.quote};
    snapshot.diagnostics.failedRequests.push(failure);
    console.warn('[price-request-failed] '+JSON.stringify(failure));
    if(cards[brief.id])cards[brief.id]={...cards[brief.id],lastAttemptAt:now,retained:!!cards[brief.id].quote,error:String(error.message).slice(0,160)};
    // No invented record for a failed first-time request.
   }
   completedSinceCheckpoint++;
   if(completedSinceCheckpoint>=500){completedSinceCheckpoint=0;console.log('[price-progress] '+JSON.stringify({checked:summary.requested,total:pending.length,succeeded:summary.succeeded,failed:summary.failed}));await checkpoint(snapshot);}
   await sleep(150);
  }
 }
 await Promise.all(Array.from({length:Math.min(workers,pending.length)},worker));
 summary.pending=pending.length-summary.requested;
 addTrickOrTradePrices(snapshot,manifest,directData,now,PRICING_MODEL_VERSION);
 addTrickOrTradeCosmosPrices(snapshot,manifest,trickOrTradeCosmos,now,PRICING_MODEL_VERSION);
 addHolidayCalendarPrices(snapshot,manifest,directData,holidayFallback,now,PRICING_MODEL_VERSION);
 applyXyPromoPrices(snapshot,previous,xyPromoPrices,now,PRICING_MODEL_VERSION);
 applyChampionsFestivalAverage(snapshot,previous,directData,now);
 applyExpeditionPrices(snapshot,previous,expeditionPrices,now);
 applyExpeditionReversePrices(snapshot,previous,directData,expeditionPrices,now);
 applyRisingRivalsPrices(snapshot,previous,directData,risingRivalsPrices,now);
 applyRisingRivalsCrackedIce(snapshot,previous,directData,risingRivalsPrices,risingRivalsValueBoxPrices,now);
 applySkyridgePrices(snapshot,previous,directData,skyridgePrices,now);
 applyBwPromoPrices(snapshot,previous,bwPromoPrices,now);
 applyAquapolisPrices(snapshot,previous,directData,aquapolisPrices,now);
 applyExDeltaSpeciesPrices(snapshot,previous,directData,exDeltaSpeciesPrices,now);
 applyExDeltaEventPrices(snapshot,previous,exDeltaEventPrices,now);
 applySunMoonReviewPrices(snapshot,previous,directData,sunMoonReviewPrices,now);
 Object.assign(summary,applyWeeklyMarketPolicy(snapshot,previous,directData,now));
 Object.assign(summary,applyNeoDiscoveryFirstEdition(snapshot,previous,sunMoonReviewPrices?.neo2,now));
 Object.assign(summary,applySmPromoPrintingReview(snapshot,previous,sunMoonReviewPrices?.smp,now,reviewedVariantPrices?.[numberedSmPromoTrainerKitGroup]));
 Object.assign(summary,applyThirtiethVariantPrices(snapshot,previous,reviewedVariantPrices,now));
 Object.assign(summary,applyDeltaReignVariantPrices(snapshot,previous,reviewedVariantPrices,now));
 Object.assign(summary,applyPrizePackAndBattleAcademyPrices(snapshot,previous,reviewedVariantPrices,directData,now));
 Object.assign(summary,applySmPromoExtraPrices(snapshot,previous,reviewedVariantPrices,now));
 Object.assign(summary,applySwshPromoReviewPrices(snapshot,previous,reviewedVariantPrices,directData,now));
 Object.assign(summary,applyAuditedPrizePackPrices(snapshot,previous,reviewedVariantPrices,directData,now));
 for(const [cardId,record] of Object.entries(cards)){if(!record.quote)snapshot.diagnostics.unpriced.push({cardId,name:record.name,setId:record.setId,checkedAt:record.checkedAt,reason:record.marketMatchReason||record.noPriceReason||'source_has_no_supported_market_quote'});if(record.quote)summary.priced++;else summary.unpriced++;if(record.retained)summary.retained++;}
 if(!Object.keys(cards).length||(!summary.succeeded&&!summary.reused)){const error=new Error('No successful price checks; previous published snapshot is untouched.');error.diagnostics=snapshot.diagnostics;throw error;}
 summary.publishedIdentityApplied=Object.values(cards).filter(r=>r.identitySourceApplied).length;
 summary.directCardmarketQuotes=Object.values(cards).filter(r=>r.quote?.via==='Cardmarket daily extract').length;
 snapshot.status=summary.failed||summary.pending?'partial':'ready';
 try{
  const rows=await fetchJson('https://api.frankfurter.dev/v2/rates?base=GBP&quotes=USD,EUR',{fetchImpl,retries:0,timeoutMs:7000});
  const usd=rows.find(r=>r.quote==='USD'&&Number(r.rate)>0),eur=rows.find(r=>r.quote==='EUR'&&Number(r.rate)>0);
  if(usd&&eur)snapshot.fx={usd:1/Number(usd.rate),eur:1/Number(eur.rate),date:usd.date};
 }catch{/* Keep the previous rates and their real date. */}
 return snapshot;
}
export async function main(){
 const args=process.argv.slice(2);const option=(key,fallback)=>{const index=args.indexOf(key);return index<0?fallback:args[index+1];};
 const output=resolve(option('--output','data/prices-v1.json')),checkpointPath=resolve('.price-state/checkpoint.json');
 const manifest=await readJson(resolve('data/price-mapping.json'),{});
 let previous=await readJson(output);const checkpoint=await readJson(checkpointPath);
 if(validSnapshot(checkpoint)&&(Date.parse(checkpoint.generatedAt)>Date.parse(previous?.generatedAt||0)||Object.keys(checkpoint.cards).length>Object.keys(previous?.cards||{}).length))previous=checkpoint;
 // A workflow cache from the old model must not erase the corrected first
 // deployment, even if the external card catalogue is temporarily offline.
 previous=selectBootstrapSnapshot(previous,await readJson(resolve('data/prices-bootstrap-v324.json')));
 const previousUrl=option('--previous-url','');
 if(previousUrl&&(!validSnapshot(previous)||!Object.keys(previous.cards).length)){
  try{const served=await fetchJson(previousUrl,{retries:2,timeoutMs:15000});if(validSnapshot(served))previous=served;}catch{}
 }
 let directData=null,directError=null;
 try{
  const [prices,products]=await Promise.all([fetchJson(CARDMARKET_URLS.prices,{timeoutMs:60000}),fetchJson(CARDMARKET_URLS.products,{timeoutMs:60000})]);
  directData=indexCardmarket(prices,products);
  const identities=await readJson(resolve('data/product-identities-v1.json'));
  if(identities?.schemaVersion===1&&identities.cards&&Object.keys(identities.cards).length>=100)directData.identities=identities;
  directData.independentNames=await readJson(resolve('data/independent-card-names-v1.json'));
  resolveIdentities(directData,await readJson(resolve('data/source-card-metadata-v1.json')),directData.independentNames);
  directData.repairById=new Map((directData.mappingRepairs||[]).map(r=>[r.cardId,r]));
  console.log('[cardmarket-extract] '+JSON.stringify({updated:directData.updated,products:directData.catalogue.size,prices:directData.guide.size}));
 }catch(error){
  directError=String(error.message);console.warn('[cardmarket-extract-unavailable] '+directError);
  const identities=await readJson(resolve('data/product-identities-v1.json'));
  // The collision audit must still run when the market download fails.
  if(identities?.cards)directData={catalogue:new Map(),guide:new Map(),release:new Map(),updated:null,identities};
 }
 let snapshot;
 try{
  if(directData && process.env.POKEROULETTE_DEVELOPMENT_MAP){
   const map=await readJson(process.env.POKEROULETTE_DEVELOPMENT_MAP);
   if(map?.schemaVersion!==1 || !map.mappings)throw new Error('Invalid development map');
   directData.developmentMapping=map;
  }
  const [trickOrTradeCosmos,holidayFallback,xyPromoPrices,expeditionPrices,risingRivalsPrices,risingRivalsValueBoxPrices,skyridgePrices,bwPromoPrices,aquapolisPrices,exDeltaSpeciesPrices,exDeltaEventPrices,sunMoonReviewPrices,reviewedVariantPrices]=await Promise.all([
   manifest.supplemental?.some(s=>s.id==='tot24')?fetchTrickOrTradeCosmos():null,
   manifest.supplemental?.some(s=>/^hc2[2-5]$/.test(s.id))?fetchHolidayCalendarFallback():null,
   fetchXyPromoPrices(),fetchExpeditionPrices(),fetchRisingRivalsPrices(),fetchRisingRivalsValueBoxPrices(),fetchSkyridgePrices(),fetchBwPromoPrices(),fetchAquapolisPrices(),fetchExDeltaSpeciesPrices(),fetchExDeltaEventPrices(),fetchSunMoonReviewPrices(),fetchReviewedVariantPrices()
  ]);
  snapshot=await buildSnapshot({previous,manifest,directData,directError,trickOrTradeCosmos,holidayFallback,xyPromoPrices,expeditionPrices,risingRivalsPrices,risingRivalsValueBoxPrices,skyridgePrices,bwPromoPrices,aquapolisPrices,exDeltaSpeciesPrices,exDeltaEventPrices,sunMoonReviewPrices,reviewedVariantPrices,workers:4,maxMinutes:240,checkpoint:async s=>{
   await atomicJson(checkpointPath,s);
   if(s.diagnostics)await atomicJson(resolve('diagnostics/price-report.json'),{schemaVersion:1,generatedAt:s.generatedAt,summary:s.summary,...s.diagnostics});
  }});
 }catch(error){
  const at=new Date().toISOString();
  if(!isTransientProviderError(error)||!hasUsablePrices(previous)){
   await atomicJson(resolve('diagnostics/price-report.json'),{schemaVersion:1,generatedAt:at,fatal:{message:String(error.message),httpStatus:error.status||null,attempts:error.attempts||1},...(error.diagnostics||{failedRequests:[],unpriced:[]})});
   throw error;
  }
  // Provider downtime must not block a tested HTML deployment. Never use
  // an empty starter file as a fallback, and never invent a replacement quote.
  snapshot=retainedSnapshot(previous,at,error);
  await atomicJson(resolve('diagnostics/price-report.json'),{schemaVersion:1,generatedAt:at,summary:snapshot.summary,retainedPreviousSnapshot:true,providerError:snapshot.providerError});
  await atomicJson(resolve('diagnostics/catalogue-coverage-gate.json'),{schemaVersion:1,generatedAt:at,pricingModelVersion:PRICING_MODEL_VERSION,retainedPreviousSnapshot:true,providerError:snapshot.providerError});
  await atomicJson(output,snapshot);
  await atomicJson(checkpointPath,snapshot);
  console.warn('[price-provider-fallback] '+JSON.stringify(snapshot.providerError));
  if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,'## Daily card prices\n\nProvider unavailable; deployed last verified prices from '+(snapshot.lastSuccessfulPriceSnapshotAt||'previous snapshot')+' without changing quotes.\n',{flag:'a'});
  return;
 }
 const diagnostics={schemaVersion:1,generatedAt:snapshot.generatedAt,summary:snapshot.summary,...snapshot.diagnostics};
 const coverage=await writeCoverageReport(snapshot,directData,{directory:resolve('diagnostics'),manifest});
 const coverageGate={schemaVersion:1,generatedAt:snapshot.generatedAt,pricingModelVersion:PRICING_MODEL_VERSION,checkedCards:coverage.checkedCards,basePriced:coverage.basePriced,baseUnpriced:coverage.baseUnpriced,referenceOnly:coverage.referenceOnly,pricedVariants:coverage.pricedVariants,printedVariants:coverage.printedVariants,unresolvedIdentity:coverage.categories?.unresolved_identity||0,marketExtractAvailable:!!directData?.updated,marketExtractDate:directData?.updated||null};
 await atomicJson(resolve('diagnostics/catalogue-coverage-gate.json'),coverageGate);
 console.log('[catalogue-coverage-gate] '+JSON.stringify(coverageGate));
 await atomicJson(resolve('diagnostics/price-report.json'),diagnostics);
 // The public price file contains prices and summary only; full diagnostics
 // are retained as a workflow artifact and are never collection/account data.
 delete snapshot.diagnostics;
 await atomicJson(output,snapshot);await atomicJson(checkpointPath,snapshot);
 console.log(JSON.stringify({status:snapshot.status,...snapshot.summary}));
 if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,'## Daily card prices\n\n'+Object.entries(snapshot.summary).map(([k,v])=>'- '+k+': '+v).join('\n')+'\n',{flag:'a'});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(error=>{console.error(error.message);process.exitCode=1;});
