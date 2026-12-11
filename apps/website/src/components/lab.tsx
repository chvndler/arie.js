'use client';

import { presets } from '@/presets';
import { PresetSection } from './preset-section';

export function Lab() {
  return (
    <>
      {presets.map((preset, i) => (
        <PresetSection key={preset.id} preset={preset} index={i} />
      ))}
    </>
  );
}
