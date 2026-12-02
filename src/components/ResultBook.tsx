'use client';

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { Coordinates, Restaurant } from '@/lib/restaurants';
import AmapPanel from './AmapPanel';

export default function ResultBook({ restaurant, origin, mockMode, children, retry }: {
  restaurant: Restaurant; origin: Coordinates | null; mockMode: boolean; children: ReactNode; retry: ReactNode;
}) {
  const [mapVisible, setMapVisible] = useState(false);
  const [mapOpened, setMapOpened] = useState(false);
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  const front = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  function turn(showMap: boolean) {
    if (showMap) setMapOpened(true);
    setMapVisible(showMap);
  }
  useEffect(() => {
    const timer = setTimeout(() => {
      if (mapVisible) heading.current?.focus({ preventScroll: true });
      else front.current?.querySelector('h2')?.focus({ preventScroll: true });
    }, 700);
    return () => clearTimeout(timer);
  }, [mapVisible]);

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    if ((event.target as Element).closest('button, a, iframe')) return;
    gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function finish(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current;
    gesture.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    if (mapVisible && dx > 0) turn(false);
    if (!mapVisible && dx < 0) turn(true);
  }
  const gestures = { onPointerDown: begin, onPointerUp: finish, onPointerCancel: () => { gesture.current = null; } };

  return <div className={`result-book${mapVisible ? ' is-map' : ''}`}>
    <div className="result-book-leaf">
      <div ref={front} className="result-page result-page-front" inert={mapVisible} aria-hidden={mapVisible} {...gestures}>
        {children}
      </div>
      <div className="result-page result-page-map" inert={!mapVisible} aria-hidden={!mapVisible} {...gestures}>
        <p className="result-eyebrow">{mockMode ? '示例模式' : '高德地图'}</p>
        <h2 ref={heading} tabIndex={-1}>{restaurant.name}</h2>
        {mockMode ? <div className="embedded-map demo-map-note"><p>这是虚构餐厅示例<br />暂无真实餐厅地图</p></div> : mapOpened ? <AmapPanel restaurant={restaurant} origin={origin} /> : <div className="embedded-map" />}
        <p className="map-address">{restaurant.address}</p>
        <div className="map-page-footer"><span>{mockMode ? '向右滑，翻回结果' : '拖动或缩放地图 · 左边缘向右滑，翻回结果'}</span></div>
      </div>
    </div>
    <div className={`result-actions${mapVisible ? ' map-actions' : ''}`}>
      {mapVisible ? <button className="primary back-to-result" onClick={() => turn(false)}>返回结果</button> : <>
        <button className="primary eat-button" onClick={() => turn(true)}>去这里</button>
        {retry}
      </>}
    </div>
  </div>;
}
