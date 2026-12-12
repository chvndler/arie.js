'use client';

import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control';
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from '@ui-sdk/react/slider';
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
          <span id={labelId} className="control__label">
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
                className="segmented"
                aria-labelledby={labelId}
                value={String(value)}
                onValueChange={next => {
                  if (next !== null) onChange(def.key, Number(next));
                }}
              >
                <SegmentedControlIndicator className="segment-indicator" />
                {def.options.map(option => (
                  <SegmentedControlItem
                    key={option.value}
                    value={String(option.value)}
                  >
                    {option.label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>
          );
        const display = format(value, def.step) + (def.unit ?? '');
        return (
          <Slider<number>
            key={def.key}
            className="control"
            aria-labelledby={labelId}
            min={def.min}
            max={def.max}
            step={def.step}
            value={value}
            onValueChange={next => onChange(def.key, next)}
          >
            {label}
            <span className="control__value">{display}</span>
            <SliderControl className="slider">
              <SliderTrack className="slider-track">
                <SliderIndicator className="slider-fill" />
                <SliderThumb
                  className="slider-thumb"
                  aria-label={def.label}
                  aria-valuetext={display}
                />
              </SliderTrack>
            </SliderControl>
          </Slider>
        );
      })}
    </div>
  );
}
