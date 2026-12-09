import { useMemo } from 'react';
import { useTransform, type MotionValue } from 'framer-motion';
import type { Iteration } from '@inbetween-kit/react';

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Fields a renderer can interpolate: numbers, and booleans treated as 0/1 presence. */
export type NumericKey<T> = { [K in keyof T]: T[K] extends number | boolean ? K : never }[keyof T];

/** Sample a value at the timeline position, or blend endpoints during a direct click transition. */
export function usePreviewValue(position: MotionValue<number>, weights: MotionValue<readonly number[]> | undefined, sample: (index: number) => number) {
  return useTransform(() => {
    const blend = weights?.get();
    return blend ? blend.reduce((total, weight, index) => total + weight * sample(index), 0) : sample(position.get());
  });
}

/** Continuous value of one design field, linearly interpolated between saved iterations. */
export function useField<T>(position: MotionValue<number>, iterations: readonly Iteration<T>[], key: NumericKey<T>, weights?: MotionValue<readonly number[]>) {
  const values = useMemo(() => iterations.map(r => Number(r.data[key])), [iterations, key]);
  return usePreviewValue(position, weights, index => {
    const p = Math.max(0, Math.min(values.length - 1, index));
    const lower = Math.floor(p);
    return values[lower] + ((values[Math.ceil(p)] ?? values[lower]) - values[lower]) * (p - lower);
  });
}

/** Mix two #rrggbb colors; alpha (0–1) is optional on either end. */
export function mix(a: string, b: string, t: number, alphaA = 1, alphaB = 1) {
  const parse = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [parse(a), parse(b)];
  const k = clamp01(t);
  const [r, g, bl] = x.map((v, i) => Math.round(v + (y[i] - v) * k));
  return `rgba(${r},${g},${bl},${+(alphaA + (alphaB - alphaA) * k).toFixed(3)})`;
}

export type Step<T> = {
  label: string;
  patch: Partial<T>;
  milestone?: Iteration<T>['milestone'];
  title: string;
  body: string;
  changes: string[];
  lesson?: string;
};

/** Fold cumulative patches into an ordered iteration history. */
export function buildHistory<T>(prefix: string, initial: T, steps: Step<T>[], dates: [string, string] = ['Nov 04', 'Nov 05']): Iteration<T>[] {
  let design = initial;
  const split = Math.ceil(steps.length / 2);
  return steps.map((step, index) => {
    design = { ...design, ...step.patch };
    return {
      id: `${prefix}-${String(index + 1).padStart(2, '0')}`,
      label: step.label,
      date: index < split ? dates[0] : dates[1],
      milestone: step.milestone,
      story: { title: step.title, body: step.body, changes: step.changes, lesson: step.lesson },
      data: { ...design },
    };
  });
}
