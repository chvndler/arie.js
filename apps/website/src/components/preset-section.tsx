'use client';
import { AutoHeight } from './auto-height';
import { ButtonLink } from './glaze/ui/button';
import { ButtonGroup } from './glaze/ui/button-group';
import { Card } from './glaze/ui/card';
import { Button } from '@ui-sdk/react/button';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@ui-sdk/react/collapsible';
import {
  presets,
  type ParamDef,
  type Params,
  type Preset,
  type RangeParam,
} from '@/presets';
import {
  EMPTY_PARAMS,
  driveValue,
  patchExport,
  readSignal,
  type Patch,
} from '@/lib/signals';
import {
  shallowEqual,
  useArieBus,
  useArieFrame,
  type ArieFrame,
} from 'arie-js';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { TrailRecorder } from './trail-recorder';
import type { Take } from '@/motion/trails';
import { liquidControls } from '@/presets/liquid';
import { Controls } from './controls';
import { ExportPanel } from './export-panel';

const EMPTY_PATCHES: Record<string, Patch> = {};

const rangesOf = (defs: ParamDef[]) => {
  const ranges: Record<string, RangeParam> = {};
  for (const def of defs) {
    if (def.type === 'range' && def.drive !== false) ranges[def.key] = def;
  }
  return ranges;
};

export function PresetSection({
  preset,
  params: manual,
  setParams,
}: {
  preset: Preset;
  params: Params;
  setParams: (params: Params) => void;
}) {
  const { Stage } = preset;
  const [take, save] = useState<Take | null>(null);
  const [patchMap, setPatchMap] = useState<
    Record<string, Record<string, Patch>>
  >({});
  const patches = patchMap[preset.id] ?? EMPTY_PATCHES;
  const trail =
    preset.id === 'trail' || preset.id === 'badge-trail' ? preset.id : null;
  const defs =
    trail && take
      ? preset.params.filter(p => !['paused', 'ghost'].includes(p.key))
      : preset.params;
  const effectDefs = trail ? liquidControls(manual) : [];
  const ranges = useMemo(
    () => rangesOf([...preset.params, ...liquidControls(manual)]),
    [preset.params, manual]
  );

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
  const exported = patchExport(patches, ranges);
  const dirty =
    Object.keys(patches).length > 0 ||
    Object.keys(preset.defaults).some(k => manual[k] !== preset.defaults[k]);

  const setPatches = (next: Record<string, Patch>) =>
    setPatchMap(current => ({ ...current, [preset.id]: next }));

  const release = (key: string) => {
    if (!patches[key]) return;
    const next = { ...patches };
    delete next[key];
    setPatches(next);
  };

  const index = presets.indexOf(preset);
  const bus = useArieBus();
  useEffect(() => {
    bus.invalidate();
  }, [bus, params, preset]);
  return (
    <div
      className="playground"
      onPointerDownCapture={event => {
        event.currentTarget.dataset.pointerMotion = 'true';
      }}
      onKeyDownCapture={event => {
        delete event.currentTarget.dataset.pointerMotion;
      }}
    >
      <section
        className="demo"
        aria-label="Interactive examples"
        data-preset={preset.id}
      >
        <svg width="0" height="0" aria-hidden className="filter-defs">
          <defs>
            <filter id="liquid" colorInterpolationFilters="sRGB">
              <feGaussianBlur stdDeviation="5" />
              <feColorMatrix
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"
              />
            </filter>
          </defs>
        </svg>
        <Card>
          <AutoHeight>
            {trail ? (
              <TrailRecorder
                key={preset.id}
                kind={trail}
                params={params}
                take={take}
                save={save}
              >
                <Stage params={params} />
              </TrailRecorder>
            ) : (
              <div
                className="stage"
                key={preset.id}
                onTransitionEnd={event => {
                  if (
                    event.target === event.currentTarget &&
                    event.propertyName === 'scale'
                  )
                    bus.invalidate();
                }}
              >
                <Stage params={params} />
              </div>
            )}
          </AutoHeight>
          <Collapsible>
            <AutoHeight>
              <div className="toolbar">
                <ButtonGroup label="Examples">
                  {[-1, 1].map(delta => {
                    const next =
                      presets[
                        (index + delta + presets.length) % presets.length
                      ];
                    return (
                      <ButtonLink
                        icon
                        key={delta}
                        href={'#' + next.id}
                        aria-label={
                          (delta < 0 ? 'Previous' : 'Next') +
                          ' example, ' +
                          next.title
                        }
                        title={next.title}
                      >
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <path
                            d={delta < 0 ? 'M10 4 6 8l4 4' : 'M6 4l4 4-4 4'}
                          />
                        </svg>
                      </ButtonLink>
                    );
                  })}
                </ButtonGroup>
                <div className="caption" aria-live="polite">
                  <h2 className="type-label-lg">{preset.title}</h2>
                  <p className="type-caption">
                    {trail && take ? 'Recorded motion' : preset.hint}
                  </p>
                </div>
                <CollapsibleTrigger
                  className="adjust type-label"
                  aria-label="Adjust parameters"
                >
                  Adjust{' '}
                  <svg
                    viewBox="0 0 16 16"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    fill="none"
                    aria-hidden
                  >
                    <path d="m4 6 4 4 4-4" />
                  </svg>
                </CollapsibleTrigger>
              </div>
            </AutoHeight>
            <CollapsiblePanel className="parameter-panel">
              <AutoHeight>
                <div className="parameters">
                  <div className="reset-row">
                    <h2 className="type-label">Parameters</h2>
                    <Button
                      className="glaze-button flat small"
                      disabled={!dirty}
                      onClick={() => {
                        setPatches({});
                        setParams(preset.defaults);
                      }}
                    >
                      Reset
                    </Button>
                  </div>
                  <Controls
                    id={preset.id}
                    defs={defs}
                    defaults={preset.defaults}
                    values={params}
                    patches={patches}
                    onChange={(key, value) => {
                      release(key);
                      setParams({ ...manual, [key]: value });
                    }}
                    onPatch={(key, patch) => {
                      if (!patch) {
                        release(key);
                        return;
                      }
                      setPatches({ ...patches, [key]: patch });
                    }}
                  />
                </div>
                {trail && (
                  <div className="parameters effects">
                    <h2 className="type-label reset-row">Effects</h2>
                    <Controls
                      id={preset.id}
                      defs={effectDefs}
                      defaults={preset.defaults}
                      values={params}
                      patches={patches}
                      onChange={(key, value) => {
                        release(key);
                        setParams({ ...manual, [key]: value });
                      }}
                      onPatch={(key, patch) => {
                        if (!patch) {
                          release(key);
                          return;
                        }
                        setPatches({ ...patches, [key]: patch });
                      }}
                    />
                  </div>
                )}
              </AutoHeight>
            </CollapsiblePanel>
          </Collapsible>
        </Card>
      </section>
      <ExportPanel
        asset={
          typeof preset.asset === 'function'
            ? preset.asset(params)
            : preset.asset
        }
        jsx={exported.jsx + preset.exportJsx(params)}
        css={preset.exportCss(params) + exported.css}
      />
    </div>
  );
}
