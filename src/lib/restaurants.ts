export const budgets = ['0-30', '30-50', '50-100', '100+'] as const;
export const distanceRadii = [500, ...Array.from({ length: 10 }, (_, i) => (i + 1) * 1000)];
// AMap: Chinese restaurants, foreign restaurants, and fast food, including their subtypes.
export const mealSearchTypes = '050100|050200|050300';
export function isMealType(typecode: unknown): typecode is string {
  return typeof typecode === 'string' && /^050[123]\d{2}$/.test(typecode);
}
export type Budget = typeof budgets[number];
export type Coordinates = { lng: number; lat: number };
export type Restaurant = {
  id: string; name: string; address: string; category: string; distance: number;
  location: Coordinates; cost: number | null; openingHours: string | null; typecode?: string;
};

export function parseOpeningHours(weekly: unknown, daily: unknown): string | null {
  for (const value of [weekly, daily]) if (typeof value === 'string' && value.trim()) return value.trim();
  return null;
}

type HoursRule = { days: number[]; periods: [number, number][]; dates: { start: string; end: string; annual: boolean } | null };
const dateRangePattern = /((?:\d{4}-)?\d{2}-\d{2})至((?:\d{4}-)?\d{2}-\d{2})/g;

function parseHoursRules(hours: string): HoursRule[] | null {
  const normalized = hours.replace(/星期/g, '周').replace(/周天/g, '周日').replace(/[：]/g, ':').replace(/[－–—~～]/g, '-').replace(/，/g, ',');
  const segments = normalized.replace(dateRangePattern, ';$1至$2 ').split(/[;；]/).map(s => s.trim()).filter(Boolean);
  const rules: HoursRule[] = [];
  let dates: HoursRule['dates'] = null;
  for (let segment of segments) {
    const range = segment.match(/^((?:\d{4}-)?\d{2}-\d{2})至((?:\d{4}-)?\d{2}-\d{2})\s*/);
    if (range) {
      const annual = range[1].length === 5;
      if ((range[2].length === 5) !== annual) return null;
      for (const date of [range[1], range[2]]) {
        const full = annual ? `2000-${date}` : date;
        const parsed = new Date(`${full}T00:00:00Z`);
        if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== full) return null;
      }
      if (!annual && range[1] > range[2]) return null;
      dates = { start: range[1], end: range[2], annual };
      segment = segment.slice(range[0].length);
    }
    let days = [0, 1, 2, 3, 4, 5, 6];
    if (segment.startsWith('周')) {
      const split = segment.search(/\s/);
      if (split < 0) return null;
      const dayText = segment.slice(0, split);
      days = [];
      for (const part of dayText.split(',')) {
        const match = part.match(/^周([一二三四五六日])(?:[至-]周([一二三四五六日]))?$/);
        if (!match) return null;
        const first = '日一二三四五六'.indexOf(match[1]);
        const last = match[2] ? '日一二三四五六'.indexOf(match[2]) : first;
        for (let day = first; ; day = (day + 1) % 7) { days.push(day); if (day === last) break; }
      }
      segment = segment.slice(split).trim();
    } else if (segment.startsWith('每天')) segment = segment.slice(2).trim();
    let periods: [number, number][] = [];
    if (/^(24小时(?:营业)?|全天营业)$/.test(segment)) periods = [[0, 1440]];
    else if (!/^(全天关闭|休息|不营业|暂停营业)$/.test(segment)) {
      // Only fully understood schedules are eligible; annotations are never guessed.
      const pattern = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g;
      if (segment.replace(pattern, '').replace(/[\s,、]/g, '')) return null;
      for (const match of segment.matchAll(pattern)) {
        const [sh, sm, eh, em] = match.slice(1).map(Number);
        if (sh > 23 || eh > 24 || sm > 59 || em > 59 || (eh === 24 && em !== 0)) return null;
        const start = sh * 60 + sm, end = eh * 60 + em;
        if (start === end) return null;
        periods.push([start, end]);
      }
      if (!periods.length) return null;
    }
    rules.push({ days, periods, dates });
  }
  return rules.length ? rules : null;
}

export function openingStatus(hours: string | null, now = new Date()): 'open' | 'closed' | 'unknown' {
  if (!hours || !Number.isFinite(now.getTime())) return 'unknown';
  const rules = parseHoursRules(hours);
  if (!rules) return 'unknown';
  // Restaurant schedules are evaluated in China time, independent of device timezone.
  const local = new Date(now.getTime() + 8 * 3600000);
  const previous = new Date(local.getTime() - 86400000);
  function rulesFor(day: Date) {
    const date = day.toISOString().slice(0, 10);
    const exceptions = rules!.filter(rule => {
      if (!rule.dates) return false;
      const { start, end, annual } = rule.dates;
      const key = annual ? date.slice(5) : date;
      return start <= end ? key >= start && key <= end : key >= start || key <= end;
    });
    return (exceptions.length ? exceptions : rules!.filter(rule => !rule.dates)).filter(rule => rule.days.includes(day.getUTCDay()));
  }
  const today = rulesFor(local), yesterday = rulesFor(previous);
  if (today.length > 1 || yesterday.length > 1) return 'unknown';
  // An explicit all-day closure also overrides an overnight period from yesterday.
  if (today.length && !today[0].periods.length) return 'closed';
  const minute = local.getUTCHours() * 60 + local.getUTCMinutes();
  const inToday = today.some(rule => rule.periods.some(([start, end]) => minute >= start && (end > start ? minute < end : true)));
  const overnight = yesterday.some(rule => rule.periods.some(([start, end]) => end < start && minute < end));
  return inToday || overnight ? 'open' : 'closed';
}

