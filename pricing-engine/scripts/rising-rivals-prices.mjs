// Reviewed Rising Rivals E4 references. IDs are not static price overrides.
// The numbered TCGdex printings link both marketplace IDs; the Cardmarket
// catalogue titles independently agree on the full set-specific move list.
// Each TCGplayer listing was also checked against its printed /111 number.
export const RISING_RIVALS_E4 = {
 16:["Bronzong E4",278590,"Bronzong [4] Lv.54 [Hand Refresh | Payback]",83999,"Bronzong E4",["normal","reverse"]],
 17:["Drapion E4",278591,"Drapion [4] Lv.53 [Body Slam | Mega Impact]",84925,"Drapion E4",["normal","reverse"]],
 18:["Espeon E4",278592,"Espeon [4] Lv.55 [Hypnosis | Psywave]",85330,"Espeon E4",["normal","reverse"]],
 20:["Gallade E4",278594,"Gallade [4] Lv.59 [Chop Up | Feint]",85608,"Gallade E4",["normal","reverse"]],
 23:["Golem E4",278597,"Golem [4] Lv.52 [Rage | Double-edge]",85830,"Golem E4",["normal","reverse"]],
 24:["Heracross E4",278598,"Heracross [4] Lv.51 [Focus Energy | Megahorn]",86068,"Heracross E4",["normal","reverse"]],
 28:["Mr. Mime E4",278602,"Mr. Mime [4] Lv.53 [Magic Heal | Barrier Attack]",87597,"Mr. Mime E4",["normal","reverse"]],
 32:["Rhyperior E4",278606,"Rhyperior [4] Lv. 55 [Double Lariat | Rock Tumble]",88748,"Rhyperior E4",["normal","reverse"]],
 35:["Vespiquen E4",278609,"Vespiquen [4] Lv.50 [Royal Gain | Leaf Needle]",90331,"Vespiquen E4",["normal","reverse"]],
 37:["Yanmega E4",278611,"Yanmega [4] Lv.49 [Skill Dive | Whirlwind]",90696,"Yanmega E4",["normal","reverse"]],
 38:["Alakazam E4",278612,"Alakazam [4] Lv.56 [Recover | Mysterious Beam]",83503,"Alakazam E4",["normal","reverse"]],
 42:["Hippowdon E4",278616,"Hippowdon [4] Lv.52 [Sand Armor | Bite and Crush]",86087,"Hippowdon E4",["normal","reverse"]],
 43:["Infernape E4",278617,"Infernape [4] Lv.55 [Split Bomb | High Jump Kick]",86279,"Infernape E4",["normal","reverse"]],
 48:["Scizor E4",278622,"Scizor [4] Lv.49 [Cut | Crushing Blow]",88966,"Scizor E4",["normal","reverse"]],
 54:["Whiscash E4",278628,"Whiscash [4] Lv.50 [Sleep Pulse | Earthquake]",90578,"Whiscash E4",["normal","reverse"]],
 60:["Flareon E4",278634,"Flareon [4] Lv.55 [Tackle | Fire Tail Slap]",85504,"Flareon E4",["normal","reverse"]],
 62:["Gliscor E4",278636,"Gliscor [4] Lv.53 [Irongrip | Loaded Needle]",85776,"Gliscor E4",["normal","reverse"]],
 65:["Houndoom E4",278639,"Houndoom [4] Lv.52 [Corner | Fire Fang]",86214,"Houndoom E4",["normal","reverse"]],
 103:["Alakazam E4 LV.X",278677,"Alakazam [4] LV.X [Damage Switch | Mind Shock]",83504,"Alakazam E4 Lv.X",["holo"]],
 106:["Gallade E4 LV.X",278680,"Gallade [4] LV.X [Blade Storm | Aimed Cut]",85609,"Gallade E4 Lv.X",["holo"]],
 108:["Infernape E4 LV.X",278682,"Infernape [4] LV.X [Intimidating Roar | Fire Spin]",86280,"Infernape E4 Lv.X",["holo"]],
};
const group=1367, expansion=1563, via='verified Rising Rivals E4 printing via TCGCSV';
const cmSource='Cardmarket trend', cmVia='Cardmarket daily extract';
const tcgSource='TCGplayer market';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const fresh=(updated,now)=>{
 const age=Date.parse(now)-Date.parse(updated);
 return age>=-3600000&&age<=7*86400000;
};
const exactPrinting=(p,type)=>p?.type===type&&p.size==='standard'&&!p.foil&&!p.subtype&&
 Array.isArray(p.stamp)&&p.stamp.length===0;

