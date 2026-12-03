import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budgets, distanceRadii, distanceMeters, restaurantSearchPlan, parseActualCost, matchesBudget, filterCandidates, mapUrl, toGCJ02, randomPick, isMealType } from '../src/lib/restaurants.ts';
import { mockRestaurants } from '../src/lib/mock-restaurants.ts';

const restaurants = mockRestaurants({ lng:121.47,lat:31.23 });
test('meal categories retain cuisine subtypes, fast food, and tea restaurants', () => {
  for (const code of ['050100', '050102', '050117', '050200', '050202', '050211', '050300', '050301', '050305', '050311']) {
    assert.equal(isMealType(code), true, code);
  }
});
test('drinks, bakeries, desserts, ambiguous categories and malformed codes cannot become meal candidates', () => {
  for (const code of ['050000', '050400', '050500', '050501', '050502', '050503', '050504', '050600', '050700', '050800', '050900', '080304', '', '0501', '0501000', ' 050100', '050100|050500', undefined, null, [], 50100]) {
    assert.equal(isMealType(code), false, String(code));
  }
});
test('fixtures provide unique priced candidates without repeats',()=>{
  assert.equal(restaurants.length,32);
  assert.equal(new Set(restaurants.map(r=>r.id)).size,32);
  for(const budget of budgets){
    const candidates=filterCandidates(restaurants,500,budget);
    assert.equal(candidates.length,3);
    const picked=new Set<string>();
    for(let i=0;i<3;i++){
      const winner=randomPick(candidates.filter(r=>!picked.has(r.id)),()=>.5);
      assert.ok(winner); assert.equal(picked.has(winner.id),false); picked.add(winner.id);
    }
    assert.equal(randomPick(candidates.filter(r=>!picked.has(r.id))),null);
  }
});
test('budget and radius filters actually restrict candidates',()=>{
  assert.equal(filterCandidates(restaurants,1000,'50-100').length,6);
  assert.equal(filterCandidates(restaurants,2000,'100+').length,8);
  assert.equal(filterCandidates(restaurants,100,'0-30').length,0);
});
test('coordinate distance and larger radii enforce destination boundaries',()=>{
  assert.equal(distanceMeters({lng:0,lat:0},{lng:0,lat:0}),0);
  const measured=distanceMeters({lng:0,lat:0},{lng:.01,lat:0});
  assert.ok(Math.abs(measured-1111.95)<1);
  assert.equal(distanceRadii.includes(4000),true);
  assert.equal(distanceRadii.includes(6000),true);
  assert.equal(distanceRadii.includes(10000),true);
  const candidates=[4000,6000,6001,10000].map(distance=>({...restaurants[0],id:String(distance),distance}));
  assert.deepEqual(filterCandidates(candidates,6000,'0-30').map(r=>r.distance),[4000,6000]);
});
test('all eligible restaurants have equal selection probability regardless of distance',()=>{
  const candidates=filterCandidates(restaurants,1000,'0-30');
  assert.equal(randomPick(candidates,()=>0)?.id,candidates[0].id);
  assert.equal(randomPick(candidates,()=>.999999)?.id,candidates.at(-1)?.id);
  const hits=new Map<string,number>();
  const samples=candidates.length*1000;
  for(let i=0;i<samples;i++){
    const winner=randomPick(candidates,()=>(i+.5)/samples)!;
    hits.set(winner.id,(hits.get(winner.id)||0)+1);
  }
  assert.equal(hits.size,candidates.length);
  assert.ok([...hits.values()].every(count=>count===1000));
});
test('larger radii sample distant areas instead of only the nearest downtown restaurants',()=>{
  const origin={lng:121.46,lat:31.23};
  const small=restaurantSearchPlan(origin,500);
  assert.equal(small.length,4);
  assert.ok(small.every(area=>area.origin===origin && area.radius===500));
  for(const radius of distanceRadii.filter(r=>r>500)){
    const plan=restaurantSearchPlan(origin,radius);
    assert.equal(plan.length,8);
    const outer=plan.slice(2);
    assert.equal(outer.length,6);
    for(const area of outer){
      assert.ok(Math.abs(distanceMeters(origin,area.origin)-radius*.75)<.001);
      assert.ok(area.radius<=radius);
    }
  }
  const distant=restaurantSearchPlan(origin,3000).slice(2).map((area,i)=>({...restaurants[0],id:String(i),location:area.origin,distance:Math.round(distanceMeters(origin,area.origin))}));
  assert.equal(filterCandidates(distant,3000,'0-30').length,6);
  assert.equal(filterCandidates(distant,500,'0-30').length,0);
});
test('AMap costs reject missing or invalid values without guessing',()=>{
  assert.equal(parseActualCost('69.00'),69);
  assert.equal(parseActualCost(' 47.50 '),47.5);
  assert.equal(parseActualCost(132),132);
  for(const value of [undefined,null,[],{},'', ' ', '0', 0, -1, 'unknown', '30-50', Infinity, NaN]) assert.equal(parseActualCost(value),null);
});
test('budget boundaries have no overlap and unknown prices are excluded',()=>{
  for(const [cost, expected] of [[12,'0-30'],[30,'0-30'],[30.01,'30-50'],[50,'30-50'],[50.01,'50-100'],[100,'50-100'],[100.01,'100+']] as const){
    assert.deepEqual(budgets.filter(b=>matchesBudget(cost,b)),[expected]);
  }
  const unknown={...restaurants[0],id:'unknown',cost:null};
  const costlyNoodles={...restaurants[0],id:'expensive-noodles',cost:132};
  assert.deepEqual(filterCandidates([unknown,costlyNoodles],1000,'0-30'),[]);
  assert.deepEqual(filterCandidates([unknown,costlyNoodles],1000,'100+').map(r=>r.id),['expensive-noodles']);
});
test('coordinate conversion and map use the actual POI',()=>{
  assert.deepEqual(toGCJ02({lng:0,lat:51}),{lng:0,lat:51});
  const converted=toGCJ02({lng:121.47,lat:31.23});
  assert.ok(converted.lng>121.47 && converted.lng<121.48);
  const url=new URL(mapUrl(restaurants[0]));
  assert.equal(url.hostname,'uri.amap.com');
  assert.equal(url.searchParams.get('position'),`${restaurants[0].location.lng},${restaurants[0].location.lat}`);
});
