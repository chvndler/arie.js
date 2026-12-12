import { presets } from './index';

export function currentPreset() {
  const id = location.hash === '#gaze' ? 'field' : location.hash.slice(1);
  return presets.find(p => p.id === id) ?? presets[0];
}
