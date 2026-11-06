import type { ReactNode } from 'react';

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
  renderRevision: (revision: Revision<T>) => ReactNode;
  initialIndex?: number;
  /** Pass index and onIndexChange together for a controlled viewer. */
  index?: number;
  onIndexChange?: (index: number) => void;
  className?: string;
}