export async function fetchRisingRivalsPrices(fetchImpl=fetch,now=new Date().toISOString(),sourceGroup=group){
 const get=async path=>{
  const r=await fetchImpl('https://tcgcsv.com'+path,{signal:AbortSignal.timeout(12000),
   headers:{Accept:'*/*','User-Agent':'PokeRoulette-daily-price-snapshot/1'}});
  if(!r.ok)throw Error('TCGCSV '+r.status);
  return r;
 };
 try{
  const base='/tcgplayer/3/'+sourceGroup;
  const [stamp,p,m]=await Promise.all([get('/last-updated.txt'),get(base+'/products'),get(base+'/prices')]);
  const [updated,products,prices]=await Promise.all([stamp.text().then(t=>t.trim()),p.json(),m.json()]);
  const modified=m.headers.get('last-modified');
  if(!fresh(updated,now)||(modified&&!fresh(modified,now))||
   !products?.success||!prices?.success||!Array.isArray(products.results)||!Array.isArray(prices.results))return null;
  return {updated:new Date(Math.min(Date.parse(updated),modified?Date.parse(modified):Infinity)).toISOString(),
   products:products.results,prices:prices.results};
 }catch{return null;}
}

export function applyRisingRivalsPrices(snapshot,previous,directData,feed,now){
 const cmReady=fresh(directData?.updated,now)&&!!directData?.catalogue?.size;
 const tcgReady=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
 for(const [number,[name,cmId,cmName,tcgId,tcgName,types]] of Object.entries(RISING_RIVALS_E4)){
  const id='pl2-'+number,card=snapshot.cards[id],old=previous?.cards?.[id];
  const exactRecord=r=>r?.setId==='pl2'&&r.number===number&&r.name===name;
  if(!exactRecord(card))continue;

  const cm=cmReady?directData.catalogue.get(cmId):null;
  const cmExact=cm?.idProduct===cmId&&cm.idExpansion===expansion&&cm.name===cmName;
  const guide=cmExact?directData.guide?.get(cmId):null;
  const products=tcgReady?feed.products.filter(p=>p.productId===tcgId):[];
  const tcg=products[0],numbers=tcg?.extendedData?.filter(r=>r.name==='Number')||[];
  const tcgExact=products.length===1&&tcg.groupId===group&&tcg.categoryId===3&&tcg.name===tcgName&&
   numbers.length===1&&String(numbers[0].value).replace(/^0+(?=\d)/,'')===number+'/111';

  let mainQuote,retainedMain=false,changed=false;
  const rows=card.printingQuotes||[];
  const corrected=rows.map(row=>{
   const type=types.find(t=>exactPrinting(row.printing,t));
   if(!type||rows.filter(r=>exactPrinting(r.printing,type)).length!==1)return row;
   const fieldSuffix=type==='reverse'?'-holo':'';
   const finishBucket={normal:'Normal',holo:'Holofoil',reverse:'Reverse Holofoil'}[type];
   const fromCM=q=>q?.source===cmSource&&q.currency==='EUR'&&q.productId===cmId&&q.fieldSuffix===fieldSuffix&&q.via===cmVia;
   const fromTCG=q=>q?.source===tcgSource&&q.currency==='USD'&&q.productId===tcgId&&q.finishBucket===finishBucket&&q.via===via;
   const valid=q=>positive(q?.amount)&&fresh(q.updated,now);
   const price=guide?.idProduct===cmId?guide['trend'+fieldSuffix]:null;
   const markets=tcgExact?feed.prices.filter(p=>p.productId===tcgId&&p.subTypeName===finishBucket):[];
   const market=markets.length===1?markets[0].marketPrice:null;
   const oldRows=exactRecord(old)?old.printingQuotes?.filter(r=>exactPrinting(r.printing,type))||[]:[];
   const oldQuote=oldRows.length===1?oldRows[0].quote:null;
   const retainCM=!positive(price)&&(!cmReady||cmExact)&&fromCM(oldQuote)&&valid(oldQuote);
   const retainTCG=markets.length<=1&&(!tcgReady||tcgExact)&&fromTCG(oldQuote)&&valid(oldQuote);
   let retained=false;
   let quote;
   if(positive(price))quote={amount:price,currency:'EUR',source:cmSource,updated:directData.updated,
    priority:0,productId:cmId,fieldSuffix,via:cmVia};
   else if(positive(market))quote={amount:market,currency:'USD',source:tcgSource,updated:feed.updated,
    priority:1,productId:tcgId,finishBucket,via};
   else if(retainCM||retainTCG){quote=oldQuote;retained=true;}
   else if(cmExact&&guide?.idProduct===cmId&&positive(guide['avg30'+fieldSuffix]))
    quote={amount:guide['avg30'+fieldSuffix],currency:'EUR',source:'Cardmarket 30-day avg',
     updated:directData.updated,priority:2,productId:cmId,fieldSuffix,via:cmVia};
   if(!quote)return row;
   // Preserve a current correctly priced main record when this is only a Reverse repair.
   if(type===types[0]&&cmReady&&cmExact&&fromCM(card.quote)&&valid(card.quote)&&
     fromCM(row.quote)&&valid(row.quote)&&Date.parse(row.quote.updated)>=Date.parse(quote.updated))return row;
   if(type===types[0]){mainQuote=quote;retainedMain=retained;}
   changed=true;
   return {...row,quote,reason:null,retained};
  });
  if(!changed)continue;
  snapshot.cards[id]={...card,printingQuotes:corrected,printingQuotesVersion:252,...(mainQuote?{
   baseFinish:types[0],quote:mainQuote,retained:retainedMain,noFreshQuote:retainedMain,
   checkedAt:retainedMain?old.checkedAt:now,lastAttemptAt:now,rejectCachedQuote:true,
   identityStatus:'reviewed_rising_rivals',noPriceReason:null,marketMatchReason:null,
   identityEvidence:{cardId:id,productId:mainQuote.productId,
    url:mainQuote.currency==='EUR'?'https://api.tcgdex.net/v2/en/cards/'+id:'https://www.tcgplayer.com/product/'+tcgId,
    basis:'Rising Rivals printed number, exact card and separate market finish'}
  }:{})};
 }
}

