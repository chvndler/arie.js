'use client';

import type { Params, Preset } from '@/presets';
import { useState } from 'react';
import { Controls } from './controls';
import { ExportPanel } from './export-panel';

export function PresetSection({
  preset,
  index,
}: {
  preset: Preset;
  index: number;
}) {
  const [params, setParams] = useState<Params>(preset.defaults);
  const { Stage } = preset;
  const dirty = Object.keys(preset.defaults).some(
    k => preset.defaults[k] !== params[k]
  );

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
              onClick={() => setParams(preset.defaults)}
            >
              Reset
            </button>
          </div>
          <Controls
            id={preset.id}
            defs={preset.params}
            values={params}
            onChange={(key, value) => setParams(p => ({ ...p, [key]: value }))}
          />
          <ul className="chips" aria-label="Signals used">
            {preset.signals.map(s => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <ExportPanel
            jsx={preset.exportJsx(params)}
            css={preset.exportCss(params)}
          />
        </aside>
      </div>
    </section>
  );
}
