'use client';

import { Input } from '@ui-sdk/react/input';
import {
  useLayoutEffect,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { RangeParam } from '@/presets/types';

type Drag = {
  id: number;
  x: number;
  width: number;
  start: number;
  raw: number;
};

export function ScrubField({
  def,
  value,
  initial,
  onChange,
}: {
  def: RangeParam;
  value: number;
  initial: number;
  onChange: (value: number) => void;
}) {
  const { min, max, step, label, unit = '' } = def;
  const precision = String(step).split('.')[1]?.length ?? 0;
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const editing = draft !== null;
  // Select after removing the unit, since replacing the input value clears selection.
  useLayoutEffect(() => {
    if (editing) input.current?.select();
  }, [editing]);
  const drag = useRef<Drag | null>(null);
  const cancel = useRef(false);
  const field = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLSpanElement>(null);
  const [bounds, setBounds] = useState({ width: 0, left: 0 });
  useEffect(() => {
    const root = field.current,
      text = caption.current;
    if (!root || !text) return;
    const observer = new ResizeObserver(() => {
      setBounds({
        width: root.clientWidth,
        left: text.offsetLeft + text.offsetWidth,
      });
    });
    observer.observe(root);
    observer.observe(text);
    return () => observer.disconnect();
  }, []);

  const percent = (n: number) => (100 * (n - min)) / (max - min) + '%';
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const snap = (n: number) =>
    clamp(
      Number(
        (min + Math.round((n - min) / step + 1e-9) * step).toFixed(precision)
      )
    );
  const display = value.toFixed(precision) + unit;
  // Keep both markers clear of the label and the editable value.
  function crowded(n: number, inset = 0) {
    const x = (bounds.width * (n - min)) / (max - min) - inset;
    return x < bounds.left + 5 || x > bounds.width - 20 - display.length * 9;
  }
  function start(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      width: bounds.width || e.currentTarget.clientWidth,
      start: value,
      raw: value,
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const delta = ((e.clientX - d.x) / d.width) * (max - min);
    d.raw = clamp(d.raw + delta * (e.shiftKey ? 0.1 : 1));
    d.x = e.clientX;
    const next = snap(d.raw);
    if (next !== value) onChange(next);
  }
  function commit() {
    const text = draft?.trim().replace(',', '.');
    if (!cancel.current && text && Number.isFinite(Number(text))) {
      const next = snap(Number(text));
      if (next !== value) onChange(next);
    }
    cancel.current = false;
    setDraft(null);
  }
  return (
    <div ref={field} className="scrub-field type-label">
      <div
        className="scrub-fill"
        data-low={crowded(value, 9)}
        style={{ width: percent(value) }}
      />
      {value !== initial && (
        <span
          className="scrub-default"
          data-low={crowded(initial)}
          style={{ left: percent(initial) }}
        />
      )}
      <div
        className="scrub-area"
        title="Drag to adjust · Shift for precision · Double-click to reset"
        onPointerDown={start}
        onPointerMove={move}
        onPointerCancel={e => {
          if (drag.current?.id === e.pointerId) onChange(drag.current.start);
        }}
        onLostPointerCapture={() => {
          drag.current = null;
        }}
        onDoubleClick={() => onChange(initial)}
      >
        <span ref={caption}>{label}</span>
      </div>
      <Input
        ref={input}
        className="scrub-value"
        role="spinbutton"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={display}
        inputMode={min < 0 ? 'text' : precision ? 'decimal' : 'numeric'}
        value={draft ?? display}
        onValueChange={setDraft}
        onFocus={() => setDraft(value.toFixed(precision))}
        onBlur={commit}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Escape' || e.key === 'Enter') {
            e.preventDefault();
            cancel.current = e.key === 'Escape';
            e.currentTarget.blur();
            return;
          }
          const delta = step * (e.shiftKey ? 10 : 1);
          const base =
            draft?.trim() && Number.isFinite(Number(draft))
              ? Number(draft)
              : value;
          const keys: Record<string, number> = {
            ArrowUp: base + delta,
            ArrowDown: base - delta,
            Home: min,
            End: max,
          };
          if (!Object.hasOwn(keys, e.key)) return;
          e.preventDefault();
          const next = snap(keys[e.key]);
          setDraft(next.toFixed(precision));
          onChange(next);
        }}
      />
    </div>
  );
}
