import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openingStatus, parseOpeningHours, filterCandidates, type Restaurant } from '../src/lib/restaurants.ts';

const at = (local: string) => new Date(`${local}+08:00`);
test('daily hours use China time and exclude exact closing time', () => {
  const hours = '09:00-21:00';
  assert.equal(openingStatus(hours, at('2026-12-02T08:59:59')), 'closed');
  assert.equal(openingStatus(hours, at('2026-12-02T09:00:00')), 'open');
  assert.equal(openingStatus(hours, at('2026-12-02T21:00:00')), 'closed');
  assert.equal(openingStatus(hours, new Date('2026-12-02T01:00:00Z')), 'open');
  assert.equal(openingStatus('24小时营业', at('2026-12-02T23:59:59')), 'open');
  assert.equal(openingStatus('周一至周日 00:00-24:00', at('2026-12-02T00:00:00')), 'open');
});
test('weekly schedules, split meal periods, and rest days are respected', () => {
  const hours = '周一至周五 11:00-14:00,17:00-21:00；周六 12:00-22:00；周日 全天关闭';
  assert.equal(openingStatus(hours, at('2026-12-02T12:00:00')), 'open');
  assert.equal(openingStatus(hours, at('2026-12-02T15:00:00')), 'closed');
  assert.equal(openingStatus(hours, at('2026-12-02T17:00:00')), 'open');
  assert.equal(openingStatus(hours, at('2026-12-05T11:30:00')), 'closed');
  assert.equal(openingStatus(hours, at('2026-12-05T12:30:00')), 'open');
  assert.equal(openingStatus(hours, at('2026-12-06T12:30:00')), 'closed');
});
test('overnight periods belong to their starting weekday', () => {
  const hours = '周一至周四,周日 18:00-03:00；周五至周六 18:00-05:00';
  assert.equal(openingStatus(hours, at('2026-12-05T04:00:00')), 'open');
  assert.equal(openingStatus(hours, at('2026-12-05T05:00:00')), 'closed');
  assert.equal(openingStatus(hours, at('2026-12-07T04:00:00')), 'closed');
  assert.equal(openingStatus('周五 22:00-02:00', at('2026-12-05T01:00:00')), 'open');
  assert.equal(openingStatus('周五 22:00-02:00；周六 全天关闭', at('2026-12-05T01:00:00')), 'closed');
});
test('dated and recurring holiday exceptions override ordinary hours', () => {
  const hours = '周一至周日 10:00-18:00 2026-12-02至2026-12-02 周一至周日 全天关闭；2026-12-03至2026-12-03 周一至周日 12:00-16:00';
  assert.equal(openingStatus(hours, at('2026-12-01T11:00:00')), 'open');
  assert.equal(openingStatus(hours, at('2026-12-02T11:00:00')), 'closed');
  assert.equal(openingStatus(hours, at('2026-12-03T11:00:00')), 'closed');
  assert.equal(openingStatus(hours, at('2026-12-03T13:00:00')), 'open');
  assert.equal(openingStatus('周一至周日 00:00-24:00 12-24至01-02 全天关闭', at('2027-01-01T12:00:00')), 'closed');
});
test('unknown, malformed, and ambiguous hours are never assumed open', () => {
  assert.equal(parseOpeningHours([], ''), null);
  assert.equal(parseOpeningHours('周日 全天关闭', '09:00-21:00'), '周日 全天关闭');
  assert.equal(parseOpeningHours(null, ' 09:00-21:00 '), '09:00-21:00');
  for (const hours of [null, '', '营业时间请咨询', '09:00-25:00', '09:60-21:00', '00:00-00:00', '周一至周日 09:00-21:00 节假日另行安排', '周一至周日 09:00-21:00；周三 10:00-22:00', '2026-02-30至2026-03-01 09:00-21:00']) {
    assert.equal(openingStatus(hours, at('2026-12-02T12:00:00')), 'unknown', String(hours));
  }
});
test('all picks require radius, actual budget, and current opening hours together', () => {
  const base: Restaurant = { id:'open', name:'test', address:'test', category:'test', distance:500, location:{lng:121,lat:31}, cost:40, openingHours:'11:00-14:00' };
  const list = [base, {...base,id:'closed',openingHours:'17:00-21:00'}, {...base,id:'unknown',openingHours:null}, {...base,id:'far',distance:2000}, {...base,id:'expensive',cost:80}];
  assert.deepEqual(filterCandidates(list,1000,'30-50',at('2026-12-02T12:00:00')).map(r=>r.id), ['open']);
  assert.deepEqual(filterCandidates(list,1000,'30-50',at('2026-12-02T14:00:00')), []);
  assert.deepEqual(filterCandidates(list,1000,'30-50',at('2026-12-02T18:00:00')).map(r=>r.id), ['closed']);
});
