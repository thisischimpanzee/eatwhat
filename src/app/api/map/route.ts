import { NextRequest, NextResponse } from 'next/server';
import { toGCJ02 } from '@/lib/restaurants';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  function coordinates(lngName: string, latName: string) {
    const lng = Number(params.get(lngName)), lat = Number(params.get(latName));
    if (!params.get(lngName)?.trim() || !params.get(latName)?.trim() || !Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -85 || lat > 85) return null;
    return { lng, lat };
  }
  const center = coordinates('lng', 'lat'), destination = coordinates('destinationLng', 'destinationLat');
  const origin = coordinates('originLng', 'originLat');
  const zoom = Number(params.get('zoom'));
  if (!center || !destination || !Number.isInteger(zoom) || zoom < 3 || zoom > 18 || ((params.has('originLng') || params.has('originLat')) && !origin)) {
    return NextResponse.json({ error: '地图位置有误，请重新打开地图。' }, { status: 400 });
  }
  const key = process.env.AMAP_API_KEY?.trim();
  if (!key) return NextResponse.json({ error: '尚未配置高德地图服务。' }, { status: 503 });
  const markers = [`mid,0xE84336,A:${destination.lng},${destination.lat}`];
  if (origin) { const point = toGCJ02(origin); markers.push(`mid,0x2275D5,B:${point.lng},${point.lat}`); }
  const query = new URLSearchParams({ key, location: `${center.lng},${center.lat}`, zoom: String(zoom), size: '640*640', scale: '2', markers: markers.join('|') });
  try {
    const response = await fetch(`https://restapi.amap.com/v3/staticmap?${query}`, { signal: AbortSignal.timeout(10000), cache: 'force-cache', next: { revalidate: 300 } });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error('upstream');
    return new NextResponse(await response.arrayBuffer(), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return NextResponse.json({ error: '高德地图暂时无法加载，请重试。' }, { status: 502 });
  }
}