const valueBoxGroup=2374;
const crackedVia='verified Rising Rivals Cracked Ice printing via TCGCSV';
// TCGdex's detailed RT printings each contain exactly one foil and both
// product IDs. In Cardmarket's guide only the foil sales/averages are populated
// for those products. Use the foil bucket, never the generic trend bucket.
export const RISING_RIVALS_ICE = {
 RT1:['Fan Rotom',85380,278570,'Fan Rotom Lv.46 [Fan Shift | Spin Storm | Air Slash]'],
 RT2:['Frost Rotom',85576,278569,'Frost Rotom Lv.46 [Frost Shift | Hail | Crushing Ice]'],
 RT3:['Heat Rotom',86043,278572,'Heat Rotom Lv.46 [Heat Shift | Warm Up | Heat Burn]'],
 RT4:['Mow Rotom',87584,278571,'Mow Rotom Lv.46 [Mow Shift | Slash | Mow Down]'],
 RT5:['Wash Rotom',90494,278573,'Wash Rotom Lv.46 [Wash Shift | Cleanse Away | Drain Wash]'],
 RT6:["Charon's Choice",84238,278574,"Charon's Choice"],
 60:['Flareon E4',272511],
 62:['Gliscor E4',272510]
};
export const fetchRisingRivalsValueBoxPrices=(fetchImpl=fetch,now=new Date().toISOString())=>
 fetchRisingRivalsPrices(fetchImpl,now,valueBoxGroup);

const crackedPrinting=()=>({type:'reverse',foil:'cracked-ice',subtype:'',size:'standard',stamp:[]});
const isCracked=p=>p?.type==='reverse'&&p.foil==='cracked-ice'&&p.size==='standard'&&!p.subtype&&
 Array.isArray(p.stamp)&&!p.stamp.length;
