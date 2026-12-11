import {fetchRisingRivalsPrices as fetchPokemonGroupPrices} from './rising-rivals-prices.mjs';
import {SM_BASE_ROWS,ULTRA_PRISM_ROWS} from './sun-moon-review-rows.mjs';
import {SM_PROMO_REVIEW_ROWS} from './sm-promo-review-rows.mjs';
import {NEO_DISCOVERY_ROWS} from './neo-discovery-review-rows.mjs';
import {TRIUMPHANT_ROWS} from './triumphant-review-rows.mjs';
import {COSMIC_ECLIPSE_ROWS} from './cosmic-eclipse-review-rows.mjs';
import {DELTA_REIGN_ROWS} from './delta-reign-review-rows.mjs';
import {trendProblem,usableWeekly} from './weekly-market-policy.mjs';

// Exact Ancient Origins repairs; these are product identities, not fixed prices.
export const ANCIENT_ORIGINS_ROWS={
 11:['Vespiquen',284192,'Vespiquen [Bee Drain | Fury Swipes]',101436,'Vespiquen (11)','11/98','normal',true,true],
 87:['Ampharos EX',284268,'Ampharos EX [Thunder Rod | Sparkling Tail]',101509,'Ampharos EX (87 Full Art)','87/98','holo',false,true],
 90:['Machamp EX',284271,'Machamp EX [Steaming Mad | Crazy Hammer]',101512,'Machamp EX (90 Full Art)','90/98','holo',false,true],
 93:['Giratina EX',284274,'Giratina EX [Renegade Pulse | Chaos Wheel]',101515,'Giratina EX (93 Full Art)','93/98','holo',false,true],
 96:['Primal Kyogre EX',284277,'Primal Kyogre EX [Tidal Storm]',101518,'Primal Kyogre EX (Shiny Full Art)','96/98','holo',false,true],
 98:['M Rayquaza EX',284279,'MRayquaza EX [Emerald Break]',101520,'M Rayquaza EX (Shiny Full Art)','98/98','holo',false,true]
};
// Do not share either product with the other LEGEND half or the stamped ETB promo.
export const KYO_ARTWORK_REVIEW_ROWS={
 hgss3:{88:['Kyogre & Groudon LEGEND',279341,'Kyogre & Groudon LEGEND [Mega Tidal Wave | Massive Eruption | Bottom]',86553,'Kyogre & Groudon Legend (Bottom)','88/90','holo',false,true]},
 mep:{
  115:['Spritzee',923521,'Spritzee [Sweet Scent | Ram]',732591,'Spritzee - 115 (Cosmos Holo)','115','holo',false,true],
  116:['Seel',923539,'Seel [Rain Splash | Wave Splash]',731807,'Seel - 116 (Cosmos Holo)','116','holo',false,true],
  117:['Kyogre',922655,'Kyogre [Waterfall | Brutal Whirlpool]',731799,'Kyogre - 117','117','holo',false,true]}
};
const sets={me06:[6704,24831,DELTA_REIGN_ROWS],smp:[1757,1861,SM_PROMO_REVIEW_ROWS],neo2:[1532,1434,NEO_DISCOVERY_ROWS],hgss4:[1569,1381,TRIUMPHANT_ROWS],hgss3:[1568,1403,KYO_ARTWORK_REVIEW_ROWS.hgss3],mep:[6232,24451,KYO_ARTWORK_REVIEW_ROWS.mep],xy7:[1660,1576,ANCIENT_ORIGINS_ROWS],sm1:[1745,1863,SM_BASE_ROWS],sm5:[2065,2178,ULTRA_PRISM_ROWS],sm12:[2644,2534,COSMIC_ECLIPSE_ROWS]};
const gold=new Set(['sm1-162','sm1-163','sm5-168','sm5-170','sm5-171','sm12-266']);
const cmVia='Cardmarket daily extract';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
// Both exact Shinies have published a €0.02 Trend alongside much higher
// same-product observations. Leave other cards and finish buckets alone.
const guardedTrendCards=new Set(['xy7-96','xy7-98']);
const guardedTrendOutlier=(amount,low,average)=>positive(amount)&&
 (amount<.10 || positive(low)&&positive(average)&&amount*10<low&&amount*10<average);
const fresh=(date,now)=>{const age=Date.parse(now)-Date.parse(date);return age>=-3600000&&age<=7*86400000;};
const plain=(p,type)=>p?.type===type&&p.size==='standard'&&!p.foil&&!p.subtype&&p.stamp?.length===0;
const index=(rows,key)=>{const m=new Map();for(const row of rows){const k=row[key];const r=m.get(k)||[];r.push(row);m.set(k,r);}return m;};
const printing=type=>({type,foil:'',subtype:'',size:'standard',stamp:[]});

export async function fetchSunMoonReviewPrices(fetchImpl=fetch,now=new Date().toISOString()){
 return Object.fromEntries(await Promise.all(Object.entries(sets).map(async ([sid,[,group]])=>
  [sid,await fetchPokemonGroupPrices(fetchImpl,now,group)])));
}

