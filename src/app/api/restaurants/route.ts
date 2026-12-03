import { NextRequest, NextResponse } from 'next/server';
import { distanceRadii, distanceMeters, restaurantSearchPlan, parseActualCost, parseOpeningHours, toGCJ02, mealSearchTypes, isMealType, type Restaurant } from '@/lib/restaurants';
import { mockRestaurants } from '@/lib/mock-restaurants';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
type Poi = { id?: string; name?: string; address?: string | []; type?: string; typecode?: string; distance?: string; location?: string; biz_ext?: { cost?: unknown; opentime2?: unknown; open_time?: unknown } };
// Share pacing across requests in this server process to respect AMap QPS limits.
let searchQueue: Promise<void> = Promise.resolve();
let nextSearchAt = 0;
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lng = Number(params.get('lng')), lat = Number(params.get('lat')), radius = Number(params.get('radius'));
  if (!params.get('lng')?.trim() || !params.get('lat')?.trim() || !Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -90 || lat > 90 || !distanceRadii.includes(radius)) {
    return NextResponse.json({ error: '位置或距离有点不对，请重新定位后再试。' }, { status: 400 });
  }
  const origin = toGCJ02({ lng, lat });
  const key = process.env.AMAP_API_KEY?.trim();
  if (!key) return NextResponse.json({ mode: 'mock', restaurants: mockRestaurants(origin).filter(r => r.distance <= radius) });
  try {
    const restaurants: Restaurant[] = [];
    const plan = restaurantSearchPlan(origin, radius);
    const pois: Poi[] = [];
    const deadline = Date.now() + 30000;
    async function search(area: typeof plan[number]) {
      const query = new URLSearchParams({ key: key!, location: `${area.origin.lng},${area.origin.lat}`, radius: String(area.radius), types: mealSearchTypes, sortrule: 'distance', offset: '25', page: String(area.page), extensions: 'all', output: 'JSON' });
      const remaining = deadline - Date.now();
      if (remaining <= 0) throw new Error('timeout');
      const response = await fetch(`https://restapi.amap.com/v3/place/around?${query}`, { cache: 'no-store', signal: AbortSignal.timeout(Math.min(8000, remaining)) });
      if (!response.ok) throw new Error('upstream');
      const data = await response.json() as { status: string; pois?: Poi[] };
      if (data.status !== '1' || !Array.isArray(data.pois)) throw new Error('upstream');
      return data.pois;
    }
    // At most eight calls, paced at no more than two starts per second.
    for (const area of plan) {
      const job = searchQueue.then(async () => {
        if (Date.now() >= deadline) throw new Error('timeout');
        const delay = Math.max(0, nextSearchAt - Date.now());
        if (delay) await new Promise(resolve => setTimeout(resolve, delay));
        nextSearchAt = Date.now() + 600;
        return search(area);
      });
      searchQueue = job.then(() => undefined, () => undefined);
      pois.push(...await job);
    }
    for (const poi of pois) {
        const parts = poi.location?.split(',');
        const location = parts?.map(Number);
        if (!poi.id || !poi.name || !isMealType(poi.typecode) || !parts?.every(part => part.trim()) || !location || location.length !== 2 || !location.every(Number.isFinite) || location[0] < -180 || location[0] > 180 || location[1] < -90 || location[1] > 90) continue;
        // Both the browser origin and POI now use GCJ02 coordinates.
        const destination = { lng: location[0], lat: location[1] };
        const distance = distanceMeters(origin, destination);
        if (distance > radius) continue;
        if (restaurants.some(r => r.id === poi.id)) continue;
        restaurants.push({ id: poi.id, name: poi.name, typecode: poi.typecode, address: typeof poi.address === 'string' && poi.address ? poi.address : '地址请查看地图', category: poi.type?.split(';').at(-1) || '餐饮服务', distance: Math.round(distance), location: destination, cost: parseActualCost(poi.biz_ext?.cost), openingHours: parseOpeningHours(poi.biz_ext?.opentime2, poi.biz_ext?.open_time) });
    }
    return NextResponse.json({ mode: 'live', restaurants });
  } catch {
    return NextResponse.json({ error: '餐厅雷达暂时掉线了，稍后再试一次吧。' }, { status: 502 });
  }
}
