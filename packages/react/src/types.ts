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
}

export interface JourneySettings {
  previewHeight: number;
  scale: number;
  mode: 'easing' | 'spring';
  duration: number;
  stiffness: number;
  damping: number;
  mass: number;
  easing: 'ease-out' | 'ease-in-out' | 'linear' | 'custom';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface RevisionRenderContext<T> {
  /** Continuous, zero-based position. Renderers interpolate their own compatible properties. */
  position: MotionValue<number>;
  revisions: readonly Revision<T>[];
  reducedMotion: boolean;
}
