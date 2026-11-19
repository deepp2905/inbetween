import type { SoundHandler } from '@inbetween/react';
import { play } from './engine';

/** Per-cue repeat limits, so dense drags and slider sweeps don't machine-gun. */
const GAPS: Partial<Record<Parameters<SoundHandler>[0], number>> = { tick: 40, notch: 35, overshoot: 200 };

/** Plugs the sound set into Journey / TweakPanel `onSound`. Cue names match sound names one-to-one. */
export const playCue: SoundHandler = (cue, detail) => play(cue, { at: detail?.at, gap: GAPS[cue] });
