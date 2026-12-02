import { NextRequest, NextResponse } from 'next/server';
import { toGCJ02 } from '@/lib/restaurants';

export const dynamic = 'force-dynamic';
type NearbyPlace = { name?: string; distance?: string };
type AMapAddress = {
  formatted_address?: string;
  addressComponent?: { building?: { name?: string | [] }; streetNumber?: { street?: string; number?: string }; township?: string };
  aois?: NearbyPlace[];
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const lng = Number(params.get('lng')), lat = Number(params.get('lat'));
  const accuracy = params.has('accuracy') ? Number(params.get('accuracy')) : 1000;
  if (!params.get('lng')?.trim() || !params.get('lat')?.trim() || !Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -90 || lat > 90 || !Number.isFinite(accuracy) || accuracy < 0) {
    return NextResponse.json({ error: '位置无效' }, { status: 400 });
  }
  try {
    const key = process.env.AMAP_API_KEY?.trim();
    if (key) {
      const origin = toGCJ02({ lng, lat });
      const query = new URLSearchParams({ key, location: `${origin.lng},${origin.lat}`, radius: '100', extensions: 'all', output: 'JSON' });
      const response = await fetch(`https://restapi.amap.com/v3/geocode/regeo?${query}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('upstream');
      const data = await response.json() as { status?: string; regeocode?: AMapAddress };
      if (data.status !== '1' || !data.regeocode) throw new Error('upstream');
      const address = data.regeocode;
      const building = address.addressComponent?.building?.name;
      const area = address.aois?.filter(place => place.name && Number.isFinite(Number(place.distance)) && Number(place.distance) <= 50)
        .sort((a, b) => Number(a.distance) - Number(b.distance))[0];
      const street = address.addressComponent?.streetNumber;
      // Only show a building-level name when the device supplies a precise fix.
      const name = accuracy <= 100 && typeof building === 'string' && building ? building
        : accuracy <= 100 && area ? area.name
        : accuracy <= 100 && street?.street ? `${street.street}${street.number || ''}`
        : address.addressComponent?.township || address.formatted_address;
      return NextResponse.json({ name: typeof name === 'string' ? name : '' });
    }

    // A keyless reverse lookup uses the browser's original WGS84 coordinates.
    const query = new URLSearchParams({ lat: String(lat), lon: String(lng), format: 'jsonv2', zoom: accuracy <= 100 ? '18' : '14', addressdetails: '1', 'accept-language': 'zh-CN' });
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`, {
      cache: 'no-store', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'ChiSha/1.0 (local lunch picker)' },
    });
    if (!response.ok) throw new Error('upstream');
    const data = await response.json() as { name?: string; address?: Record<string, string>; error?: string };
    if (data.error) return NextResponse.json({ name: '' });
    const address = data.address || {};
    const localName = address.building || address.office || address.amenity || address.shop || address.tourism;
    const street = address.road ? `${address.road}${address.house_number || ''}` : '';
    const district = address.neighbourhood || address.suburb || address.city_district || address.town || address.city;
    const name = accuracy <= 100 ? localName || data.name || street || district : district;
    return NextResponse.json({ name: name || '' });
  } catch {
    // Coordinates remain useful for restaurant search if reverse lookup fails.
    return NextResponse.json({ name: '' });
  }
}
