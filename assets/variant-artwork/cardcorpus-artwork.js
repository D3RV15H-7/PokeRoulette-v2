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
      if (slug.test(target) && v.stamp === target.slice(8).replace(/-/g,'_')+'_stamp') marks.push('set-logo');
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
  // The printed identity and requested finish must still match. Apply legacy
  // catalogue aliases only to the artwork lookup, never to ownership or prices.
  const stampedExReverse = new Set([
    'english/ex-team-rocket-returns','english/ex-deoxys','english/ex-emerald',
    'english/ex-unseen-forces','english/ex-delta-species','english/ex-legend-maker',
    'english/ex-holon-phantoms','english/ex-crystal-guardians',
    'english/ex-dragon-frontiers','english/ex-power-keepers'
  ]);
  function sourceVariants(card, target) {
    return (card?.variants || []).map(v => {
      let key = sourceSignature(v,target);
      if (target === 'english/base-set' && v.edition === 'first_edition' && key) {
        const parts = JSON.parse(key); parts[2] = 'shadowless'; key = JSON.stringify(parts);
      }
      return {v,key};
    });
  }
  function exactScan(card, printing, target, isDefault) {
    return matchScan(card,printing,target,isDefault,false);
  }
  function matchScan(card, printing, target, isDefault, allowAliases, siblings = []) {
    const key = signature(printing);
    if (!key || !Array.isArray(card?.variants)) return null;
    const variants = sourceVariants(card,target);
    let candidates = variants.filter(row => row.key === key);
    if (allowAliases && !isDefault && !candidates.length) {
      // A real Cosmos printing (even if its scan is missing) takes precedence.
      // Accept Pixel Cosmos only when the source lists one physical unstamped
      // counterpart and identifies how it was distributed.
      if (key === '["holo","cosmos","",[]]') {
        candidates = variants.filter(({v,key:k}) => k === '["holo","pixel-cosmos","",[]]' &&
          v.role === 'special');
        if (candidates.length === 1 && !candidates[0].v.distributions?.some(
          d => ['product_promotion','retailer_promotion'].includes(d.category))) return null;
      }
      // Cardmarket's normal bucket for the retail POR logo is not its actual
      // finish. Check the printed set stamp and retailer distribution.
      if (key === '["normal","","",["set-logo"]]' && target === 'english/perfect-order') {
        candidates = variants.filter(({v,key:k}) => k === '["holo","pixel-cosmos","",["set-logo"]]' &&
          v.role === 'special');
        if (candidates.length === 1 && !candidates[0].v.distributions?.some(
          d => d.category === 'retailer_promotion')) return null;
      }
      // The two matching Gengar SKU rows used a generic Cosmos label.
      // The source has a distinct Pixel Cosmos for each retailer imprint.
      if (target === 'english/perfect-order' && card.number?.printed === '050/088' && name(card.name)==='gengar') {
        for (const retailer of ['eb-games','gamestop']) {
          if (key===JSON.stringify(['holo','cosmos','',[retailer]]))
            candidates=variants.filter(({v,key:k})=>k===JSON.stringify(['holo','pixel-cosmos','',[retailer]]) &&
              v.role==='special' && v.distributions?.some(d=>d.id===retailer&&d.category==='retailer_promotion'));
        }
      }
      // The two legacy 30C UI keys describe the physical variants without
      // encoding every foil/stamp detail. Keep the stored selection keys.
      if (target === 'english/30th-celebration' && card.number?.printed === '063/128' &&
          name(card.name) === 'mewtwo' && key === '["holo","","",["whats-your-favourite"]]') {
        candidates = variants.filter(({v,key:k}) => k === '["holo","cosmos","",["whats-your-favourite"]]' &&
          v.role === 'special' && v.distributions?.some(d=>d.category === 'retailer_promotion'));
      }
      if (target === 'english/30th-celebration' && card.number?.printed === '116/128' &&
          name(card.name) === 'eevee' && key === '["holo","cosmos","",[]]') {
        candidates = variants.filter(({v,key:k}) => k === '["holo","cosmos","",["30th-anniversary"]]' &&
          v.role === 'special' && v.distributions?.some(d=>['30th-celebration-two-pack-blister',
            '30th-celebration-knock-out-collection'].includes(d.id) && d.category === 'product_promotion'));
      }
      // These expansions' booster parallels carry the expansion logo even
      // when CardCorpus lists them as plain Reverse. Only the booster parallel.
      if (['["reverse","","",["set-logo"]]','["normal","","",["set-logo"]]',
          '["holo","","",["set-logo"]]'].includes(key) && stampedExReverse.has(target))
        candidates = variants.filter(({v,key:k}) => k === '["reverse","","",[]]' &&
          v.role === 'parallel' && v.id === 'reverse-holo');
    }
    if (candidates.length !== 1) return null;
    const {v,key:sourceKey} = candidates[0];
    if (sourceKey !== key && siblings.some(p=>signature(p) === sourceKey)) return null;
    if (isDefault && (v.id !== card.defaultVariant || v.role !== 'standard')) return null;
    const front = v.picture?.front;
    if (!front || Object.hasOwn(front,'of') || !image.test(front.image)) return null;
    if (card.variants.some(other => other !== v && other.picture?.front?.image === front.image &&
      !Object.hasOwn(other.picture.front,'of'))) return null;
    return {image:'https://img.cardcorpus.com/s1/480/'+front.image+'.avif',
      reference:'https://pennysleeve.app/sets/'+target+'/'+encodeURIComponent(card.id)+'?copy='+encodeURIComponent(v.id)};
  }
  const prizeSlug = /^english\/play-pokemon-prize-pack-series-[a-z]+$/;
  const typeId = (ref, kind) => ref?.$kind === kind && typeof ref.id === 'string' ? ref.id : '';
  function prizeIdentity(card) {
    const printed = card?.number?.printed;
    const painting = typeId(card?.painting,'painting'), play = typeId(card?.play,'play');
    return painting && play && /^\d+\/\d+$/.test(printed || '') ?
      JSON.stringify([name(card.name),printed,painting,play]) : '';
  }
  function prizePackScan(indexes, original, printing, siblings = []) {
    const identity = prizeIdentity(original);
    if (!identity || !indexes.length || indexes.some(index => !prizeSlug.test(index?.target))) return null;
    const matches = indexes.flatMap(index => (index.byNumber.get(number(original.number.printed)) || [])
      .filter(card => prizeIdentity(card) === identity).map(card => [index.target,card]));
    if (new Set(matches.map(([target])=>target)).size !== matches.length) return null;
    let key = signature(printing);
    // Some legacy Play! keys omit the foil. Correct the artwork only
    // when every exact source printing for this card has the same Cosmos
    // finish. Unknown finishes, a real Non Holo, or a sibling key forbid it.
    const playVariants = [original,...matches.map(([,card])=>card)].flatMap(card=>
      (card.variants || []).filter(v=>v.stamp==='play_pokemon_stamp'));
    if (key==='["normal","","",["player-rewards-program"]]' && playVariants.length &&
        playVariants.every(v=>v.finish==='cosmos_holo') &&
        !matches.some(([target,card])=>sourceVariants(card,target).some(v=>v.key===key))) {
      const exact={...printing,type:'holo',foil:'cosmos'};
      if(siblings.some(p=>signature(p)===signature(exact)))return null;
      printing=exact;
      key=signature(printing);
    }
    // Never prefer a usable photo over another physical printing with the
    // same generic app key. Across series, a truly identical scan can repeat.
    const options = matches.filter(([target,card]) => sourceVariants(card,target).some(v=>v.key===key));
    const scans = options.map(([target,card])=>exactScan(card,printing,target,false));
    if (!scans.length || scans.some(scan=>!scan) || new Set(scans.map(scan=>scan.image)).size !== 1) return null;
    const scan = scans[0];
    if (original.variants?.some(v =>
      image.test(v.picture?.front?.image) && scan.image.endsWith('/'+v.picture.front.image+'.avif'))) return null;
    return scan;
  }
  // Fetch the current set lazily; only Play! rows consult their indexed packs.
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
    return async (card,printing,isDefault,siblings) => {
      if (!signature(printing) || !card?.id || !card.name ||
          (card.language && !/^en(?:glish|[-_]|$)/i.test(card.language))) return null;
      const config = await loadMap();
      const map = config?.sets || config;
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
      const direct = matchScan(candidate,printing,set,isDefault,true,siblings);
      const packs = config.prizePacks?.[set]?.[candidate?.id];
      if (direct || !candidate || !Array.isArray(packs) || !packs.length || packs.length > 12 ||
          !packs.every(pack=>prizeSlug.test(pack)) || isDefault ||
          printing.stamp.length !== 1 || printing.stamp[0] !== 'player-rewards-program') return direct;
      return prizePackScan(await Promise.all(packs.map(getSet)),candidate,printing,siblings);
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
  const api = {deltaReignArtworkIdentity,uiPrinting,name,number,sourceSignature,indexSet,identify,exactScan,matchScan,prizeIdentity,prizePackScan,createResolver};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.cardCorpusArtwork = api;
})(globalThis);