export function applySunMoonReviewPrices(snapshot,previous,direct,feeds,now){
 const cmReady=fresh(direct?.updated,now)&&!!direct?.catalogue?.size;
 for(const [sid,[expansion,group,reviewed]] of Object.entries(sets)){
  const exactKyogre=Object.hasOwn(KYO_ARTWORK_REVIEW_ROWS,sid);
  const triumphant=sid==='hgss4';
  const neo=sid==='neo2';
  const promo=sid==='smp';
  const delta=sid==='me06';
  const exactPolicy=promo||neo||triumphant||exactKyogre||delta;
  const tcgVia=delta?'verified Delta Reign printing via TCGCSV':promo?'verified Sun & Moon Promo printing via TCGCSV':neo?'verified Neo Discovery unlimited printing via TCGCSV':triumphant?'verified Triumphant printing via TCGCSV':exactKyogre?'verified Kyogre printing via TCGCSV':sid==='xy7'?'verified Ancient Origins printing via TCGCSV':'verified Sun & Moon printing via TCGCSV';
  const feed=feeds?.[sid],tcgReady=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
  const products=index(tcgReady?feed.products:[],'productId'),prices=index(tcgReady?feed.prices:[],'productId');
  for(const [number,[name,cmId,cmName,tcgId,tcgName,printed,baseType,reverse,repairBase,baseStamp]] of Object.entries(reviewed)){
   const id=sid+'-'+number, card=snapshot.cards[id],old=previous?.cards?.[id];
   const exact=r=>r?.setId===sid&&r.number===number&&r.name===name;
   if(!exact(card))continue;
   const guardTrend=guardedTrendCards.has(id);
   const exactSlot=(p,type)=>baseStamp&&type===baseType
    ?p?.type===type&&p.size==='standard'&&!p.foil&&!p.subtype&&p.stamp?.length===1&&p.stamp[0]===baseStamp
    :plain(p,type);
   const cm=cmReady&&cmId?direct.catalogue.get(cmId):null;
   const cmMatch=cm?.idProduct===cmId&&cm.idExpansion===expansion&&cm.name===cmName;
   const guide=cmMatch?direct.guide?.get(cmId):null;
   const ps=products.get(tcgId)||[],p=ps[0],numberFields=p?.extendedData?.filter(e=>e.name==='Number')||[];
   const exactNumber=printed ? numberFields.length===1&&numberFields[0].value===printed :
     !numberFields.length&&p?.extendedData?.some(v=>v.name==='Card Type'&&v.value==='Basic '+name);
   const tcgMatch=ps.length===1&&p.groupId===group&&p.categoryId===3&&p.name===tcgName&&exactNumber;
   const market=type=>{
    const suffix=type==='reverse'?'-holo':'',bucket=(neo?{holo:'Unlimited Holofoil',normal:'Unlimited'}:{holo:'Holofoil',normal:'Normal',reverse:'Reverse Holofoil'})[type];
    const matches=tcgMatch?(prices.get(tcgId)||[]).filter(x=>x.subTypeName===bucket):[];
    const guideExact=guide?.idProduct===cmId;
    const trend=guideExact?guide['trend'+suffix]:null, avg=guideExact?guide['avg30'+suffix]:null,
     low=guideExact?guide['low'+suffix]:null;
    const weekly=guideExact?guide['avg7'+suffix]:null, day=guideExact?guide['avg1'+suffix]:null;
    const noDeltaFinishData=delta&&![trend,weekly,avg,day,low].some(positive);
    const nominal=exactPolicy?trendProblem(trend,weekly,avg,low):guardTrend?guardedTrendOutlier(trend,low,avg):positive(trend)&&trend<.10&&low>trend*10&&avg>trend*10;
    const eur=(amount,average=false)=>({amount,currency:'EUR',source:average?'Cardmarket 30-day avg':'Cardmarket trend',
      productId:cmId,fieldSuffix:suffix,updated:direct.updated,priority:average?2:0,via:cmVia});
    const weekQuote=()=>({...eur(weekly),source:'Cardmarket 7-day avg',field:'avg7',
      pricingPolicy:{cardmarketProductId:cmId,fieldSuffix:suffix,reason:nominal}});
    const isPrevious=row=>{
     const q=row?.quote;
     return positive(q?.amount)&&fresh(q.updated,now)&&(
      cmId&&(!cmReady||cmMatch)&&q.currency==='EUR'&&q.productId===cmId&&q.fieldSuffix===suffix&&q.via===cmVia&&
       (exactPolicy&&q.source==='Cardmarket 7-day avg'&&(!guideExact||noDeltaFinishData||usableWeekly(q.amount,avg,day,low))||
        q.source==='Cardmarket 30-day avg'&&(!guardTrend||q.amount>=.10)||q.source==='Cardmarket trend'&&(!nominal||noDeltaFinishData||(neo||triumphant||promo)&&!guideExact)&&
        (!guardTrend||!guardedTrendOutlier(q.amount,low,avg))) ||
      (!tcgReady||tcgMatch&&matches.length<=1)&&q.currency==='USD'&&q.productId===tcgId&&
       q.finishBucket===bucket&&q.via===tcgVia&&q.source==='TCGplayer market'&&(!guardTrend||q.amount>=.10));
    };
    const historical=(exact(old)?old.printingQuotes||[]:[]).filter(r=>exactSlot(r.printing,type));
    if(positive(trend)&&!nominal)return {quote:eur(trend),retained:false};
    if(exactPolicy&&usableWeekly(weekly,avg,day,low))return {quote:weekQuote(),retained:false};
    if(matches.length===1&&positive(matches[0].marketPrice)&&(!guardTrend||matches[0].marketPrice>=.10))return {quote:{
      amount:matches[0].marketPrice,currency:'USD',source:'TCGplayer market',productId:tcgId,
      finishBucket:bucket,updated:feed.updated,priority:1,via:tcgVia},retained:false};
    if(historical.length===1&&isPrevious(historical[0]))return {quote:historical[0].quote,retained:true};
    if(!exactPolicy&&positive(avg)&&(!guardTrend||avg>=.10))return {quote:eur(avg,true),retained:false};
    return {quote:null,retained:false};
   };
   const rows=card.printingQuotes||[],newRows=[...rows];
   const setRow=(type,quote,retained)=>{
    for(let i=newRows.length-1;i>=0;i--)if(exactSlot(newRows[i].printing,type))newRows.splice(i,1);
    newRows.push({printing:{...printing(type),stamp:baseStamp&&type===baseType?[baseStamp]:[]},quote,reason:quote?null:'verified_printing_quote_unavailable',retained});
   };
   // Keep already-correct positive base and reverse prices when an input
   // disappears. The dated fallback never extends the source timestamp.
   let baseUpdate={};
   if(repairBase){
    const b=market(baseType);
    if(b.quote){
     for(let i=newRows.length-1;i>=0;i--)if(['normal','holo'].some(t=>plain(newRows[i].printing,t)))newRows.splice(i,1);
     setRow(baseType,b.quote,b.retained);
     baseUpdate={quote:b.quote,baseFinish:baseType,retained:b.retained,noFreshQuote:b.retained,
      rejectCachedQuote:true,checkedAt:b.retained?(old?.checkedAt||card.checkedAt):now,
      identityStatus:delta?'reviewed_delta_reign_exact':promo?'reviewed_sm_promo_exact':neo?'reviewed_neo_discovery_exact':triumphant?'reviewed_triumphant_exact':exactKyogre?'reviewed_kyogre_exact':sid==='xy7'?'reviewed_ancient_origins_exact':'reviewed_sun_moon_exact',noPriceReason:null,marketMatchReason:null,
      identityEvidence:{cardId:id,productId:b.quote.productId,
       url:b.quote.currency==='EUR'?'https://www.cardmarket.com/en/Pokemon/Products?idProduct='+cmId:
        'https://www.tcgplayer.com/product/'+tcgId,
       basis:printed?'Exact expansion, artwork, collector number and marketplace finish':'Exact 2017 unnumbered Basic Energy artwork and market finish'}};
    } else if(guardTrend||delta){
     // Never fall back to the generic updater's unverified Trend if the
     // reviewed sources are temporarily unavailable. A blank is safer.
     for(let i=newRows.length-1;i>=0;i--)if(['normal','holo'].some(t=>plain(newRows[i].printing,t)))newRows.splice(i,1);
     setRow(baseType,null,false);
     baseUpdate={quote:null,baseFinish:baseType,retained:false,noFreshQuote:true,
      rejectCachedQuote:true,checkedAt:now,identityStatus:delta?'reviewed_delta_reign_exact':'reviewed_ancient_origins_exact',
      identityEvidence:null,noPriceReason:'verified_printing_quote_unavailable',marketMatchReason:'verified_printing_quote_unavailable'};
    }
   }
   if(reverse&&(delta||!rows.some(r=>plain(r.printing,'reverse')&&positive(r.quote?.amount)&&
     [cmId,tcgId].includes(r.quote.productId)))){
    const r=market('reverse');
    if(delta||r.quote||!rows.some(x=>plain(x.printing,'reverse')))setRow('reverse',r.quote,r.retained);
   }
   if(exactPolicy&&repairBase&&!baseUpdate.quote&&!delta)continue;
   snapshot.cards[id]={...card,...baseUpdate,printingQuotes:newRows,printingQuotesVersion:252,
    ...(promo?{reviewedSunMoonPrintings:{base:baseType,reverse:false,holoOnly:true,promo:true,baseStamp:baseStamp||''}}:exactPolicy?{}:{reviewedSunMoonPrintings:{base:baseType,reverse,holoOnly:(repairBase||sid==='sm12')&&baseType==='holo'&&!reverse,gold:gold.has(id)}})};
  }
 }
}
