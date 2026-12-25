'use client';

import { ScrubField } from './glaze/ui/scrub-field';
import { SegmentedControl } from './glaze/ui/segmented-control';
import { NativeSelect } from './glaze/ui/select';
import { Switch, SwitchThumb } from '@ui-sdk/react/switch';
import { Button } from '@ui-sdk/react/button';
import { Input } from '@ui-sdk/react/input';
import { useArieBus } from 'arie-js';
import {
  SIGNALS,
  defaultPatch,
  type Patch,
  type SignalId,
} from '@/lib/signals';
import type { ParamDef, Params } from '@/presets';
import { useSignalArm } from './signal-arm';

export function Controls({
  id,
  defs,
  values,
  defaults,
  patches,
  onChange,
  onPatch,
}: {
  id: string;
  defs: ParamDef[];
  values: Params;
  defaults: Params;
  patches: Record<string, Patch>;
  onChange: (key: string, value: number) => void;
  onPatch: (key: string, patch: Patch | null) => void;
}) {
  const { armed, arm } = useSignalArm();
  const bus = useArieBus();

  const patchFor = (signal: SignalId) =>
    defaultPatch(signal, bus.getFrame().viewport);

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
        const patch = patches[def.key];
        const driveable = def.drive !== false;
        return (
          <div
            key={def.key}
            className={
              driveable ? 'control-stack control-stack--drive' : 'control-stack'
            }
          >
            <ScrubField
              def={def}
              initial={defaults[def.key]}
              value={value}
              onChange={next => onChange(def.key, next)}
            />
            {driveable ? (
              <div className="control-drive">
                <NativeSelect
                  size="sm"
                  aria-label={`Signal driving ${def.label}`}
                  value={patch?.signal ?? ''}
                  onChange={event => {
                    const signal = event.target.value as SignalId | '';
                    onPatch(def.key, signal ? patchFor(signal) : null);
                    if (signal && armed === signal) arm(signal);
                  }}
                >
                  <option value="">Manual</option>
                  {SIGNALS.map(signal => (
                    <option key={signal.id} value={signal.id}>
                      {signal.label}
                    </option>
                  ))}
                </NativeSelect>
                {armed && !patch ? (
                  <Button
                    className="glaze-button flat small"
                    type="button"
                    onClick={() => {
                      onPatch(def.key, patchFor(armed));
                      arm(armed);
                    }}
                  >
                    Use {armed}
                  </Button>
                ) : null}
                {patch ? (
                  <span className="control-span">
                    <Input
                      aria-label={`${def.label} input minimum`}
                      inputMode="decimal"
                      value={String(patch.inMin)}
                      onValueChange={text => {
                        const next = Number(text);
                        if (!Number.isFinite(next)) return;
                        onPatch(def.key, { ...patch, inMin: next });
                      }}
                    />
                    <span aria-hidden>to</span>
                    <Input
                      aria-label={`${def.label} input maximum`}
                      inputMode="decimal"
                      value={String(patch.inMax)}
                      onValueChange={text => {
                        const next = Number(text);
                        if (!Number.isFinite(next)) return;
                        onPatch(def.key, { ...patch, inMax: next });
                      }}
                    />
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
