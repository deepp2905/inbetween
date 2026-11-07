import { buildHistory, type Step } from '../interpolate';

export interface ContextDesign {
  radius: number; barHeight: number; barRadius: number;
  bigNumber: boolean; segmented: boolean; legend: boolean; chips: boolean;
  dark: boolean; glow: boolean; compact: boolean;
}

const initial: ContextDesign = {
  radius: 12, barHeight: 6, barRadius: 3,
  bigNumber: false, segmented: false, legend: false, chips: false,
  dark: false, glow: false, compact: false,
};

const steps: Step<ContextDesign>[] = [
  { label: 'A raw count', patch: {}, milestone: { label: 'First pass', kind: 'start' }, title: 'Exact, and hard to feel.', body: 'A sentence with two six-digit numbers and a thin bar. Correct, but you had to do arithmetic to know if you were in trouble.', changes: ['Token count and a thin progress bar'] },
  { label: 'A headline number', patch: { bigNumber: true }, title: 'Lead with the one number.', body: 'Abbreviating to 175.6K and making it large answered the real question first: how full is it?', changes: ['Large abbreviated usage', 'Quiet “of 200K” limit'] },
  { label: 'A thicker bar', patch: { barHeight: 16, barRadius: 4 }, title: 'A bar you can see from across the room.', body: 'At six pixels the bar was decoration. Thicker, it became the fastest way to read the meter.', changes: ['Increased the bar height'] },
  { label: 'What is using it?', patch: { segmented: true }, title: 'Usage has parts.', body: 'Splitting the bar by source showed that chat history, not files, was filling the window.', changes: ['Segments for chat, files, tools, system, and memory'], lesson: 'A total invites a question; a breakdown answers it.' },
  { label: 'A key for the colors', patch: { legend: true }, title: 'Colors need names.', body: 'Five colors with no labels were a puzzle. A small legend made each segment readable.', changes: ['Inline legend with color dots'] },
  { label: 'Matching the app', patch: { dark: true }, milestone: { label: 'Dark surface', kind: 'turning-point' }, title: 'It lives in a dark tool.', body: 'The meter sits inside a dark editor. A light card glowed like a notification; a dark surface made it part of the interface.', changes: ['Dark card and backdrop', 'Brighter segment colors on dark'] },
  { label: 'Legend as chips', patch: { chips: true }, title: 'Labels you could tap later.', body: 'Pill-shaped chips grouped each dot with its label and left room to become filters.', changes: ['Chip-style legend items'] },
  { label: 'A glowing bar', patch: { glow: true, barHeight: 28, barRadius: 6 }, milestone: { label: 'HUD mode', kind: 'experiment' }, title: 'It started to look like a game.', body: 'A glow and glossy highlight made the bar feel exciting, but a context meter should feel calm, not urgent.', changes: ['Outer glow', 'Glossy highlight'], lesson: 'Effects change the emotional tone, not just the look.' },
  { label: 'Calm, but bigger', patch: { glow: false, barHeight: 42, barRadius: 8 }, title: 'Size instead of shine.', body: 'Dropping the glow and making the bar taller kept the presence without the alarm.', changes: ['Removed glow and gloss', 'Taller bar with softer corners'] },
  { label: 'Something to do about it', patch: { compact: true }, title: 'An exit, right where you need it.', body: 'When the meter is nearly full, the next step is compacting. The action now sits beside the title.', changes: ['“Compact” action'] },
  { label: 'Settled corners', patch: { radius: 20 }, milestone: { label: 'For now', kind: 'refinement' }, title: 'One calm object.', body: 'A rounder card matched the pill chips and the button, so every shape in the meter speaks the same language.', changes: ['Larger card radius'] },
];

export const contextHistory = buildHistory('context', initial, steps);
