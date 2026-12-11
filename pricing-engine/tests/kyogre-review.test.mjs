import test from 'node:test';
import assert from 'node:assert/strict';
import {applySunMoonReviewPrices} from '../scripts/sun-moon-review-prices.mjs';

const now='2026-12-11T01:22:00Z',updated='2026-12-09T01:36:00+0100';
const holo={type:'holo',foil:'',subtype:'',size:'standard',stamp:[]};
function fixture(){
 const snapshot={cards:{
  'hgss3-87':{setId:'hgss3',number:'87',name:'Kyogre & Groudon LEGEND',quote:{productId:279340,amount:106.69}},
  'hgss3-88':{setId:'hgss3',number:'88',name:'Kyogre & Groudon LEGEND',identityStatus:'conflict',quote:null},
  'mep-117':{setId:'mep',number:'117',name:'Kyogre',quote:null,printingQuotes:[{printing:{...holo,stamp:['pokemon-center']},quote:null}]}
 }};
 const catalogue=new Map([[279341,{idProduct:279341,idExpansion:1568,name:'Kyogre & Groudon LEGEND [Mega Tidal Wave | Massive Eruption | Bottom]'}],
  [922655,{idProduct:922655,idExpansion:6232,name:'Kyogre [Waterfall | Brutal Whirlpool]'}]]);
 const guide=new Map([[279341,{idProduct:279341,trend:102.21,'trend-holo':42.42,avg7:82.48,avg30:79.02,low:10}],
  [922655,{idProduct:922655,trend:6.72,avg7:7.1,avg30:7.99,low:3.4}]]);
 return {snapshot,direct:{updated,catalogue,guide}};
}
test('independent exact prices preserve the top half and never copy unstamped to stamped',()=>{
 const {snapshot,direct}=fixture();
 applySunMoonReviewPrices(snapshot,null,direct,null,now);
 const c=snapshot.cards;
 assert.deepEqual(c['hgss3-87'].quote,{productId:279340,amount:106.69});
 assert.equal(c['hgss3-88'].quote.amount,102.21);
 assert.equal(c['hgss3-88'].quote.productId,279341);
 assert.equal(c['hgss3-88'].printingQuotes[0].quote.amount,102.21);
 assert.equal(c['hgss3-88'].identityStatus,'reviewed_kyogre_exact');
 assert.equal(c['mep-117'].quote.amount,6.72);
 assert.equal(c['mep-117'].printingQuotes[0].quote,null);
});
test('rejects another expansion and uses corroborated weekly data for an implausible trend',()=>{
 const {snapshot,direct}=fixture();
 direct.catalogue.get(922655).idExpansion=6933;
 direct.guide.get(279341).trend=.02;
 applySunMoonReviewPrices(snapshot,null,direct,null,now);
 assert.equal(snapshot.cards['mep-117'].quote,null);
 assert.equal(snapshot.cards['hgss3-88'].quote.source,'Cardmarket 7-day avg');
 assert.equal(snapshot.cards['hgss3-88'].quote.amount,82.48);
});
test('Delta Reign blister promos use their own MEP catalogue entries, not their Perfect Order equivalents',()=>{
 const {snapshot,direct}=fixture();
 const reviewed=[
  ['115','Spritzee',923521,'Spritzee [Sweet Scent | Ram]',732591,1.64],
  ['116','Seel',923539,'Seel [Rain Splash | Wave Splash]',731807,.14]
 ];
 const feed={updated,products:[],prices:[]};
 for(const [n,name,id,title,tcg,amount] of reviewed){
  snapshot.cards['mep-'+n]={setId:'mep',name,number:n,quote:null};
  direct.catalogue.set(id,{idProduct:id,idExpansion:6232,name:title});
  direct.guide.set(id,{idProduct:id,trend:amount,avg7:amount,avg30:amount});
  feed.products.push({productId:tcg,name:name+' - '+n+' (Cosmos Holo)',groupId:24451,categoryId:3,extendedData:[{name:'Number',value:n}]});
  feed.prices.push({productId:tcg,subTypeName:'Holofoil',marketPrice:1});
 }
 applySunMoonReviewPrices(snapshot,null,direct,{mep:feed},now);
 for(const [n,,, , ,amount] of reviewed)assert.equal(snapshot.cards['mep-'+n].quote.amount,amount);
 direct.catalogue.delete(923521);
 feed.products[0].extendedData[0].value='035';
 snapshot.cards['mep-115'].quote=null;
 applySunMoonReviewPrices(snapshot,null,direct,{mep:feed},now);
 assert.equal(snapshot.cards['mep-115'].quote,null);
 direct.catalogue.delete(923539);
 applySunMoonReviewPrices(snapshot,null,direct,{mep:feed},now);
 assert.equal(snapshot.cards['mep-116'].quote.productId,731807);
});
