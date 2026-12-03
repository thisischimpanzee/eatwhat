'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { toGCJ02, type Coordinates, type Restaurant } from '@/lib/restaurants';
import { panMapCenter } from '@/lib/map-view';

export default function AmapPanel({ restaurant, origin }: { restaurant: Restaurant; origin: Coordinates | null }) {
  const [center, setCenter] = useState(restaurant.location);
  const [zoom, setZoom] = useState(18);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState('');
  const [failed, setFailed] = useState('');
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; id: number; width: number } | null>(null);
  const params = new URLSearchParams({ lng: String(center.lng), lat: String(center.lat), destinationLng: String(restaurant.location.lng), destinationLat: String(restaurant.location.lat), zoom: String(zoom), attempt: String(attempt) });
  if (origin) { params.set('originLng', String(origin.lng)); params.set('originLat', String(origin.lat)); }
  const src = `/api/map?${params}`;
  const loading = loaded !== src && failed !== src;

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || loading || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.stopPropagation();
    drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId, width: event.currentTarget.clientWidth };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (start?.id === event.pointerId) setOffset({ x: event.clientX - start.x, y: event.clientY - start.y });
  }
  function finish(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    drag.current = null; setOffset({ x: 0, y: 0 });
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.hypot(dx, dy) > 8) setCenter(panMapCenter(center, zoom, dx, dy, start.width));
  }

  return <>
    <div className="embedded-map" aria-busy={loading}>
      <div className="amap-canvas" onPointerDown={begin} onPointerMove={move} onPointerUp={finish} onPointerCancel={() => { drag.current = null; setOffset({ x: 0, y: 0 }); }}>
        {/* The same-origin endpoint keeps the Web service key on the server. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="amap-image" src={src} alt={`高德地图，红色 A 标记为${restaurant.name}，蓝色 B 为当前位置`} draggable={false}
          style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }} onLoad={() => setLoaded(src)} onError={() => setFailed(src)} />
      </div>
      {loading && <p className="map-loading" role="status">正在加载高德地图…</p>}
      {failed === src && <div className="map-error" role="alert"><p>地图暂时无法加载</p><button onClick={() => setAttempt(n => n + 1)}>重试</button></div>}
      <div className="map-swipe-edge" aria-hidden="true"><span>›</span></div>
      <div className="map-zoom"><button aria-label="放大地图" disabled={loading || zoom === 18} onClick={() => setZoom(n => n + 1)}>+</button><button aria-label="缩小地图" disabled={loading || zoom === 3} onClick={() => setZoom(n => n - 1)}>−</button></div>
    </div>
    <div className="map-locations"><span><i className="destination-dot" />餐厅 <i className="origin-dot" />当前位置</span><button disabled={loading} onClick={() => { setCenter(restaurant.location); setZoom(18); }}>回到餐厅</button>{origin && <button disabled={loading} onClick={() => setCenter(toGCJ02(origin))}>看我的位置</button>}</div>
  </>;
}
