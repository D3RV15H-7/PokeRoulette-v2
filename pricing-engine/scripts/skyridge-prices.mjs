import {fetchRisingRivalsPrices as fetchPokemonGroupPrices} from './rising-rivals-prices.mjs';

const group=1372, expansion=1538;
// Reviewed against the numbered TCGdex cards, the exact collector-numbered
// TCGplayer group, and Cardmarket's title/move signatures. The block
// 275227–275258 contains all 32 H-numbered illustrations; each one has a
// unique move signature within that block. Their counterparts have separate
// product IDs outside it. Do not infer the mapping from relative prices.
// Cardmarket numbered pages and retailer SKU anchors (e.g. Gyarados H10
// 275237, Houndoom H11 275236 and Umbreon H30 275255) confirm the partition.
// TCGdex issue #2325 documents that source marketplace IDs were crossed.
export const SKYRIDGE_PRINTINGS={
 "H01":["Alakazam",275238,"Alakazam [Energy Jump | Psychic]",83498,"Alakazam (H1)","H01/H32",["holo"]],
 "2":["Alakazam",275260,"Alakazam [Energy Jump | Psychic]",83499,"Alakazam (2)","002/144",["normal","reverse"]],
 "H02":["Arcanine",275227,"Arcanine [Energy Recharge | Shake | White Flames]",83574,"Arcanine (H2)","H02/H32",["holo"]],
 "3":["Arcanine",275261,"Arcanine [Energy Recharge | Shake | White Flames]",83577,"Arcanine (3)","003/144",["normal","reverse"]],
 "H03":["Articuno",275258,"Articuno [Water Immunity | Freeze Solid | Ice Cyclone]",83644,"Articuno (H3)","H03/H32",["holo"]],
 "4":["Articuno",275262,"Articuno [Water Immunity | Freeze Solid | Ice Cyclone]",83645,"Articuno (4)","004/144",["normal","reverse"]],
 "H04":["Beedrill",275246,"Beedrill [Venom Spray | Needle Rush]",83764,"Beedrill (H4)","H04/H32",["holo"]],
 "5":["Beedrill",275263,"Beedrill [Venom Spray | Needle Rush]",83765,"Beedrill (5)","005/144",["normal","reverse"]],
 "H05":["Crobat",275245,"Crobat [Carry Off | Double Cross]",84483,"Crobat (H5)","H05/H32",["holo"]],
 "6":["Crobat",275264,"Crobat [Carry Off | Double Cross]",84484,"Crobat (6)","006/144",["normal","reverse"]],
 "H06":["Dewgong",275248,"Dewgong [Freeze Lock | Crushing Ice]",84785,"Dewgong (H6)","H06/H32",["holo"]],
 "7":["Dewgong",275265,"Dewgong [Freeze Lock | Crushing Ice]",84786,"Dewgong (7)","007/144",["normal","reverse"]],
 "H07":["Flareon",275249,"Flareon [Self-healing | Singe | Burn Booster]",85490,"Flareon (H7)","H07/H32",["holo"]],
 "8":["Flareon",275266,"Flareon [Self-healing | Singe | Burn Booster]",85491,"Flareon (8)","008/144",["normal","reverse"]],
 "H08":["Forretress",275251,"Forretress [Spinning Blow | Scatterbomb]",85543,"Forretress (H8)","H08/H32",["holo"]],
 "9":["Forretress",275267,"Forretress [Spinning Blow | Scatterbomb]",85544,"Forretress (9)","009/144",["normal","reverse"]],
 "H09":["Gengar",275250,"Gengar [Manipulate | Hydrokinesis]",85668,"Gengar (H9)","H09/H32",["holo"]],
 "10":["Gengar",275268,"Gengar [Manipulate | Hydrokinesis]",85669,"Gengar (10)","010/144",["normal","reverse"]],
 "H10":["Gyarados",275237,"Gyarados [Flame Vapor | Dragon's Vengeance]",85987,"Gyarados (H10)","H10/H32",["holo"]],
 "11":["Gyarados",275269,"Gyarados [Flame Vapor | Dragon's Vengeance]",85988,"Gyarados (11)","011/144",["normal","reverse"]],
 "H11":["Houndoom",275236,"Houndoom [Ambush | Lonely Fang]",86200,"Houndoom (H11)","H11/H32",["holo"]],
 "12":["Houndoom",275270,"Houndoom [Ambush | Lonely Fang]",86201,"Houndoom (12)","012/144",["normal","reverse"]],
 "H12":["Jolteon",275239,"Jolteon [Self-healing | Thundershock | Thunderspark]",86337,"Jolteon (H12)","H12/H32",["holo"]],
 "13":["Jolteon",275271,"Jolteon [Self-healing | Thundershock | Thunderspark]",86338,"Jolteon (13)","013/144",["normal","reverse"]],
 "H13":["Kabutops",275240,"Kabutops [Primal Aura | Dual Cut]",86391,"Kabutops (H13)","H13/H32",["holo"]],
 "14":["Kabutops",275272,"Kabutops [Primal Aura | Dual Cut]",86392,"Kabutops (14)","014/144",["normal","reverse"]],
 "H14":["Ledian",275242,"Ledian [Pollen Shield | Swift]",86690,"Ledian (H14)","H14/H32",["holo"]],
 "15":["Ledian",275273,"Ledian [Pollen Shield | Swift]",86691,"Ledian (15)","015/144",["normal","reverse"]],
 "H15":["Machamp",275241,"Machamp [Immunity | Drag Off | Hurricane Punch]",86958,"Machamp (H15)","H15/H32",["holo"]],
 "16":["Machamp",275274,"Machamp [Immunity | Drag Off | Hurricane Punch]",86959,"Machamp (16)","016/144",["normal","reverse"]],
 "H16":["Magcargo",275235,"Magcargo [Eruption | Fire Stream]",87008,"Magcargo (H16)","H16/H32",["holo"]],
 "17":["Magcargo",275276,"Magcargo [Eruption | Fire Stream]",87009,"Magcargo (17)","017/144",["normal","reverse"]],
 "H17":["Magcargo",275234,"Magcargo [Streaming Mantle | Crushing Lava]",87010,"Magcargo (H17)","H17/H32",["holo"]],
 "18":["Magcargo",275275,"Magcargo [Streaming Mantle | Crushing Lava]",87011,"Magcargo (18)","018/144",["normal","reverse"]],
 "H18":["Magneton",275229,"Magneton [Attract Energy | Electric Blast]",87095,"Magneton (H18)","H18/H32",["holo"]],
 "19":["Magneton",275277,"Magneton [Attract Energy | Electric Blast]",87089,"Magneton (19)","019/144",["normal","reverse"]],
 "H19":["Magneton",275228,"Magneton [Bounce Off | Magnetic Wave]",87096,"Magneton (H19)","H19/H32",["holo"]],
 "20":["Magneton",275278,"Magneton [Bounce Off | Magnetic Wave]",87090,"Magneton (20)","020/144",["normal","reverse"]],
 "H20":["Moltres",275230,"Moltres [Fire Immunity | Collect Fire | Burning Tail]",87556,"Moltres (H20)","H20/H32",["holo"]],
 "21":["Moltres",275279,"Moltres [Fire Immunity | Collect Fire | Burning Tail]",87558,"Moltres","021/144",["normal","reverse"]],
 "H21":["Nidoqueen",275231,"Nidoqueen [Evolution Helper | Double Claw]",87703,"Nidoqueen (H21)","H21/H32",["holo"]],
 "22":["Nidoqueen",275280,"Nidoqueen [Evolution Helper | Double Claw]",87704,"Nidoqueen (22)","022/144",["normal","reverse"]],
 "H22":["Piloswine",275233,"Piloswine [Freezing Breath | Trample]",88112,"Piloswine (H22)","H22/H32",["holo"]],
 "24":["Piloswine",275301,"Piloswine [Freezing Breath | Trample]",88113,"Piloswine (24)","024/144",["normal","reverse"]],
 "H23":["Politoed",275244,"Politoed [Sudden Growth | Frog Hop | Energy Splash]",88247,"Politoed (H23)","H23/H32",["holo"]],
 "25":["Politoed",275283,"Politoed [Sudden Growth | Frog Hop | Energy Splash]",88248,"Politoed (25)","025/144",["normal","reverse"]],
 "H24":["Poliwrath",275232,"Poliwrath [Strange Spiral | Spiral Punch]",88272,"Poliwrath (H24)","H24/H32",["holo"]],
 "26":["Poliwrath",275284,"Poliwrath [Strange Spiral | Spiral Punch]",88273,"Poliwrath (26)","026/144",["normal","reverse"]],
 "H25":["Raichu",275243,"Raichu [Zzzap | Lightning Storm]",88502,"Raichu (H25)","H25/H32",["holo"]],
 "27":["Raichu",275285,"Raichu [Zzzap | Lightning Storm]",88503,"Raichu (27)","027/144",["normal","reverse"]],
 "H26":["Raikou",275247,"Raikou [Pure Body | Lightning Sphere]",88531,"Raikou (H26)","H26/H32",["holo"]],
 "28":["Raikou",275286,"Raikou [Pure Body | Lightning Sphere]",88532,"Raikou","028/144",["normal","reverse"]],
 "H27":["Rhydon",275257,"Rhydon [Stomp | Giant Tail]",88728,"Rhydon (H27)","H27/H32",["holo"]],
 "29":["Rhydon",275287,"Rhydon [Stomp | Giant Tail]",88729,"Rhydon (29)","029/144",["normal","reverse"]],
 "H28":["Starmie",275254,"Starmie [Energy Burst | Star Back]",89528,"Starmie (H28)","H28/H32",["holo"]],
 "30":["Starmie",275288,"Starmie [Energy Burst | Star Back]",89529,"Starmie (30)","030/144",["normal","reverse"]],
 "H29":["Steelix",275256,"Steelix [Rare Metal | Squeeze | Metal Tail]",89558,"Steelix (H29)","H29/H32",["holo"]],
 "31":["Steelix",275289,"Steelix [Rare Metal | Squeeze | Metal Tail]",89559,"Steelix (31)","031/144",["normal","reverse"]],
 "H30":["Umbreon",275255,"Umbreon [Dark Gaze | Sharp Claws]",90140,"Umbreon (H30)","H30/H32",["holo"]],
 "32":["Umbreon",275290,"Umbreon [Dark Gaze | Sharp Claws]",90141,"Umbreon (32)","032/144",["normal","reverse"]],
 "H31":["Vaporeon",275252,"Vaporeon [Self-healing | Hypnosplash | Aqua Trick]",90280,"Vaporeon (H31)","H31/H32",["holo"]],
 "33":["Vaporeon",275291,"Vaporeon [Self-healing | Hypnosplash | Aqua Trick]",90281,"Vaporeon","033/144",["normal","reverse"]],
 "H32":["Xatu",275253,"Xatu [Synchronicity | Warp Hole]",90658,"Xatu (H32)","H32/H32",["holo"]],
 "35":["Xatu",275293,"Xatu [Synchronicity | Warp Hole]",90659,"Xatu (35)","035/144",["normal","reverse"]],
 "81":["Nidoran ♀",275339,"Nidoran [F] [Call for Family | Scratch | e-card]",87714,"Nidoran F (81)","081/144",["normal","reverse"]],
 "82":["Nidoran ♀",275340,"Nidoran [F] [Poison Sting | e-card]",87716,"Nidoran F (82)","082/144",["normal","reverse"]],
 // Exact printings with contradictory nominal Cardmarket trends.
 "52":["Dugtrio",275310,"Dugtrio [Burrow | Dig Under]",84999,"Dugtrio","052/144",["reverse"]],
 "66":["Houndour",275324,"Houndour [Retaliate | Fireworks]",86220,"Houndour","066/144",["reverse"]],
 "97":["Skarmory",275355,"Skarmory [Double Peck | Spinning Head]",89236,"Skarmory","097/144",["reverse"]],
 "118":["Zubat",275375,"Zubat [Wing Attack | Poison Spray]",90769,"Zubat (118)","118/144",["normal"]],
 "99":["Slugma",275356,"Slugma [Singe | e-card]",89339,"Slugma (99)","099/144",["reverse"]],
 "147":["Crobat",275405,"Crobat [Crystal Type | Poison Flame | Squared Attack]",84485,"Crobat (147)","147/144",["reverse"]],
 "150":["Kabutops",275408,"Kabutops [Crystal Type | Draining Cut | Triple Cutter]",86396,"Kabutops (150)","150/144",["reverse"]],
};
const via='verified Skyridge printing via TCGCSV', cmVia='Cardmarket daily extract';
const checkedNominalTrends=new Set(['52:reverse','66:reverse','97:reverse','118:normal']);
const cmTrend='Cardmarket trend',cmAvg='Cardmarket 30-day avg',tcgMarket='TCGplayer market';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const fresh=(ts,now)=>{const age=Date.parse(now)-Date.parse(ts);return age>=-3600000&&age<=7*86400000;};
const plain=(p,type)=>p?.type===type&&!p.foil&&!p.subtype&&p.size==='standard'&&Array.isArray(p.stamp)&&!p.stamp.length;
export const fetchSkyridgePrices=(fetchImpl=fetch,now=new Date().toISOString())=>fetchPokemonGroupPrices(fetchImpl,now,group);

