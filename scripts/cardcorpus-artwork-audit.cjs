/* Read-only audit. Usage: node scripts/cardcorpus-artwork-audit.cjs
   <CardCorpus dataset v1 folder> <PokéRoulette prices-v1.json> [old resolver file]
   CardCorpus catalogue metadata: CC BY 4.0. No copies of the scans are made.
   This measures the source/resolver, not browser load success or ownership. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const art=require('../assets/variant-artwork/cardcorpus-artwork.js');
const map=require('../assets/variant-artwork/cardcorpus-sets.json').sets;
const [root,priceFile,baseline]=process.argv.slice(2);
if (!root||!priceFile) throw Error('Supply CardCorpus v1 root and current prices-v1.json');
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const prices=json(priceFile);const sets=new Map(); const absent=[];
for (const target of new Set(Object.values(map))) {
 const source=path.join(root,'sets',target+'.json');
 if (!fs.existsSync(source)) {absent.push(target);continue;}
 const doc=json(source); const index=art.indexSet(doc,target);
 if (!index) {absent.push(target);continue;}
 sets.set(target,{doc,index});
}
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const section=(first,last)=>html.slice(html.indexOf(first),html.indexOf(last,html.indexOf(first)));
const printed=vm.runInNewContext(section('function formatCardDisplayName(', 'function renderCardName(')+'getCardDisplayTitle');
const deltaOptions=vm.runInNewContext(section('const DELTA_REIGN_NUMBERED_NAMES =', 'function deltaReignGalleryImageCandidates(')+
 section('const DELTA_REIGN_DOUBLE_RARE_NUMBERS', 'function getScarletVioletEnergyVariantNumber(')+'getVerifiedDeltaReignVariantDefinitions',{
  normaliseNamedPrinting:p=>({foil:'',subtype:'',stamp:[],size:'standard',...p}),
  namedVariantKey:p=>JSON.stringify(p)
});
const old=baseline?require(path.resolve(baseline)):null;
const previousIndex=old?new Map([...sets].map(([t,d])=>[t,old.indexSet(d.doc,t)])):null;
const totals={mappedCardRecords:0,matchedCardIdentities:0,distinctDefaultScans:0,distinctAlternateSources:0,newDistinctDefaultScans:0,newDistinctAlternateSources:0,priorSourcesNoLongerMatched:0};
const delta={cards:0,baseAvailable:0,reverseAvailable:0,reverseMissing:0,stampAvailable:0,deckAvailable:0,deckMissing:0};
const examples=[];
for (const [id,card] of Object.entries(prices.cards)) {
 const t=map[card.setId],bundle=sets.get(t);
 if(!bundle)continue;
 totals.mappedCardRecords++;
 const app={...card,id};
 const current=art.identify(bundle.index,app,card.number,printed(app));
 const former=old?.identify(previousIndex.get(t),app,card.number);
 if(!current)continue;
 totals.matchedCardIdentities++;
 if(card.setId==='me06'){
  const options=deltaOptions(app); if(!options)throw Error('Unchecked Delta Reign identity '+id);
  delta.cards++;
  for(const option of options){
   const found=art.exactScan(current,option.printing,t,option.key==='standard');
   if(option.key==='standard'){if(found)delta.baseAvailable++;}
   else if(option.key==='reverseHolo') delta[found?'reverseAvailable':'reverseMissing']++;
   else if(option.printing.stamp.length){if(found)delta.stampAvailable++;}
   else delta[found?'deckAvailable':'deckMissing']++;
  }
 }
 for (const v of current.variants||[]){
  // Audits all source candidates; an alternate becomes selectable only
  // where the app already offers the matching physical printing.
  const sig=art.sourceSignature(v,t)||old?.sourceSignature(v,t);
  if(!sig)continue;
  const [type,foil,subtype,stamp]=JSON.parse(sig);
  const printing={type,foil,subtype:t==='english/base-set'&&v.edition==='first_edition'?'shadowless':subtype,stamp,size:'standard'};
  const primary=v.id===current.defaultVariant;
  const match=art.exactScan(current,printing,t,primary);
  const had=old?.exactScan(former,printing,t,primary);
  if(match)totals[primary?'distinctDefaultScans':'distinctAlternateSources']++;
  if(old&&had&&!match)totals.priorSourcesNoLongerMatched++;
  if(old&&match&&!had){
   totals[primary?'newDistinctDefaultScans':'newDistinctAlternateSources']++;
   if(examples.length<15)examples.push({id,name:card.name,printing,image:match.image});
  }
 }
}
console.log(JSON.stringify({source:'CardCorpus',priceSnapshot:prices.generatedAt,mapId:createHash('sha256').update(JSON.stringify(map)).digest('hex').slice(0,12),mappedSourceSets:sets.size,absent,totals,delta,examples},null,2));
