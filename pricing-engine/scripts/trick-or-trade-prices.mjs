// Checked against the Cardmarket singles catalogue and TCGplayer numbered
// Trick or Trade checklists (TCGCSV groups 3179, 23266, 23561). No prices are
// stored here. Six 2024 names have duplicate Cardmarket product identities;
// these use an independently verified TCGplayer Cosmos Holo fallback below.
const sets={
 tot22:{name:"Trick or Trade 2022",expansion:5138,group:3179,cards:{
  "tot22-trevenant":["Trevenant","15","015/192","holo","",283793,671591,"Trevenant [Seed Bomb | Shadow Cage]","trend"],
  "tot22-phantump":["Phantump","16","016/264","normal","",283826,671590,"Phantump [Tackle | Seed Bomb]","trend"],
  "tot22-hatenna":["Hatenna","18","018/073","normal","",283833,671596,"Hatenna [Stampede | Magical Shot]","trend"],
  "tot22-litwick":["Litwick","31","031/192","normal","",283824,671587,"Litwick [Scorch]","trend"],
  "tot22-lampent":["Lampent","32","032/192","normal","",283825,671588,"Lampent [Top Entry | Reignite]","trend"],
  "tot22-chandelure":["Chandelure","33","033/192","holo","",283790,671589,"Chandelure [Protective Glow | Mirage Flare]","trend"],
  "tot22-pikachu":["Pikachu","49","049/203","normal","",283805,671571,"Pikachu [Energize | Electro Ball]","trend"],
  "tot22-gastly":["Gastly","55","055/198","normal","",283811,671574,"Gastly [Sleep Pulse]","trend"],
  "tot22-haunter":["Haunter","56","056/198","normal","",283812,671575,"Haunter [Will-O-Wisp]","trend"],
  "tot22-mewtwo":["Mewtwo","56","056/172","holo","",283785,671577,"Mewtwo [Life Sucker | Psyburn]","trend"],
  "tot22-gengar":["Gengar","57","057/198","holo","",283766,671576,"Gengar [Last Gift | Pain Burst]","trend"],
  "tot22-misdreavus":["Misdreavus","58","058/189","normal","",283820,671581,"Misdreavus [Mumble]","trend"],
  "tot22-mismagius":["Mismagius","59","059/189","holo","",283786,671582,"Mismagius [Ominous Prose | Psybeam]","trend"],
  "tot22-duskull":["Duskull","60","060/172","normal","",283821,671583,"Duskull [Perplex]","trend"],
  "tot22-dusclops":["Dusclops","61","061/172","normal","",283822,671584,"Dusclops [Fade to Black]","trend"],
  "tot22-dusknoir":["Dusknoir","62","062/172","holo","",283787,671585,"Dusknoir [Special Transfer | Devour Soul]","trend"],
  "tot22-cubone":["Cubone","69","069/163","normal","",283807,671572,"Cubone [Beat | Headbutt]","trend"],
  "tot22-hattrem":["Hattrem","72","072/198","normal","",283836,671597,"Hattrem [Spiral Drain]","trend"],
  "tot22-hatterene":["Hatterene","73","073/198","holo","",283801,671598,"Hatterene [Witch Rondo | Psychic]","trend"],
  "tot22-pumpkaboo":["Pumpkaboo","76","076/203","normal","",283828,671592,"Pumpkaboo [Pumpkin Pit | Stampede]","trend"],
  "tot22-gourgeist":["Gourgeist","77","077/203","holo","",283795,671593,"Gourgeist [Pandemonium]","trend"],
  "tot22-mimikyu":["Mimikyu","81","081/189","holo","",283798,671594,"Mimikyu [Head Jamming | Claw Slash]","trend"],
  "tot22-sinistea":["Sinistea","82","082/189","normal","",283838,671599,"Sinistea [Furtive Drop]","trend"],
  "tot22-polteageist":["Polteageist","83","083/189","normal","",283839,671600,"Polteageist [Tea Break | Mad Party]","trend"],
  "tot22-zubat":["Zubat","89","089/163","normal","",283810,671573,"Zubat [Hide in Shadows | Speed Dive]","trend"],
  "tot22-murkrow":["Murkrow","93","093/163","normal","",283819,671580,"Murkrow [Scout | Peck]","trend"],
  "tot22-spinarak":["Spinarak","102","102/189","normal","",283815,671578,"Spinarak [Hang Down | Sting]","trend"],
  "tot22-ariados":["Ariados","103","103/189","normal","",283818,671579,"Ariados [Spider Net | Poison Sting]","trend"],
  "tot22-nickit":["Nickit","103","103/189","normal","",283831,671595,"Nickit [Rear Kick]","trend"],
  "tot22-darkrai":["Darkrai","105","105/189","holo","",283788,671586,"Darkrai [Darkness Guard | Vortex of Darkness]","trend"],
 }},
 tot23:{name:"Trick or Trade 2023",expansion:5405,group:23266,cards:{
  "tot23-515647":["Phantump","16","016/196","normal","",515647,731921,"Phantump [Hook]","trend"],
  "tot23-515648":["Trevenant","17","017/196","holo","",515648,731922,"Trevenant [Elder Tree Barrier | Giga Impact]","trend-holo"],
  "tot23-515649":["Dhelmise","19","019/185","normal","",515649,731916,"Dhelmise [Hook | Special Anchor]","trend"],
  "tot23-515651":["Litwick","24","024/196","normal","",515651,731923,"Litwick [Kindling Panic]","trend"],
  "tot23-515652":["Lampent","25","025/196","normal","",515652,731924,"Lampent [Flickering Glow]","trend"],
  "tot23-515653":["Chandelure","26","026/196","holo","",515653,731925,"Chandelure [Mountain Roasting | Heat Blast]","trend-holo"],
  "tot23-515650":["Houndoom","34","034/198","holo","",515650,731933,"Houndoom [Sharp Fang | Fire Blast]","trend-holo"],
  "tot23-515654":["Pikachu","62","062/193","holo","",515654,731939,"Pikachu [Growl | Pika Bolt]","trend-holo"],
  "tot23-515659":["Gastly","64","064/196","normal","",515659,731926,"Gastly [Furtive Drop]","trend"],
  "tot23-515660":["Haunter","65","065/196","normal","",515660,731927,"Haunter [Cursed Drop]","trend"],
  "tot23-515661":["Gengar","66","066/196","holo","",515661,731928,"Gengar [Netherworld Gate | Screaming Circle]","trend-holo"],
  "tot23-515662":["Duskull","69","069/185","normal","",515662,731917,"Duskull [Future Sight]","trend"],
  "tot23-515663":["Dusclops","70","070/185","normal","",515663,731918,"Dusclops [Confuse Ray | Psypunch]","trend"],
  "tot23-515664":["Dusknoir","71","071/185","holo","",515664,731919,"Dusknoir [Spectral Breach | Spooky Shot]","trend-holo"],
  "tot23-515666":["Banette","73","073/196","normal","",515666,731930,"Banette [Puppet Offering | Spooky Shot]","trend"],
  "tot23-515673":["Marshadow","80","080/203","holo","",515673,731920,"Marshadow [Rapid Hunt | Shadow Flicker]","trend-holo"],
  "tot23-515674":["Spectrier","81","081/196","holo","",515674,731931,"Spectrier [Night Footsteps | Phantom Strike]","trend-holo"],
  "tot23-515665":["Shuppet","87","087/198","normal","",515665,731934,"Shuppet [Enveloping Shadow]","trend"],
  "tot23-515668":["Mismagius","88","088/193","normal","",515668,731940,"Mismagius [Magical Flick | Psychic Sphere]","trend"],
  "tot23-515670":["Drifloon","89","089/198","normal","",515670,731935,"Drifloon [Gust | Balloon Blast]","trend"],
  "tot23-515675":["Sinistea","89","089/202","normal","",515675,731913,"Sinistea [Teatime]","trend"],
  "tot23-515671":["Drifblim","90","090/198","normal","",515671,731936,"Drifblim [Gust | Curse Spreading]","trend"],
  "tot23-515676":["Polteageist","90","090/202","normal","",515676,731914,"Polteageist [Teatime | Poltergeist]","trend"],
  "tot23-515655":["Lycanroc","95","095/185","normal","",515655,731929,"Lycanroc [Rock Throw | Sharp Mane]","trend"],
  "tot23-515672":["Mimikyu","97","097/193","holo","",515672,731941,"Mimikyu [Safeguard | Ghost Eye]","trend-holo"],
  "tot23-515656":["Galarian Runerigus","102","102/192","normal","",515656,731915,"Galarian Runerigus [Spreading Spite | Mad Hammer]","trend"],
  "tot23-515679":["Zubat","103","103/195","normal","",515679,731932,"Zubat [Bite]","trend"],
  "tot23-515677":["Greavard","104","104/198","normal","",515677,731937,"Greavard [Graveyard Gamboling]","trend"],
  "tot23-515678":["Houndstone","106","106/198","holo","",515678,731938,"Houndstone [Last Respects]","trend-holo"],
  "tot23-515680":["Murkrow","131","131/193","normal","",515680,731942,"Murkrow [Spin Turn | United Wings]","trend"],
 }},
 tot24:{name:"Trick or Trade 2024",expansion:5796,group:23561,cards:{
  "tot24-570363":["Phantump","12","012/167","normal","",570363,785633,"Phantump [Leech Seed]","trend"],
  "tot24-568512":["Sprigatito","12","012/193","normal","",568512,785582,"Sprigatito [Gather Sunlight | Seed Bomb]","trend"],
  "tot24-570364":["Trevenant","13","013/167","normal","",570364,785636,"Trevenant [Giga Drain | Forest Dump]","trend"],
  "tot24-569132":["Pikachu","18","018/091","holo","cosmos",569132,785608,"Pikachu [Growl | Pika Bolt]","trend"],
  "tot24-570365":["Poltchageist","21","021/167","normal","",570365,785638,"Poltchageist [Tea Server | Surprise Attack]","trend"],
  "tot24-568941":["Fuecoco","23","023/182","normal","",568941,785601,"Fuecoco [Live Coal | Ram]","trend"],
  "tot24-570563":["Litwick","36","036/167","normal","",570563,785649,"Litwick [Call for Family | Live Coal]","trend"],
  "tot24-570564":["Lampent","37","037/167","normal","",570564,785650,"Lampent [Live Coal | Burn It All Up]","trend"],
  "tot24-569227":["Mimikyu","37","037/091","holo","cosmos",569227,785611,"Mimikyu [Safeguard | Ghost Eye]","trend"],
  "tot24-570565":["Chandelure","38","038/167","normal","",570565,785651,"Chandelure [Alluring Light | Mind Ruler]","trend"],
  "tot24-569228":["Greavard","42","042/091","normal","",569228,785612,"Greavard [Graveyard Gamboling]","trend"],
  "tot24-569323":["Houndstone","43","043/091","normal","",569323,785613,"Houndstone [Last Respects]","trend"],
  "tot24-568513":["Quaxly","50","050/193","normal","",568513,785585,"Quaxly [Reckless Charge]","trend"],
  "tot24-570271":["Gengar","57","057/091","holo","cosmos",570271,785620,"Gengar [Night Gate | Nightmare]","trend"],
  "tot24-568968":["Pumpkaboo","77","077/182","normal","",568968,785603,"Pumpkaboo [Seed Bomb | Reckless Charge]","trend"],
  "tot24-570272":["Scream Tail","77","077/162","normal","",570272,785622,"Scream Tail [Supportive Singing | Hyper Voice]","trend"],
  "tot24-570273":["Flutter Mane","78","078/162","holo","cosmos",570273,785626,"Flutter Mane [Midnight Fluttering | Hex Hurl]","trend"],
  "tot24-569041":["Gourgeist","78","078/182","normal","",569041,785604,"Gourgeist [Startling Pumpkin | Shadow Bind]","trend"],
  "tot24-570320":["Gastly","102","102/162","normal","",570320,785627,"Gastly [Mysterious Beam | Suffocating Gas]","trend"],
  "tot24-570361":["Haunter","103","103/162","normal","",570361,785629,"Haunter [Super Poison Breath]","trend"],
  "tot24-568704":["Umbreon","130","130/197","normal","",568704,785587,"Umbreon [Feint Attack | Pitch-Black Blade]","trend"],
  "tot24-568705":["Houndour","131","131/197","normal","",568705,785589,"Houndour [Coordinated Pack | Focus Fangs]","trend"],
  "tot24-568748":["Houndoom","133","133/197","normal","",568748,785591,"Houndoom [Daring Strike | Shadow Slash]","trend"],
  "tot24-570362":["Iron Jugulis","139","139/162","normal","",570362,785631,"Iron Jugulis [Automated Combat | Blasting Wind]","trend"],
 }},
};
export function addTrickOrTradePrices(snapshot,manifest,data,now,modelVersion){
 if(!data?.updated||!data.catalogue?.size)return;
 const supported=new Set(Object.values(sets).map(s=>s.expansion));
 const count=new Map();
 for(const p of data.catalogue.values()){
  if(!supported.has(p.idExpansion))continue;
  const key=p.idExpansion+'|'+p.name;
  count.set(key,(count.get(key)||0)+1);
 }
 for(const set of manifest.supplemental||[]){
  const expected=sets[set.id];
  if(!expected||expected.name!==set.name)continue;
  for(const card of set.cards||[]){
   const r=expected.cards[card.id];
   if(!Array.isArray(r)||r[0]!==card.name||r[1]!==String(card.number))continue;
   const [name,number,printedNumber,finish,foil,tcgplayerId,productId,catalogueName,field]=r;
   const old=snapshot.cards[card.id];
   if(old&&(old.setId!==set.id||old.name!==name||String(old.number)!==number))continue;
   const p=data.catalogue.get(productId);
   const valid=p?.idExpansion===expected.expansion&&p.name===catalogueName&&count.get(expected.expansion+'|'+catalogueName)===1;
   const amount=Number(data.guide?.get(productId)?.[field]);
   const quote=valid&&Number.isFinite(amount)&&amount>0?{amount,currency:'EUR',source:'Cardmarket trend',
    updated:data.updated,priority:0,via:'Cardmarket daily extract',productId,fieldSuffix:field==='trend-holo'?'-holo':''}:null;
   const reason=quote?null:valid?'verified_printing_quote_unavailable':'identity_conflict';
   snapshot.sets[set.id]||={name:set.name,aliases:[set.id],names:[set.name]};
   snapshot.cards[card.id]={name,setId:set.id,number,printedNumber,baseFinish:finish,quote,checkedAt:now,lastAttemptAt:now,
    pricingModelVersion:modelVersion,cardmarketExtractChecked:data.updated,retained:false,rejectCachedQuote:true,
    identityStatus:valid?'numbered':'conflict',identityPolicyVersion:251,noPriceReason:reason,marketMatchReason:reason,
    identityEvidence:{productId,tcgplayerId,cardId:card.id,basis:'dedicated stamped expansion and independently numbered Trick or Trade checklist',
     url:'https://tcgcsv.com/tcgplayer/3/'+expected.group+'/products'},
    printingQuotesVersion:252,printingQuotes:[{printing:{type:finish,foil,subtype:'',size:'standard',stamp:['trick-or-trade']},quote,reason}]};
  }
 }
}

