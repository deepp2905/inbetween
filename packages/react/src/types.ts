import type { ReactNode } from 'react';
import type { MotionValue } from 'framer-motion';

export interface Iteration<T = unknown> {
  id: string;
  label: string;
  date?: string;
  hash?: string;
  commitUrl?: string;
  milestone?: { label: string; kind: 'start' | 'experiment' | 'turning-point' | 'refinement' };
  /** What changed and why. Optional: the viewer reads only `label` and `data`. */
  story?: { title: string; body: string; changes: string[]; lesson?: string };
  /** Where this iteration came from, e.g. a commit hash or "chat". Agents fill it in so a history can be audited. */
  source?: string;
  /** True when the values were inferred rather than read from a commit or snapshot. */
  reconstructed?: boolean;
  data: T;
}

/** Interaction moments a host can attach sound (or haptics) to. */
export type SoundCue = 'tick' | 'notch';
/** `at` is a 0–1 position: the version for `tick`, the speed for `notch`. */
export type SoundHandler = (cue: SoundCue, detail?: { at?: number }) => void;

export interface TimelineProps<T> {
  title: string;
  description?: string;
  iterations: readonly Iteration<T>[];
  renderIteration: (iteration: Iteration<T>, context: TimelineContext<T>) => ReactNode;
  initialIndex?: number;
  /** Pass index and onIndexChange together for a controlled viewer. */
  index?: number;
  onIndexChange?: (index: number) => void;
  className?: string;
  settings?: Partial<TimelineSettings>;
  toolbar?: ReactNode;
  /** When true, play the one-time intro hint: scrub a few iterations forward and back. */
  hint?: boolean;
  /** Called once the hint finishes, is interrupted, or is skipped (reduced motion). */
  onHintEnd?: () => void;
  /** Called on scrub ticks, play/pause and speed changes so the host can play sounds. Silent by default. */
  onSound?: SoundHandler;
  /** Show the play button and speed options under the ruler. Default true. */
  controls?: boolean;
  /** Ambient autoplay: plays forward, rewinds and repeats while on screen. Hovering pauses it; a touch, drag or key press stops it. */
  loop?: boolean;
  /** Desktop only: the playhead follows the mouse while it is over the timeline, with the drag's detents and ticks. */
  hoverScrub?: boolean;
  /**
   * `card` (default): a self-sized panel whose preview is `previewHeight` tall; content that doesn't fit is scaled down, never clipped.
   * `fill`: fills its parent (give the parent a height); the preview takes the space left above the timeline.
   */
  layout?: 'card' | 'fill';
  /** Render the preview inside a Shadow DOM root (default) so its CSS and the viewer's can't leak into each other. Turn off when the renderer isolates itself, e.g. with an iframe. */
  isolate?: boolean;
  /** Holds the `loop` wherever the playhead is (e.g. while the pointer is over the host's section); it resumes from there when false. */
  paused?: boolean;
}

export interface TimelineSettings {
  previewHeight: number;
  scale: number;
  /** Gap between neighbouring bars, in px. */
  barSpacing: number;
  /** Decorative bars drawn between each pair of iterations. */
  barsPerIteration: number;
  barThickness: number;
  barRadius: number;
  /** Height of the tallest (active) bar, in px. */
  maxBarHeight: number;
  /** Resting bar height as a fraction of the max height. */
  restHeight: number;
  /** How many iterations on each side rise with the active bar. */
  swellWidth: number;
  /** 0 keeps every bar at rest height; 1 lifts the active bar to full height. */
  swellStrength: number;
  /** Upper limit for the timeline width, in px. */
  timelineWidth: number;
  showLabels: boolean;
  barColor: string;
  playheadColor: string;
  /** Rubber band: furthest the ruler stretches past either end while dragging, in px. 0 turns it off. */
  stretchMax: number;
  /** How hard the stretch resists the drag: higher needs a longer pull to approach the max. */
  stretchResistance: number;
  /** Share of the ruler, from the pulled edge inward, that stretches. */
  stretchReach: number;
  /** Falloff exponent inside the reach: higher piles more of the spread onto the bars nearest the edge. */
  stretchFalloff: number;
  /** Spring-back time on release, in ms. */
  stretchRelease: number;
  /** Spring-back bounce on release, 0 to 1. */
  stretchBounce: number;
  /** How much shorter a bar gets when it has moved the full max stretch, 0 to 1. Bars that move less thin less. */
  stretchThinning: number;
  /** Detents: how strongly the playhead catches on each bar while dragging, 0 (smooth) to 1 (almost a hard step). */
  detentStrength: number;
}

export interface TimelineContext<T> {
  /** Continuous, zero-based position. Renderers interpolate their own compatible properties. */
  position: MotionValue<number>;
  iterations: readonly Iteration<T>[];
  reducedMotion: boolean;
  /** Blend weights for direct click transitions; scrubbing blends adjacent iterations. */
  previewWeights?: MotionValue<readonly number[]>;
}
