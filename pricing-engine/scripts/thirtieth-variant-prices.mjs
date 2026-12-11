// English 30C alternates catalogued outside the main marketplace expansion.
// IDs and finish buckets are checked against the live source on every refresh.
// Set/card identity: https://pennysleeve.app/sets/english/30th-celebration
const set = '30th';
const base = 'https://tcgcsv.com';
const via = 'verified 30th Celebration variant via TCGCSV';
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
const clean = s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
const fresh = (stamp,now)=>{
 const age=Date.parse(now)-Date.parse(stamp);return age>=-3600000 && age<=7*86400000;
};
const valid = n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const identity = p=>JSON.stringify([p?.type,p?.foil||'',p?.subtype||'',p?.size||'standard',p?.stamp||[]]);
export async function fetchThirtiethVariantPrices(fetchImpl=fetch,now=new Date().toISOString()){
 const get=async path=>{
  const res=await fetchImpl(base+path,{signal:AbortSignal.timeout(12000),headers:{Accept:'*/*','User-Agent':'PokeRoulette-daily-price-snapshot/1'}});
  if(!res.ok)throw Error('TCGCSV '+res.status);
  return res;
 };
 const groups=[...new Set(printings.map(p=>p.group))];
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
 return Object.fromEntries(results.filter(Boolean));
}
export function applyThirtiethVariantPrices(snapshot,previous,feed,now){
 let priced=0,retained=0;
 for(const spec of printings){
  const {number,name,group,productId,printing,title,bucket}=spec;
  const id=set+'-'+number, card=snapshot.cards[id];
  const matchesIdentity=c=>c?.setId===set&&String(c.number).split('/')[0].padStart(3,'0')===number&&clean(c.name)===clean(name)&&
   c.identityStatus!=='conflict'&&c.noPriceReason!=='identity_conflict';
  if(!matchesIdentity(card))continue;
  const rows=card.printingQuotes||[], key=identity(printing);
  const matches=rows.filter(r=>identity(r.printing)===key);
  if(matches.length>1)continue;
  if(matches[0]?.quote && matches[0].quote.source!=='TCGplayer market')continue;
  const data=feed?.[group], old=previous?.cards?.[id];
  let quote=null,keep=false;
  if(data&&fresh(data.updated,now)){
   const products=data.products.filter(p=>p.productId===productId&&p.groupId===group&&p.categoryId===3&&
    clean(p.name)===clean(title)&&p.extendedData?.filter(v=>v.name==='Number'&&v.value===number+'/128').length===1);
   const quotes=data.prices.filter(q=>q.productId===productId&&q.subTypeName===bucket);
   if(products.length===1&&quotes.length===1&&valid(quotes[0].marketPrice))
    quote={amount:quotes[0].marketPrice,currency:'USD',source:'TCGplayer market',updated:data.updated,via,
      productId,finishBucket:bucket};
  }else if(matchesIdentity(old)){
   const prior=(old.printingQuotes||[]).filter(r=>identity(r.printing)===key);
   const q=prior.length===1?prior[0].quote:null;
   if(q?.via===via&&q.source==='TCGplayer market'&&q.currency==='USD'&&q.productId===productId&&q.finishBucket===bucket&&
     valid(q.amount)&&fresh(q.updated,now)){quote=q;keep=true;}
  }
  if(!quote)continue;
  const row={...matches[0],printing,quote,reason:null,retained:keep};
  snapshot.cards[id]={...card,printingQuotesVersion:Math.max(card.printingQuotesVersion||0,252),
    printingQuotes:matches.length?rows.map(r=>r===matches[0]?row:r):[...rows,row]};
  priced++;if(keep)retained++;
 }
 return {thirtiethVariantPrices:priced,thirtiethVariantPricesRetained:retained};
}
