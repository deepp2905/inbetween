import { useEffect, useMemo } from 'react';
import { isMotionValue, useTransform, type MotionValue } from 'framer-motion';
import type { Revision, RevisionRenderContext } from './types';

/*
 * Helpers a renderer (usually written by an agent) uses to morph one persistent component through its history.
 * A revision's `data` holds the design values that changed. They interpolate by type:
 *   number  → linear blend between neighbouring revisions
 *   boolean → 0…1 "presence", so elements fade, grow or colour-mix in instead of popping
 *   colour  → blended in RGBA (any hex or rgb()/rgba(); other CSS colours fall back to color-mix())
 *   other strings (copy, icon names, layout modes) → the nearer revision's value, switching halfway
 */

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Keys of `T` whose values can be read from the timeline. */
export type FieldKey<T> = Extract<{ [K in keyof T]: T[K] extends number | boolean | string ? K : never }[keyof T], string>;
/** Keys of `T` that interpolate to a number (numbers and booleans). */
export type NumericKey<T> = Extract<{ [K in keyof T]: T[K] extends number | boolean ? K : never }[keyof T], string>;
/** A field's value on the timeline: numbers and booleans become numbers, strings stay strings. */
export type FieldValue<V> = V extends string ? string : number;

type Rgba = [number, number, number, number];

const hexPattern = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const rgbPattern = /^rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)(?:[\s,/]+([\d.]+%?))?\s*\)$/i;

/** Parse hex (#rgb, #rgba, #rrggbb, #rrggbbaa) or rgb()/rgba(). Returns null for anything else. */
export function parseColor(value: string): Rgba | null {
  const text = value.trim();
  const hex = hexPattern.exec(text);
  if (hex) {
    let digits = hex[1];
    if (digits.length <= 4) digits = digits.split('').map(d => d + d).join('');
    const n = (i: number) => parseInt(digits.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), digits.length === 8 ? n(6) / 255 : 1];
  }
  const rgb = rgbPattern.exec(text);
  if (rgb) {
    const channel = (part: string) => part.endsWith('%') ? parseFloat(part) * 2.55 : parseFloat(part);
    const alpha = rgb[4] === undefined ? 1 : rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : parseFloat(rgb[4]);
    return [channel(rgb[1]), channel(rgb[2]), channel(rgb[3]), clamp01(alpha)];
  }
  return null;
}

