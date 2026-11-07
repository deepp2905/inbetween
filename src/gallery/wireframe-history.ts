import { buildHistory, type Step } from '../demo/interpolate';

/** The homepage wireframe mock, one change per iteration. Booleans are 0/1 presence when interpolated. */
export interface WireframeDesign {
  radius: number; cardRadius: number;
  headline: boolean; subtitle: boolean; cta: boolean;
  thumbs: boolean; thumbTint: boolean; accent: boolean;
  progress: boolean; surface: boolean;
}

const initial: WireframeDesign = {
  radius: 2, cardRadius: 2,
  headline: false, subtitle: false, cta: false,
  thumbs: false, thumbTint: false, accent: false,
  progress: false, surface: false,
};

const step = (label: string, patch: Partial<WireframeDesign>): Step<WireframeDesign> => ({ label, patch, title: label, body: '', changes: [] });

const steps: Step<WireframeDesign>[] = [
  { ...step('Boxes and lines', {}), milestone: { label: 'First draft', kind: 'start' } },
  step('A real headline', { headline: true }),
  step('A supporting line', { subtitle: true }),
  step('Images, not crosses', { thumbs: true }),
  step('Softer cards', { cardRadius: 12 }),
  step('A primary action', { cta: true }),
  step('Colour in the thumbnails', { thumbTint: true }),
  { ...step('An accent colour', { accent: true }), milestone: { label: 'Accent', kind: 'turning-point' } },
  step('Showing progress', { progress: true }),
  step('Rounder window', { radius: 20 }),
  { ...step('A warmer surface', { surface: true }), milestone: { label: 'Finding its form', kind: 'refinement' } },
];

export const wireframeHistory = buildHistory('wireframe', initial, steps);
