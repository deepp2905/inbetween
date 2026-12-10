import type { TimelineSettings } from './types';

export const defaultSettings: Readonly<TimelineSettings> = {
  previewHeight: 560, scale: 1,
  barSpacing: 16, barsPerIteration: 8, barThickness: 2, barRadius: 4,
  maxBarHeight: 114, restHeight: 0.15, swellWidth: 1.6, swellStrength: 1,
  timelineWidth: 720, showLabels: true,
  barColor: '#858585', playheadColor: '#333333',
  stretchMax: 64, stretchResistance: 8, stretchReach: 0.32, stretchFalloff: 4, stretchRelease: 280, stretchBounce: 0, stretchThinning: 0,
  detentStrength: 1,
};

export const settingBounds = {
  previewHeight: [240, 900, 10], scale: [0.5, 1.6, 0.05],
  barSpacing: [1, 24, 0.5], barsPerIteration: [1, 8, 1], barThickness: [1, 8, 0.5], barRadius: [0, 4, 0.5],
  maxBarHeight: [24, 160, 2], restHeight: [0.05, 0.8, 0.01],
  swellWidth: [0.5, 12, 0.1], swellStrength: [0, 1, 0.05], timelineWidth: [320, 1400, 10],
  stretchMax: [0, 120, 1], stretchResistance: [0.25, 16, 0.05], stretchReach: [0.05, 1, 0.01], stretchFalloff: [1, 6, 0.5],
  stretchRelease: [80, 800, 10], stretchBounce: [0, 0.6, 0.05], stretchThinning: [0, 1, 0.01],
  detentStrength: [0, 1, 0.05],
} as const;

/** From this many iterations the ruler gets wider (960px), with fewer bars per version and a wider swell. */
export const LONG_HISTORY = 16;
/** Phone layout, matching the 760px breakpoint in styles.css. */
export const PHONE_QUERY = '(max-width: 760px)';

/** On phones, from this many iterations the ruler gets fewer bars per version and a wider swell. */
export const PHONE_LONG_HISTORY = 20;

/**
 * The phone ruler: a 640px max width, 4px spacing and 60px bars. Short histories get 4 bars per version and a 1.6 swell;
 * 20 or more iterations get 2 bars per version and a 6.4 swell.
 */
export function phoneSettingsFor(count: number): Partial<TimelineSettings> {
  const long = count >= PHONE_LONG_HISTORY;
  return {
    barSpacing: 4, barThickness: 2, maxBarHeight: 60, timelineWidth: 640,
    barsPerIteration: long ? 2 : 4, swellWidth: long ? 6.4 : 1.6,
  };
}

/**
 * Defaults that fit a timeline of `count` iterations: 16 or more get a 960px max width, 4 bars per version and a 6.4 swell,
 * and phones (or `phone: true`) get the phone ruler instead (see phoneSettingsFor). Timeline starts from these; pass the same to
 * TweakPanel's `defaults` so Reset returns to them.
 */
export function defaultSettingsFor(count: number, phone = isPhone()): TimelineSettings {
  return {
    ...defaultSettings,
    ...(count >= LONG_HISTORY ? { swellWidth: 6.4, barsPerIteration: 4, timelineWidth: 960 } : {}),
    ...(phone ? phoneSettingsFor(count) : {}),
  };
}

export function isPhone() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches;
}

const colorPattern = /^(#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|var)\(.{1,90}\)|[a-z]{3,20})$/i;

/** Any CSS colour: hex, rgb(), hsl(), oklch(), a named colour or a custom property. Uses the browser's own parser when it can. */
export function isColor(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim() || value.length > 100) return false;
  const text = value.trim();
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function') return CSS.supports('color', text) || /^var\(--[\w-]+(,.{1,80})?\)$/.test(text);
  return colorPattern.test(text);
}

/** Validate untrusted localStorage data, including every nested setting. */
export function sanitizeSettings(value: unknown): TimelineSettings {
  const result = { ...defaultSettings };
  if (!value || typeof value !== 'object') return result;
  const source = { ...(value as Record<string, unknown>) };
  // Presets saved before the rename stored this setting as barsPerRevision.
  if (source.barsPerIteration === undefined && typeof source.barsPerRevision === 'number') source.barsPerIteration = source.barsPerRevision;
  for (const key of Object.keys(settingBounds) as (keyof typeof settingBounds)[]) {
    const n = source[key];
    if (typeof n === 'number' && Number.isFinite(n)) result[key] = Math.max(settingBounds[key][0], Math.min(settingBounds[key][1], n));
  }
  if (typeof source.showLabels === 'boolean') result.showLabels = source.showLabels;
  if (isColor(source.barColor)) result.barColor = source.barColor.trim();
  if (isColor(source.playheadColor)) result.playheadColor = source.playheadColor.trim();
  return result;
}
