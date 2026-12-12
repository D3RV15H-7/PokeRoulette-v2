import test from 'node:test';
import assert from 'node:assert/strict';
import {SM_PROMO_PRINTINGS} from '../scripts/sm-promo-printing-catalogue.mjs';
import {applySmPromoPrintingReview} from '../scripts/sm-promo-printing-review.mjs';
const now='2026-12-11T12:40:00Z',updated='2026-12-10T20:05:21Z';
function fixture(){
 const quote={amount:10,currency:'EUR',source:'Cardmarket trend'};
 const snapshot={cards:Object.fromEntries(Object.entries(SM_PROMO_PRINTINGS).map(([number,[name]])=>
  ['smp-'+number,{name,number,setId:'smp',quote,baseFinish:'normal',printingQuotes:[]}]))};
 const product=(id,name,number='SM198')=>({productId:id,name,groupId:1861,categoryId:3,extendedData:[{name:'Number',value:number}]});
 const feed={updated,products:[product(188320,'Bulbasaur - SM198 (In-Store Event Promo)'),
  product(206824,'Bulbasaur - SM198 (Detective Pikachu Stamped)')],
  prices:[{productId:188320,subTypeName:'Holofoil',marketPrice:30},{productId:206824,subTypeName:'Holofoil',marketPrice:20}]};
 return {snapshot,feed,quote};
}
test('reviewed registry excludes staff and documents 48 participant prereleases',()=>{
 assert.equal(Object.values(SM_PROMO_PRINTINGS).filter(x=>x[1][0][2]==='pre-release').length,48);
 for(const [number,[,prints]] of Object.entries(SM_PROMO_PRINTINGS)){
  assert.equal(new Set(prints.map(x=>JSON.stringify(x.slice(0,3)))).size,prints.length,number);
  assert.ok(prints.every(x=>!x[2].includes('staff')));
 }
});
test('one green prerelease, independent stamped and Cosmos prices, no borrowed quotes',()=>{
 const {snapshot,feed,quote}=fixture();
 applySmPromoPrintingReview(snapshot,null,feed,now);
 const c=snapshot.cards, meta=id=>c['smp-'+id].reviewedSunMoonPrintings;
 assert.equal(c['smp-SM181'].quote,quote);
 assert.deepEqual(meta('SM181').printings.map(p=>p.label),['Holo · Stamp (Prerelease)']);
 assert.deepEqual(meta('SM198').printings.map(p=>p.label),['Cosmos Holo','Sheen Holo · Stamp (Detective Pikachu)']);
 assert.equal(c['smp-SM198'].quote.amount,30);
 const stamp=c['smp-SM198'].printingQuotes.find(x=>x.printing.stamp.includes('detective-pikachu'));
 assert.equal(stamp.quote.amount,20);
 assert.equal(meta('SM198').labelOnly,false);
 assert.equal(c['smp-SM86'].quote,quote);
 assert.equal(c['smp-SM86'].printingQuotes.length,0);
});
test('no borrowing when numbered identity changes; preserve exact variant on a temporary outage',()=>{
 const a=fixture();applySmPromoPrintingReview(a.snapshot,null,a.feed,now);
 const b=fixture();applySmPromoPrintingReview(b.snapshot,a.snapshot,null,now);
 assert.equal(b.snapshot.cards['smp-SM198'].printingQuotes.find(p=>p.printing.stamp.length).quote.updated,updated);
 const c=fixture();
 c.feed.products[1].extendedData[0].value='SM199';
 applySmPromoPrintingReview(c.snapshot,a.snapshot,c.feed,now);
 assert.equal(c.snapshot.cards['smp-SM198'].printingQuotes.find(p=>p.printing.stamp.length).quote,null);
});

