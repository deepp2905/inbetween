// Small Web Audio engine for the inbetween sound set. No audio files, no dependencies.
//
//   play('tick', { gap: 40, at: index / (count - 1) });
//
// Browsers block audio until a user gesture; calls before the first pointerdown/keydown are no-ops.

import { sounds, type SoundName, type Voice } from './sounds';

export type PlayOptions = {
  /** Per-call volume multiplier. */
  gain?: number;
  /** Drop repeat calls of this sound within this many ms. Use on drags, scrubs and sliders. */
  gap?: number;
  /** Position 0–1 mapped to 0.8×–1.35× pitch, e.g. a slider's value. */
  at?: number;
};

const STORAGE_KEY = 'inbetween-sound';
/** Site-wide audio switch from Audio Settings: off hides the homepage's sound button and silences the site. */
const AUDIO_KEY = 'inbetween-audio';
/** The character + pitch applied to the whole site from /playground. */
const SITE_KEY = 'inbetween-sound-character';
const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchend'] as const;

let ctx: AudioContext | null = null;
let gestured = false;
let enabled = readEnabled();
let available = readAvailable();
/** Set while /playground is open: it plays even when the site's sound is switched off. Not persisted. */
let ignoreMute = false;
let volume = 1;
/** The set is voiced an octave down by default (tuned by ear in /playground). */
export const defaultPitch = 0.5;
let pitch = defaultPitch;

/** Global character controls; every value is a multiplier where 1 leaves the sounds as designed. Length defaults to 0.5 (tuned by ear in /playground). */
export type Character = {
  /** Attack time: low = crisp click, high = cushioned press. */
  softness: number;
  /** Filter cutoffs: low = muffled, high = airy. */
  brightness: number;
  /** Loudness of the 'bubble' glide layers relative to the tactile body. */
  bubble: number;
  /** Loudness of the noise "contact" layers. */
  texture: number;
  /** Durations, glides and offsets: low = short and tight, high = long and relaxed. */
  length: number;
};
export const defaultCharacter: Readonly<Character> = { softness: 1, brightness: 1, bubble: 1, texture: 1, length: 0.5 };
/** Every global control in one object: the shape presets and the site setting are stored in. */
export type SoundValues = Character & { pitch: number };
export const characterKeys = Object.keys(defaultCharacter) as (keyof Character)[];
export const defaultValues: Readonly<SoundValues> = { ...defaultCharacter, pitch: defaultPitch };
/** Range of each control, shared by the playground sliders and by anything read back from storage. */
export const valueBounds: Record<keyof SoundValues, readonly [number, number, number]> = {
  softness: [0.2, 5, 0.05], brightness: [0.3, 3, 0.05], bubble: [0, 2.5, 0.05], texture: [0, 4, 0.05], length: [0.4, 2.5, 0.05], pitch: [0.25, 1.5, 0.01],
};
/** Clamps every field into range, falling back to the default for anything missing or not a number. */
export function sanitizeValues(input: unknown): SoundValues {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  return Object.fromEntries((Object.keys(valueBounds) as (keyof SoundValues)[]).map(key => {
    const raw = source[key], [min, max] = valueBounds[key];
    return [key, typeof raw === 'number' && Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : defaultValues[key]];
  })) as SoundValues;
}
export const sameValues = (a: SoundValues, b: SoundValues) => (Object.keys(valueBounds) as (keyof SoundValues)[]).every(key => a[key] === b[key]);
const splitValues = ({ pitch, ...rest }: SoundValues): [Character, number] => [rest, pitch];

let site: Readonly<SoundValues> = readSite();
let character: Readonly<Character> = splitValues(site)[0];
pitch = site.pitch;
const lastPlayed = new Map<string, number>();
const listeners = new Set<() => void>();
let noise: AudioBuffer | null = null;

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return null; }
    // iOS: unlock fully with a silent sample, and keep playing with the ringer switch on silent.
    try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch { /* ignore */ }
    try { (navigator as Navigator & { audioSession?: { type: string } }).audioSession!.type = 'playback'; } catch { /* ignore */ }
  }
  if (ctx.state !== 'running') void ctx.resume();
  return ctx;
}

if (typeof window !== 'undefined') {
  const unlock = (event: Event) => {
    if (!event.isTrusted) return;
    gestured = true;
    if (context()?.state === 'running') for (const type of UNLOCK_EVENTS) window.removeEventListener(type, unlock, true);
  };
  for (const type of UNLOCK_EVENTS) window.addEventListener(type, unlock, true);
}

function readSite(): SoundValues {
  try { const raw = localStorage.getItem(SITE_KEY); return raw ? sanitizeValues(JSON.parse(raw)) : { ...defaultValues }; } catch { return { ...defaultValues }; }
}

function readAvailable() {
  try { return localStorage.getItem(AUDIO_KEY) !== 'off'; } catch { return true; }
}

function readEnabled() {
  try { return localStorage.getItem(STORAGE_KEY) !== 'off'; } catch { return true; }
}

const emit = () => listeners.forEach(fn => fn());

