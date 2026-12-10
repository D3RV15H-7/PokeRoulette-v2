import {fetchRisingRivalsPrices as fetchPokemonGroupPrices} from './rising-rivals-prices.mjs';

const group=1397, expansion=1537;
// Aquapolis uses separate Cardmarket product families for the same artwork.
// The 32-number Holo cohort (275041–275072) uniquely matches species and
// complete move signatures. Its normal twins were verified in the separate
// numbered cohort with the corresponding TCGplayer 1397 products. Merchant
// SKU evidence anchors H10/275051, H11/275050, H15/275055 and their regular
// companions, as well as #25/275097 and #37/275109. TCGdex's previous IDs
// frequently inverted the two, so those IDs aren't used as evidence.
// a/b numbers are distinct e-Reader printings, not finishes. Numbered
// merchant SKUs independently anchor 50a/b, 74a, 95b, 103a/b; the paired
// 74b and 95a IDs are the only other products of their signature in this set.
// In particular 74a and 95a do not precede their b variants in Cardmarket ID
// order. Fallbacks independently check the exact a/b number on TCGplayer.
// Other regular cards were checked against the numbered cohort and remain
// unchanged; Crystal Nidoking #150 is included for its contradictory cent trend.
export const AQUAPOLIS_PRINTINGS={
 "1":["Ampharos",275073,"Ampharos [Thundershock | Reflect Energy]",83536,"Ampharos","001/147",["normal","reverse"]],
 "2":["Arcanine",275074,"Arcanine [Extreme Speed | Fire Blow]",83575,"Arcanine","002/147",["normal","reverse"]],
 "3":["Ariados",275075,"Ariados [Gluey Slime | Spider Force]",83613,"Ariados","003/147",["normal","reverse"]],
 "4":["Azumarill",275076,"Azumarill [Bubble Turn | Aqua Sonic]",83680,"Azumarill","004/147",["normal","reverse"]],
 "5":["Bellossom",275077,"Bellossom [Flower Supplement | Knife Leaf]",83796,"Bellossom","005/147",["normal","reverse"]],
 "6":["Blissey",275078,"Blissey [Happy Healing | Smash Bomber]",83919,"Blissey","006/147",["normal","reverse"]],
 "8":["Electrode",275080,"Electrode [Super Dynamo | Swift]",85148,"Electrode","008/147",["normal","reverse"]],
 "10":["Entei",275082,"Entei [Pure Body | Burning Fang]",85268,"Entei","010/147",["normal","reverse"]],
 "11":["Espeon",275083,"Espeon [Energy Return | Damage Blast]",85318,"Espeon","011/147",["normal","reverse"]],
 "12":["Exeggutor",275084,"Exeggutor [Super Eggsplosion | Called Shot]",85354,"Exeggutor (12)","012/147",["normal","reverse"]],
 "15":["Houndoom",275087,"Houndoom [Fireworks | Dark Impact]",86203,"Houndoom (15)","015/147",["normal","reverse"]],
 "16":["Hypno",275088,"Hypno [Sleep Pendulum | Spiral Aura]",86249,"Hypno","016/147",["normal","reverse"]],
 "17":["Jumpluff",275089,"Jumpluff [Fluff | Cotton Punch]",86364,"Jumpluff","017/147",["normal","reverse"]],
 "19":["Kingdra",275091,"Kingdra [Water Cyclone | Rapids]",86443,"Kingdra (19)","019/147",["normal","reverse"]],
 "21":["Lanturn",275093,"Lanturn [Ion Coating | Electric Tackle]",86601,"Lanturn (21)","021/147",["normal","reverse"]],
 "22":["Magneton",275094,"Magneton [Magnetic Flow | Steel Wave]",87097,"Magneton","022/147",["normal","reverse"]],
 "23":["Muk",275095,"Muk [Heavyweight | Burning Sludge]",87620,"Muk","023/147",["normal","reverse"]],
 "24":["Nidoking",275096,"Nidoking [Earth Rage | Giant Horn]",87693,"Nidoking (24)","024/147",["normal","reverse"]],
 "25":["Ninetales",275097,"Ninetales [Miracle Tail | Roasting Heat]",87768,"Ninetales","025/147",["normal","reverse"]],
 "26":["Octillery",275098,"Octillery [Suction Cups | Smokescreen]",87829,"Octillery","026/147",["normal","reverse"]],
 "32":["Scizor",275104,"Scizor [Poison Resistance | Snatch | Heavy Metal]",88959,"Scizor","032/147",["normal","reverse"]],
 "34":["Slowking",275106,"Slowking [Bursting Hand | Shuffle Attack]",89313,"Slowking","034/147",["normal","reverse"]],
 "35":["Steelix",275107,"Steelix [Earth Rift | Iron Smash]",89560,"Steelix","035/147",["normal","reverse"]],
 "36":["Sudowoodo",275108,"Sudowoodo [Copy | Energy Draw]",89591,"Sudowoodo","036/147",["normal","reverse"]],
 "37":["Suicune",275109,"Suicune [Pure Body | Hypno Wave]",89600,"Suicune","037/147",["normal","reverse"]],
 "38":["Tentacruel",275110,"Tentacruel [Strange Tentacles | Poison Sting]",89872,"Tentacruel","038/147",["normal","reverse"]],
 "39":["Togetic",275111,"Togetic [Miracle Shift | Mini-Metronome]",89941,"Togetic","039/147",["normal","reverse"]],
 "40":["Tyranitar",275112,"Tyranitar [Destructive Roar | Tail Slap | Gigacrush]",90117,"Tyranitar","040/147",["normal","reverse"]],
 "41":["Umbreon",275113,"Umbreon [Dark Moon | Shadow Bind]",90143,"Umbreon","041/147",["normal","reverse"]],
 "42":["Victreebel",275114,"Victreebel [Fragrance Trap | Corrosive Acid]",90361,"Victreebel","042/147",["normal","reverse"]],
 "43":["Vileplume",275115,"Vileplume [Poison Scent | Addictive Pollen]",90378,"Vileplume","043/147",["normal","reverse"]],
 "44":["Zapdos",275116,"Zapdos [Anti-Lightning | Plasma | Lightning Storm]",90716,"Zapdos","044/147",["normal","reverse"]],
 "150":["Nidoking",275226,"Nidoking [Crystal Type | Poison Horn | Rolling Thunder]",87695,"Nidoking (150)","150/147",["holo"]],
 "50a":["Golduck",275122,"Golduck [Slash | Distortion Beam]",85813,"Golduck (50a)","050a/147",["normal","reverse"]],
 "50b":["Golduck",275123,"Golduck [Slash | Distortion Beam]",85814,"Golduck (50b)","050b/147",["normal","reverse"]],
 "74a":["Drowzee",275148,"Drowzee [Sleep Inducer | Tackle]",84971,"Drowzee (74a)","074a/147",["normal","reverse"]],
 "74b":["Drowzee",275147,"Drowzee [Sleep Inducer | Tackle]",84972,"Drowzee (74b)","074b/147",["normal","reverse"]],
 "95a":["Mr. Mime",275170,"Mr. Mime [Energy Barrier | Mind Shock]",87590,"Mr. Mime (95a)","095a/147",["normal","reverse"]],
 "95b":["Mr. Mime",275169,"Mr. Mime [Energy Barrier | Mind Shock]",87591,"Mr. Mime (95b)","095b/147",["normal","reverse"]],
 "103a":["Porygon",275179,"Porygon [Data Sort | Peck]",88306,"Porygon (103a)","103a/147",["normal","reverse"]],
 "103b":["Porygon",275178,"Porygon [Data Sort | Peck]",88307,"Porygon (103b)","103b/147",["normal","reverse"]],
 "H01":["Ampharos",275052,"Ampharos [Thundershock | Reflect Energy]",83537,"Ampharos (H1)","H01/H32",["holo"]],
 "H02":["Arcanine",275041,"Arcanine [Extreme Speed | Fire Blow]",83576,"Arcanine (H2)","H02/H32",["holo"]],
 "H03":["Ariados",275072,"Ariados [Gluey Slime | Spider Force]",83614,"Ariados (H3)","H03/H32",["holo"]],
 "H04":["Azumarill",275060,"Azumarill [Bubble Turn | Aqua Sonic]",83681,"Azumarill (H4)","H04/H32",["holo"]],
 "H05":["Bellossom",275059,"Bellossom [Flower Supplement | Knife Leaf]",83797,"Bellossom (H5)","H05/H32",["holo"]],
 "H06":["Blissey",275062,"Blissey [Happy Healing | Smash Bomber]",83920,"Blissey (H6)","H06/H32",["holo"]],
 "H07":["Electrode",275063,"Electrode [Super Dynamo | Swift]",85147,"Electrode (H7)","H07/H32",["holo"]],
 "H08":["Entei",275065,"Entei [Pure Body | Burning Fang]",85267,"Entei (H8)","H08/H32",["holo"]],
 "H09":["Espeon",275064,"Espeon [Energy Return | Damage Blast]",85317,"Espeon (H9)","H09/H32",["holo"]],
 "H10":["Exeggutor",275051,"Exeggutor [Super Eggsplosion | Called Shot]",85353,"Exeggutor (H10)","H10/H32",["holo"]],
 "H11":["Houndoom",275050,"Houndoom [Fireworks | Dark Impact]",86199,"Houndoom (H11)","H11/H32",["holo"]],
 "H12":["Hypno",275053,"Hypno [Sleep Pendulum | Spiral Aura]",86248,"Hypno (H12)","H12/H32",["holo"]],
 "H13":["Jumpluff",275054,"Jumpluff [Fluff | Cotton Punch]",86363,"Jumpluff (H13)","H13/H32",["holo"]],
 "H14":["Kingdra",275056,"Kingdra [Water Cyclone | Rapids]",86441,"Kingdra (H14)","H14/H32",["holo"]],
 "H15":["Lanturn",275055,"Lanturn [Ion Coating | Electric Tackle]",86599,"Lanturn (H15)","H15/H32",["holo"]],
 "H16":["Magneton",275049,"Magneton [Magnetic Flow | Steel Wave]",87094,"Magneton (H16)","H16/H32",["holo"]],
 "H17":["Muk",275048,"Muk [Heavyweight | Burning Sludge]",87619,"Muk (H17)","H17/H32",["holo"]],
 "H18":["Nidoking",275043,"Nidoking [Earth Rage | Giant Horn]",87692,"Nidoking (H18)","H18/H32",["holo"]],
 "H19":["Ninetales",275042,"Ninetales [Miracle Tail | Roasting Heat]",87767,"Ninetales (H19)","H19/H32",["holo"]],
 "H20":["Octillery",275044,"Octillery [Suction Cups | Smokescreen]",87828,"Octillery (H20)","H20/H32",["holo"]],
 "H21":["Scizor",275045,"Scizor [Poison Resistance | Snatch | Heavy Metal]",88957,"Scizor (H21)","H21/H32",["holo"]],
 "H22":["Slowking",275047,"Slowking [Bursting Hand | Shuffle Attack]",89312,"Slowking (H22)","H22/H32",["holo"]],
 "H23":["Steelix",275058,"Steelix [Earth Rift | Iron Smash]",89557,"Steelix (H23)","H23/H32",["holo"]],
 "H24":["Sudowoodo",275046,"Sudowoodo [Copy | Energy Draw]",89589,"Sudowoodo (H24)","H24/H32",["holo"]],
 "H25":["Suicune",275057,"Suicune [Pure Body | Hypno Wave]",89598,"Suicune (H25)","H25/H32",["holo"]],
 "H26":["Tentacruel",275061,"Tentacruel [Strange Tentacles | Poison Sting]",89871,"Tentacruel (H26)","H26/H32",["holo"]],
 "H27":["Togetic",275069,"Togetic [Miracle Shift | Mini-Metronome]",89940,"Togetic (H27)","H27/H32",["holo"]],
 "H28":["Tyranitar",275071,"Tyranitar [Destructive Roar | Tail Slap | Gigacrush]",90114,"Tyranitar (H28)","H28/H32",["holo"]],
 "H29":["Umbreon",275070,"Umbreon [Dark Moon | Shadow Bind]",90139,"Umbreon (H29)","H29/H32",["holo"]],
 "H30":["Victreebel",275068,"Victreebel [Fragrance Trap | Corrosive Acid]",90360,"Victreebel (H30)","H30/H32",["holo"]],
 "H31":["Vileplume",275066,"Vileplume [Poison Scent | Addictive Pollen]",90377,"Vileplume (H31)","H31/H32",["holo"]],
 "H32":["Zapdos",275067,"Zapdos [Anti-Lightning | Plasma | Lightning Storm]",90715,"Zapdos (H32)","H32/H32",["holo"]],
};
const via='verified Aquapolis printing via TCGCSV', cmVia='Cardmarket daily extract';
const checkedNominalTrends=new Set(['150:holo']);
const cmTrend='Cardmarket trend',cmAvg='Cardmarket 30-day avg',tcgMarket='TCGplayer market';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const fresh=(ts,now)=>{const age=Date.parse(now)-Date.parse(ts);return age>=-3600000&&age<=7*86400000;};
const plain=(p,type)=>p?.type===type&&!p.foil&&!p.subtype&&p.size==='standard'&&Array.isArray(p.stamp)&&!p.stamp.length;
export const fetchAquapolisPrices=(fetchImpl=fetch,now=new Date().toISOString())=>fetchPokemonGroupPrices(fetchImpl,now,group);

