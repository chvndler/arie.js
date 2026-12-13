// Adapted from https://design.how/vault/ransom-note (MIT, Arlan Marat). See LICENSE.

import { useEffect, useRef, type CSSProperties } from 'react';
import type { Placed } from './compose.js';

const RISE_EASE = 'cubic-bezier(.16,1,.3,1)';
const IN_MS = 460;
export const OUT_MS = 240;
const STAGGER_MS = 26;
const SHADOW =
  'drop-shadow(0 2px 3px rgba(20,20,25,0.16)) drop-shadow(0 6px 10px rgba(20,20,30,0.10))';

export function RansomLine({
  placed,
  revealed,
  direction,
  instant,
}: {
  placed: Placed[];
  instant: boolean;
  revealed: boolean;
  direction: 'in' | 'out';
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const line = ref.current;
    const stage = line?.parentElement;
    if (!line || !stage) return;
    const fit = () => {
      if (line.offsetWidth)
        line.style.transform =
          'scale(' +
          Math.min(1, (stage.clientWidth * 0.86) / line.offsetWidth) +
          ')';
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    observer.observe(line);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);
  let index = 0;
  return (
    <div
      ref={ref}
      style={{
        fontSize: 'max(30px, 7.2cqw)',
        width: 'max-content',
        flex: 'none',
        display: 'flex',
        flexWrap: 'nowrap',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.04em',
      }}
    >
      {placed.map((p, i) => {
        if (p.kind === 'space')
          return (
            <span
              key={i}
              aria-hidden
              style={{ width: '0.32em', flex: 'none' }}
            />
          );
        const idx = index++;
        const s = p.scrap;

        const hidden =
          direction === 'in'
            ? `translateY(max(10px, 0.18em)) rotate(${(p.rot * 1.25).toFixed(2)}deg) scale(0.96)`
            : `translateY(min(-8px, -0.144em)) rotate(${(p.rot * 0.8).toFixed(2)}deg) scale(0.98)`;
        const delay = direction === 'in' ? idx * STAGGER_MS : 0;
        const wrap: CSSProperties = {
          display: 'inline-flex',
          flex: 'none',
          transform: revealed ? `rotate(${p.rot}deg)` : hidden,
          opacity: revealed ? 1 : 0,
          filter: `${SHADOW} blur(${revealed ? 0 : direction === 'in' ? 3.5 : 5}px)`,
          transition: instant
            ? 'none'
            : direction === 'in'
              ? `transform ${IN_MS}ms ${RISE_EASE} ${delay}ms, opacity ${Math.round(IN_MS * 0.7)}ms ease ${delay}ms, filter ${IN_MS}ms ease ${delay}ms`
              : `transform ${OUT_MS}ms cubic-bezier(.4,0,.7,1), opacity ${OUT_MS}ms ease, filter ${OUT_MS}ms ease`,
        };
        const scrap: CSSProperties = {
          display: 'inline-block',
          fontSize: p.scale * 0.82 + 'em',
          lineHeight: 1,
          padding: `${s.padY}em ${s.padX}em`,
          background: s.paper,
          color: s.outline ? 'transparent' : s.ink,
          WebkitTextStroke: s.outline ? `0.04em ${s.ink}` : undefined,
          fontFamily: s.family,
          fontWeight: s.weight,
          fontStyle: s.italic ? 'italic' : 'normal',
          clipPath: s.cut,
        };
        return (
          <span
            key={i}
            style={{
              display: 'inline-flex',
              transform: `translateY(${p.dy}em)`,
              marginRight: p.mx + 'em',
              flex: 'none',
            }}
          >
            <span style={wrap}>
              <span style={scrap}>
                {s.upper ? p.ch.toUpperCase() : p.ch.toLowerCase()}
              </span>
            </span>
          </span>
        );
      })}
    </div>
  );
}