if (typeof window !== 'undefined') {
  // Applying in /playground updates any other open tab of the site straight away.
  window.addEventListener('storage', event => {
    if (event.key === SITE_KEY) { site = readSite(); [character, pitch] = splitValues(site); emit(); }
    else if (event.key === STORAGE_KEY) { enabled = readEnabled(); emit(); }
    else if (event.key === AUDIO_KEY) { available = readAvailable(); emit(); }
  });
}

export const soundSettings = {
  isEnabled: () => enabled,
  /** Whether the site has audio at all (the Audio Settings switch). Off: no sound button on the homepage and no sounds. */
  isAvailable: () => available,
  setAvailable(next: boolean) {
    available = next;
    try { localStorage.setItem(AUDIO_KEY, next ? 'on' : 'off'); } catch { /* ignore */ }
    emit();
  },
  /** Lets a page (the playground) stay audible while the site is muted; the mute choice itself is untouched. */
  setIgnoreMute(next: boolean) { ignoreMute = next; },
  setEnabled(next: boolean) {
    enabled = next;
    try { localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off'); } catch { /* ignore */ }
    emit();
  },
  getVolume: () => volume,
  setVolume(next: number) { volume = Math.max(0, next); emit(); },
  getPitch: () => pitch,
  setPitch(next: number) { pitch = Math.max(0.25, next); emit(); },
  getCharacter: () => character,
  setCharacter(next: Partial<Character>) { character = { ...character, ...next }; emit(); },
  resetCharacter() { character = defaultCharacter; emit(); },
  /** The values the whole site plays with (persisted). Live edits in /playground don't change this until applied. */
  getSite: () => site,
  applyToSite(next: SoundValues) {
    const clean = sanitizeValues(next);
    try { localStorage.setItem(SITE_KEY, JSON.stringify(clean)); } catch { return false; }
    site = clean;
    [character, pitch] = splitValues(clean);
    emit();
    return true;
  },
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
};

export function play(name: SoundName, options: PlayOptions = {}) {
  if (options.gap) {
    const now = performance.now();
    if (now - (lastPlayed.get(name) ?? -Infinity) < options.gap) return;
    lastPlayed.set(name, now);
  }
  playVoice(sounds[name].layers, options);
}

export function playVoice(voice: Voice, options: PlayOptions = {}) {
  // Audio Settings (ignoreMute) always previews; everywhere else needs site audio on and the visitor not muted.
  if ((!ignoreMute && (!available || !enabled)) || !gestured) return;
  const audio = context();
  if (!audio || audio.state !== 'running') return;
  const position = options.at === undefined ? 1 : 0.8 + Math.min(1, Math.max(0, options.at)) * 0.55;
  schedule(audio, voice, pitch * position, (options.gain ?? 1) * volume);
}

function schedule(audio: AudioContext, voice: Voice, pitchScale: number, gainScale: number) {
  const now = audio.currentTime;
  const { softness, brightness, bubble, texture, length } = character;
  for (const layer of voice) {
    const roleGain = layer.noise ? texture : layer.role === 'bubble' ? bubble : 1;
    if (roleGain <= 0) continue;
    const ms = layer.ms * length;
    const start = now + (layer.at ?? 0) * length / 1000;
    const end = start + ms / 1000;
    const glideEnd = layer.glide ? start + layer.glide * length / 1000 : end;

    let source: AudioScheduledSourceNode;
    let tail: AudioNode;
    if (layer.noise) {
      const buffer = audio.createBufferSource();
      buffer.buffer = noiseBuffer(audio);
      buffer.loop = true;
      const filter = audio.createBiquadFilter();
      filter.type = layer.noise;
      filter.frequency.setValueAtTime(layer.hz * pitchScale, start);
      if (layer.to) filter.frequency.exponentialRampToValueAtTime(layer.to * pitchScale, glideEnd);
      if (layer.q !== undefined) filter.Q.value = layer.q;
      buffer.connect(filter);
      source = buffer;
      tail = filter;
    } else {
      const osc = audio.createOscillator();
      osc.type = layer.wave ?? 'sine';
      osc.frequency.setValueAtTime(layer.hz * pitchScale, start);
      if (layer.to) osc.frequency.exponentialRampToValueAtTime(layer.to * pitchScale, glideEnd);
      source = osc;
      tail = osc;
    }

    if (layer.cut) {
      const lowpass = audio.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = Math.min(audio.sampleRate / 2 - 1, layer.cut * brightness);
      tail.connect(lowpass);
      tail = lowpass;
    }

    const env = audio.createGain();
    const peak = Math.max(0.0001, layer.gain * gainScale * roleGain);
    const attack = Math.min((layer.atk ?? 4) * softness / 1000, (ms / 1000) * 0.6);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(peak, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    tail.connect(env).connect(audio.destination);

    if (layer.noise) (source as AudioBufferSourceNode).start(start, Math.random() * 1.5);
    else source.start(start);
    source.stop(end + 0.02);
  }
}

function noiseBuffer(audio: AudioContext) {
  if (!noise || noise.sampleRate !== audio.sampleRate) {
    noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 2), audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}
