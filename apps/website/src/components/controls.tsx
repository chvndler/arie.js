'use client';

import { Slider } from './glaze/ui/slider';
import { SegmentedControl } from './glaze/ui/segmented-control';
import { Switch, SwitchThumb } from '@ui-sdk/react/switch';
import type { ParamDef, Params } from '@/presets';

const format = (value: number, step: number) =>
  step >= 1
    ? String(value)
    : value.toFixed(Math.min(3, String(step).split('.')[1]?.length ?? 2));

export function Controls({
  id,
  defs,
  values,
  onChange,
}: {
  id: string;
  defs: ParamDef[];
  values: Params;
  onChange: (key: string, value: number) => void;
}) {
  return (
    <div className="controls">
      {defs.map(def => {
        const labelId = `${id}-${def.key}-label`;
        const label = (
          <span id={labelId} className="type-label">
            {def.label}
          </span>
        );
        const value = values[def.key];
        if (def.type === 'toggle')
          return (
            <label key={def.key} className="control control--toggle">
              {label}
              <Switch
                className="switch"
                aria-labelledby={labelId}
                checked={value === 1}
                onCheckedChange={checked => onChange(def.key, Number(checked))}
              >
                <SwitchThumb />
              </Switch>
            </label>
          );
        if (def.type === 'select')
          return (
            <div key={def.key} className="control control--select">
              {label}
              <SegmentedControl
                labelId={labelId}
                options={def.options}
                value={value}
                onChange={next => onChange(def.key, next)}
              />
            </div>
          );
        return (
          <Slider
            key={def.key}
            label={def.label}
            min={def.min}
            max={def.max}
            step={def.step}
            value={value}
            format={n => format(n, def.step) + (def.unit ?? '')}
            onValueChange={next => onChange(def.key, next)}
          />
        );
      })}
    </div>
  );
}
