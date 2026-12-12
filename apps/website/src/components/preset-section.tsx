'use client';
import { Button } from '@ui-sdk/react/button';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from '@ui-sdk/react/collapsible';
import { presets, type Params, type Preset } from '@/presets';
import { useArieBus } from 'arie-js';
import { useEffect } from 'react';
import { Controls } from './controls';
import { ExportPanel } from './export-panel';

export function PresetSection({
  preset,
  params,
  setParams,
}: {
  preset: Preset;
  params: Params;
  setParams: (params: Params) => void;
}) {
  const { Stage } = preset;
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
        <Collapsible>
          <div className="toolbar">
            <nav aria-label="Examples">
              {[-1, 1].map(delta => {
                const next =
                  presets[(index + delta + presets.length) % presets.length];
                return (
                  <a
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
                      <path d={delta < 0 ? 'M10 4 6 8l4 4' : 'M6 4l4 4-4 4'} />
                    </svg>
                  </a>
                );
              })}
            </nav>
            <div className="caption" aria-live="polite">
              <h2>{preset.title}</h2>
              <p>{preset.hint}</p>
            </div>
            <CollapsibleTrigger className="adjust">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                fill="none"
                aria-hidden
              >
                <path d="M2 5h2m4 0h6M2 11h6m4 0h2" />
                <circle cx="6" cy="5" r="2" />
                <circle cx="10" cy="11" r="2" />
              </svg>
              Adjust
            </CollapsibleTrigger>
          </div>
          <CollapsiblePanel className="parameter-panel">
            <div className="parameters">
              <div className="reset-row">
                <h2>Parameters</h2>
                <Button
                  disabled={Object.keys(preset.defaults).every(
                    k => params[k] === preset.defaults[k]
                  )}
                  onClick={() => setParams(preset.defaults)}
                >
                  Reset
                </Button>
              </div>
              <Controls
                id={preset.id}
                defs={preset.params}
                values={params}
                onChange={(key, value) =>
                  setParams({ ...params, [key]: value })
                }
              />
            </div>
          </CollapsiblePanel>
        </Collapsible>
      </section>
      <ExportPanel
        asset={
          typeof preset.asset === 'function'
            ? preset.asset(params)
            : preset.asset
        }
        jsx={preset.exportJsx(params)}
        css={preset.exportCss(params)}
      />
    </div>
  );
}