export function parseActualCost(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !/^\d+(?:\.\d+)?$/.test(value.trim())) return null;
  const cost = Number(value);
  // Empty and zero values from AMap indicate unavailable per-person spending.
  return Number.isFinite(cost) && cost > 0 ? cost : null;
}
export function matchesBudget(cost: number | null, budget: Budget): boolean {
  if (cost === null || !Number.isFinite(cost) || cost <= 0) return false;
  switch (budget) {
    case '0-30': return cost <= 30;
    case '30-50': return cost > 30 && cost <= 50;
    case '50-100': return cost > 50 && cost <= 100;
    case '100+': return cost > 100;
  }
}
export function filterCandidates(restaurants: Restaurant[], radius: number, budget: Budget, now = new Date()) {
  return restaurants.filter(r => r.distance <= radius && matchesBudget(r.cost, budget) && openingStatus(r.openingHours, now) === 'open');
}
export function distanceMeters(from: Coordinates, to: Coordinates): number {
  const radians = Math.PI / 180;
  const latDelta = (to.lat - from.lat) * radians;
  const lngDelta = (to.lng - from.lng) * radians;
  const a = Math.sin(latDelta / 2) ** 2 + Math.cos(from.lat * radians) * Math.cos(to.lat * radians) * Math.sin(lngDelta / 2) ** 2;
  return 6371008.8 * 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, a))));
}
export function randomPick(restaurants: Restaurant[], random = Math.random): Restaurant | null {
  if (!restaurants.length) return null;
  return restaurants[Math.min(restaurants.length - 1, Math.max(0, Math.floor(random() * restaurants.length)))];
}

export function restaurantSearchPlan(origin: Coordinates, radius: number) {
  if (radius <= 500) return Array.from({ length: 4 }, (_, i) => ({ origin, radius, page: i + 1 }));
  // Sample the center and six parts of the selected area instead of truncating
  // the entire candidate pool to the nearest 100 restaurants at the center.
  const radians = Math.PI / 180;
  const lat = origin.lat * radians, lng = origin.lng * radians;
  const arc = radius * .75 / 6371008.8;
  const outer = Array.from({ length: 6 }, (_, i) => {
    const bearing = i * Math.PI / 3;
    const targetLat = Math.asin(Math.sin(lat) * Math.cos(arc) + Math.cos(lat) * Math.sin(arc) * Math.cos(bearing));
    const targetLng = lng + Math.atan2(Math.sin(bearing) * Math.sin(arc) * Math.cos(lat), Math.cos(arc) - Math.sin(lat) * Math.sin(targetLat));
    return { origin: { lat: targetLat / radians, lng: ((targetLng / radians + 540) % 360) - 180 }, radius: Math.ceil(radius * .6), page: 1 };
  });
  return [{ origin, radius, page: 1 }, { origin, radius, page: 2 }, ...outer];
}
export function mapUrl(restaurant: Restaurant) {
  const params = new URLSearchParams({ position: `${restaurant.location.lng},${restaurant.location.lat}`, name: restaurant.name, src: '吃啥', coordinate: 'gaode', callnative: '1' });
  return `https://uri.amap.com/marker?${params}`;
}

// Browser geolocation is WGS84; AMap uses GCJ02 within mainland China.
export function toGCJ02({ lng, lat }: Coordinates): Coordinates {
  if (lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271) return { lng, lat };
  const x = lng - 105, y = lat - 35, pi = Math.PI;
  let dLat = -100 + 2*x + 3*y + .2*y*y + .1*x*y + .2*Math.sqrt(Math.abs(x));
  let dLng = 300 + x + 2*y + .1*x*x + .1*x*y + .1*Math.sqrt(Math.abs(x));
  const common = (20*Math.sin(6*x*pi) + 20*Math.sin(2*x*pi))*2/3;
  dLat += common + (20*Math.sin(y*pi) + 40*Math.sin(y/3*pi))*2/3 + (160*Math.sin(y/12*pi) + 320*Math.sin(y*pi/30))*2/3;
  dLng += common + (20*Math.sin(x*pi) + 40*Math.sin(x/3*pi))*2/3 + (150*Math.sin(x/12*pi) + 300*Math.sin(x/30*pi))*2/3;
  const rad = lat / 180 * pi, magic = 1 - .006693421622965943 * Math.sin(rad)**2;
  dLat = dLat*180 / ((6378245*(1-.006693421622965943))/(magic*Math.sqrt(magic))*pi);
  dLng = dLng*180 / (6378245/Math.sqrt(magic)*Math.cos(rad)*pi);
  return { lat: lat+dLat, lng: lng+dLng };
}