export function applyRisingRivalsCrackedIce(snapshot,previous,directData,rtMarket,boxMarket,now){
 const cmReady=fresh(directData?.updated,now)&&!!directData?.catalogue?.size;
 for(const [number,[name,tcgId,cmId,cmName]] of Object.entries(RISING_RIVALS_ICE)){
  const id='pl2-'+number, card=snapshot.cards[id],old=previous?.cards?.[id],sole=number.startsWith('RT');
  const exactRecord=r=>r?.setId==='pl2'&&r.number===number&&r.name===name;
  if(!exactRecord(card))continue;

  const cm=sole&&cmReady?directData.catalogue.get(cmId):null;
  const cmExact=cm?.idProduct===cmId&&cm?.idExpansion===expansion&&cm?.name===cmName;
  const guide=cmExact?directData.guide?.get(cmId):null;
  const cmFoil=guide?.idProduct===cmId&&guide?.avg==null&&positive(guide?.['avg-holo']);
  const cmQuote=(amount,average=false)=>({amount,currency:'EUR',source:average?'Cardmarket 30-day avg':cmSource,
   updated:directData.updated,priority:average?2:0,productId:cmId,fieldSuffix:'-holo',via:cmVia});

  const feed=sole?rtMarket:boxMarket, expectedGroup=sole?group:valueBoxGroup;
  const tcgReady=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
  const products=tcgReady?feed.products.filter(p=>p.productId===tcgId):[];
  const tcg=products[0], nums=tcg?.extendedData?.filter(x=>x.name==='Number')||[];
  const expectedName=sole?name:name+' - '+number+'/111 (Cracked Ice)';
  const expectedNumber=sole?number:number+'/111';
  const tcgExact=products.length===1&&tcg.groupId===expectedGroup&&tcg.categoryId===3&&tcg.name===expectedName&&
   nums.length===1&&String(nums[0].value).replace(/^0+(?=\d)/,'')===expectedNumber;
  const priceRows=tcgExact?feed.prices.filter(q=>q.productId===tcgId):[];
  // These exact products each contain just this finish. If the marketplace
  // starts returning additional buckets, do not guess how to split them.
  const finishBucket='Reverse Holofoil';
  const market=priceRows.length===1&&priceRows[0].subTypeName===finishBucket?priceRows[0].marketPrice:null;
  let quote=cmFoil&&positive(guide['trend-holo'])?cmQuote(guide['trend-holo']):
   positive(market)?{amount:market,currency:'USD',source:tcgSource,updated:feed.updated,priority:1,
    productId:tcgId,finishBucket,via:crackedVia}:
   cmFoil&&positive(guide['avg30-holo'])?cmQuote(guide['avg30-holo'],true):null;
  let retained=false;
  if(!quote&&exactRecord(old)){
   const rows=old.printingQuotes?.filter(r=>isCracked(r.printing))||[],last=rows.length===1?rows[0].quote:null;
   if(positive(last?.amount)&&fresh(last.updated,now)&&(
    (sole&&(!cmReady||(cmExact&&(!guide||guide.avg==null)))&&last.productId===cmId&&last.currency==='EUR'&&last.fieldSuffix==='-holo'&&
     last.via===cmVia&&[cmSource,'Cardmarket 30-day avg'].includes(last.source))||
    ((!tcgReady||(tcgExact&&!priceRows.length))&&last.productId===tcgId&&last.currency==='USD'&&
     last.finishBucket===finishBucket&&last.via===crackedVia&&last.source===tcgSource)
   )){quote=last;retained=true;}
  }
  const reason=quote?null:'verified_printing_quote_unavailable';
  const row={printing:crackedPrinting(),quote,reason,retained};
  const printingQuotes=sole?[row]:[...(card.printingQuotes||[]).filter(r=>!isCracked(r.printing)),row];
  snapshot.cards[id]={...card,printingQuotes,printingQuotesVersion:252,...(sole?{
   baseFinish:'reverse',quote,retained,noFreshQuote:retained,checkedAt:retained?old.checkedAt:now,lastAttemptAt:now,
   rejectCachedQuote:true,identityStatus:'reviewed_rising_rivals_cracked_ice',noPriceReason:reason,marketMatchReason:reason,
   identityEvidence:{cardId:id,productId:quote?.productId||null,
    url:quote?.currency==='EUR'?'https://api.tcgdex.net/v2/en/cards/'+id:'https://www.tcgplayer.com/product/'+tcgId,
    basis:'Exact sole Rising Rivals Cracked Ice printing and market finish'}
  }:{})};
 }
}
