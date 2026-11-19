// Saved sound presets for /playground. Built-ins ship with the site; your own live in browser storage.

import { defaultValues, sanitizeValues, type SoundValues } from './engine';

export type SoundPreset = { id: string; name: string; settings: SoundValues; builtIn?: boolean };

const STORAGE_KEY = 'inbetween-sound-presets';
const LIMIT = 50;

export const builtInPresets: readonly SoundPreset[] = [
  { id: 'builtin-default', name: 'Default', settings: { ...defaultValues }, builtIn: true },
  { id: 'builtin-bubbly', name: 'Bubbly', settings: { softness: 1, brightness: 1, bubble: 1, texture: 1, length: 0.4, pitch: 1 }, builtIn: true },
  // Short, crisp and dry, like a good key switch: a faster attack and more finger "contact" noise,
  // the bubble glides pulled back (not off, or copy and save, which are mostly bubble, go faint),
  // a hair darker, and pitched a touch lower so the body reads as a thump rather than a beep.
  { id: 'builtin-tactile', name: 'Tactile', settings: { softness: 0.5, brightness: 0.9, bubble: 0.5, texture: 1.6, length: 0.42, pitch: 0.45 }, builtIn: true },
];

function read(): SoundPreset[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, LIMIT).flatMap((item: unknown) => {
      if (!item || typeof item !== 'object') return [];
      const p = item as Record<string, unknown>;
      if (typeof p.id !== 'string' || typeof p.name !== 'string' || !p.name.trim()) return [];
      return [{ id: p.id.slice(0, 100), name: p.name.slice(0, 60), settings: sanitizeValues(p.settings) }];
    });
  } catch { return []; }
}

let saved = read();
let all: readonly SoundPreset[] = [...builtInPresets, ...saved];
const listeners = new Set<() => void>();
const emit = () => { all = [...builtInPresets, ...saved]; listeners.forEach(fn => fn()); };

if (typeof window !== 'undefined') window.addEventListener('storage', event => { if (event.key === STORAGE_KEY) { saved = read(); emit(); } });

function persist(next: SoundPreset[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { return false; }
  saved = next;
  emit();
  return true;
}

export type SaveResult = { ok: true; preset: SoundPreset; updated: boolean } | { ok: false; reason: string };

export const soundPresets = {
  /** Built-ins first, then saved presets in the order they were made. Stable between changes, for useSyncExternalStore. */
  list: () => all,
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  /** Saves under `name`, replacing a saved preset with the same name (case-insensitive). Built-in names are reserved. */
  save(name: string, settings: SoundValues): SaveResult {
    const clean = name.trim().slice(0, 60);
    if (!clean) return { ok: false, reason: 'Give your preset a name' };
    const key = clean.toLowerCase();
    if (builtInPresets.some(p => p.name.toLowerCase() === key)) return { ok: false, reason: `${clean} is a built-in preset. Pick another name` };
    const existing = saved.find(p => p.name.toLowerCase() === key);
    if (!existing && saved.length >= LIMIT) return { ok: false, reason: 'Delete a preset before saving another' };
    const preset = { id: existing?.id ?? crypto.randomUUID(), name: clean, settings: sanitizeValues(settings) };
    const next = existing ? saved.map(p => p.id === existing.id ? preset : p) : [...saved, preset];
    return persist(next) ? { ok: true, preset, updated: !!existing } : { ok: false, reason: 'Browser storage unavailable. Preset not saved.' };
  },
  remove(id: string) { return persist(saved.filter(p => p.id !== id)); },
};
