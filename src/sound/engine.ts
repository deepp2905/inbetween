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
const UNLOCK_EVENTS = ['pointerdown', 'keydown', 'touchend'] as const;

let ctx: AudioContext | null = null;
let gestured = false;
let enabled = readEnabled();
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
let character: Readonly<Character> = defaultCharacter;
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

function readEnabled() {
  try { return localStorage.getItem(STORAGE_KEY) !== 'off'; } catch { return true; }
}

const emit = () => listeners.forEach(fn => fn());

export const soundSettings = {
  isEnabled: () => enabled,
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
  if (!enabled || !gestured) return;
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
