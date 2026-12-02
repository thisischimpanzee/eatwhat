import { test } from 'node:test';
import assert from 'node:assert/strict';
import { panMapCenter } from '../src/lib/map-view.ts';

test('map dragging moves the geographic center in the correct direction', () => {
  const center = { lng:121.46,lat:31.23 };
  const unchanged = panMapCenter(center,15,0,0,320);
  assert.ok(Math.abs(unchanged.lng-center.lng)<1e-9 && Math.abs(unchanged.lat-center.lat)<1e-9);
  assert.ok(panMapCenter(center,15,80,0,320).lng<center.lng);
  assert.ok(panMapCenter(center,15,0,80,320).lat>center.lat);
  const first=panMapCenter(center,15,80,-40,320);
  const reversed=panMapCenter(first,15,-80,40,320);
  assert.ok(Math.abs(reversed.lng-center.lng)<1e-9 && Math.abs(reversed.lat-center.lat)<1e-9);
  const zoomed=panMapCenter(center,16,80,0,320);
  assert.ok(Math.abs(zoomed.lng-center.lng)<Math.abs(first.lng-center.lng));
});
test('map panning wraps longitude and bounds latitude', () => {
  const shifted=panMapCenter({lng:179.99,lat:84},3,-10000,10000,320);
  assert.ok(shifted.lng>=-180 && shifted.lng<=180);
  assert.ok(shifted.lat>=-85.052 && shifted.lat<=85.052);
});