export function applySkyridgePrices(snapshot,previous,directData,feed,now){
 const cmReady=fresh(directData?.updated,now)&&!!directData?.catalogue?.size;
 const tcgReady=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
 for(const [number,[name,cmId,cmName,tcgId,tcgName,tcgNumber,types]] of Object.entries(SKYRIDGE_PRINTINGS)){
  const id='ecard3-'+number,card=snapshot.cards[id],old=previous?.cards?.[id];
  const isRecord=r=>r?.setId==='ecard3'&&r.number===number&&r.name===name;
  if(!isRecord(card))continue;
  const cm=cmReady?directData.catalogue.get(cmId):null;
  const cmExact=cm?.idProduct===cmId&&cm.idExpansion===expansion&&cm.name===cmName;
  const guide=cmExact?directData.guide?.get(cmId):null;
  const products=tcgReady?feed.products.filter(p=>p.productId===tcgId):[];
  const tcg=products[0], nums=tcg?.extendedData?.filter(n=>n.name==='Number')||[];
  const tcgExact=products.length===1&&tcg.groupId===group&&tcg.categoryId===3&&tcg.name===tcgName&&
   nums.length===1&&nums[0].value===tcgNumber;
  const rows=card.printingQuotes||[];
  let base,baseRetained=false;
  // H-numbers are the single illustrated Holo. Standard-numbered cards in
  // the paired sweep have a separate main and Reverse. Leave named, stamped
  // and promo alternatives alone in all cases.
  const baseType=types.includes('holo')?'holo':types.includes('normal')?'normal':null;
  const replacements=new Map();
  for(const type of types){
   const fieldSuffix=type==='reverse'?'-holo':'';
   const bucket={holo:'Holofoil',normal:'Normal',reverse:'Reverse Holofoil'}[type];
   const market=tcgExact?feed.prices.filter(q=>q.productId===tcgId&&q.subTypeName===bucket):[];
   const trend=guide?.idProduct===cmId?guide['trend'+fieldSuffix]:null;
   const avg=guide?.idProduct===cmId?guide['avg30'+fieldSuffix]:null;
   const low=guide?.idProduct===cmId?guide['low'+fieldSuffix]:null;
   // A cents-only number contradicted by both the same-finish listing floor
   // and rolling average is not a usable trend for these reviewed printings.
   const checked=checkedNominalTrends.has(number+':'+type);
   const nominal=checked&&positive(trend)&&trend<0.10&&low>trend*10&&avg>trend*10;
   const cmQuote=(amount,average=false)=>({amount,currency:'EUR',source:average?cmAvg:cmTrend,
    updated:directData.updated,priority:average?2:0,productId:cmId,fieldSuffix,via:cmVia});
   let quote=positive(trend)&&!nominal?cmQuote(trend):
    market.length===1&&positive(market[0].marketPrice)?{amount:market[0].marketPrice,currency:'USD',
     source:tcgMarket,updated:feed.updated,priority:1,productId:tcgId,finishBucket:bucket,via}:null;
   let retained=false;
   if(!quote&&isRecord(old)){
    const previousRows=old.printingQuotes?.filter(r=>plain(r.printing,type))||[];
    const last=previousRows.length===1?previousRows[0].quote:null;
    if(positive(last?.amount)&&fresh(last.updated,now)&&(
     ((!cmReady||cmExact)&&last.currency==='EUR'&&last.productId===cmId&&last.fieldSuffix===fieldSuffix&&last.via===cmVia&&[cmTrend,cmAvg].includes(last.source)&&
      !(checked&&last.source===cmTrend&&last.amount<0.10))||
     ((!tcgReady||(tcgExact&&market.length<=1))&&last.currency==='USD'&&last.productId===tcgId&&
      last.finishBucket===bucket&&last.via===via&&last.source===tcgMarket)
    )){quote=last;retained=true;}
   }
   if(!quote&&positive(avg))quote=cmQuote(avg,true);
   if(type===baseType){base=quote;baseRetained=retained;}
   replacements.set(type,{printing:{type,foil:'',subtype:'',size:'standard',stamp:[]},quote,
    reason:quote?null:'verified_printing_quote_unavailable',retained});
  }
  const printingQuotes=[...replacements.values(),...rows.filter(r=>!types.some(t=>plain(r.printing,t)))];
  const reason=base?null:'verified_printing_quote_unavailable';
  snapshot.cards[id]={...card,printingQuotes,printingQuotesVersion:252,...(baseType?{
   baseFinish:baseType,quote:base,retained:baseRetained,noFreshQuote:baseRetained,checkedAt:baseRetained?old.checkedAt:now,
   lastAttemptAt:now,rejectCachedQuote:true,identityStatus:'reviewed_skyridge',
   noPriceReason:reason,marketMatchReason:reason,
   identityEvidence:{cardId:id,productId:base?.productId||null,url:base?.currency==='USD'?
    'https://www.tcgplayer.com/product/'+tcgId:'https://www.cardmarket.com/en/Pokemon/Products?idProduct='+cmId,
    basis:'Skyridge exact collector number, complete moves and separate market finish'}
  }:{})};
 }
}
