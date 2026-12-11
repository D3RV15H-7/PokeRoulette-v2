/* CardCorpus catalogue metadata, CC BY 4.0. Images stay on its documented CDN. */
((root) => {
  'use strict';
  const base = 'https://pokemon.cardcorpus.com/v1/sets/';
  const image = /^[a-f0-9]{32}$/;
  const slug = /^english\/[a-z0-9-]+$/;
  // Match printed identities, never Pokémon names or artwork alone.
  const name = value => String(value ?? '').normalize('NFKC').toLowerCase()
    .replace(/[’‘]/g,"'").replace(/[‐‑–—]/g,'-').replace(/-(?=(?:ex|gx)\b)/g,' ')
    .replace(/(nidoran)\s*([♀♂])[\uFE0E\uFE0F]?/g,'$1$2')
    .replace(/^unown\s+\[([a-z!?])\]$/,'unown $1')
    .replace(/\s+(?:star|[★☆])$/,' ☆').replace(/\s+/g,' ').trim();
  function number(value) {
    return String(value ?? '').trim().toUpperCase().replace(/^#/,'').split('/')[0]
      .replace(/^([A-Z]*)0+(?=\d)/,'$1');
  }
  const finishes = {
    non_holo:['normal',''], holo:['holo',''], reverse_holo:['reverse',''],
    cosmos_holo:['holo','cosmos'], pixel_cosmos_holo:['holo','pixel-cosmos'],
    reverse_cosmos_holo:['reverse','cosmos'], water_web_holo:['holo','water-web'],
    sequin_holo:['holo','sequin'], sheen_holo:['holo','sheen'], crosshatch_holo:['holo','crosshatch'],
    cracked_ice_holo:['holo','cracked-ice'], mirror_holo:['reverse','mirror'],
    tinsel_holo:['holo','tinsel'], starlight_holo:['holo','starlight'],
    poke_ball:['reverse','pokeball'], master_ball:['reverse','masterball'],
    great_ball:['reverse','greatball'], ultra_ball:['reverse','ultraball'],
    friend_ball:['reverse','friendball'], love_ball:['reverse','loveball'],
    dusk_ball:['reverse','duskball'], quick_ball:['reverse','quickball'],
    energy_symbol:['reverse','energy'],
    lenticular:['lenticular','']
  };
  // Explicit equivalents only. Unrecognised or composite source stamps fail closed.
  const stamps = {
    prerelease:'pre-release', w_stamp:'w-promo', play_pokemon_stamp:'player-rewards-program',
    pokemon_center_stamp:'pokemon-center', build_a_bear_workshop_stamp:'build-a-bear',
    gamestop_stamp:'gamestop', ebgames_stamp:'eb-games', toys_r_us_stamp:'toys-r-us',
    whats_your_favorite_stamp:'whats-your-favourite',  '30th_anniversary_stamp':'30th-anniversary',
    '25th_anniversary_stamp':'25th-anniversary', detective_pikachu_stamp:'detective-pikachu',
    snowflake_stamp:'snowflake', pikachu_jack_o_lantern_stamp:'pumpkin',
    regional_championships_stamp:'regional-championships', professor_program_stamp:'professor-program',
    pokemon_together_stamp:'pokemon-together', pokemon_day_stamp:'pokemon-day',
    comic_con_stamp:'comic-con', origins_stamp:'origins', games_expo_stamp:'games-expo'
  };
  function signature(p) {
    return p?.size === 'standard' && Array.isArray(p.stamp)
      ? JSON.stringify([p.type,p.foil || '',p.subtype || '',[...p.stamp].sort()]) : '';
  }
  // These early English releases sometimes list the e-Reader dot code
  // on the regular front or its parallel. It is not a separate serial-code
  // printing. A different code variant must never stand in for either.
  const codeSets = new Set(['english/aquapolis','english/ex-ruby-sapphire','english/ex-sandstorm','english/ex-dragon']);
  function sourceSignature(v, target) {
    if (!v || !['standard','print_run','parallel','special'].includes(v.role) ||
      v.errorState || v.serialCodeVariantOf || v.material || v.size ||
      v.distributions?.some(d => ['staff','test','prototype'].includes(d.category))) return '';
    if (v.serialCode && !(codeSets.has(target) && ['standard','parallel'].includes(v.role) &&
        ['blank','dot_code','holo_bars'].includes(v.eReaderStrip) &&
        /^[A-Z0-9]{1,4}(?:-[A-Z0-9]{1,4}){2}$/i.test(v.serialCode))) return '';
    if (v.finish === 'energy_symbol' && target !== 'english/ascended-heroes') return '';
    const finish = Object.hasOwn(finishes,v.finish) && finishes[v.finish];
    if (!finish) return '';
    const marks = [];
    if (v.stamp) {
      if (v.stamp === 'perfect_order_stamp' && target === 'english/perfect-order') marks.push('perfect-order');
      else {
        if (typeof v.stamp !== 'string' || !Object.hasOwn(stamps,v.stamp)) return '';
        marks.push(stamps[v.stamp]);
      }
    }
    let subtype = '';
    const edition = v.edition || v.printRun;
    // Base Set First Edition and Shadowless share a layout, not a collection key.
    if (edition === 'first_edition') {
      if (v.editionMark !== 'first_edition') return '';
      marks.push('1st-edition');
    } else if (edition === 'shadowless') subtype = 'shadowless';
    else if (edition === 'no_e_reader' && target === 'english/ex-ruby-sapphire' && finish[0] === 'normal') subtype = 'no-e-reader';
    else if (edition === '4th_print') subtype = '1999-2000-copyright';
    else if (edition && edition !== 'unlimited') return '';
    if (v.editionMark && edition !== 'first_edition') return '';
    return JSON.stringify([finish[0],finish[1],subtype,marks.sort()]);
  }
  function indexSet(body, target) {
    if (!slug.test(target) || body?.id !== target || body.language !== 'en' ||
        !Array.isArray(body.cards)) return null;
    const byNumber = new Map();
    for (const card of body.cards) {
      const n = number(card.number?.printed), short = number(card.number?.short);
      if (card.set !== target || card.language !== 'en' || !n || !short) continue;
      for (const key of new Set([n,short])) {
        const group = byNumber.get(key) || [];
        group.push(card); byNumber.set(key,group);
      }
    }
    return {target,byNumber};
  }
  function identify(index, card, numberValue, printedTitle) {
    const candidates = index?.byNumber.get(number(numberValue)) || [];
    const names = new Set([name(card.name),name(printedTitle)].filter(Boolean));
    const matches = candidates.filter(c => names.has(name(c.name)) ||
      (c.englishName && names.has(name(c.englishName))));
    return matches.length === 1 ? matches[0] : null;
  }
  function exactScan(card, printing, target, isDefault) {
    const key = signature(printing);
    if (!key || !Array.isArray(card?.variants)) return null;
    const matches = card.variants.filter(v => {
      let candidate = sourceSignature(v,target);
      if (target === 'english/base-set' && v.edition === 'first_edition' && candidate) {
        const parts = JSON.parse(candidate); parts[2] = 'shadowless'; candidate = JSON.stringify(parts);
      }
      return candidate === key;
    });
    if (matches.length !== 1) return null;
    const v = matches[0];
    if (isDefault && (v.id !== card.defaultVariant || v.role !== 'standard')) return null;
    const front = v.picture?.front;
    if (!front || Object.hasOwn(front,'of') || !image.test(front.image)) return null;
    if (card.variants.some(other => other !== v && other.picture?.front?.image === front.image &&
      !Object.hasOwn(other.picture.front,'of'))) return null;
    return {image:'https://img.cardcorpus.com/s1/480/'+front.image+'.avif',
      reference:'https://pennysleeve.app/sets/'+target+'/'+encodeURIComponent(card.id)+'?copy='+encodeURIComponent(v.id)};
  }
  // The app's existing Aurorus rows use the marketplace print labels:
  // Cosmos Holo and Stamp (Expansion Card), even though both are Pixel Cosmos.
  // Bridge only this exact English card and reviewed source releases for artwork.
  // Keep the legacy collection and pricing keys intact.
  function aurorusRetailScan(card, printing, target) {
    if (target !== 'english/perfect-order' || card?.id !== '024' ||
        card.number?.printed !== '024/088' || name(card.name) !== 'aurorus' ||
        !Array.isArray(card.variants)) return null;
    const key = signature(printing);
    const plain = key === '["holo","cosmos","",[]]';
    const stamped = key === '["normal","","",["set-logo"]]';
    if (!plain && !stamped) return null;
    const sourceId = plain ? 'pixel-cosmos-holo' : 'pixel-cosmos-holo-perfect-order-stamp';
    const candidate = card.variants.find(v => v.id === sourceId);
    if (candidate?.role !== 'special' || candidate.finish !== 'pixel_cosmos_holo' ||
        (plain ? candidate.stamp || !candidate.distributions?.some(d => d.id === 'pitch-black-checklane-blister') :
          candidate.stamp !== 'perfect_order_stamp' ||
          !candidate.distributions?.some(d => ['barnes-noble','hot-topic'].includes(d.id)))) return null;
    // Retain every normal validation in exactScan, including the borrowed-photo check.
    const scan = exactScan(card,
      {type:'holo',foil:'pixel-cosmos',size:'standard',stamp:plain ? [] : ['perfect-order']},target,false);
    return scan?.image.endsWith('/'+candidate.picture?.front?.image+'.avif') ? scan : null;
  }
  // Prize Packs are filed as separate sets even when their cards carry the
  // original expansion code. Only consult a reviewed source for that expansion.
  const prizePackSets = {'english/perfect-order':'english/play-pokemon-prize-pack-series-nine'};
  function prizePackScan(index, original, printing, target) {
    const fullNumber = original?.number?.printed;
    const typeId = (ref, kind) => ref?.$kind === kind && typeof ref.id === 'string' ? ref.id : '';
    const painting = typeId(original?.painting,'painting');
    const play = typeId(original?.play,'play');
    if (!painting || !play || !/^\d+\/\d+$/.test(fullNumber || '') ||
        index?.target !== prizePackSets[target]) return null;
    const matches = (index.byNumber.get(number(fullNumber)) || []).filter(card =>
      card.number?.printed === fullNumber && name(card.name) === name(original.name) &&
      typeId(card.painting,'painting') === painting && typeId(card.play,'play') === play);
    if (matches.length !== 1) return null;
    const scan = exactScan(matches[0],printing,index.target,false);
    if (!scan || original.variants?.some(v =>
      image.test(v.picture?.front?.image) && scan.image.endsWith('/'+v.picture.front.image+'.avif'))) return null;
    return scan;
  }
  // Only one source request per visited set. Never fetch on grid render.
  function createResolver({loadMap,fetchSet,displayName}) {
    const requests = new Map();
    function getSet(set) {
      if (!requests.has(set)) {
        if (requests.size >= 12) requests.delete(requests.keys().next().value);
        requests.set(set,Promise.resolve().then(()=>fetchSet(base+set+'.json')).then(
          body => indexSet(body,set)).catch(() => null).then(idx=>{
            if (!idx) requests.delete(set);
            return idx;
          }));
      }
      return requests.get(set);
    }
    return async (card,printing,isDefault) => {
      if (!signature(printing) || !card?.id || !card.name ||
          (card.language && !/^en(?:glish|[-_]|$)/i.test(card.language))) return null;
      const map = await loadMap();
      if (!map) return null;
      const id = String(card.id).toLowerCase();
      const n = card.number ?? card.localId;
      if (!number(n)) return null;
      const prefixes = Object.keys(map).filter(k=>id.startsWith(k+'-') &&
        number(id.slice(k.length+1)) === number(n));
      if (prefixes.length !== 1) return null;
      const handling = card.originalSetId || card.setId || card.set?.id || prefixes[0];
      const set = map[prefixes[0]];
      if (!set || !slug.test(set) ||
          (String(handling).toLowerCase() !== prefixes[0] && map[String(handling).toLowerCase()] !== set)) return null;
      const index = await getSet(set);
      // If a set displays a denominator, reject a scan with a different one.
      const candidate = identify(index,card,n,displayName?.(card));
      const denom = value => number(String(value).split('/')[1]);
      if (denom(n) && denom(candidate?.number?.printed) !== denom(n)) return null;
      const direct = exactScan(candidate,printing,set,isDefault) ||
        (!isDefault ? aurorusRetailScan(candidate,printing,set) : null);
      const prizePack = prizePackSets[set];
      if (direct || !candidate || !prizePack || isDefault ||
          printing.stamp.length !== 1 || printing.stamp[0] !== 'player-rewards-program') return direct;
      return prizePackScan(await getSet(prizePack),candidate,printing,set);
    };
  }
  function uiPrinting(card, option, decode) {
    const exact = option?.printing || decode(option?.key);
    if (exact) {
      if (/^Water Web Holo(?: · Stamp \((?:Prerelease|Detective Pikachu)\))?$/.test(option.label) &&
          exact.type === 'holo' && !exact.foil) return {...exact,foil:'water-web'};
      return exact;
    }
    const plain = {Standard:'normal','Non Holo':'normal',Holo:'holo',Reverse:'reverse','Reverse Holo':'reverse'};
    const type = option?.key === 'standard' ? plain[option.label] :
      option?.key === 'reverseHolo' && /^Reverse(?: Holo)?$/.test(option.label) ? 'reverse' : null;
    return type ? {type,foil:'',subtype:'',size:'standard',stamp:[]} : null;
  }
  // The live app can receive Delta Reign as me6-45 even after it has
  // verified the English checklist. Never accept that ambiguous ID
  // by itself: the expansion name and the app's numbered check must agree.
  function deltaReignArtworkIdentity(card, verifyDeltaNumber) {
    const declared = String(card?.setId || card?.set?.id || '').toLowerCase();
    const original = String(card?.originalSetId || declared).toLowerCase();
    const setName = String(card?.setName || card?.set?.name || '').trim().toLowerCase();
    const id = /^me(?:06|6)-(\d{1,3})$/i.exec(String(card?.id || ''));
    if (!id || !['me06','me6',''].includes(declared) ||
        !['me06','me6',''].includes(original) || setName !== 'delta reign') return card;
    const n = verifyDeltaNumber(card);
    if (!Number.isInteger(n) || n<1 || n>141 || Number(id[1])!==n ||
        number(card.number ?? card.localId)!==String(n)) return card;
    return {...card,id:'me06-'+String(n).padStart(3,'0'),setId:'me06',originalSetId:'me06'};
  }
  const api = {deltaReignArtworkIdentity,uiPrinting,name,number,sourceSignature,indexSet,identify,exactScan,createResolver};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.cardCorpusArtwork = api;
})(globalThis);
