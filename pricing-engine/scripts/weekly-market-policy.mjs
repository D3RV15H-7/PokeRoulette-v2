// Select a source only after the exact product and finish have been established.
// A free-standing product name (or shared reverse/foil bucket) is not proof.
export const weeklyMarketEvidence=Symbol('weeklyMarketEvidence');
const WEEKLY='Cardmarket 7-day avg',TREND='Cardmarket trend',TCG='TCGplayer market';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const fresh=(date,now)=>{const age=Date.parse(now)-Date.parse(date);return age>=-3600000&&age<=7*86400000;};
const equalQuote=(a,b)=>!!a&&!!b&&['amount','currency','source','productId','finishBucket'].every(k=>a[k]===b[k])&&
 (a.fieldSuffix||'')===(b.fieldSuffix||'');
const printingKey=p=>JSON.stringify([p?.type,p?.foil||'',p?.subtype||'',p?.size||'standard',[...(p?.stamp||[])].sort()]);
const plain=p=>!p?.foil&&!p?.subtype&&!p?.stamp?.length;
const exactHistory=(a,b)=>a&&b&&a.setId===b.setId&&a.number===b.number&&a.name===b.name&&a.identityStatus!=='conflict';
const pinned=(id,q)=>id.toLowerCase()==='xyp-xy176'||q?.source==='Cardmarket 30-day avg'&&q?.via?.includes('all languages');

export function trendProblem(trend,weekly,monthly,low){
 if(!positive(trend))return 'trend_missing';
 if(positive(low)&&trend*10<low&&[weekly,monthly].some(v=>positive(v)&&trend*10<v))return 'trend_far_below_market';
 if(positive(weekly)&&positive(monthly)&&Math.max(weekly,monthly)<=3*Math.min(weekly,monthly)&&trend>10*Math.max(weekly,monthly))return 'trend_far_above_market';
 return null;
}
export function usableWeekly(weekly,monthly,day,low){
 return positive(weekly)&&[monthly,day].some(n=>positive(n)&&Math.max(n,weekly)<=5*Math.min(n,weekly))&&
  !(positive(low)&&weekly*10<low&&positive(monthly)&&weekly*10<monthly);
}
const shinyFallbacks={
 'xy7-96':{cm:284277,tcg:101518,name:'Primal Kyogre EX',number:'96',cmName:'Primal Kyogre EX [Tidal Storm]'},
 'xy7-98':{cm:284279,tcg:101520,name:'M Rayquaza EX',number:'98',cmName:'MRayquaza EX [Emerald Break]'}
};
// Legacy TCGdex records for these eight original prints can retain the
// rejected amount but lose the product ID when the daily cache turns over.
// Each listing was confirmed against the numbered card and marketplace data.
// Never use these links for an explicit conflicting product or finish.
const legacyNominalListings={
 'dp4-5':['Pachirisu','5','holo',277907,1558,'Pachirisu Lv.30 [Call for Family | Smash Short]'],
 'ex12-8':['Lapras','8','holo',276885,1550,'Lapras [Support Navigation | Surf]'],
 'dp5-9':['Mewtwo','9','holo',278058,1559,'Mewtwo Lv.51 [Energy Absorption | Recover | Psyburn]'],
 'dp3-10':['Ho-Oh','10','holo',277763,1557,'Ho-Oh Lv.45 [Phoenix Turn | Rainbow Wing]'],
 'ex8-22':['Rayquaza','22','normal',276425,1546,'Rayquaza [Dragon Aura | Tumbling Attack]'],
 'ex15-28':['Dragonair δ','28','normal',277233,1553,'Dragonair δ Delta Species [Wrap | Horn Attack]'],
 'ex13-79':['Pikachu δ','79','normal',277049,1551,'Pikachu δ Delta Species [Tail Whap | Steel Headbutt]'],
 'ex8-91':['Space Center','91','normal',276494,1546,'Space Center']
};
const sourceMatches=(e,q)=>e&&(equalQuote(e.quote,q)||!e.quote&&!q);
function listing(id,card,row,direct,now){
 const q=row?row.quote:card.quote;
 const e=(row||card)[weeklyMarketEvidence];
 let market=null,tcg=null;
 if(q?.currency==='EUR'&&Number.isInteger(q.productId)){
  const g=direct?.guide?.get(q.productId);
  const field=q.source===WEEKLY?'avg7':q.source==='Cardmarket 30-day avg'?'avg30':'trend';
  const suffixes=['','-holo'].filter(s=>positive(q.amount)&&g?.[field+s]===q.amount);
  const suffix=['','-holo'].includes(q.fieldSuffix)?q.fieldSuffix:suffixes.length===1?suffixes[0]:null;
  if(suffix!==null)market={productId:q.productId,fieldSuffix:suffix};
 }
 if(!market&&q?.source===TCG&&q.currency==='USD'&&q.pricingPolicy?.cardmarketProductId)
  market={productId:q.pricingPolicy.cardmarketProductId,fieldSuffix:q.pricingPolicy.fieldSuffix};
 if(sourceMatches(e,q)){
  market??=e.market;
  tcg=e.tcg;
 }
 if(!market&&!row&&!q?.productId&&q?.source===TREND&&q.currency==='EUR'){
  const entry=legacyNominalListings[id];
  if(entry){
   const [name,number,finish,productId,expansionId,marketName]=entry,p=direct?.catalogue?.get(productId);
   if(card.setId===id.split('-')[0]&&card.name===name&&card.number===number&&card.baseFinish===finish&&
      p?.idExpansion===expansionId&&p.name===marketName&&q.amount===direct.guide?.get(productId)?.trend)
    market={productId,fieldSuffix:''};
  }
 }
 if(!row&&q?.source===TCG){
  const s=shinyFallbacks[id],p=s&&direct?.catalogue?.get(s.cm);
  if(s&&card.setId==='xy7'&&card.number===s.number&&card.name===s.name&&q.productId===s.tcg&&
      q.finishBucket==='Holofoil'&&p?.idExpansion===1660&&p.name===s.cmName)
   market={productId:s.cm,fieldSuffix:''};
 }
 if(q?.source===TCG&&fresh(q.updated,now)&&positive(q.amount))tcg=q;
 return {market,tcg};
}
function validMarket(m,direct){return m&&Number.isInteger(m.productId)&&['','-holo'].includes(m.fieldSuffix)&&direct?.catalogue?.has(m.productId);}
function sameMarket(q,m){return q?.currency==='EUR'&&q.productId===m.productId&&(q.fieldSuffix||'')===m.fieldSuffix;}
function validPolicyTcg(q,m,now){return q?.pricingPolicy?.cardmarketProductId===m.productId&&q.pricingPolicy.fieldSuffix===m.fieldSuffix&&q.source===TCG&&
 q.currency==='USD'&&positive(q.amount)&&fresh(q.updated,now)&&Number.isInteger(q.productId)&&!!q.finishBucket;}
