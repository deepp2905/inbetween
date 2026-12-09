import type { SoundHandler } from '@inbetween-kit/react';
import { play } from './engine';

/** Per-cue repeat limits, so dense drags and slider sweeps don't machine-gun. */
const GAPS: Partial<Record<Parameters<SoundHandler>[0], number>> = { tick: 40, notch: 35 };

/** Plugs the sound set into Timeline `onSound`. Cue names match sound names one-to-one. */
export const playCue: SoundHandler = (cue, detail) => play(cue, { at: detail?.at, gap: GAPS[cue] });