export function applyAquapolisPrices(snapshot,previous,directData,feed,now){
 const cmReady=fresh(directData?.updated,now)&&!!directData?.catalogue?.size;
 const tcgReady=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
 for(const [number,[name,cmId,cmName,tcgId,tcgName,tcgNumber,types]] of Object.entries(AQUAPOLIS_PRINTINGS)){
  const id='ecard2-'+number,card=snapshot.cards[id],old=previous?.cards?.[id];
  const isRecord=r=>r?.setId==='ecard2'&&r.number===number&&r.name===name;
  if(!isRecord(card))continue;
  // Preserve an independently verified same-run provider result if both
  // dedicated feeds are down. It is not a cached guess or a different finish.
  if(!cmReady&&!tcgReady&&card.identityStatus==='verified_tcgplayer'&&
    card.quote?.productId===tcgId&&card.quote.source===tcgMarket&&card.quote.currency==='USD'&&
    card.quote.finishBucket===types[0]&&positive(card.quote.amount)&&fresh(card.quote.updated,now))continue;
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
   lastAttemptAt:now,rejectCachedQuote:true,identityStatus:'reviewed_aquapolis',
   noPriceReason:reason,marketMatchReason:reason,
   identityEvidence:{cardId:id,productId:base?.productId||null,url:base?.currency==='USD'?
    'https://www.tcgplayer.com/product/'+tcgId:'https://www.cardmarket.com/en/Pokemon/Products?idProduct='+cmId,
    basis:'Aquapolis exact collector number, complete moves and separate market finish'}
  }:{})};
 }
}
