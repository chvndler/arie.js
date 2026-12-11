'use client';

import type { ParamDef, Params } from '@/presets';

interface ControlsProps {
  id: string;
  defs: ParamDef[];
  values: Params;
  onChange: (key: string, value: number) => void;
}

const format = (value: number, step: number) =>
  step >= 1
    ? String(value)
    : value.toFixed(Math.min(3, String(step).split('.')[1]?.length ?? 2));

export function Controls({ id, defs, values, onChange }: ControlsProps) {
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
            <div
              key={def.key}
              className="control control--select"
              role="radiogroup"
              aria-label={def.label}
            >
              <span className="control__label">{def.label}</span>
              <div className="segmented">
                {def.options.map(option => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={value === option.value}
                    className={value === option.value ? 'is-active' : undefined}
                    onClick={() => onChange(def.key, option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          );
        }
        const pct = ((value - def.min) / (def.max - def.min)) * 100;
        return (
          <label
            key={def.key}
            className="control control--range"
            htmlFor={inputId}
          >
            <span className="control__label">{def.label}</span>
            <output className="control__value" htmlFor={inputId}>
              {format(value, def.step)}
              {def.unit ? <small>{def.unit}</small> : null}
            </output>
            <input
              id={inputId}
              type="range"
              min={def.min}
              max={def.max}
              step={def.step}
              value={value}
              style={{ '--pct': `${pct}%` } as React.CSSProperties}
              onChange={e => onChange(def.key, Number(e.target.value))}
            />
          </label>
        );
      })}
    </div>
  );
}
