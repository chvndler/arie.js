import { mapRange, type ArieFrame } from 'arie-js';
import type { Params, RangeParam } from '@/presets';

export const SIGNALS = [
  {
    id: 'x',
    label: 'x',
    min: 0,
    max: 1,
    read: (frame: ArieFrame) => frame.pointer.x,
    expr: 'frame.pointer.x',
    css: '--arie-pointer-x',
  },
  {
    id: 'y',
    label: 'y',
    min: 0,
    max: 1,
    read: (frame: ArieFrame) => frame.pointer.y,
    expr: 'frame.pointer.y',
    css: '--arie-pointer-y',
  },
  {
    id: 'angle',
    label: 'angle',
    min: 0,
    max: 360,
    read: (frame: ArieFrame) => frame.pointer.angle,
    expr: 'frame.pointer.angle',
    css: '--arie-pointer-angle',
  },
  {
    id: 'speed',
    label: 'speed',
    min: 0,
    max: 1500,
    read: (frame: ArieFrame) => frame.pointer.speed,
    expr: 'frame.pointer.speed',
    css: '--arie-pointer-speed',
  },
  {
    id: 'pressure',
    label: 'pressure',
    min: 0,
    max: 1,
    read: (frame: ArieFrame) => frame.pointer.pressure,
    expr: 'frame.pointer.pressure',
    css: '--arie-pointer-pressure',
  },
  {
    id: 'scroll',
    label: 'scroll',
    min: 0,
    max: 1,
    read: (frame: ArieFrame) => frame.scroll.progress,
    expr: 'frame.scroll.progress',
    css: '--arie-scroll-progress',
  },
] as const;

export type SignalId = (typeof SIGNALS)[number]['id'];

export interface Patch {
  signal: SignalId;
  /** Signal value that maps to the control's minimum. */
  inMin: number;
  /** Signal value that maps to the control's maximum. Swap with inMin to invert. */
  inMax: number;
}

export const signalById = (id: SignalId) =>
  SIGNALS.find(signal => signal.id === id) ?? SIGNALS[0];

export const readSignal = (frame: ArieFrame, id: SignalId) =>
  signalById(id).read(frame);

export const defaultPatch = (
  signal: SignalId,
  viewport?: { width: number; height: number }
): Patch => {
  if (signal === 'x')
    return { signal, inMin: 0, inMax: Math.max(1, viewport?.width ?? 1280) };
  if (signal === 'y')
    return { signal, inMin: 0, inMax: Math.max(1, viewport?.height ?? 800) };
  const source = signalById(signal);
  return { signal, inMin: source.min, inMax: source.max };
};

const stepDecimals = (step: number) =>
  step >= 1 ? 0 : Math.min(6, (String(step).split('.')[1] ?? '').length);

/** Map a live signal into a control's range, snapped to its step. */
export const driveValue = (
  signalValue: number,
  patch: Patch,
  param: RangeParam
): number => {
  const mapped = mapRange(
    signalValue,
    patch.inMin,
    patch.inMax,
    param.min,
    param.max
  );
  const snapped =
    param.min + Math.round((mapped - param.min) / param.step) * param.step;
  const clamped = Math.min(param.max, Math.max(param.min, snapped));
  return Number(clamped.toFixed(stepDecimals(param.step)));
};

export const EMPTY_PARAMS: Params = {};

/** JSX + CSS the export panel prepends while controls are patched. */
export const patchExport = (
  patches: Record<string, Patch>,
  ranges: Record<string, RangeParam>
): { jsx: string; css: string } => {
  const entries = Object.entries(patches).filter(([key]) => ranges[key]);
  if (entries.length === 0) return { jsx: '', css: '' };

  const bindings = entries.map(([key, patch]) => {
    const param = ranges[key];
    const source = signalById(patch.signal);
    return `const ${key} = mapRange(${source.expr}, ${patch.inMin}, ${patch.inMax}, ${param.min}, ${param.max}); // ${param.label}`;
  });

  const css = entries.map(([key, patch]) => {
    const param = ranges[key];
    const source = signalById(patch.signal);
    const span = patch.inMax - patch.inMin;
    if (span === 0) return `/* ${param.label}: input range is zero */`;
    const scale = (param.max - param.min) / span;
    const offset = param.min - patch.inMin * scale;
    const unit =
      param.unit === 'px' || param.unit === '°' || param.unit === '%'
        ? param.unit
        : '';
    return `/* ${param.label} follows ${source.label} */\n--${key}: calc(var(${source.css}) * ${trim(scale)}${unit} + ${trim(offset)}${unit});`;
  });

  return {
    jsx: `import { mapRange, useArieFrame } from 'arie-js';

const frame = useArieFrame();
${bindings.join('\n')}

// Snapshot below uses the values at copy time. Use the bindings above instead.
`,
    css: `\n/* Patches. Publish the inputs with useArieVars(ref, { pointer: true, scroll: true }). */\n${css.join('\n')}\n`,
  };
};

const trim = (value: number) => String(Number(value.toFixed(4)));
