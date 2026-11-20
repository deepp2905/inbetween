# @inbetween/react

A small, component-agnostic timeline for scrubbing through a component's design history. You supply the revisions and a renderer; the timeline drives one continuous `position` and your component morphs to match.

> Not published to npm yet. Build it from the workspace root with `npm run build`, or make a local tarball with `npm pack --workspace @inbetween/react`.

Peer dependencies: `react` ≥ 18.2, `react-dom` ≥ 18.2, `framer-motion` ≥ 12. Icons come from Tabler.

## Quick start

```tsx
import { Journey } from '@inbetween/react';
import '@inbetween/react/styles.css';

<Journey
  title="Your component"
  revisions={revisions}
  renderRevision={(revision, context) => <YourComponent context={context} />}
/>
```

## Revisions

Each `Revision<T>` has:

| Field | Notes |
| --- | --- |
| `id` | Unique |
| `label` | Shown in tooltips and labels |
| `data: T` | Your design values. Keep them interpolatable: numbers, and booleans you treat as 0→1 presence |
| `story` | `{ title, body, changes, lesson? }`, kept as metadata |
| `date`, `hash`, `commitUrl`, `milestone` | Optional metadata, not rendered by the viewer |

Order revisions chronologically. Empty and single-revision histories are supported.

## The renderer

`renderRevision(revision, context)` receives the nearest revision and a context:

- `position`: a continuous, zero-based `MotionValue<number>`. `6.4` is 40% of the way from the 7th revision to the 8th.
- `revisions`: the ordered list.
- `reducedMotion`: the user's preference. Under reduced motion the viewer only lands on whole positions.
- `previewWeights` (optional): blend weights while a click jumps across several revisions, so a direct jump blends the two endpoints instead of flashing through every version between them.

Map `position` to styles with `useTransform`. Because it's a motion value, scrubbing updates styles without re-rendering React. **The renderer decides what interpolates;** the viewer never infers correspondences between arbitrary DOM, images or screens. A renderer that ignores `context` and returns a discrete snapshot is still valid.

Previews render inside an open Shadow DOM root, so include your component's CSS inside the renderer. Host styles don't enter the preview. Shadow DOM is a style boundary, not a security sandbox: render untrusted content in a sandboxed iframe.

## `Journey` props

| Prop | Notes |
| --- | --- |
| `title`, `description` | Accessible name and description |
| `revisions`, `renderRevision` | Required |
| `initialIndex` | Uncontrolled starting revision |
| `index` + `onIndexChange` | Controlled navigation; pass both |
| `settings` | `Partial<JourneySettings>` merged over `defaultSettingsFor(count)` |
| `toolbar` | A slot for your own control, such as a tweak-panel toggle |
| `controls` | Show play/pause and speed. Default `true` |
| `loop` | Ambient autoplay: plays forward, rewinds and repeats while on screen. Hover pauses it; a touch, drag or key press stops it |
| `paused` | Eases a `loop` to a stop where it is, and back up to speed when cleared |
| `hoverScrub` | Desktop only: the playhead follows the mouse over the timeline |
| `hint`, `onHintEnd` | A one-time intro that scrubs the timeline a few iterations forward and back |
| `onSound` | `(cue: 'tick' \| 'notch', detail?: { at })` for scrub ticks and speed changes. Silent by default; wire up sound or haptics yourself |
| `className` | |

Keyboard: arrows step one revision, Page Up/Down step five, Home/End jump to the ends.

## Settings

`defaultSettingsFor(count, phone?)` returns defaults that fit the history: 16 or more revisions (`LONG_HISTORY`) get a 960px ruler, 4 bars per version and a wider swell; phones (`PHONE_QUERY`, ≤ 760px) get thinner, tighter, shorter bars. `Journey` starts from these. `defaultSettings` is the base, and `sanitizeSettings(value)` validates and clamps untrusted input, such as values read from storage.

`JourneySettings` covers bar shape and swell (`barSpacing`, `barsPerRevision`, `barThickness`, `barRadius`, `maxBarHeight`, `restHeight`, `swellWidth`, `swellStrength`), the timeline (`timelineWidth`, `showLabels`, `barColor`, `playheadColor`), the rubber band past either end (`stretchMax`, `stretchResistance`, `stretchReach`, `stretchFalloff`, `stretchRelease`, `stretchBounce`, `stretchThinning`), drag detents (`detentStrength`) and preview layout (`previewHeight`, `scale`). See `types.ts` for what each one does.

## `TweakPanel`

An optional, controlled panel for tuning the timeline live.

```tsx
<TweakPanel settings={settings} onChange={setSettings} onClose={() => setOpen(false)} defaults={defaultSettingsFor(count)} />
```

It has **Timeline**, **Bars**, **Rubber band** and **Presets** sections. Every section can be copied as JSON or reset, and the footer copies or resets everything. `defaults` sets what Reset returns to. Named presets are saved to `localStorage` under `storageKey` (default `inbetween.presets.v1`), validated on read, and never synced, imported or exported. You own the panel's visibility.

## Tokens

The stylesheet includes CSS variables generated from `tokens.json`: a 4px spacing grid, a named radius scale, three shadow elevations and three easing curves. The same values are exported as numbers (`spacing`, `radius`, `sizes`, `shadows`) so a renderer can interpolate between tokenized endpoints.

## License

`UNLICENSED` for now, pending a release decision.
