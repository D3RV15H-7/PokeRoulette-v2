import {fetchRisingRivalsPrices as fetchPokemonGroupPrices} from './rising-rivals-prices.mjs';

// Exact numbered, dedicated event products. Their Normal buckets price
// non-holo event cards, not the regular Normal or booster Reverse printings.
// The title/number and scans distinguish the two event Dittos.
export const EX_DELTA_EVENTS={
 '49':['Metang δ','pre-release',1423,232882,'Metang (Delta Species) - 49/113 (Prerelease)','49/113'],
 '61':['Ditto','origins',1423,236461,'Ditto - 61/113 (Origins International Game Expo 2007)','61/113'],
 '64':['Ditto','games-expo',2374,232887,'Ditto (Squirtle) - 64/113 (Games Expo 2007)','064/113'],
};
const via='verified EX Delta Species event printing via TCGCSV',source='TCGplayer market';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const fresh=(updated,now)=>{const age=Date.parse(now)-Date.parse(updated);return age>=-3600000&&age<=7*86400000;};
const groups=[1423,2374];
export async function fetchExDeltaEventPrices(fetchImpl=fetch,now=new Date().toISOString()){
 return Object.fromEntries(await Promise.all(groups.map(async group=>[group,await fetchPokemonGroupPrices(fetchImpl,now,group)])));
}

export function applyExDeltaEventPrices(snapshot,previous,feeds,now){
 for(const [number,[name,stamp,group,productId,title,printed]] of Object.entries(EX_DELTA_EVENTS)){
  const id='ex11-'+number,card=snapshot.cards[id],old=previous?.cards?.[id];
  const exactCard=c=>c?.setId==='ex11'&&c.number===number&&c.name===name;
  if(!exactCard(card))continue;
  const feed=feeds?.[group],ready=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
  const products=ready?feed.products.filter(x=>x.productId===productId):[],p=products[0],nums=p?.extendedData?.filter(e=>e.name==='Number')||[];
  const exact=products.length===1&&p.groupId===group&&p.categoryId===3&&p.name===title&&nums.length===1&&nums[0].value===printed;
  const prices=exact?feed.prices.filter(q=>q.productId===productId&&q.subTypeName==='Normal'):[];
  const amt=prices.length===1?prices[0].marketPrice:null;
  const exactPrinting=(x,legacy=false)=>x?.size==='standard'&&!x.foil&&!x.subtype&&
     x.stamp?.length===1&&x.stamp[0]===stamp&&(x.type==='normal'||legacy&&number==='49'&&x.type==='holo');
  const prev=exactCard(old)?old.printingQuotes?.filter(r=>exactPrinting(r.printing))||[]:[];
  const last=prev.length===1?prev[0].quote:null;
  const retain=!positive(amt)&&(!ready||exact&&prices.length<=1)&&last?.source===source&&last.currency==='USD'&&last.via===via&&
    last.productId===productId&&last.finishBucket==='Normal'&&fresh(last.updated,now)&&positive(last.amount);
  const quote=positive(amt)?{amount:amt,currency:'USD',source,updated:feed.updated,priority:1,productId,finishBucket:'Normal',via}:(retain?last:null);
  const rows=(card.printingQuotes||[]).filter(r=>!exactPrinting(r.printing,true));
  rows.push({printing:{type:'normal',foil:'',subtype:'',size:'standard',stamp:[stamp]},quote,
    reason:quote?null:'verified_printing_quote_unavailable',retained:retain});
  snapshot.cards[id]={...card,printingQuotes:rows,printingQuotesVersion:252};
 }
}
