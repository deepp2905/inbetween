// inbetween sound set: soft tactile presses with a bubbly lift.
//
// How they're built:
// - Tactile body: a short, low sine (150–250 Hz) through a low-pass, with a fast attack and a
//   slight downward bend, like pressing into something padded.
// - Texture: a very quiet band-passed noise transient (a few ms) for the "contact" of a finger.
// - Bubble: a mid sine (500–1500 Hz) that glides *up* quickly, the way a bubble's pitch rises as
//   it pops free. Used on the moments that confirm something: release, open, copy, save.

export type Layer = {
  /** Start frequency in Hz (oscillator pitch, or filter centre for noise). */
  hz: number;
  /** End frequency; glides exponentially from hz. */
  to?: number;
  /** Glide length in ms (defaults to the whole layer). */
  glide?: number;
  /** Layer length in ms. */
  ms: number;
  /** Peak gain. Keep to roughly 0.002–0.06. */
  gain: number;
  wave?: OscillatorType;
  /** Use white noise through this filter instead of an oscillator. */
  noise?: BiquadFilterType;
  q?: number;
  /** Low-pass cutoff in Hz, applied after the source. */
  cut?: number;
  /** Attack in ms (capped at 60% of ms). */
  atk?: number;
  /** Start offset in ms. */
  at?: number;
  /** 'bubble' marks the rising/falling glide layers the Bubble character control scales. Untagged tones are the tactile body; noise layers are texture. */
  role?: 'bubble';
};

export type Voice = readonly Layer[];

const defineSounds = <K extends string>(map: Record<K, { label: string; use: string; layers: Voice }>) => map;

/** Same voice, shifted: `pitch` scales every frequency (and filter, to keep the timbre), `speed` < 1 shortens every timing. */
const retune = (voice: Voice, pitch: number, speed: number, gain = 1): Voice => voice.map(layer => ({
  ...layer,
  hz: layer.hz * pitch,
  to: layer.to && layer.to * pitch,
  cut: layer.cut && layer.cut * pitch,
  ms: layer.ms * speed,
  glide: layer.glide && layer.glide * speed,
  atk: layer.atk && layer.atk * speed,
  at: layer.at && layer.at * speed,
  gain: layer.gain * gain,
}));

const OPEN: Voice = [
  { hz: 200, ms: 40, gain: 0.025, wave: 'sine', cut: 700, atk: 2 },
  { hz: 380, to: 760, glide: 90, ms: 150, gain: 0.04, wave: 'sine', cut: 2400, atk: 6, role: 'bubble' },
  { hz: 760, to: 1140, glide: 60, ms: 110, gain: 0.012, wave: 'sine', cut: 3000, atk: 8, at: 60, role: 'bubble' },
];

export const sounds = defineSounds({
  grab: {
    label: 'Grab',
    use: 'Press the playhead',
    layers: [
      { hz: 220, to: 160, glide: 25, ms: 70, gain: 0.05, wave: 'sine', cut: 900, atk: 2 },
      { hz: 1800, ms: 14, gain: 0.006, noise: 'bandpass', q: 2, atk: 1 },
    ],
  },
  tick: {
    label: 'Tick',
    use: 'Scrub past a version, arrow keys',
    layers: [
      { hz: 880, to: 1040, glide: 14, ms: 32, gain: 0.022, wave: 'sine', cut: 2600, atk: 1.5 },
      { hz: 3200, ms: 8, gain: 0.003, noise: 'bandpass', q: 4, atk: 0.5 },
    ],
  },
  release: {
    label: 'Release',
    use: 'Let go, snap to a version',
    layers: [
      { hz: 180, to: 130, glide: 40, ms: 110, gain: 0.045, wave: 'sine', cut: 800, atk: 3 },
      { hz: 620, to: 900, glide: 45, ms: 90, gain: 0.022, wave: 'sine', cut: 2400, atk: 4, at: 35, role: 'bubble' },
    ],
  },
  overshoot: {
    label: 'Overshoot',
    use: 'Rubber-band past either end',
    layers: [
      { hz: 300, to: 190, ms: 200, gain: 0.03, wave: 'triangle', cut: 700, atk: 30 },
      { hz: 150, to: 110, ms: 220, gain: 0.025, wave: 'sine', cut: 500, atk: 40 },
    ],
  },
  toggleOn: {
    label: 'Toggle on',
    use: 'Turn sound on',
    layers: [
      { hz: 240, to: 180, glide: 20, ms: 55, gain: 0.045, wave: 'sine', cut: 1000, atk: 2 },
      { hz: 700, to: 1050, glide: 30, ms: 70, gain: 0.024, wave: 'sine', cut: 2600, atk: 3, at: 22, role: 'bubble' },
    ],
  },
  toggleOff: {
    label: 'Toggle off',
    use: 'Turn sound off',
    layers: [
      { hz: 240, to: 170, glide: 20, ms: 55, gain: 0.045, wave: 'sine', cut: 1000, atk: 2 },
      { hz: 820, to: 560, glide: 30, ms: 70, gain: 0.02, wave: 'sine', cut: 2000, atk: 3, at: 22, role: 'bubble' },
    ],
  },
  open: {
    label: 'Open',
    use: 'Drawer opens',
    layers: OPEN,
  },
  close: {
    label: 'Close',
    use: 'Drawer closes',
    // The open bubble again, a third higher, twice as quick and a touch quieter: a light pop rather than a drop.
    layers: retune(OPEN, 1.25, 0.5, 0.85),
  },
  copy: {
    label: 'Copy',
    use: 'Copy prompt, command or values',
    layers: [
      { hz: 620, to: 880, glide: 22, ms: 60, gain: 0.03, wave: 'sine', cut: 2600, atk: 2, role: 'bubble' },
      { hz: 880, to: 1240, glide: 22, ms: 80, gain: 0.028, wave: 'sine', cut: 3000, atk: 2, at: 75, role: 'bubble' },
    ],
  },
  notch: {
    label: 'Notch',
    use: 'Speed, play/pause, tweak toggle',
    layers: [
      { hz: 1300, to: 1500, glide: 10, ms: 22, gain: 0.014, wave: 'sine', cut: 3200, atk: 1 },
      { hz: 4000, ms: 6, gain: 0.002, noise: 'bandpass', q: 5, atk: 0.5 },
    ],
  },
  save: {
    label: 'Save',
    use: 'Save a preset',
    layers: [
      { hz: 200, ms: 50, gain: 0.02, wave: 'sine', cut: 700, atk: 2 },
      { hz: 520, to: 780, glide: 30, ms: 80, gain: 0.03, wave: 'sine', cut: 2400, atk: 2, role: 'bubble' },
      { hz: 780, to: 1170, glide: 30, ms: 90, gain: 0.028, wave: 'sine', cut: 2800, atk: 2, at: 70, role: 'bubble' },
      { hz: 1170, to: 1560, glide: 40, ms: 220, gain: 0.02, wave: 'sine', cut: 3200, atk: 3, at: 140, role: 'bubble' },
    ],
  },
  delete: {
    label: 'Delete',
    use: 'Delete a preset',
    layers: [
      { hz: 160, to: 90, glide: 60, ms: 140, gain: 0.055, wave: 'sine', cut: 500, atk: 3 },
      { hz: 900, ms: 30, gain: 0.006, noise: 'lowpass', atk: 2 },
    ],
  },
});

export type SoundName = keyof typeof sounds;
export const soundNames = Object.keys(sounds) as SoundName[];
