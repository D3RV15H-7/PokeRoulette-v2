import {fetchRisingRivalsPrices as fetchPokemonGroupPrices} from './rising-rivals-prices.mjs';

const group=1429,expansion=1549;
// Explicit joins between the numbered TCGplayer catalogue and the exact
// Cardmarket expansion/title. Its ordinary products form an uninterrupted
// collector-number sequence beginning at 276764. The Ditto looks and moves
// distinguish the nine same-name products as well as #35 (Energy Link).
// The normal booster Reverse Holofoil for #1–107 bears the set logo. A
// prerelease, convention, or signed World Championships card is separate.
export const EX_DELTA_SPECIES={
 1:["Beedrill δ","Beedrill δ Delta Species [Final Sting | Super Slash]",83775,"Beedrill (Delta Species)","1/113"],
 2:["Crobat δ","Crobat δ Delta Species [Radar Jam | Target Attack]",84490,"Crobat (Delta Species)","2/113"],
 3:["Dragonite δ","Dragonite δ Delta Species [Delta Charge | Agility | Heavy Impact]",84917,"Dragonite (Delta Species)","3/113"],
 4:["Espeon δ","Espeon δ Delta Species [Delta Heal | Psyshock]",85327,"Espeon (Delta Species)","4/113"],
 5:["Flareon δ","Flareon δ Delta Species [Delta Search | Return Burn]",85501,"Flareon (Delta Species)","5/113"],
 6:["Gardevoir δ","Gardevoir δ Delta Species [Energy Jump | Psychic Rage | Black Magic]",85640,"Gardevoir (Delta Species)","6/113"],
 7:["Jolteon δ","Jolteon δ Delta Species [Delta Search | Return Spark]",86349,"Jolteon (Delta Species)","7/113"],
 8:["Latias δ","Latias δ Delta Species [Delta Aura | Spiral Drain | Extra Crush]",86655,"Latias (Delta Species)","8/113"],
 9:["Latios δ","Latios δ Delta Species [Delta Aura | Dragon Claw | Psychic Force]",86669,"Latios (Delta Species)","9/113"],
 10:["Marowak δ","Marowak δ Delta Species [Energy Bone | Metal Crusher]",87230,"Marowak (Delta Species)","10/113"],
 11:["Metagross δ","Metagross δ Delta Species [Delta Control | Crush and Burn]",87342,"Metagross (Delta Species)","11/113"],
 12:["Mewtwo δ","Mewtwo δ Delta Species [Delta Switch | Energy Burst]",87425,"Mewtwo (Delta Species)","12/113"],
 13:["Rayquaza δ","Rayquaza δ Delta Species [Delta Guard | Power Blow | Lightning Storm]",88633,"Rayquaza (Delta Species)","13/113"],
 14:["Salamence δ","Salamence δ Delta Species [Fire Dance | Delta Blast]",88902,"Salamence (Delta Species)","14/113"],
 15:["Starmie δ","Starmie δ Delta Species [Metal Navigation | Collect | Energy Loop]",89540,"Starmie - 015/113 (Delta Species)","15/113"],
 16:["Tyranitar δ","Tyranitar δ Delta Species [Crush Draw | Delta Crush]",90123,"Tyranitar (Delta Species)","16/113"],
 17:["Umbreon δ","Umbreon δ Delta Species [Delta Moon | Feint Attack]",90151,"Umbreon (Delta Species)","17/113"],
 18:["Vaporeon δ","Vaporeon δ Delta Species [Delta Search | Return Wave]",90290,"Vaporeon (Delta Species)","18/113"],
 19:["Azumarill δ","Azumarill δ Delta Species [Bubblebeam | Rolling Tackle]",83687,"Azumarill (Delta Species)","19/113"],
 20:["Azurill","Azurill [Baby Evolution | Type Match]",83689,"Azurill","20/113"],
 21:["Holon's Electrode","Holon's Electrode [Dazzle Blast]",86155,"Holon's Electrode","21/113"],
 22:["Holon's Magneton","Holon's Magneton [Extra Ball]",86157,"Holon's Magneton","22/113"],
 23:["Hypno","Hypno [Binding Aura | Sleep Inducer | Psyshot]",86253,"Hypno","23/113"],
 24:["Mightyena δ","Mightyena δ Delta Species [Delta Fang | Gang Up]",87450,"Mightyena (Delta Species)","24/113"],
 25:["Porygon2","Porygon2 [Backup | Machine Burst]",88325,"Porygon2","25/113"],
 26:["Rain Castform","Rain Castform [Temperamental Weather | Holon Splash]",88544,"Rain Castform","26/113"],
 27:["Sandslash δ","Sandslash δ Delta Species [Delta Storm | Rend | Slash]",88936,"Sandslash (Delta Species)","27/113"],
 28:["Slowking","Slowking [Prize Shift | Psychic Option]",89315,"Slowking","28/113"],
 29:["Snow-cloud Castform","Snow-cloud Castform [Temperamental Weather | Holon Blizzard]",89409,"Snow-cloud Castform","29/113"],
 30:["Starmie δ","Starmie δ Delta Species [Surf | Swift]",89541,"Starmie - 030/113 (Delta Species)","30/113"],
 31:["Sunny Castform","Sunny Castform [Temperamental Weather | Holon Search]",89624,"Sunny Castform","31/113"],
 32:["Swellow","Swellow [Steep Dive | Glide]",89693,"Swellow","32/113"],
 33:["Weezing","Weezing [Body Odor | Mist Attack | Sludge Whirlpool]",90561,"Weezing","33/113"],
 34:["Castform","Castform [Temperamental Weather | Holon Draw]",84127,"Castform","34/113"],
 35:["Ditto","Ditto [Duplicate | Energy Link]",84832,"Ditto","35/113"],
 36:["Ditto","Ditto [Bulbasaur | Duplicate | Toxic]",84833,"Ditto (Bulbasaur)","36/113"],
 37:["Ditto","Ditto [Charmander | Duplicate | Rage]",84834,"Ditto - 037/113 (Charmander)","37/113"],
 38:["Ditto","Ditto [Mr. Mime | Duplicate | Copy]",84835,"Ditto - 038/113 (Mr. Mime)","38/113"],
 39:["Ditto","Ditto [Pikachu | Duplicate | Thunderbolt]",84836,"Ditto - 039/113 (Pikachu)","39/113"],
 40:["Ditto","Ditto [Squirtle | Duplicate | Smash Turn]",84837,"Ditto - 040/113 (Squirtle)","40/113"],
 41:["Dragonair δ","Dragonair δ Delta Species [Slam | Dragon Rage]",84905,"Dragonair - 41/113 (Delta Species)","041/113"],
 42:["Dragonair δ","Dragonair δ Delta Species [Twister]",84906,"Dragonair - 42/113 (Delta Species)","042/113"],
 43:["Golbat","Golbat [Super Poison Breath | Sonic Signal]",85795,"Golbat","43/113"],
 44:["Hariyama","Hariyama [Reversal Aura | Slap Push | Brick Smash]",86013,"Hariyama","44/113"],
 45:["Illumise","Illumise [Beacon Protection | Call for Family | Strange Rasping]",86266,"Illumise","45/113"],
 46:["Kakuna","Kakuna [Fast Evolution | Rollout]",86412,"Kakuna","46/113"],
 47:["Kirlia","Kirlia [Calm Mind | Psychic Boom]",86463,"Kirlia","47/113"],
 48:["Magneton","Magneton [Supersonic | Speed Ball]",87104,"Magneton","48/113"],
 49:["Metang δ","Metang δ Delta Species [Sharp Claws | Magnetic Blast]",87384,"Metang (Delta Species)","49/113"],
 50:["Persian","Persian [Prowl | Snap Tail]",87985,"Persian","50/113"],
 51:["Pupitar δ","Pupitar δ Delta Species [Paralyzing Gaze | Double-edge]",88455,"Pupitar (Delta Species)","51/113"],
 52:["Rapidash","Rapidash [Super Singe | Stomp]",88582,"Rapidash","52/113"],
 53:["Shelgon δ","Shelgon δ Delta Species [Tight Jaw | Combustion]",89132,"Shelgon - 053/113 (Delta Species)","53/113"],
 54:["Shelgon δ","Shelgon δ Delta Species [Exoskeleton | Heat Blast]",89133,"Shelgon - 054/113 (Delta Species)","54/113"],
 55:["Skarmory","Skarmory [Shining Horn | Cry for Help | Steel Wing]",89239,"Skarmory","55/113"],
 56:["Volbeat","Volbeat [Extra Protection | Swift]",90398,"Volbeat","56/113"],
 57:["Bagon δ","Bagon δ Delta Species [Bite]",83703,"Bagon - 057/113 (Delta Species)","57/113"],
 58:["Bagon δ","Bagon δ Delta Species [Ember]",83704,"Bagon - 058/113 (Delta Species)","58/113"],
 59:["Beldum δ","Beldum δ Delta Species [Conductive Body | Take Down]",83794,"Beldum (Delta Species)","59/113"],
 60:["Cubone","Cubone [Beat | Rage]",84533,"Cubone","60/113"],
 61:["Ditto","Ditto [Charmander | Duplicate | Fireworks]",84838,"Ditto - 61/113 (Charmander)","061/113"],
 62:["Ditto","Ditto [Geodude | Duplicate | Linear Attack]",84839,"Ditto (Geodude)","62/113"],
 63:["Ditto","Ditto [Pikachu | Duplicate | Thundershock]",84840,"Ditto - 63/113 (Pikachu)","063/113"],
 64:["Ditto","Ditto [Squirtle | Duplicate | Spiral Drain]",84841,"Ditto - 64/113 (Squirtle)","064/113"],
 65:["Dratini δ","Dratini δ Delta Species [Hook | Thunder Jolt]",84940,"Dratini - 065/113 (Delta Species)","65/113"],
 66:["Dratini δ","Dratini δ Delta Species [Thunder Wave]",84941,"Dratini - 066/113 (Delta Species)","66/113"],
 67:["Drowzee","Drowzee [Disable | Headbutt]",84975,"Drowzee","67/113"],
 68:["Eevee δ","Eevee δ Delta Species [Metal Scoop]",85097,"Eevee - 068/113","68/113"],
 69:["Eevee","Eevee [Call for Family | Rear Kick]",85082,"Eevee - 069/113","69/113"],
 70:["Holon's Magnemite","Holon's Magnemite [Linear Attack]",86156,"Holon's Magnemite","70/113"],
 71:["Holon's Voltorb","Holon's Voltorb [Thundershock]",86158,"Holon's Voltorb","71/113"],
 72:["Koffing","Koffing [Confusion Gas | Ram]",86495,"Koffing","72/113"],
 73:["Larvitar δ","Larvitar δ Delta Species [Bite | Rising Lunge]",86646,"Larvitar (Delta Species)","73/113"],
 74:["Magnemite","Magnemite [Collect | Magnetic Blast]",87078,"Magnemite","74/113"],
 75:["Makuhita","Makuhita [Sand Attack]",87130,"Makuhita","75/113"],
 76:["Marill","Marill [Rollout | Jump On]",87217,"Marill","76/113"],
 77:["Meowth","Meowth [Pickup Power | Bite]",87318,"Meowth","77/113"],
 78:["Ponyta","Ponyta [Flare]",88286,"Ponyta","78/113"],
 79:["Poochyena","Poochyena [Roar | Ambush]",88297,"Poochyena","79/113"],
 80:["Porygon","Porygon [Sharpen | DS]",88310,"Porygon","80/113"],
 81:["Ralts","Ralts [Collect | Quick Blow]",88558,"Ralts","81/113"],
 82:["Sandshrew","Sandshrew [Dig Under | Scratch]",88923,"Sandshrew","82/113"],
 83:["Slowpoke","Slowpoke [Yawn | Tackle]",89330,"Slowpoke","83/113"],
 84:["Staryu","Staryu [Tackle | Spinning Attack]",89548,"Staryu - 084/113","84/113"],
 85:["Staryu","Staryu [Surprise Attack | Recover]",89549,"Staryu - 085/113","85/113"],
 86:["Taillow","Taillow [Skill Dive]",89734,"Taillow","86/113"],
 87:["Weedle","Weedle [String Shot | DS]",90543,"Weedle","87/113"],
 88:["Zubat","Zubat [Poison Fang]",90773,"Zubat","88/113"],
 89:["Dual Ball","Dual Ball",84986,"Dual Ball","89/113"],
 90:["Great Ball","Great Ball",85896,"Great Ball","90/113"],
 91:["Holon Farmer","Holon Farmer",86142,"Holon Farmer","91/113"],
 92:["Holon Lass","Holon Lass",86145,"Holon Lass","92/113"],
 93:["Holon Mentor","Holon Mentor",86147,"Holon Mentor","93/113"],
 94:["Holon Research Tower","Holon Research Tower",86149,"Holon Research Tower","94/113"],
 95:["Holon Researcher","Holon Researcher",86150,"Holon Researcher","95/113"],
 96:["Holon Ruins","Holon Ruins",86151,"Holon Ruins","96/113"],
 97:["Holon Scientist","Holon Scientist",86152,"Holon Scientist","97/113"],
 98:["Holon Transceiver","Holon Transceiver",86153,"Holon Transceiver","98/113"],
 99:["Master Ball","Master Ball",87254,"Master Ball","99/113"],
 100:["Super Scoop Up","Super Scoop Up",89637,"Super Scoop Up","100/113"],
 101:["Potion","Potion",88338,"Potion","101/113"],
 102:["Switch","Switch",89713,"Switch","102/113"],
 103:["Darkness Energy","Darkness Energy [Special]",84686,"Darkness Energy (Special)","103/113"],
 104:["Holon Energy FF","Holon Energy FF",86136,"Holon Energy FF","104/113"],
 105:["Holon Energy GL","Holon Energy GL",86138,"Holon Energy GL","105/113"],
 106:["Holon Energy WP","Holon Energy WP",86140,"Holon Energy WP","106/113"],
 107:["Metal Energy","Metal Energy [Special]",87359,"Metal Energy (Special)","107/113"],
 108:["Flareon ex","Flareon ex [Evolutionary Flame | Flame Screen | Heat Tackle]",85505,"Flareon ex","108/113"],
 109:["Jolteon ex","Jolteon ex [Evolutionary Thunder | Second Bite | Thunder Blast]",86352,"Jolteon ex","109/113"],
 110:["Vaporeon ex","Vaporeon ex [Evolutionary Swirl | Fastwave | Hydrosplash]",90293,"Vaporeon ex","110/113"],
 111:["Groudon Star","Groudon Gold Star [Critical Collection | Ground Slash]",85927,"Groudon Star","111/113"],
 112:["Kyogre Star","Kyogre Gold Star [Critical Collection | Sheer Cold]",86552,"Kyogre Star","112/113"],
 113:["Metagross Star","Metagross Gold Star [Critical Collection | Hyper Beam]",87345,"Metagross Star","113/113"],
 114:["Azumarill","Azumarill [Thick Fat | Bubblebeam]",83683,"Azumarill","114/113"],
};
const bases=new Set([14,36,37,38,39,40,61,62,63,64,111,112,113]);
const cmVia='Cardmarket daily extract',tcgVia='verified EX Delta Species printing via TCGCSV';
const cmTrend='Cardmarket trend',cmAvg='Cardmarket 30-day avg',tcgMarket='TCGplayer market';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const fresh=(ts,now)=>{const a=Date.parse(now)-Date.parse(ts);return a>=-3600000&&a<=7*86400000;};
const plain=p=>p?.size==='standard'&&!p.foil&&!p.subtype&&Array.isArray(p.stamp);
const isBoosterReverse=p=>plain(p)&&(
 p.stamp.length===1&&p.stamp[0]==='set-logo'&&['normal','holo','reverse'].includes(p.type)||
 p.stamp.length===0&&p.type==='reverse');
