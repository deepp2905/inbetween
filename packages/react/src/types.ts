import type { ReactNode } from 'react';
import type { MotionValue } from 'framer-motion';

export interface Revision<T = unknown> {
  id: string;
  label: string;
  date?: string;
  hash?: string;
  commitUrl?: string;
  milestone?: { label: string; kind: 'start' | 'experiment' | 'turning-point' | 'refinement' };
  story: { title: string; body: string; changes: string[]; lesson?: string };
  data: T;
}

export interface JourneyProps<T> {
  title: string;
  description?: string;
  revisions: readonly Revision<T>[];
  renderRevision: (revision: Revision<T>, context: RevisionRenderContext<T>) => ReactNode;
  initialIndex?: number;
  /** Pass index and onIndexChange together for a controlled viewer. */
  index?: number;
  onIndexChange?: (index: number) => void;
  className?: string;
  settings?: Partial<JourneySettings>;
  toolbar?: ReactNode;
  /** When true, play the one-time intro hint: scrub a few iterations forward and back. */
  hint?: boolean;
  /** Called once the hint finishes, is interrupted, or is skipped (reduced motion). */
  onHintEnd?: () => void;
}

export interface JourneySettings {
  previewHeight: number;
  scale: number;
  /** Gap between neighbouring bars, in px. */
  barSpacing: number;
  /** Decorative bars drawn between each pair of revisions. */
  barsPerRevision: number;
  barThickness: number;
  barRadius: number;
  /** Height of the tallest (active) bar, in px. */
  maxBarHeight: number;
  /** Resting bar height as a fraction of the max height. */
  restHeight: number;
  /** How many revisions on each side rise with the active bar. */
  swellWidth: number;
  /** 0 keeps every bar at rest height; 1 lifts the active bar to full height. */
  swellStrength: number;
  /** Upper limit for the timeline width, in px. */
  timelineWidth: number;
  showLabels: boolean;
  barColor: string;
  playheadColor: string;
}

export interface RevisionRenderContext<T> {
  /** Continuous, zero-based position. Renderers interpolate their own compatible properties. */
  position: MotionValue<number>;
  revisions: readonly Revision<T>[];
  reducedMotion: boolean;
  /** Blend weights for direct click transitions; scrubbing blends adjacent revisions. */
  previewWeights?: MotionValue<readonly number[]>;
}
