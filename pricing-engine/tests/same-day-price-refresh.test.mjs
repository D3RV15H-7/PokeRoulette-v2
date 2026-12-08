import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildSnapshot,priceRecord} from '../scripts/update-prices.mjs';

const fixtures=JSON.parse(await readFile(new URL('./v324-fallback-fixtures.json',import.meta.url),'utf8'));
const id='ecard2-15', original=fixtures[id], guideAt='2026-11-14T02:00:00Z';
const first='2026-11-14T11:55:00Z', now='2026-11-14T18:26:00Z';
const directData={updated:guideAt,catalogue:new Map(),guide:new Map(),identities:{sourceSha256:'fixture',cards:{}},numberedLinkIssues:[{cardId:id,reason:'rejected Cardmarket identity'}]};
async function refresh(card){
 const old=priceRecord(original,null,first,directData);
 assert.equal(old.quote.productId,86203);
 const requests=[];
 const fetchImpl=async url=>{
  const path=new URL(url).pathname;
  if(path.endsWith('/sets'))return Response.json([original.set]);
  if(path.endsWith('/cards'))return Response.json([{id,name:original.name}]);
  if(path.endsWith('/rates'))return Response.json({rates:[]});
  requests.push(path);
  return Response.json(card);
 };
 const previous={schemaVersion:1,generatedAt:first,sets:{},cards:{[id]:old}};
 const snapshot=await buildSnapshot({previous,directData,fetchImpl,now});
 assert.deepEqual(requests,['/v2/en/cards/'+id]);
 assert.equal(snapshot.summary.requested,1);
 return snapshot.cards[id];
}
test('same-day cache invalidation re-fetches an independently verified provider quote',async()=>{
 const row=await refresh(original);
 assert.equal(row.identityStatus,'verified_tcgplayer');
 assert.equal(row.quote.productId,86203);
 assert.equal(row.quote.finishBucket,'normal');
 assert.equal(row.quote.updated,original.pricing.tcgplayer.updated);
});
test('same-day re-fetch does not restore an old quote when the provider no longer supplies it',async()=>{
 const card=structuredClone(original);
 delete card.pricing.tcgplayer;
 for(const variant of card.variants_detailed||[])if(variant.pricing)delete variant.pricing.tcgplayer;
 const row=await refresh(card);
 assert.equal(row.quote,null);
});