const exactBase=(p,type)=>plain(p)&&p.type===type&&p.stamp.length===0;
const index=(rows,key)=>{const m=new Map();for(const p of rows){const k=p[key],r=m.get(k)||[];r.push(p);m.set(k,r);}return m;};
export const fetchExDeltaSpeciesPrices=(fetchImpl=fetch,now=new Date().toISOString())=>fetchPokemonGroupPrices(fetchImpl,now,group);

export function applyExDeltaSpeciesPrices(snapshot,previous,direct,feed,now){
 const cmReady=fresh(direct?.updated,now)&&!!direct?.catalogue?.size;
 const tcgReady=fresh(feed?.updated,now)&&Array.isArray(feed.products)&&Array.isArray(feed.prices);
 const offers=index(tcgReady?feed.prices:[],'productId'),products=index(tcgReady?feed.products:[],'productId');
 for(const [number,[name,cmName,tcgId,tcgName,tcgNumber]] of Object.entries(EX_DELTA_SPECIES)){
  const n=Number(number), doBase=bases.has(n), doReverse=n<=107;
  if(!doBase&&!doReverse)continue;
  const id='ex11-'+number, card=snapshot.cards[id],old=previous?.cards?.[id];
  const exactRecord=r=>r?.setId==='ex11'&&r.number===number&&r.name===name;
  if(!exactRecord(card))continue;
  const cmId=276763+n, cm=cmReady?direct.catalogue.get(cmId):null;
  const cmExact=cm?.idProduct===cmId&&cm.idExpansion===expansion&&cm.name===cmName;
  const guide=cmExact?direct.guide?.get(cmId):null;
  const pp=products.get(tcgId)||[],tcg=pp[0],ns=tcg?.extendedData?.filter(e=>e.name==='Number')||[];
  const tcgExact=pp.length===1&&tcg.groupId===group&&tcg.categoryId===3&&tcg.name===tcgName&&ns.length===1&&ns[0].value===tcgNumber;
  const baseType=n<=18||n>=108?'holo':'normal';
  const types=[...(doBase?[baseType]:[]),...(doReverse?['reverse']:[])];
  const existing=card.printingQuotes||[];
  let newBase,baseRetained=false;
  const newRows=types.map(type=>{
   const reverse=type==='reverse', suffix=reverse?'-holo':'', bucket={holo:'Holofoil',normal:'Normal',reverse:'Reverse Holofoil'}[type];
   const match=tcgExact?(offers.get(tcgId)||[]).filter(x=>x.subTypeName===bucket):[];
   const trend=guide?.idProduct===cmId?guide['trend'+suffix]:null,
    avg=guide?.idProduct===cmId?guide['avg30'+suffix]:null,
    low=guide?.idProduct===cmId?guide['low'+suffix]:null;
   const nominal=positive(trend)&&trend<.10&&low>trend*10&&avg>trend*10;
   const cmQuote=(amount,avg=false)=>({amount,currency:'EUR',source:avg?cmAvg:cmTrend,updated:direct.updated,priority:avg?2:0,productId:cmId,fieldSuffix:suffix,via:cmVia});
   let quote=positive(trend)&&!nominal?cmQuote(trend):match.length===1&&positive(match[0].marketPrice)?
    {amount:match[0].marketPrice,currency:'USD',source:tcgMarket,updated:feed.updated,priority:1,productId:tcgId,finishBucket:bucket,via:tcgVia}:null;
   const matches=(exactRecord(old)?old.printingQuotes||[]:[]).filter(r=>reverse?isBoosterReverse(r.printing):exactBase(r.printing,type));
   const last=matches.length===1?matches[0].quote:null;
   const retain=!quote&&positive(last?.amount)&&fresh(last.updated,now)&&(
    ((!cmReady||cmExact)&&last.productId===cmId&&last.currency==='EUR'&&last.via===cmVia&&last.fieldSuffix===suffix&&
     (last.source===cmAvg||last.source===cmTrend&&!(nominal||n===14&&!reverse&&last.amount<.10)))||
    ((!tcgReady||tcgExact&&match.length<=1)&&last.productId===tcgId&&last.currency==='USD'&&last.via===tcgVia&&last.source===tcgMarket&&last.finishBucket===bucket));
   if(retain)quote=last;
   if(!quote&&positive(avg))quote=cmQuote(avg,true);
   if(!reverse){newBase=quote;baseRetained=retain;}
   return {printing:{type,foil:'',subtype:'',size:'standard',stamp:reverse?['set-logo']:[]},quote,reason:quote?null:'verified_printing_quote_unavailable',retained:retain};
  });
  // Split the established booster Reverse from prerelease, event, and
  // signature printings. Never remove or price those with the booster quote.
  const other=existing.filter(r=>!(doReverse&&isBoosterReverse(r.printing)||doBase&&exactBase(r.printing,baseType)));
  const updateBase=doBase&&(newBase||cmReady||tcgReady||!card.quote);
  const reason=newBase?null:'verified_printing_quote_unavailable';
  snapshot.cards[id]={...card,printingQuotes:[...(updateBase?newRows:newRows.filter(r=>r.printing.type==='reverse')),
   ...other,...(!updateBase&&doBase?existing.filter(r=>exactBase(r.printing,baseType)):[])],
   printingQuotesVersion:252,...(updateBase?{
    quote:newBase,baseFinish:baseType,retained:baseRetained,noFreshQuote:baseRetained,rejectCachedQuote:true,
    checkedAt:baseRetained?old.checkedAt:now,lastAttemptAt:now,identityStatus:'reviewed_ex_delta_species',
    noPriceReason:reason,marketMatchReason:reason,
    identityEvidence:{cardId:id,productId:newBase?.productId||null,url:newBase?.currency==='USD'?
     'https://www.tcgplayer.com/product/'+tcgId:'https://www.cardmarket.com/en/Pokemon/Products?idProduct='+cmId,
     basis:'Exact EX Delta Species collector number, artwork/moves, and market finish'}
   }:{})};
 }
}
