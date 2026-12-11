'use client';

import {
  SIGNALS,
  defaultPatch,
  type Patch,
  type SignalId,
} from '@/lib/signals';
import type { ParamDef, Params } from '@/presets';
import { useSignalArm } from './signal-arm';

const format = (value: number, step: number) =>
  step >= 1
    ? String(value)
    : value.toFixed(Math.min(3, String(step).split('.')[1]?.length ?? 2));

export function Controls({
  id,
  defs,
  values,
  patches,
  onChange,
  onPatch,
}: {
  id: string;
  defs: ParamDef[];
  values: Params;
  patches: Record<string, Patch>;
  onChange: (key: string, value: number) => void;
  onPatch: (key: string, patch: Patch | null) => void;
}) {
  const { armed, arm } = useSignalArm();

  return (
    <div className="controls">
      {defs.map(def => {
        const inputId = `${id}-${def.key}`;
        const value = values[def.key];
        if (def.type === 'toggle') {
          return (
            <label
              key={def.key}
              className="control control--toggle"
              htmlFor={inputId}
            >
              <span className="control__label">{def.label}</span>
              <input
                id={inputId}
                type="checkbox"
                role="switch"
                checked={value === 1}
                onChange={e => onChange(def.key, e.target.checked ? 1 : 0)}
              />
              <span className="switch" aria-hidden />
            </label>
          );
        }
        if (def.type === 'select') {
          return (
            <div key={def.key} className="control control--select">
              <span className="control__label">{def.label}</span>
              <div
                className="segmented"
                role="radiogroup"
                aria-label={def.label}
              >
                {def.options.map(option => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={value === option.value}
                    onClick={() => onChange(def.key, option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          );
        }
        const patch = patches[def.key];
        const driveable = def.drive !== false;
        const pct = ((value - def.min) / (def.max - def.min)) * 100;
        return (
          <div
            key={def.key}
            className={patch ? 'control control--driven' : 'control'}
          >
            <label className="control__label" htmlFor={inputId}>
              {def.label}
            </label>
            <output className="control__value" htmlFor={inputId}>
              {format(value, def.step)}
              {def.unit ?? ''}
            </output>
            {driveable ? (
              <div className="control__drive">
                <select
                  aria-label={`Signal driving ${def.label}`}
                  value={patch?.signal ?? ''}
                  onChange={event => {
                    const signal = event.target.value as SignalId | '';
                    onPatch(def.key, signal ? defaultPatch(signal) : null);
                  }}
                >
                  <option value="">Manual</option>
                  {SIGNALS.map(signal => (
                    <option key={signal.id} value={signal.id}>
                      {signal.label}
                    </option>
                  ))}
                </select>
                {armed && !patch ? (
                  <button
                    type="button"
                    className="drive-use"
                    onClick={() => {
                      onPatch(def.key, defaultPatch(armed));
                      arm(armed);
                    }}
                  >
                    Use {armed}
                  </button>
                ) : null}
                {patch ? (
                  <span className="control__span">
                    <input
                      aria-label={`${def.label} input minimum`}
                      type="number"
                      step="any"
                      value={patch.inMin}
                      onChange={event => {
                        const next = Number(event.target.value);
                        if (Number.isNaN(next)) return;
                        onPatch(def.key, { ...patch, inMin: next });
                      }}
                    />
                    <span aria-hidden>→</span>
                    <input
                      aria-label={`${def.label} input maximum`}
                      type="number"
                      step="any"
                      value={patch.inMax}
                      onChange={event => {
                        const next = Number(event.target.value);
                        if (Number.isNaN(next)) return;
                        onPatch(def.key, { ...patch, inMax: next });
                      }}
                    />
                  </span>
                ) : null}
              </div>
            ) : null}
            <input
              id={inputId}
              type="range"
              min={def.min}
              max={def.max}
              step={def.step}
              value={value}
              style={{ '--pct': `${pct}%` } as React.CSSProperties}
              onChange={event => onChange(def.key, Number(event.target.value))}
            />
          </div>
        );
      })}
    </div>
  );
}
