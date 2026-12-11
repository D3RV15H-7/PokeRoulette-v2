/*
 * Rebuild the small cross-set Prize Pack routing index and audit the exact
 * artwork lookup against an English CardCorpus checkout and a pricing snapshot.
 * No images downloaded or modified. Runtime revalidates all source matches.
 * Usage from repository root:
 *   node pricing-engine/scripts/audit-variant-artwork.mjs <cardcorpus>/v1/sets/english prices-v1.json [--write-routes]
 */
import fs from 'node:fs';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
const [sourceDir,pricesPath,...flags] = process.argv.slice(2);
if (!sourceDir || !pricesPath) throw new Error('Pass the English source directory and current prices-v1.json');
const require = createRequire(import.meta.url);
const art = require(resolve('assets/variant-artwork/cardcorpus-artwork.js'));
const oldFile = flags.find(flag=>flag.startsWith('--baseline='))?.slice('--baseline='.length);
const old = oldFile ? require(resolve(oldFile)) : null;
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const mapFile = 'assets/variant-artwork/cardcorpus-sets.json';
const config = read(mapFile);
const source = new Map(fs.readdirSync(sourceDir).filter(x=>x.endsWith('.json'))
  .map(file=>read(join(sourceDir,file))).filter(x=>x.language==='en' && x.id?.startsWith('english/'))
  .map(x=>[x.id,x]));
const sets = new Set(Object.values(config.sets));
const missingMapped = [...sets].filter(set=>!source.has(set));
if (missingMapped.length) throw new Error('Incomplete CardCorpus snapshot: '+missingMapped.join(', '));
const indexes = new Map([...source].map(([id,data])=>[id,art.indexSet(data,id)]));
const packs = [...source].filter(([id])=>/^english\/play-pokemon-prize-pack-series-[a-z]+$/.test(id));
if (packs.length < 9) throw new Error('Incomplete Prize Pack snapshot');
const origins = new Map();
for (const set of sets) for (const card of source.get(set).cards) {
  const key = art.prizeIdentity(card);
  if (!key || card.language !== 'en' || card.set !== set) continue;
  const cards = origins.get(key) || [];
  cards.push(card);
  origins.set(key,cards);
}
const routes = new Map();
for (const [pack,data] of packs) for (const card of data.cards) {
  if (card.language !== 'en' || card.set !== pack ||
      !card.variants?.some(v=>v.stamp==='play_pokemon_stamp')) continue;
  const hits = origins.get(art.prizeIdentity(card));
  if (hits?.length !== 1) continue;
  const {set,id} = hits[0];
  const byCard = routes.get(set) || new Map(), paths = byCard.get(id) || new Set();
  paths.add(pack); byCard.set(id,paths); routes.set(set,byCard);
}
const sorted = entries=>[...entries].sort(([a],[b])=>a.localeCompare(b,'en'));
config.prizePacks = Object.fromEntries(sorted(routes).map(([set,byCard])=>
  [set,Object.fromEntries(sorted(byCard).map(([id,paths])=>[id,[...paths].sort()]))]));
const fetchSet = async url=>source.get(new URL(url).pathname.replace(/^\/v1\/sets\//,'').replace(/\.json$/,''));
const solver = art.createResolver({loadMap:async()=>config,fetchSet});
const baseline = old?.createResolver({loadMap:async()=>config.sets,fetchSet});
const prices = read(pricesPath);
const report = {cardsInSnapshot:0,setsInSnapshot:0,cardsMatched:0,printingRecords:0,
  matchedAlternate:0,newAlternate:0,aliasAlternate:0,prizeAlternate:0,priorExactChanged:[],
  alternateSets:0,unmappedSnapshotSets:[],priorExactLost:[],bySet:{},examples:[]};
const pricedSet = new Set(), alternateSets = new Set(), unmapped = new Set();
for (const [id,record] of Object.entries(prices.cards)) {
  report.cardsInSnapshot++; pricedSet.add(record.setId);
  const prefix = Object.keys(config.sets).filter(k=>id.toLowerCase().startsWith(k+'-') &&
    art.number(id.slice(k.length+1))===art.number(record.number));
  const siblings=(record.printingQuotes || []).map(row=>row.printing).filter(Boolean);
  if (prefix.length!==1) { unmapped.add(record.setId); continue; }
  const set = config.sets[prefix[0]];
  const original = art.identify(indexes.get(set),record,record.number);
  if (!original) continue;
  report.cardsMatched++;
  for (const p of siblings) {
    if (p.size!=='standard' || !Array.isArray(p.stamp) || p.stamp.includes('staff') ||
        p.subtype==='no-set-symbol') continue;
    if (p.type===record.baseFinish && !p.foil && !p.subtype && p.stamp.length===0) continue;
    report.printingRecords++;
    const row = await solver({...record,id},p,false,siblings);
    const before = baseline ? await baseline({...record,id},p,false) : art.exactScan(original,p,set,false);
    if (before && !row) report.priorExactLost.push({id,p});
    if (before && row && before.image!==row.image) report.priorExactChanged.push({id,p});
    if (!row) continue;
    report.matchedAlternate++; alternateSets.add(set);
    const prize = row.reference.includes('/english/play-pokemon-prize-pack-series-');
    if (!before) {
      report.newAlternate++;
      const count = report.bySet[set] || {alias:0,prize:0};
      if (prize) { report.prizeAlternate++; count.prize++; }
      else { report.aliasAlternate++; count.alias++; }
      report.bySet[set]=count;
      if (report.examples.length<100 || set==='english/perfect-order')
        report.examples.push({id,name:record.name,p,...row});
    }
  }
}
report.setsInSnapshot=pricedSet.size;
report.alternateSets=alternateSets.size;
report.unmappedSnapshotSets=[...unmapped].sort();
report.prizePacksChecked=packs.length;
report.prizeRouteSets=routes.size;
if (flags.includes('--write-routes')) fs.writeFileSync(mapFile,JSON.stringify(config,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
