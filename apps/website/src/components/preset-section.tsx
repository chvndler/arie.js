'use client';

import {
  EMPTY_PARAMS,
  driveValue,
  patchExport,
  readSignal,
  signalById,
  type Patch,
} from '@/lib/signals';
import type { ParamDef, Params, Preset, RangeParam } from '@/presets';
import { shallowEqual, useArieFrame, type ArieFrame } from 'arie-js';
import { useCallback, useMemo, useState } from 'react';
import { Controls } from './controls';
import { ExportPanel } from './export-panel';

const rangesOf = (defs: ParamDef[]) => {
  const ranges: Record<string, RangeParam> = {};
  for (const def of defs) {
    if (def.type === 'range') ranges[def.key] = def;
  }
  return ranges;
};

export function PresetSection({
  preset,
  index,
}: {
  preset: Preset;
  index: number;
}) {
  const [manual, setManual] = useState<Params>(preset.defaults);
  const [patches, setPatches] = useState<Record<string, Patch>>({});
  const ranges = useMemo(() => rangesOf(preset.params), [preset.params]);
  const { Stage } = preset;

  const live = useArieFrame(
    useCallback(
      (frame: ArieFrame) => {
        const keys = Object.keys(patches);
        if (keys.length === 0) return EMPTY_PARAMS;
        const next: Params = {};
        for (const key of keys) {
          const param = ranges[key];
          const patch = patches[key];
          if (!param || !patch) continue;
          next[key] = driveValue(readSignal(frame, patch.signal), patch, param);
        }
        return next;
      },
      [patches, ranges]
    ),
    shallowEqual
  );

  const params = useMemo(() => ({ ...manual, ...live }), [manual, live]);
  const driven = Object.keys(patches).length > 0;
  const dirty =
    driven ||
    Object.keys(preset.defaults).some(
      key => preset.defaults[key] !== manual[key]
    );
  const exported = patchExport(patches, ranges);

  const release = (key: string) =>
    setPatches(current => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });

  return (
    <section
      className="preset"
      id={preset.id}
      aria-labelledby={`${preset.id}-title`}
    >
      <header className="preset__head">
        <span className="preset__index">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div>
          <p className="kicker">{preset.kicker}</p>
          <h2 id={`${preset.id}-title`} className="preset__title">
            {preset.title}
          </h2>
        </div>
        <p className="preset__desc">{preset.description}</p>
      </header>

      <div className="preset__body">
        <div className="stage">
          <Stage params={params} />
          <p className="stage__hint">{preset.hint}</p>
        </div>

        <aside className="panel" aria-label={`${preset.title} controls`}>
          <div className="panel__head">
            <span className="kicker">Controls</span>
            <button
              type="button"
              className="reset"
              disabled={!dirty}
              onClick={() => {
                setManual(preset.defaults);
                setPatches({});
              }}
            >
              Reset
            </button>
          </div>
          <Controls
            id={preset.id}
            defs={preset.params}
            values={params}
            patches={patches}
            onChange={(key, value) => {
              release(key);
              setManual(current => ({ ...current, [key]: value }));
            }}
            onPatch={(key, patch) =>
              setPatches(current => {
                if (!patch) {
                  if (!current[key]) return current;
                  const next = { ...current };
                  delete next[key];
                  return next;
                }
                return { ...current, [key]: patch };
              })
            }
          />
          <ul className="chips" aria-label="Signals used">
            {preset.signals.map(signal => (
              <li key={signal}>{signal}</li>
            ))}
            {Object.entries(patches).map(([key, patch]) => (
              <li key={key} className="chip--patch">
                {signalById(patch.signal).label} → {ranges[key]?.label ?? key}
              </li>
            ))}
          </ul>
          <ExportPanel
            jsx={exported.jsx + preset.exportJsx(params)}
            css={preset.exportCss(params) + exported.css}
          />
        </aside>
      </div>
    </section>
  );
}
