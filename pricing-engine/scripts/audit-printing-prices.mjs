import {readFileSync} from 'node:fs';

const printingKey = p => JSON.stringify([p.type, p.foil || '', p.subtype || '',
  p.size || 'standard', [...new Set(p.stamp || [])].sort()]);
const count = (obj,key) => {obj[key]=(obj[key]||0)+1;};

// A pricing row is a lead for a printing review, not proof of presence or
// absence. Do not turn missing rows, generic marketplace finish buckets or
// multiple quotes into collection options. No data is written back to the app.
export function auditPrintingPrices(snapshot, supplementalSets = []) {
  if (!snapshot?.cards || !snapshot?.sets || snapshot.schemaVersion !== 1) {
    throw Error('Expected a shared PokéRoulette v1 price snapshot');
  }
  const sets={}, queue=[];
  const supplemental = new Map(supplementalSets.flatMap(s => s.cards.map(c => [c.id, { ...c, setId:s.id }])));
  const totals={cards:0, noPrice:0, noPrintingRows:0, detailedFinishCandidates:0, soleCosmosCandidates:0, outsideSnapshot:0};
  for (const [id, card] of Object.entries(snapshot.cards)) {
    const set=sets[card.setId] ||= {name:snapshot.sets[card.setId]?.name || card.setId, cards:0};
    count(set,'cards'); count(totals,'cards');
    if (!card.quote) {count(set,'noPrice');count(totals,'noPrice');}
    const rows=(card.printingQuotes||[]).filter(({printing:p}) => p?.type &&
      (!p.size || p.size==='standard') && Array.isArray(p.stamp) && !p.stamp.includes('staff'));
    const unique=[...new Map(rows.map(({printing:p})=>[printingKey(p),p])).values()];
    const detailed=unique.filter(p=>p.foil || p.subtype || p.stamp.length || !['normal','holo','reverse'].includes(p.type));
    const reasons=[];
    if (!unique.length) reasons.push('noPrintingRows');
    if (detailed.length) reasons.push('detailedFinishCandidates');
    if (unique.length===1 && unique[0].type==='holo' && unique[0].foil==='cosmos') reasons.push('soleCosmosCandidates');
    if (reasons.length) {
      for (const reason of reasons) {count(set,reason);count(totals,reason);}
      queue.push({id,setId:card.setId,name:card.name,number:card.printedNumber||card.number,reasons,printings:unique});
    }
    supplemental.delete(id);
  }
  for (const [id,card] of supplemental) {
    const set=sets[card.setId] ||= {name:card.setId,cards:0};
    count(set,'outsideSnapshot');count(totals,'outsideSnapshot');
    queue.push({id,setId:card.setId,name:card.name,number:card.printedNumber||card.number,reasons:['outsideSnapshot'],printings:[]});
  }
  return {generatedAt:snapshot.generatedAt, totals, sets, queue, note:'Candidate rows are not verified physical printings or confirmed UI mismatches.'};
}

export function readSupplementalSets(html) {
  const match=/^const SUPPLEMENTAL_PROMO_SETS = Object\.freeze\((\[.*\])\);$/m.exec(html);
  if (!match) throw Error('Supplemental checklist not found in index.html');
  return JSON.parse(match[1]);
}

if (process.argv[1]?.endsWith('/audit-printing-prices.mjs')) {
  const [, , snapshotPath, htmlPath='index.html']=process.argv;
  if (!snapshotPath) throw Error('Usage: node scripts/audit-printing-prices.mjs <snapshot.json> [index.html]');
  console.log(JSON.stringify(auditPrintingPrices(JSON.parse(readFileSync(snapshotPath,'utf8')),
    readSupplementalSets(readFileSync(htmlPath,'utf8'))), null, 2));
}
