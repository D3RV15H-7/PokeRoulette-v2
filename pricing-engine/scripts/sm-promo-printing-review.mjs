import {SM_PROMO_PRINTINGS} from './sm-promo-printing-catalogue.mjs';

// TCGplayer distinguishes these exact English printings (group 1861).
// A general Holofoil quote on its own cannot price a separate stamp or foil.
const verified={
 SM04:[['Non Holo',147224,'Pikachu - SM04 (Target Non-Holo)','Normal']],
 SM51:[['Non Holo',139102,'Alolan Meowth - SM51','Normal']],
 SM170:[['Cosmos Holo',190940,'Detective Pikachu - SM170','Holofoil'],['Sheen Holo · Stamp (Detective Pikachu)',206823,'Detective Pikachu - SM170 (Stamped)','Holofoil']],
 SM190:[['Sheen Holo',189805,'Detective Pikachu - SM190','Holofoil'],['Water Web Holo · Stamp (Detective Pikachu)',196992,'Detective Pikachu - SM190 (Stamped)','Holofoil']],
 SM198:[['Cosmos Holo',188320,'Bulbasaur - SM198 (In-Store Event Promo)','Holofoil'],['Sheen Holo · Stamp (Detective Pikachu)',206824,'Bulbasaur - SM198 (Detective Pikachu Stamped)','Holofoil']],
 SM199:[['Cosmos Holo',188321,'Psyduck - SM199 (In-Store Event Promo)','Holofoil'],['Sheen Holo · Stamp (Detective Pikachu)',206825,'Psyduck - SM199 (Detective Pikachu Stamped)','Holofoil']],
 SM200:[['Cosmos Holo',188322,'Snubbull - SM200 (In-Store Event Promo)','Holofoil'],['Sheen Holo · Stamp (Detective Pikachu)',206826,'Snubbull - SM200 (Detective Pikachu Stamped)','Holofoil']]
};
const via='verified exact Sun & Moon Promo printing via TCGCSV';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const fresh=(date,now)=>{const age=Date.parse(now)-Date.parse(date);return age>=-3600000&&age<=7*86400000;};
const key=p=>JSON.stringify([p?.type,p?.foil||'',p?.subtype||'',p?.size||'standard',p?.stamp||[]]);

export function applySmPromoPrintingReview(snapshot,previous,feed,now){
 const ready=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
 const totals={smPromoReviewed:0,smPromoExactPrintingPrices:0};
 for(const [number,[name,reviewed]] of Object.entries(SM_PROMO_PRINTINGS)){
  const id='smp-'+number,card=snapshot.cards[id],old=previous?.cards?.[id];
  const exact=r=>r?.setId==='smp'&&r.name===name&&r.number===number;
  if(!exact(card))continue;
  const printings=reviewed.map(([type,foil,stamp,label])=>({printing:{type,foil,stamp:stamp?[stamp]:[],size:'standard',subtype:''},label}));
  const [base]=printings,baseProof=verified[number]?.some(r=>r[0]===base.label)===true;
  const prices=[...(card.printingQuotes||[])];
  let main={};
  for(const [label,productId,expectedName,bucket] of verified[number]||[]){
   const matched=printings.filter(r=>r.label===label);
   if(matched.length!==1)continue;
   const [{printing}]=matched;
   const ps=ready?feed.products.filter(x=>x.productId===productId):[], [p]=ps;
   const ns=p?.extendedData?.filter(x=>x.name==='Number')||[];
   const product=ps.length===1&&p.categoryId===3&&p.groupId===1861&&p.name===expectedName&&
    ns.length===1&&ns[0].value===number;
   const buckets=product?feed.prices.filter(x=>x.productId===productId&&x.subTypeName===bucket):[];
   const prior=exact(old)?old.printingQuotes?.filter(r=>key(r.printing)===key(printing)):null;
   const saved=prior?.length===1?prior[0].quote:null;
   const usePrior=(!ready||product&&buckets.length<=1)&&saved?.productId===productId&&saved.source==='TCGplayer market'&&
    saved.currency==='USD'&&saved.finishBucket===bucket&&saved.via===via&&positive(saved.amount)&&fresh(saved.updated,now);
   const quote=buckets.length===1&&positive(buckets[0].marketPrice)?{
    amount:buckets[0].marketPrice,currency:'USD',source:'TCGplayer market',productId,finishBucket:bucket,updated:feed.updated,priority:1,via
   }:usePrior?saved:null;
   for(let i=prices.length-1;i>=0;i--)if(key(prices[i].printing)===key(printing))prices.splice(i,1);
   prices.push({printing,quote,reason:quote?null:'exact_promo_printing_quote_unavailable'});
   if(quote){
    totals.smPromoExactPrintingPrices++;
    if(key(printing)===key(base.printing))main={quote,baseFinish:printing.type,rejectCachedQuote:true};
   }
  }
  const existingExact=prices.some(r=>key(r.printing)===key(base.printing)&&r.quote&&r.quote===card.quote);
  snapshot.cards[id]={...card,...main,printingQuotes:prices,printingQuotesVersion:252,
   reviewedSunMoonPrintings:{base:base.printing.type,reverse:false,promo:true,labelOnly:!baseProof&&!existingExact,printings}};
  totals.smPromoReviewed++;
 }
 return totals;
}
