import { buildHistory, type Step } from '../demo/interpolate';

/** The homepage wireframe mock: grey rectangles only, morphing in size, layout and modality.
 *  Booleans are 0/1 presence when interpolated. */
export interface WireframeDesign {
  radius: number; cardRadius: number;
  headlineWidth: number; headlineHeight: number; twoLines: boolean;
  button: boolean; textButton: boolean; icon: boolean;
  thumbHeight: number; metaWidth: number; avatar: boolean;
}

const initial: WireframeDesign = {
  radius: 12, cardRadius: 6,
  headlineWidth: 180, headlineHeight: 18, twoLines: true,
  button: false, textButton: false, icon: false,
  thumbHeight: 66, metaWidth: 114, avatar: false,
};

const step = (label: string, patch: Partial<WireframeDesign>): Step<WireframeDesign> => ({ label, patch, title: label, body: '', changes: [] });

const steps: Step<WireframeDesign>[] = [
  { ...step('Boxes and lines', {}), milestone: { label: 'First draft', kind: 'start' } },
  step('A bigger headline', { headlineWidth: 236, headlineHeight: 26 }),
  step('One line of copy', { twoLines: false }),
  step('A primary button', { button: true }),
  { ...step('Button becomes a text link', { textButton: true }), milestone: { label: 'Quieter action', kind: 'turning-point' } },
  step('An icon beside it', { icon: true }),
  step('Taller images', { thumbHeight: 84 }),
  step('Shorter meta', { metaWidth: 72 }),
  step('Avatars on cards', { avatar: true }),
  step('Softer cards', { cardRadius: 14 }),
  { ...step('Rounder window', { radius: 20 }), milestone: { label: 'Finding its form', kind: 'refinement' } },
];

export const wireframeHistory = buildHistory('wireframe', initial, steps);
