import React, { useLayoutEffect, useRef, useState } from 'react';
import { createDockLens, type DockLens } from '../lib/dockLens';

export interface GlassItem<T extends string> {
  id: T;
  label: string;
  drawn: React.ReactNode;
}

interface GlassBarProps<T extends string> {
  items: GlassItem<T>[];
  /** What is chosen; when it is none of the items, the glass fades where it last was */
  current: string;
  onPick: (id: T) => void;
  className: string;
  label: string;
  /** In px. Without `area`, the items share the width the bar has on the page; `gap` leaves room between them for something else */
  size: { area?: number; gap?: number; side: number; bar: number; lens: number; magnify: number };
  /** Areas of the app are pages; otherwise the items are two sides of the same page */
  pages?: boolean;
}

/** A bar with a clear glass on what is chosen: tap another item, or pull the glass along. */
export function GlassBar<T extends string>({ items, current, onPick, className, label, size, pages }: GlassBarProps<T>) {
  const bar = useRef<HTMLDivElement>(null);
  const icons = useRef<HTMLSpanElement>(null);
  const lens = useRef<HTMLSpanElement>(null);
  const bend = useRef<HTMLSpanElement>(null);
  const copy = useRef<HTMLSpanElement>(null);
  const glass = useRef<DockLens | null>(null);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const [area, setArea] = useState(size.area ?? 0);
  /** An area just picked: opening it is heavy, so the glass gets there first */
  const [next, setNext] = useState<T | null>(null);
  const shown = next ?? current;
  const at = items.findIndex((item) => item.id === shown);
  const lastAt = useRef(0);
  if (at >= 0) lastAt.current = at;

  const count = items.length;
  const gap = size.gap ?? 0;
  useLayoutEffect(() => {
    if (size.area) return;
    const measure = () => setArea(Math.round((bar.current!.clientWidth - 2 * size.side - (count - 1) * gap) / count));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(bar.current!);
    return () => watch.disconnect();
  }, [size.area, size.side, count, gap]);

  useLayoutEffect(() => {
    if (!area) return;
    glass.current = createDockLens(
      { lens: lens.current!, bend: bend.current!, copy: copy.current!, icons: icons.current! },
      { area, count, gap, side: size.side, bar: size.bar, lens: size.lens, magnify: size.magnify },
      lastAt.current
    );
    return () => glass.current?.dispose();
  }, [area, count, gap, size.side, size.bar, size.lens, size.magnify]);
  useLayoutEffect(() => {
    const open = next === null ? undefined : () => {
      setNext(null);
      picked.current(next);
    };
    if (at >= 0) glass.current?.to(at, open);
    glass.current?.show(at >= 0);
  }, [at, next]);
  // The page changed some other way, such as the phone's back button
  useLayoutEffect(() => setNext(null), [current]);
  const picked = useRef(onPick);
  picked.current = onPick;
  const pick = (id: T) => {
    if (pages && id !== current) return setNext(id);
    setNext(null);
    onPick(id);
  };

  /** Where the finger is, in areas: 0 is the middle of the first one */
  const spot = (e: React.PointerEvent) => {
    const box = bar.current!.getBoundingClientRect();
    const position = (e.clientX - box.left - size.side - area / 2) / (area + gap);
    return Math.min(count - 1, Math.max(0, position));
  };
  const drop = (e: React.PointerEvent, item?: number) => {
    const moved = drag.current?.moved;
    drag.current = null;
    if (!moved) return;
    glass.current?.hold(false);
    glass.current?.to(item ?? lastAt.current);
    if (item !== undefined && item !== at) pick(items[item].id);
  };

  const drawn = items.map((item) => (
    <span key={item.id} data-icon={item.id} className={item.id === shown ? 'is-current' : undefined}>
      {item.drawn}
    </span>
  ));

  return (
    <div
      ref={bar}
      role={pages ? 'navigation' : 'group'}
      aria-label={label}
      className={`glass-bar ${className}`}
      style={{ '--area': `${area}px`, '--gap': `${gap}px`, '--side': `${size.side}px`, '--bar': `${size.bar}px`, '--lens': `${size.lens}px` } as React.CSSProperties}
      onPointerDown={(e) => {
        if (at >= 0 && e.button === 0) drag.current = { x: e.clientX, moved: false };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        if (!drag.current.moved) {
          if (Math.abs(e.clientX - drag.current.x) <= 8) return;
          drag.current.moved = true;
          // From here on it is a pull, not a tap on a button
          e.currentTarget.setPointerCapture(e.pointerId);
          glass.current?.hold(true);
        }
        glass.current?.to(spot(e));
      }}
      onPointerUp={(e) => drop(e, Math.round(spot(e)))}
      onPointerCancel={(e) => drop(e)}
      onPointerLeave={() => {
        if (!drag.current?.moved) drag.current = null;
      }}
    >
      <span className="dock-glass" />
      <span ref={icons} aria-hidden="true" className="dock-icons">
        {drawn}
      </span>
      <span ref={lens} aria-hidden="true" className="dock-lens">
        <span className="dock-bend">
          <span ref={bend}>
            <span ref={copy} className="dock-icons">
              {drawn}
            </span>
          </span>
        </span>
      </span>
      {items.map((item) => (
        <button
          key={item.id}
          data-area={item.id}
          onClick={() => pick(item.id)}
          aria-label={item.label}
          aria-current={pages && item.id === shown ? 'page' : undefined}
          aria-pressed={pages ? undefined : item.id === shown}
        />
      ))}
    </div>
  );
}