function isPinned(card,id){return pinned(id,card.quote)||card.identityStatus==='reviewed_cardmarket_average';}

export function applyWeeklyMarketPolicy(snapshot,previous,direct,now=snapshot.generatedAt){
 const choices=[],claims=new Map();
 const bump=(k)=>claims.set(k,(claims.get(k)||0)+1);
 const add=(id,card,base,row,bindings=listing(id,card,row,direct,now))=>{
  const q=row?row.quote:card.quote;
  const {market,tcg}=bindings;
  const k=market?market.productId+'|'+market.fieldSuffix:null;
  if(k)bump(k);
  choices.push({card,id,base,row,q,market,tcg,k});
 };
 for(const [id,card] of Object.entries(snapshot.cards)){
  // Count a main quote and its mirrored printing row exactly once.
  const rows=card.printingQuotes||[], q=card.quote;
  const bindings=listing(id,card,null,direct,now);
  const ordinary=rows.filter(r=>r.printing?.type===card.baseFinish&&plain(r.printing));
  // Some old records carry the same base amount twice, once on a raw
  // intermediary quote and once on the exact-numbered printing with a SKU.
  const mirror=ordinary.length===1&&q?.source===TREND&&q.currency==='EUR'&&!q.productId&&
   ordinary[0].quote?.source===TREND&&ordinary[0].quote.currency==='EUR'&&ordinary[0].quote.amount===q.amount
   ?ordinary[0]:null;
  const mirrorMarket=mirror&&listing(id,card,mirror,direct,now).market;
  if(!bindings.market&&validMarket(mirrorMarket,direct))bindings.market=mirrorMarket;
  const sameMirror=mirror&&bindings.market&&sameMarket(mirror.quote,bindings.market)?mirror:null;
  const matches=rows.filter(r=>equalQuote(r.quote,q));
  const base=matches.find(r=>r.printing?.type===card.baseFinish&&plain(r.printing))||matches[0]||
   sameMirror||(!q?ordinary.find(r=>!r.quote):null);
  add(id,card,base,null,bindings);
  for(const row of rows)if(row!==base&&(!row.printing?.size||row.printing.size==='standard'))add(id,card,null,row);
 }
 const stats={weeklyFallbacks:0,marketFallbacks:0,trendRestored:0,outliersHeld:0};
 const ready=fresh(direct?.updated,now);
 for(const {card,id,base,row,q,market:m,tcg,k} of choices){
  if(card.identityStatus==='conflict'||card.noPriceReason==='identity_conflict'||
    card.noPriceReason==='unreleased_english_promo'||pinned(id,q)||(!row&&isPinned(card,id)))continue;
  const oldCard=previous?.cards?.[id];
  const matchingOld=exactHistory(card,oldCard)?oldCard:null;
  const old=row?matchingOld?.printingQuotes?.find(v=>printingKey(v.printing)===printingKey(row.printing))?.quote:matchingOld?.quote;
  const commit=(quote,reason)=>{
   if(row||base)Object.assign(row||base,{quote,reason:quote?null:reason});
   if(!row){
    Object.assign(card,{quote,rejectCachedQuote:true,noPriceReason:quote?null:reason,marketMatchReason:quote?null:reason});
    if(quote&&quote!==old)card.checkedAt=now;
   }
  };
  // An outage must not resurrect the prior nominal Trend. Keep the actual
  // date of a previously vetted quote, without borrowing any other product.
  if(!ready){
   const policyOld=old?.source===WEEKLY||old?.source===TCG&&old.pricingPolicy;
   if(policyOld&&fresh(old.updated,now)&&
     (!q||q.currency==='EUR'&&q.productId===(old.pricingPolicy?.cardmarketProductId||old.productId)&&
     (q.fieldSuffix||'')===(old.pricingPolicy?.fieldSuffix||old.fieldSuffix||'')&&Date.parse(q.updated)<=Date.parse(old.updated)))
    commit(old,null);
   continue;
  }
  if(!validMarket(m,direct)||claims.get(k)!==1)continue;

  const g=direct.guide?.get(m.productId)||{};
  const f=m.fieldSuffix, [trend,weekly,monthly,day,low]=['trend','avg7','avg30','avg1','low'].map(key=>g[key+f]);
  const problem=trendProblem(trend,weekly,monthly,low);
  // An intermediary's refresh time is not a new market observation.
  // Protect newer quotes only when the exact SKU/bucket is present and the
  // newer amount itself passes the outlier checks.
  if(sameMarket(q,m)&&q.source===TREND&&Date.parse(q.updated)>Date.parse(direct.updated)&&
    !trendProblem(q.amount,weekly,monthly,low))continue;
  const provenance={cardmarketProductId:m.productId,fieldSuffix:f};
  const euro=(amount,source,field)=>({amount,currency:'EUR',source,updated:direct.updated,priority:0,
    via:'Cardmarket daily extract',productId:m.productId,fieldSuffix:f,field,
    pricingPolicy:{...provenance,reason:problem}});
  if(!problem){
   // Do not change an existing independently curated quote on mere price drift.
   // Previously switched quotes can return to a normal Trend on this exact SKU.
   if(!q||q.source===WEEKLY||validPolicyTcg(q,m,now)){
    commit(euro(trend,TREND,'trend'),null);stats.trendRestored++;
   }
   continue;
  }
  if(usableWeekly(weekly,monthly,day,low)){
   commit(euro(weekly,WEEKLY,'avg7'),null);stats.weeklyFallbacks++;continue;
  }
  const fallback=tcg&&tcg.source===TCG&&tcg.currency==='USD'&&positive(tcg.amount)&&fresh(tcg.updated,now)&&
   Number.isInteger(tcg.productId)&&tcg.finishBucket?tcg:validPolicyTcg(old,m,now)?old:null;
  if(fallback){
   commit({...fallback,pricingPolicy:{...provenance,reason:problem}},null);stats.marketFallbacks++;continue;
  }
  if(sameMarket(old,m)&&old.source===WEEKLY&&fresh(old.updated,now)&&
     !(positive(low)&&old.amount*10<low&&positive(monthly)&&old.amount*10<monthly)){
   commit(old,null);continue;
  }
  // Never invent an alternate price or show a confirmed bad Trend. If
  // a valid previously selected TCGplayer quote still exists, leave it alone.
  if(q?.source===TCG)continue;
  commit(null,'weekly_or_exact_market_unavailable');stats.outliersHeld++;
 }
 return stats;
}