export const isColorString = (value: unknown): value is string =>
  typeof value === 'string' && (parseColor(value) !== null || /^(hsla?|hwb|lab|lch|oklab|oklch|color)\(/i.test(value.trim()));

const formatRgba = ([r, g, b, a]: Rgba) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${+a.toFixed(3)})`;

/** Mix two CSS colours, `t` from 0 (all `a`) to 1 (all `b`). Exact for hex and rgb(); other formats use color-mix(). */
export function mixColor(a: string, b: string, t: number): string {
  const k = clamp01(t);
  if (k === 0) return a;
  if (k === 1) return b;
  const x = parseColor(a), y = parseColor(b);
  if (x && y) return formatRgba(x.map((v, i) => v + (y[i] - v) * k) as Rgba);
  return `color-mix(in oklab, ${a}, ${b} ${+(k * 100).toFixed(2)}%)`;
}

/** Mix two #rrggbb colours with optional alpha on either end. Kept for renderers written against the demo helpers. */
export function mix(a: string, b: string, t: number, alphaA = 1, alphaB = 1) {
  const x = parseColor(a) ?? [0, 0, 0, 1], y = parseColor(b) ?? [0, 0, 0, 1];
  const k = clamp01(t);
  const rgb = x.slice(0, 3).map((v, i) => v + (y[i] - v) * k);
  return formatRgba([rgb[0], rgb[1], rgb[2], alphaA + (alphaB - alphaA) * k]);
}

type Sample = number | string;

/** The field's value at a continuous position, or blended from per-revision weights during a direct jump. */
function sampleField(values: readonly unknown[], at: number, weights?: readonly number[]): Sample {
  if (!values.length) return 0;
  const kind = typeof values[0];
  if (weights && weights.length === values.length) {
    const active = weights.map((w, i) => [w, i] as const).filter(([w]) => w > 1e-6);
    if (kind === 'number' || kind === 'boolean') return active.reduce((sum, [w, i]) => sum + w * Number(values[i]), 0);
    const colors = active.map(([, i]) => typeof values[i] === 'string' ? parseColor(values[i] as string) : null);
    if (colors.length && colors.every(Boolean)) {
      const total = active.reduce((sum, [w]) => sum + w, 0) || 1;
      return formatRgba([0, 1, 2, 3].map(c => active.reduce((sum, [w], j) => sum + w * colors[j]![c], 0) / total) as Rgba);
    }
    // Two colours the parser can't read (oklch, named, var()): let the browser blend them.
    if (active.length === 2 && active.every(([, i]) => isColorString(values[i]) || typeof values[i] === 'string')) {
      const [[wa, ia], [wb, ib]] = active;
      const [a, b] = [String(values[ia]), String(values[ib])];
      if (a === b) return a;
      if (isColorString(a) && isColorString(b)) return mixColor(a, b, wb / (wa + wb));
    }
    const heaviest = active.reduce((best, item) => item[0] > best[0] ? item : best, active[0] ?? [1, 0]);
    return String(values[heaviest[1]]);
  }
  const p = Math.max(0, Math.min(values.length - 1, Number.isFinite(at) ? at : 0));
  const lower = Math.floor(p), upper = Math.min(values.length - 1, lower + 1), f = p - lower;
  const a = values[lower], b = values[upper];
  if (typeof a === 'number' || typeof a === 'boolean') return Number(a) + (Number(b) - Number(a)) * f;
  if (typeof a === 'string' && typeof b === 'string') {
    if (a === b) return a;
    if (isColorString(a) && isColorString(b)) return mixColor(a, b, f);
    return f < 0.5 ? a : b;
  }
  return String(f < 0.5 ? a : b);
}

/** Sample a value at the timeline position, or blend endpoints during a direct click transition. */
export function usePreviewValue(position: MotionValue<number>, weights: MotionValue<readonly number[]> | undefined, sample: (index: number) => number) {
  return useTransform(() => {
    const blend = weights?.get();
    return blend ? blend.reduce((total, weight, index) => total + weight * sample(index), 0) : sample(position.get());
  });
}

export function useField<T, K extends FieldKey<T>>(context: RevisionRenderContext<T>, key: K): MotionValue<FieldValue<T[K]>>;
export function useField<T, K extends FieldKey<T>>(position: MotionValue<number>, revisions: readonly Revision<T>[], key: K, weights?: MotionValue<readonly number[]>): MotionValue<FieldValue<T[K]>>;
/**
 * One design field as a live motion value. Pass the render context: `useField(context, 'radius')`.
 * Numbers and booleans give numbers; strings give strings (colours blend, other text switches halfway).
 * Call it unconditionally, in the same order every render, like any hook.
 */
export function useField<T>(...args: unknown[]): MotionValue<number | string> {
  const [position, revisions, key, weights] = isMotionValue(args[0])
    ? args as [MotionValue<number>, readonly Revision<T>[], keyof T, MotionValue<readonly number[]> | undefined]
    : [(args[0] as RevisionRenderContext<T>).position, (args[0] as RevisionRenderContext<T>).revisions, args[1] as keyof T, (args[0] as RevisionRenderContext<T>).previewWeights];
  const values = useMemo(() => revisions.map(r => r.data[key]), [revisions, key]);
  return useTransform(() => sampleField(values, position.get(), weights?.get()));
}

/**
 * Several fields at once: `const { radius, padding } = useFields(context, ['radius', 'padding'])`.
 * The key list must be the same on every render (write it inline as a literal).
 */
export function useFields<T, const K extends readonly FieldKey<T>[]>(context: RevisionRenderContext<T>, keys: K): { [P in K[number]]: MotionValue<FieldValue<T[P]>> } {
  const result: Record<string, unknown> = {};
  // A fixed-length, fixed-order key list keeps the hook order stable.
  for (const key of keys) result[key] = useField(context, key); // eslint-disable-line react-hooks/rules-of-hooks
  return result as unknown as { [P in K[number]]: MotionValue<FieldValue<T[P]>> };
}

/** `priceBlue` → `--inb-price-blue`: the CSS custom property a field is written to. */
export const cssVariableName = (key: string) => `--inb-${key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase()}`;

/** Every field that can live in CSS: numbers and booleans (unitless numbers) and colours. Other strings stay in JS. */
function cssFields<T>(revisions: readonly Revision<T>[]) {
  const first = revisions[0]?.data as Record<string, unknown> | undefined;
  if (!first || typeof first !== 'object') return [];
  return Object.keys(first).filter(key => revisions.every(r => {
    const value = (r.data as Record<string, unknown>)[key];
    return typeof value === 'number' || typeof value === 'boolean' || isColorString(value);
  }));
}

/** The CSS custom properties for every field at a position: `{ '--inb-radius': '14.2', '--inb-accent': 'rgba(…)' }`. */
export function cssVariablesAt<T>(revisions: readonly Revision<T>[], position: number, weights?: readonly number[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of cssFields(revisions)) {
    const value = sampleField(revisions.map(r => (r.data as Record<string, unknown>)[key]), position, weights);
    out[cssVariableName(key)] = typeof value === 'number' ? String(+value.toFixed(4)) : value;
  }
  return out;
}

/**
 * Writes every field to `element` as a CSS custom property on each frame, so a component can morph from CSS alone:
 * `border-radius: calc(var(--inb-radius, 20) * 1px)`. The fallback is the shipped value, so production is unaffected.
 */
export function useCssVariables<T>(context: RevisionRenderContext<T>, element: { current: HTMLElement | null }) {
  const { position, revisions, previewWeights } = context;
  useEffect(() => {
    const write = () => {
      const target = element.current;
      if (!target) return;
      for (const [name, value] of Object.entries(cssVariablesAt(revisions, position.get(), previewWeights?.get()))) target.style.setProperty(name, value);
    };
    write();
    const stop = [position.on('change', write), previewWeights?.on('change', write)];
    return () => stop.forEach(off => off?.());
  }, [element, position, previewWeights, revisions]);
}

/** One step of a history: a patch over the previous design, plus what changed and where it came from. */
export interface HistoryStep<T> {
  label: string;
  patch: Partial<T>;
  story?: Revision<T>['story'];
  milestone?: Revision<T>['milestone'];
  date?: string;
  hash?: string;
  commitUrl?: string;
  source?: string;
  reconstructed?: boolean;
}

/**
 * Fold patches into an ordered history, so it reads like a changelog: each step lists only what changed.
 * `initial` must hold every field with its first value; later steps can never add a field.
 */
export function buildHistory<T extends object>(prefix: string, initial: T, steps: readonly HistoryStep<T>[]): Revision<T>[] {
  let design = { ...initial };
  return steps.map((step, index) => {
    design = { ...design, ...step.patch };
    const { patch: _patch, ...meta } = step;
    return { ...meta, id: `${prefix}-${String(index + 1).padStart(2, '0')}`, data: { ...design } };
  });
}

export interface HistoryIssue { level: 'error' | 'warning'; revision?: string; message: string }

/** Problems that would break or mislead a timeline. The viewer shows these in development. */
export function validateHistory<T>(revisions: readonly Revision<T>[]): HistoryIssue[] {
  const issues: HistoryIssue[] = [];
  if (!Array.isArray(revisions)) return [{ level: 'error', message: 'revisions must be an array.' }];
  if (!revisions.length) issues.push({ level: 'warning', message: 'The history is empty.' });
  const ids = new Set<string>();
  const firstData = revisions[0]?.data as Record<string, unknown> | undefined;
  const keys = firstData && typeof firstData === 'object' ? Object.keys(firstData) : [];
  revisions.forEach((revision, index) => {
    const name = revision?.id ?? `#${index + 1}`;
    if (!revision || typeof revision.id !== 'string' || !revision.id) issues.push({ level: 'error', revision: name, message: 'Missing id.' });
    else if (ids.has(revision.id)) issues.push({ level: 'error', revision: name, message: 'Duplicate id.' });
    else ids.add(revision.id);
    if (!revision?.label) issues.push({ level: 'warning', revision: name, message: 'Missing label.' });
    const data = revision?.data as Record<string, unknown> | undefined;
    if (!data || typeof data !== 'object') { issues.push({ level: 'error', revision: name, message: 'data must be an object.' }); return; }
    for (const key of keys) {
      const value = data[key], first = firstData![key];
      if (value === undefined) issues.push({ level: 'error', revision: name, message: `Missing field "${key}". Every revision needs every field.` });
      else if (typeof value !== typeof first) issues.push({ level: 'error', revision: name, message: `Field "${key}" is a ${typeof value} here but a ${typeof first} in the first revision.` });
      else if (typeof value === 'number' && !Number.isFinite(value)) issues.push({ level: 'error', revision: name, message: `Field "${key}" is not a finite number.` });
    }
    for (const key of Object.keys(data)) if (!keys.includes(key)) issues.push({ level: 'warning', revision: name, message: `Field "${key}" is not in the first revision, so it is ignored.` });
  });
  return issues;
}