const COSMOS_GROUP=23561;
const COSMOS_ORIGIN='https://tcgcsv.com';
const COSMOS_SOURCE_PATH='/tcgplayer/3/'+COSMOS_GROUP;
const COSMOS_VIA='verified Trick or Trade Cosmos Holo via TCGCSV';
const COSMOS_PRINTS=[
 ['Darkrai','136/197',568826],
 ['Sinistcha','022/167',570462],
 ['Teal Mask Ogerpon','024/167',570463],
 ['Munkidori','095/167',570567],
 ['Fezandipiti','096/167',570568],
 ['Okidogi','111/167',570569],
];
function freshDate(value,now){
 const t=Date.parse(value), current=Date.parse(now);
 return Number.isFinite(t)&&Number.isFinite(current)&&t<=current+300000&&current-t<=7*86400000;
}
export async function fetchTrickOrTradeCosmos(fetchImpl=fetch,now=new Date().toISOString()){
 try{
  const get=async path=>{
   const res=await fetchImpl(COSMOS_ORIGIN+path,{signal:AbortSignal.timeout(10000),headers:{'User-Agent':'PokeRoulette-daily-price-snapshot/1','Accept':'*/*'}});
   if(!res.ok)throw Error('TCGCSV '+res.status);
   return res;
  };
  const [date,p,q]=await Promise.all([get('/last-updated.txt'),get(COSMOS_SOURCE_PATH+'/products'),get(COSMOS_SOURCE_PATH+'/prices')]);
  const [stamp,products,prices]=await Promise.all([date.text(),p.json(),q.json()]);
  if(!freshDate(stamp.trim(),now)||products?.success!==true||prices?.success!==true||
    !Array.isArray(products.results)||!Array.isArray(prices.results))return null;
  const rowDate=q.headers.get('last-modified');
  if(rowDate&&!freshDate(rowDate,now))return null;
  const updated=new Date(Math.min(Date.parse(stamp.trim()),rowDate?Date.parse(rowDate):Infinity)).toISOString();
  return {updated,products:products.results,prices:prices.results};
 }catch{return null;} // Never replace established Cardmarket pricing on a fallback outage.
}
export function addTrickOrTradeCosmosPrices(snapshot,manifest,feed,now,modelVersion){
 const set=manifest.supplemental?.find(s=>s.id==='tot24'&&s.name==='Trick or Trade 2024');
 if(!set)return;
 const usable=feed&&freshDate(feed.updated,now);
 for(const [name,printedNumber,productId] of COSMOS_PRINTS){
  const id='tot24-'+productId, number=String(Number(printedNumber.split('/')[0]));
  if(!set.cards?.some(c=>c.id===id&&c.name===name&&String(c.number)===number))continue;
  const old=snapshot.cards[id];
  if(old&&(old.setId!==set.id||old.name!==name||String(old.number)!==number))continue;
  if(old?.quote?.source==='Cardmarket trend')continue; // A future verified Cardmarket mapping still wins.
  const p=usable?feed.products.filter(r=>r.productId===productId&&r.categoryId===3&&r.groupId===COSMOS_GROUP):[];
  const verified=p.length===1&&p[0].name===name+' (Cosmos Holo)'&&
   p[0].extendedData?.filter(v=>v.name==='Number').length===1&&
   p[0].extendedData.some(v=>v.name==='Number'&&v.value===printedNumber);
  const market=verified?feed.prices.filter(q=>q.productId===productId):[];
  const m=market.length===1&&market[0].subTypeName==='Holofoil'&&market[0].marketPrice;
  const fresh=typeof m==='number'&&Number.isFinite(m)&&m>0?
   {amount:m,currency:'USD',source:'TCGplayer market',updated:feed.updated,priority:1,via:COSMOS_VIA,productId,finishBucket:'holofoil'}:null;
  const retained=!usable&&old?.quote?.source==='TCGplayer market'&&old.quote.via===COSMOS_VIA&&
   old.quote.productId===productId&&old.quote.finishBucket==='holofoil'&&freshDate(old.quote.updated,now);
  const quote=fresh||(retained?old.quote:null);
  const reason=quote?null:usable&&!verified?'identity_conflict':'verified_printing_quote_unavailable';
  snapshot.sets[set.id]||={name:set.name,aliases:[set.id],names:[set.name]};
  snapshot.cards[id]={name,setId:set.id,number,printedNumber,baseFinish:'holo',quote,
   checkedAt:retained?old.checkedAt:now,lastAttemptAt:now,pricingModelVersion:modelVersion,
   retained:!!retained,rejectCachedQuote:true,identityStatus:quote?'verified_tcgplayer':reason==='identity_conflict'?'conflict':'unpriced',
   identityPolicyVersion:323,noPriceReason:reason,marketMatchReason:reason,
   identityEvidence:{productId,cardId:id,basis:'numbered Trick or Trade 2024 Cosmos Holo product and exact Holofoil market quote',
    url:'https://www.tcgplayer.com/product/'+productId},
   printingQuotesVersion:252,printingQuotes:[{printing:{type:'holo',foil:'cosmos',subtype:'',size:'standard',stamp:['trick-or-trade']},quote,reason}]};
 }
}
