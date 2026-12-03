'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import ReelSelector from './ReelSelector';
import ResultBook from './ResultBook';
import { LunchAudio } from '@/lib/lunch-audio';
import { budgets, distanceRadii, filterCandidates, matchesBudget, openingStatus, randomPick, type Budget, type Coordinates, type Restaurant } from '@/lib/restaurants';

type Phase = 'setup' | 'loading' | 'countdown' | 'spinning' | 'result';
const transitions: Record<Phase, Phase[]> = { setup: ['loading'], loading: ['setup', 'countdown'], countdown: ['spinning'], spinning: ['result'], result: ['countdown', 'setup'] };
type GeoState = 'idle' | 'loading' | 'success' | 'error';
const peopleOptions = Array.from({ length: 20 }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
const distanceOptions = distanceRadii.map(value => ({ value, label: value === 500 ? '500m' : `${value / 1000}km` }));
const budgetOptions = budgets.map(value => ({ value, label: value }));

export default function LunchGame() {
  const [phase, setPhase] = useState<Phase>('setup');
  const phaseRef = useRef<Phase>('setup');
  const busy = useRef(false);
  const [people, setPeople] = useState(2);
  const [budget, setBudget] = useState<Budget>('30-50');
  const [radius, setRadius] = useState(1000);
  const [geoState, setGeoState] = useState<GeoState>('idle');
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [placeName, setPlaceName] = useState('');
  const [geoMessage, setGeoMessage] = useState('找到你，才能找到午饭');
  const geoRequest = useRef(0);
  const [error, setError] = useState('');
  const [candidates, setCandidates] = useState<Restaurant[]>([]);
  const [selected, setSelected] = useState<Restaurant | null>(null);
  const [mockMode, setMockMode] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [countdown, setCountdown] = useState('READY!');
  const [reel, setReel] = useState<string[]>([]);
  const [sound, setSound] = useState(false);
  const soundEnabled = useRef(false);
  const soundRequest = useRef(0);
  const audio = useRef<LunchAudio | null>(null);
  const [soundMessage, setSoundMessage] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const abort = useRef<AbortController | null>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);

  const enableMusic = useCallback(async () => {
    const request = ++soundRequest.current;
    audio.current ??= new LunchAudio();
    const played = await audio.current.enable();
    if (!played && soundEnabled.current && request === soundRequest.current) {
      soundEnabled.current = false; setSound(false);
      setSoundMessage('音乐暂时无法播放，请再点一次音符。');
    }
  }, []);

  useEffect(() => {
    const geoRequests = geoRequest;
    const visibilityChanged = () => {
      if (document.hidden) { soundRequest.current++; audio.current?.mute(); }
      else if (soundEnabled.current) void enableMusic();
    };
    document.addEventListener('visibilitychange', visibilityChanged);
    return () => {
      document.removeEventListener('visibilitychange', visibilityChanged);
      timers.current.forEach(clearTimeout); abort.current?.abort(); audio.current?.close(); audio.current = null; soundEnabled.current = false; geoRequests.current++;
    };
  }, [enableMusic]);
  useEffect(() => { if (phase === 'result') resultHeading.current?.focus(); }, [phase]);
  useEffect(() => {
    const clock = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(clock);
  }, []);

  function transition(next: Phase) {
    if (!transitions[phaseRef.current].includes(next)) return false;
    phaseRef.current = next; setPhase(next); return true;
  }
  function tone(frequency: number, length = .07, delay = 0) {
    if (!soundEnabled.current) return;
    audio.current?.tone(frequency, length, delay);
  }
  function toggleSound() {
    soundEnabled.current = !soundEnabled.current;
    setSound(soundEnabled.current); setSoundMessage('');
    if (soundEnabled.current) void enableMusic();
    else { soundRequest.current++; audio.current?.mute(); }
  }
  function locate() {
    if (geoState === 'loading' || busy.current) return;
    const requestId = ++geoRequest.current;
    setGeoState('loading'); setGeoMessage('正在获取位置…'); setPosition(null); setPlaceName(''); setError('');
    if (!navigator.geolocation) { setGeoState('error'); setGeoMessage('浏览器不支持定位，请换个浏览器试试。'); return; }
    navigator.geolocation.getCurrentPosition(async result => {
      if (requestId !== geoRequest.current) return;
      const coordinates = { lng: result.coords.longitude, lat: result.coords.latitude };
      setPosition(coordinates);
      setGeoState('success'); setGeoMessage('正在识别地点…');
      try {
        const query = new URLSearchParams({ lng: String(coordinates.lng), lat: String(coordinates.lat), accuracy: String(result.coords.accuracy) });
        const response = await fetch(`/api/location?${query}`, { signal: AbortSignal.timeout(10000) });
        const data = await response.json() as { name?: string };
        if (requestId !== geoRequest.current) return;
        if (response.ok && data.name) { setPlaceName(data.name); setGeoMessage('点击可重新定位'); }
        else setGeoMessage('已定位，暂未识别地点名称');
      } catch {
        if (requestId === geoRequest.current) setGeoMessage('已定位，暂未识别地点名称');
      }
    }, failure => {
      if (requestId !== geoRequest.current) return;
      setGeoState('error');
      setGeoMessage(failure.code === 1 ? '定位没被允许，请在浏览器中开启位置权限。' : failure.code === 3 ? '定位等太久了，去信号好的地方再试试。' : '暂时找不到你，请检查设备的位置服务。');
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }
  function roll(list: Restaurant[], previous: string[]) {
    const checkedAt = new Date();
    setNow(checkedAt);
    const available = filterCandidates(list, radius, budget, checkedAt).filter(r => !previous.includes(r.id));
    const winner = randomPick(available);
    if (!winner) { busy.current = false; if (phaseRef.current === 'loading') transition('setup'); setError('暂无未选过且正在营业的餐厅，调整条件再试试。'); return; }
    if (!transition('countdown')) { busy.current = false; return; }
    setSelected(winner); setPickedIds([...previous, winner.id]); setError('');
    const names = Array.from({length: 33}, (_, i) => available[i % available.length].name);
    names.push(winner.name); setReel(names); setCountdown('READY!');
    timers.current.forEach(clearTimeout); timers.current = [];
    ['3', '2', '1', 'PICK!'].forEach((label, i) => {
      timers.current.push(setTimeout(() => { setCountdown(label); tone(330 + i*110); }, 140 * (i+1)));
    });
    tone(440);
    timers.current.push(setTimeout(() => {
      if (!transition('spinning')) return;
      [0, 90, 190, 320, 480, 680, 930, 1220, 1570, 1950].forEach((delay,i) => tone(300+i*35, .04, delay/1000));
    }, 700));
    timers.current.push(setTimeout(() => {
      if (transition('result')) { busy.current = false; [523,659,784,1047].forEach((f,i) => tone(f,.18,i*.09)); }
    }, 2800));
  }
  async function start() {
    if (busy.current || phaseRef.current !== 'setup') return;
    if (!position) { setError('先点一下「获取当前位置」，让午饭雷达找到你。'); return; }
    busy.current = true;
    if (!transition('loading')) { busy.current = false; return; }
    setError('');
    abort.current = new AbortController();
    try {
      const query = new URLSearchParams({ lng: String(position.lng), lat: String(position.lat), radius: String(radius) });
      const response = await fetch(`/api/restaurants?${query}`, { signal: abort.current.signal });
      const data = await response.json() as { restaurants?: Restaurant[]; error?: string; mode?: 'mock' | 'live' };
      if (!response.ok || !Array.isArray(data.restaurants)) throw new Error(data.error || '餐厅雷达掉线了，再试一次吧。');
      if (!data.restaurants.length) throw new Error('附近还没发现餐厅，试试把距离调远一点。');
      if (!data.restaurants.some(r => r.cost !== null && Number.isFinite(r.cost) && r.cost > 0)) throw new Error('附近餐厅暂无人均数据，试试扩大距离。');
      const priced = data.restaurants.filter(r => r.distance <= radius && matchesBudget(r.cost, budget));
      if (!priced.length) throw new Error('暂无高德人均符合这个预算的餐厅，换个预算或扩大距离吧。');
      const checkedAt = new Date();
      const filtered = filterCandidates(priced, radius, budget, checkedAt);
      if (!filtered.length) throw new Error(priced.some(r => openingStatus(r.openingHours, checkedAt) === 'unknown')
        ? '符合预算的餐厅已打烊或营业时间无法确认，试试换个预算或扩大距离。'
        : '符合预算的餐厅当前未营业，试试换个预算或扩大距离。');
      setNow(checkedAt);
      setMockMode(data.mode === 'mock');
      setCandidates(filtered); roll(filtered, []);
    } catch (failure) {
      if (abort.current?.signal.aborted) return;
      setError(failure instanceof Error ? failure.message : '网络开小差了，再试一次吧。');
      transition('setup'); busy.current = false;
    }
  }
  function retry() {
    if (busy.current || phaseRef.current !== 'result') return;
    busy.current = true; roll(candidates, pickedIds);
  }
  const isSetup = phase === 'setup' || phase === 'loading';
  const remaining = filterCandidates(candidates, radius, budget, now).filter(r => !pickedIds.includes(r.id)).length;
  const selectedStatus = selected ? openingStatus(selected.openingHours, now) : 'unknown';

  return <>
    <div className="world-decor" aria-hidden="true"><div className="pixel-cloud cloud-one"/><div className="pixel-cloud cloud-two"/><div className="pixel-hill hill-one"/><div className="pixel-hill hill-two"/><div className="pixel-pipe"/><div className="pixel-ground"/></div>
    <main className="game-shell">
    <header className="game-header">
      <div><div className="world-label">LUNCH WORLD</div><h1>吃啥<span>?</span></h1></div>
      <button className="sound-toggle" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? '关闭音乐和音效' : '开启音乐和音效'}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M9 17V6l11-3v11M9 9l11-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter"/>
          <ellipse cx="6" cy="17" rx="3" ry="2.5" fill="currentColor"/>
          <ellipse cx="17" cy="14" rx="3" ry="2.5" fill="currentColor"/>
          {!sound && <path className="sound-slash" d="M3 3l18 18" fill="none" stroke="currentColor" strokeWidth="2.5"/>}
        </svg>
      </button>
    </header>
    {soundMessage && <p className="sound-message" role="status">{soundMessage}</p>}
    <section className={`play-area${phase === 'result' ? ' result-book-shell' : ''}`} aria-label="选饭" aria-busy={phase === 'loading'}>
      {isSetup ? <div className="setup">
        <div className="controls-grid">
          <ReelSelector label="人数" options={peopleOptions} value={people} onChange={setPeople} disabled={phase==='loading'} />
          <ReelSelector label="距离" options={distanceOptions} value={radius} onChange={setRadius} disabled={phase==='loading'} />
          <ReelSelector label="人均预算" options={budgetOptions} value={budget} onChange={setBudget} disabled={phase==='loading'} />
          <div className="control-group location-group"><label>位置</label><button className={`location-button ${geoState}`} disabled={geoState==='loading' || phase==='loading'} onClick={locate}><span aria-hidden="true">⌖</span>{geoState==='loading'?'正在定位…':geoState==='success'?(placeName || '已获取当前位置'):geoState==='error'?'重新获取位置':'获取当前位置'}</button><p className="location-message" role="status">{geoState==='idle'?'用于寻找附近餐厅':geoMessage}</p></div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="start-actions"><button className="primary start-button" disabled={phase==='loading' || geoState==='loading'} onClick={start}>{phase==='loading'?'正在寻找餐厅…':'Pick One'}</button></div>
        {phase === 'loading' && <div className="search-loading" role="status" aria-live="polite">
          <div className="search-loading-art" aria-hidden="true"><span className="search-coin"/><span className="search-block">?</span><span className="search-brick"/></div>
          <p>正在寻找附近餐厅<span className="search-dots" aria-hidden="true">…</span></p>
          <small>核对距离、人均和营业时间</small>
        </div>}
      </div> : phase==='countdown' || phase==='spinning' ? <div className="slot-area" aria-label="正在抽选餐厅" aria-busy="true">
        <p className="slot-eyebrow">正在帮你选…</p>
        <div className="slot-window"><div className="reel" style={{'--reel-end':`-${(reel.length-1)*70}px`, animation:phase==='spinning'?'reel-spin 2.1s forwards':'none'} as CSSProperties}>{reel.map((name,i)=><div className="reel-name" key={i}>{name}</div>)}</div>{phase==='countdown'&&<div className="countdown" aria-live="polite">{countdown}</div>}</div>
      </div> : selected && <ResultBook key={selected.id} restaurant={selected} origin={position} mockMode={mockMode} retry={<button className="retry-button" onClick={retry} disabled={!remaining}>换一家</button>}><div className="result-area">
        <p className="result-eyebrow">{mockMode ? '示例模式 · 虚构餐厅' : '这顿就吃'}</p>
        <h2 ref={resultHeading} tabIndex={-1}>{selected.name}</h2><span className="category-tag">{selected.category}</span>
        <div className="result-stats"><div><span>{mockMode ? '示例人均' : '高德人均'}</span><b>{selected.cost === null ? '暂无' : `¥${selected.cost}`}</b></div><div><span>{mockMode ? '示例距离' : '直线距离'}</span><b>{selected.distance >= 1000 ? (selected.distance / 1000).toFixed(1) : selected.distance}<small>{selected.distance >= 1000 ? 'km' : 'm'}</small></b></div><div><span>步行估计</span><b>{Math.max(1,Math.ceil(selected.distance/80))}<small>分钟</small></b></div></div>
        <p className="result-address">{selected.address}</p>
        <p className="opening-status" role="status">{mockMode ? '● 示例营业时间' : selectedStatus === 'open' ? '● 正在营业' : selectedStatus === 'closed' ? '● 已过营业时间' : '● 营业时间待确认'}<span>{selected.openingHours || '暂无营业时间'} · 北京时间</span></p>
        <p className="estimate-note">{mockMode ? '未配置高德服务，餐厅、价格和营业时间均为示例。' : `${people} 人同行 · 人均及营业时间来自高德，以店内为准`}</p>
        {!remaining && <p className="error" role="status">暂无其他正在营业的候选，调整条件再试试。</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="result-bottom"><button onClick={()=>{ if(busy.current || !transition('setup'))return; setCandidates([]);setPickedIds([]);setError(''); }}>调整条件</button></div>
      </div></ResultBook>}
    </section>
    </main>
  </>;
}
