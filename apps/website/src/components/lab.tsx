'use client';
import { useEffect, useState } from 'react';
import { presets, type Params } from '@/presets';
import { currentPreset } from '@/presets/navigation';
import { PresetSection } from './preset-section';

export function Lab() {
  const [active, setActive] = useState(presets[0]);
  const [settings, setSettings] = useState<Record<string, Params>>({});
  useEffect(() => {
    const sync = () => setActive(currentPreset());
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  return (
    <PresetSection
      preset={active}
      params={settings[active.id] ?? active.defaults}
      setParams={params =>
        setSettings(prev => ({ ...prev, [active.id]: params }))
      }
    />
  );
}
