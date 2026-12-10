import {fetchRisingRivalsPrices as fetchPokemonGroupPrices} from './rising-rivals-prices.mjs';

const GROUP=1407;
const SOURCE='TCGplayer market', VIA='verified BW promo printing via TCGCSV';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const fresh=(updated,now)=>{const age=Date.parse(now)-Date.parse(updated);return age>=-3600000&&age<=7*86400000;};
const print=(type='holo',foil='')=>({type,foil,subtype:'',size:'standard',stamp:[]});
const holo=(id,title,foil='')=>[id,title,print('holo',foil)];
const non=(id,title)=>[id,title,print('normal')];
// Exact numbered standard-size promos in the Black and White Promos group.
// Gameplay-only Cardmarket titles duplicate several printings (e.g. BW004
// vs BW23), and several buckets don't establish the foil. Use the explicitly
// numbered TCGplayer product until an equally exact Cardmarket route exists.
// The order of distinguishable variants sets the stable green ownership key.
export const BW_PROMOS={
 BW04:['Reshiram','BW004',holo(88705,'Reshiram - BW004')],
 BW05:['Zekrom','BW005',holo(90733,'Zekrom - BW005')],
 BW10:['Axew','BW10',holo(83666,'Axew - BW10')],
 BW11:['Pansage','BW11',holo(87934,'Pansage - BW11')],
 BW13:['Minccino','BW13',holo(87475,'Minccino - BW13 (Cosmos Holo)','cosmos'),holo(96881,'Minccino - BW13 (Cracked Ice Holo)','cracked-ice')],
 BW19:['Zoroark','BW19',holo(90752,'Zoroark - BW19')],
 BW20:['Serperior','BW20',holo(89071,'Serperior - BW20')],
 BW21:['Emboar','BW21',holo(85183,'Emboar - BW21')],
 BW22:['Samurott','BW22',holo(88909,'Samurott - BW22')],
 BW25:['Scraggy','BW25',holo(88982,'Scraggy - BW25 (Cosmos Holo)','cosmos'),holo(96882,'Scraggy - BW25 (Cracked Ice Holo)','cracked-ice')],
 BW32:['Victini','BW32',holo(90346,'Victini - BW32')],
 BW33:['Riolu','BW33',non(96883,'Riolu - BW33'),holo(88760,'Riolu - BW33 (Cosmos Holo)','cosmos')],
 BW34:['Luxio','BW34',holo(86945,'Luxio - BW34 (Cosmos Holo)','cosmos'),holo(96884,'Luxio - BW34 (Cracked Ice Holo)','cracked-ice')],
 BW80:['Druddigon','BW80',holo(84983,'Druddigon (Team Plasma) - BW80','tinsel'),holo(242032,'Druddigon (Team Plasma) - BW80 (Cosmos Holo)','cosmos')],
 BW99:['Genesect','BW99',holo(85663,'Genesect - BW99')],
};
export const UNRELEASED_BW_PROMOS={BW77:'Pikachu',BW78:'Raichu'};
export const fetchBwPromoPrices=(fetchImpl=fetch,now=new Date().toISOString())=>fetchPokemonGroupPrices(fetchImpl,now,GROUP);
const printingKey=p=>JSON.stringify([p?.type,p?.foil||'',p?.subtype||'',p?.size||'standard',p?.stamp||[]]);
const isRecord=(c,number,name)=>c?.setId==='bwp'&&c.number===number&&c.name===name;

export function applyBwPromoPrices(snapshot,previous,feed,now){
 const ready=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
 const products=new Map(), prices=new Map();
 if(ready){
  for(const p of feed.products) products.set(p.productId,[...(products.get(p.productId)||[]),p]);
  for(const p of feed.prices) prices.set(p.productId,[...(prices.get(p.productId)||[]),p]);
 }
 for(const [number,[name,printedNumber,...printings]] of Object.entries(BW_PROMOS)){
  const id='bwp-'+number, card=snapshot.cards[id], old=previous?.cards?.[id];
  if(!isRecord(card,number,name))continue;
  let retained=false;
  const rows=printings.map(([productId,title,printing],index)=>{
   const productRows=products.get(productId)||[], p=productRows[0];
   const nums=p?.extendedData?.filter(x=>x.name==='Number')||[];
   const exact=productRows.length===1&&p.groupId===GROUP&&p.categoryId===3&&p.name===title&&
    nums.length===1&&nums[0].value===printedNumber;
   const finishBucket=printing.type==='normal'?'Normal':'Holofoil';
   const offers=exact?(prices.get(productId)||[]).filter(q=>q.subTypeName===finishBucket):[];
   const amount=offers.length===1?offers[0].marketPrice:null;
   let quote=positive(amount)?{amount,currency:'USD',source:SOURCE,updated:feed.updated,priority:1,productId,finishBucket,via:VIA}:null;
   const previousRows=isRecord(old,number,name)?(old.printingQuotes||[]).filter(r=>printingKey(r.printing)===printingKey(printing)):[];
   const last=previousRows.length===1?previousRows[0].quote:null;
   const keep=!quote&&(!ready||(exact&&offers.length<=1))&&last?.source===SOURCE&&last.via===VIA&&last.currency==='USD'&&
    last.productId===productId&&last.finishBucket===finishBucket&&positive(last.amount)&&fresh(last.updated,now);
   if(keep){quote=last;if(index===0)retained=true;}
   return {printing,quote,reason:quote?null:'verified_printing_quote_unavailable'};
  });
  // Don't erase an old, already-published estimate for a different variant
  // family on the first run if the new source hasn't loaded at all.
  if(!ready&&!rows[0].quote&&!old?.bwPromoPrintings&&card.quote&&printings.length>1)continue;
  const quote=rows[0].quote;
  const reason=quote?null:'verified_printing_quote_unavailable';
  snapshot.cards[id]={...card,quote,baseFinish:rows[0].printing.type,bwPromoPrintings:rows.map(r=>r.printing),
   printingQuotes:rows,printingQuotesVersion:252,retained,noFreshQuote:retained,
   checkedAt:retained?old.checkedAt:now,lastAttemptAt:now,rejectCachedQuote:true,identityStatus:'reviewed_bw_promo',
   noPriceReason:reason,marketMatchReason:reason,
   identityEvidence:{cardId:id,productId:printings[0][0],groupId:GROUP,url:'https://www.tcgplayer.com/product/'+printings[0][0],
    basis:'Reviewed English BW promo collector number, artwork, release and finish'}};
 }
 // English digital/gallery records exist, but their proposed physical
 // blister release was cancelled. No Japanese, proxy or fan-print quotes.
 for(const [number,name] of Object.entries(UNRELEASED_BW_PROMOS)){
  const id='bwp-'+number, card=snapshot.cards[id];
  if(!isRecord(card,number,name))continue;
  snapshot.cards[id]={...card,quote:null,printingQuotes:[],printingQuotesVersion:252,retained:false,noFreshQuote:false,rejectCachedQuote:true,
   checkedAt:now,lastAttemptAt:now,identityStatus:'unreleased_english_promo',
   identityEvidence:{cardId:id,productId:null,url:`https://bulbapedia.bulbagarden.net/wiki/${name}_(BW_Promo_${number.slice(2)})`,basis:'Planned but never issued as a physical English promo'},
   noPriceReason:'unreleased_english_promo',marketMatchReason:'unreleased_english_promo'};
 }
}
