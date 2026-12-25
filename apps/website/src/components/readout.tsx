'use client';

import { Button } from '@ui-sdk/react/button';
import { useArieBus, useArieEffect } from 'arie-js';
import { useEffect, useRef } from 'react';
import { SIGNALS, signalById, type SignalId } from '@/lib/signals';
import { useSignalArm } from './signal-arm';

const FORMAT: Record<SignalId, (value: number) => string> = {
  x: value => Math.round(value) + ' px',
  y: value => Math.round(value) + ' px',
  angle: value => `${value.toFixed(1)}°`,
  speed: value => `${Math.round(value)} px/s`,
  pressure: value => value.toFixed(2),
  scroll: value => value.toFixed(3),
};

export function Readout() {
  const cells = useRef<(HTMLElement | null)[]>([]);
  const bus = useArieBus();
  const { armed, arm } = useSignalArm();
  // Adjust and code tabs change the scroll range without a window resize.
  useEffect(() => {
    const observer = new ResizeObserver(() => bus.invalidate());
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [bus]);
  useArieEffect(frame => {
    SIGNALS.forEach((signal, i) => {
      const el = cells.current[i];
      const next = FORMAT[signal.id](signal.read(frame));
      if (el && el.textContent !== next) el.textContent = next;
    });
  });
  return (
    <div className="readout-wrap">
      <dl className="readout type-caption" aria-label="Live arie.js signals">
        {SIGNALS.map((signal, i) => (
          <div key={signal.id}>
            <dt>
              <Button
                className="glaze-button ghost small"
                type="button"
                aria-pressed={armed === signal.id}
                onClick={() => arm(signal.id)}
              >
                {signal.label}
              </Button>
            </dt>
            <dd
              ref={el => {
                cells.current[i] = el;
              }}
            >
              None
            </dd>
          </div>
        ))}
      </dl>
      <p className="readout-hint type-caption" aria-live="polite">
        {armed
          ? `${signalById(armed).label} is ready. Open Adjust and press Use ${armed}, or pick it from a parameter menu.`
          : 'Press a value, then assign it to a parameter.'}
      </p>
    </div>
  );
}
