// Cross-source identity fallback: never override an existing quote or conflict.
export function applyDevelopmentFallback(record, card, now, mapping, policy){
 if(!mapping || record.quote || policy || record.identityStatus==='conflict' || !record.baseFinish) return record;
 const entry=mapping.mappings?.[card.id];
 if(!entry || entry.setId!==card.set?.id || entry.name!==card.name || String(entry.number)!==String(card.localId||card.number)) return record;
 const pid=String(entry.tcgplayer||'');
 if(!/^[1-9]\d*$/.test(pid))return record;
 const finish=record.baseFinish;
 const bucket={normal:'normal',holo:'holofoil',reverse:'reverse-holofoil'}[finish];
 if(!bucket)return record;
 const variants=(card.variants_detailed||card.variantsDetailed||[]).filter(v=>v.type===finish && v.variantId!=='generated' && (!v.size||v.size==='standard') && (!v.languages?.length||v.languages.some(l=>/^en(?:-|$)/i.test(l))) && !v.staff && !v.foil && !v.subtype && !v.stamp?.length);
 const sources=variants.filter(v=>String(v.thirdParty?.tcgplayer||'')===pid).map(v=>v.pricing?.tcgplayer).filter(Boolean);
 const quotes=sources.filter(p=>p.unit==='USD' && String(p[bucket]?.productId||'')===pid && Number.isFinite(p[bucket]?.marketPrice) && p[bucket].marketPrice>0 && Number.isFinite(Date.parse(p.updated)) && Date.parse(p.updated)<=Date.parse(now) && Date.parse(now)-Date.parse(p.updated)<=7*86400000);
 if(!quotes.length || new Set(quotes.map(p=>p[bucket].marketPrice)).size!==1)return record;
 const p=quotes.sort((a,b)=>Date.parse(b.updated)-Date.parse(a.updated))[0];
 const quote={amount:p[bucket].marketPrice,currency:'USD',source:'TCGplayer market',updated:p.updated,priority:1,productId:Number(pid),finishBucket:bucket,via:'cross-source verified identity and exact provider printing'};
 const printingQuotes=(record.printingQuotes||[]).map(v=>v.printing.type===finish&&!v.printing.foil&&!v.printing.subtype&&!v.printing.stamp?.length&&v.printing.size==='standard'&&!v.quote?{...v,quote,reason:null}:v);
 return {...record,quote,printingQuotes,identityStatus:'cross_source_tcgplayer',noPriceReason:null,marketMatchReason:null,retained:false,noFreshQuote:false};
}
