'use client';

import { ScrubField } from './glaze/ui/scrub-field';
import { SegmentedControl } from './glaze/ui/segmented-control';
import { Switch, SwitchThumb } from '@ui-sdk/react/switch';
import type { ParamDef, Params } from '@/presets';

export function Controls({
  id,
  defs,
  values,
  defaults,
  onChange,
}: {
  id: string;
  defs: ParamDef[];
  values: Params;
  defaults: Params;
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
          <ScrubField
            key={labelId}
            def={def}
            initial={defaults[def.key]}
            value={value}
            onChange={next => onChange(def.key, next)}
          />
        );
      })}
    </div>
  );
}
