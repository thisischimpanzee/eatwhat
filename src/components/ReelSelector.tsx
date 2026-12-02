'use client';

import { useEffect, useId, useRef, type KeyboardEvent } from 'react';

const ROW_HEIGHT = 48;
type Option<T> = { value: T; label: string };

export default function ReelSelector<T extends string | number>({ label, options, value, onChange, disabled = false }: {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const labelId = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollIndex = useRef<number | null>(null);
  const index = Math.max(0, options.findIndex(option => option.value === value));

  useEffect(() => {
    const node = viewport.current;
    if (!disabled && scrollIndex.current === index) return;
    if (node && Math.abs(node.scrollTop - index * ROW_HEIGHT) > 1) node.scrollTop = index * ROW_HEIGHT;
  }, [index, disabled]);
  useEffect(() => () => { if (settleTimer.current) clearTimeout(settleTimer.current); }, []);

  function settle() {
    if (disabled || !viewport.current) return;
    const nearest = Math.max(0, Math.min(options.length - 1, Math.round(viewport.current.scrollTop / ROW_HEIGHT)));
    scrollIndex.current = nearest;
    onChange(options[nearest].value);
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const node = viewport.current;
      if (!node) return;
      const next = Math.max(0, Math.min(options.length - 1, Math.round(node.scrollTop / ROW_HEIGHT)));
      onChange(options[next].value);
      node.scrollTo({ top: next * ROW_HEIGHT, behavior: 'auto' });
    }, 150);
  }

  function select(next: number) {
    if (disabled) return;
    if (settleTimer.current) clearTimeout(settleTimer.current);
    scrollIndex.current = null;
    onChange(options[Math.max(0, Math.min(options.length - 1, next))].value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const next = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: options.length - 1, PageUp: index - 3, PageDown: index + 3 }[event.key];
    if (next === undefined || disabled) return;
    event.preventDefault();
    select(next);
  }

  return <div className="reel-control">
    <span id={labelId} className="reel-label">{label}</span>
    <div className={`reel-picker${disabled ? ' disabled' : ''}`}>
      <div className="reel-selection" aria-hidden="true" />
      <div ref={viewport} className="reel-scroll" role="spinbutton" tabIndex={disabled ? -1 : 0}
        aria-labelledby={labelId} aria-valuemin={1} aria-valuemax={options.length} aria-valuenow={index + 1}
        aria-valuetext={options[index].label} aria-disabled={disabled} onKeyDown={onKeyDown} onScroll={settle}>
        {options.map((option, i) => <button key={option.value} type="button" tabIndex={-1}
          className={`reel-option${i === index ? ' selected' : ''}`} disabled={disabled}
          onClick={() => select(i)}>
          <span className="reel-chevron reel-chevron-left" aria-hidden="true">&gt;</span>
          <span className="reel-option-label">{option.label}</span>
          <span className="reel-chevron reel-chevron-right" aria-hidden="true">&lt;</span>
        </button>)}
      </div>
    </div>
  </div>;
}