test('Water Web labels are printing-specific and do not change quote identity',()=>{
 const {snapshot,feed,quote}=fixture();
 const updatedProduct={productId:196992,name:'Detective Pikachu - SM190 (Stamped)',groupId:1861,categoryId:3,extendedData:[{name:'Number',value:'SM190'}]};
 feed.products.push(updatedProduct);
 feed.prices.push({productId:196992,subTypeName:'Holofoil',marketPrice:10});
 applySmPromoPrintingReview(snapshot,null,feed,now);
 const meta=id=>snapshot.cards['smp-'+id].reviewedSunMoonPrintings;
 for(const id of ['SM01','SM02','SM03']){
  assert.deepEqual(meta(id).printings.map(p=>p.label),['Water Web Holo','Sequin Holo']);
  assert.equal(snapshot.cards['smp-'+id].quote,quote);
 }
 for(const id of ['SM12','SM21','SM117','SM130','SM149','SM150','SM182','SM204','SM220']){
  const [{label,printing}]=meta(id).printings;
  assert.equal(label,'Water Web Holo · Stamp (Prerelease)');
  assert.deepEqual(printing.stamp,['pre-release']);
  assert.equal(printing.foil,'');
 }
 assert.deepEqual(meta('SM190').printings.map(p=>p.label),['Sheen Holo','Water Web Holo · Stamp (Detective Pikachu)']);
 assert.equal(snapshot.cards['smp-SM190'].printingQuotes.find(p=>p.printing.stamp.includes('detective-pikachu')).quote.productId,196992);
 for(const id of ['SM22','SM23','SM24']) assert.equal(meta(id).printings[0].label,'Cosmos Holo');
});

test('exact numbered Trainer Kit promos split by deck number and never borrow an unlabelled price',()=>{
 const {snapshot,feed}=fixture();
 const copies=[
  ['SM127','Alolan Sandslash',16,168212,'Normal',1.69],
  ['SM127','Alolan Sandslash',30,168213,'Holofoil',2.41],
  ['SM128','Alolan Ninetales',17,168246,'Normal',5.98],
  ['SM128','Alolan Ninetales',30,168247,'Holofoil',8.61]
 ];
 const deck={updated,products:copies.map(([number,name,slot,productId])=>({
  productId,name:name+' ('+slot+')',groupId:2208,categoryId:3,extendedData:[{name:'Number',value:number}]
 })),prices:copies.map(([,,,,productType,marketPrice],i)=>({productId:copies[i][3],subTypeName:productType,marketPrice}))};
 for(const id of ['SM127','SM128'])snapshot.cards['smp-'+id].printingQuotes=[{printing:{type:'normal'},quote:{amount:100}}];
 const unavailable=structuredClone(snapshot);
 applySmPromoPrintingReview(snapshot,null,feed,now,deck);
 for(const [id,number,normal,holo] of [['SM127',16,168212,168213],['SM128',17,168246,168247]]){
  const c=snapshot.cards['smp-'+id];
  assert.deepEqual(c.reviewedSunMoonPrintings.printings.map(r=>r.label),[
   'Non Holo (Deck '+number+')','Water Web Holo (Deck 30)']);
  assert.deepEqual(c.printingQuotes.map(r=>r.quote.productId),[normal,holo]);
  assert.equal(c.quote.productId,normal);
  assert.equal(c.reviewedSunMoonPrintings.labelOnly,false);
  assert.equal(c.rejectCachedQuote,true);
 }
 const cached=structuredClone(unavailable);
 applySmPromoPrintingReview(cached,snapshot,feed,now);
 assert.equal(cached.cards['smp-SM128'].quote.productId,168246);
 deck.products[2].extendedData[0].value='SM127';
 applySmPromoPrintingReview(unavailable,snapshot,feed,now,deck);
 assert.equal(unavailable.cards['smp-SM128'].quote,null);
 assert.equal(unavailable.cards['smp-SM128'].printingQuotes[1].quote.productId,168247);
});

test('the final English promo checklist covers SM01–SM248 and labels sole attendee copies without changing main prices',()=>{
 const {snapshot,feed,quote}=fixture();
 assert.deepEqual(Object.keys(SM_PROMO_PRINTINGS),Array.from({length:248},(_,i)=>'SM'+String(i+1).padStart(2,'0')));
 applySmPromoPrintingReview(snapshot,null,feed,now);
 for (const n of ['SM78','SM148','SM231','SM237','SM238','SM244','SM245','SM246']){
  const c=snapshot.cards['smp-'+n];
  const {printings,labelOnly}=c.reviewedSunMoonPrintings;
  assert.equal(printings.length,1);
  assert.equal(printings[0].printing.type,'normal');
  assert.equal(printings[0].label,['SM78','SM148','SM231'].includes(n)?
   'Non Holo · Stamp (World Championships)':'Non Holo');
  assert.equal(labelOnly,true);
  assert.equal(c.quote,quote);
 }
 assert.deepEqual(snapshot.cards['smp-SM04'].reviewedSunMoonPrintings.printings.map(r=>r.label),
  ['Holo (Unverified)','Non Holo','Sequin Holo']);
 assert.deepEqual(snapshot.cards['smp-SM51'].reviewedSunMoonPrintings.printings.map(r=>r.label),
  ['Cosmos Holo','Non Holo (Unverified)']);
});
