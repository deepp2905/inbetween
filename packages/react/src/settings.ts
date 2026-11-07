import type { JourneySettings } from './types';

export const defaultSettings: Readonly<JourneySettings> = {
  previewHeight: 560, scale: 1, mode: 'easing', duration: 280,
  stiffness: 400, damping: 36, mass: 1,
  easing: 'ease-out', x1: 0.19, y1: 1, x2: 0.22, y2: 1,
};

export const easingCurves = {
  'ease-out': [0.19, 1, 0.22, 1],
  'ease-in-out': [0.645, 0.045, 0.355, 1],
  linear: [0, 0, 1, 1],
} as const;

export const settingBounds = {
  previewHeight: [240, 900, 10], scale: [0.5, 1.6, 0.05], duration: [0, 1200, 10],
  stiffness: [40, 1000, 10], damping: [5, 100, 1], mass: [0.1, 3, 0.1],
  x1: [0, 1, 0.01], y1: [-1, 2, 0.01], x2: [0, 1, 0.01], y2: [-1, 2, 0.01],
} as const;

/** Validate untrusted localStorage data, including every nested setting. */
export function sanitizeSettings(value: unknown): JourneySettings {
  const result = { ...defaultSettings };
  if (!value || typeof value !== 'object') return result;
  const source = value as Record<string, unknown>;
  for (const key of Object.keys(settingBounds) as (keyof typeof settingBounds)[]) {
    const n = source[key];
    if (typeof n === 'number' && Number.isFinite(n)) result[key] = Math.max(settingBounds[key][0], Math.min(settingBounds[key][1], n));
  }
  if (source.mode === 'easing' || source.mode === 'spring') result.mode = source.mode;
  if (['ease-out', 'ease-in-out', 'linear', 'custom'].includes(String(source.easing))) result.easing = source.easing as JourneySettings['easing'];
  if (result.easing !== 'custom') {
    const [x1, y1, x2, y2] = easingCurves[result.easing];
    Object.assign(result, { x1, y1, x2, y2 });
  }
  return result;
}
