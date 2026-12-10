# @inbetween-kit/react

Scrub through how a React component or screen evolved. Your coding agent builds the timeline for you: it reads the history from git and your chat, makes the component morph, and adds a development-only page at `localhost:<port>/timeline/<name>`. The page shows your real component, a timeline you can drag, play and pause, speed controls and a tweak panel.

## Quick start: let your agent do it

Paste this into Claude Code, Cursor, Codex or any coding agent, inside your project:

```text
Add an inbetween timeline to this project, so I can scrub through how one of my components or screens evolved.

1. Install the latest version as a dev dependency with this project's package manager: npm i -D @inbetween-kit/react@latest (or the pnpm, yarn or bun equivalent). If the install fails, stop and tell me.
2. Read node_modules/@inbetween-kit/react/AGENTS.md and follow every step in it. If you can't open that file, read https://unpkg.com/@inbetween-kit/react/AGENTS.md instead.
3. If it isn't obvious which component or screen I mean, ask me before you start. Ask about anything else that's ambiguous too.

When you're done, give me the localhost link to the timeline.
```

The agent:
- asks which component or screen you mean, if that isn't obvious
- collects every iteration from git and the conversation, and flags anything it had to reconstruct
- writes the history and makes the component morph (production output stays identical)
- adds the route, checks it works, and gives you the link

The full instructions ship in [AGENTS.md](./AGENTS.md), versioned with the package.

Requirements: React 18.2+ or 19, `framer-motion` 12+, and a dev server (Vite, Next.js, React Router, Remix or CRA). There are no other runtime dependencies.

## What you get

`/timeline/<name>` is a plain white full-screen page, drawn above your app's own layout:
- **Your component, live.** It renders inside your app (in an iframe of the same route), so your CSS, Tailwind, fonts and providers apply. Components show at their natural size; screens lay out at 1440×900 like a browser window. Anything that doesn't fit is scaled down, never clipped.
- **The timeline:** drag the playhead, click any bar, use the arrow keys, or press play at 0.5×, 1× or 2×. The component morphs continuously between iterations rather than swapping.
- **The tweak panel:** tune bar density, swell, colours and the rubber band live. Copy values or save presets.
- **History checks:** problems in the history (missing fields, duplicate ids) appear in a red box, and the header shows how many iterations were reconstructed.

`/timeline` lists every timeline in the project.

## Doing it by hand

### 1. Write the history

```ts
import { buildHistory } from '@inbetween-kit/react';

export const cardHistory = buildHistory('card', { radius: 4, padding: 16, badge: false, accent: '#6b7280' }, [
  { label: 'First pass', patch: {}, source: 'a1b2c3d' },
  { label: 'Roomier', patch: { radius: 12, padding: 24 }, source: 'd4e5f6a' },
  { label: 'Badge and brand colour', patch: { badge: true, accent: '#0b3cf0' }, source: 'chat' },
]);
```

`data` values interpolate by type:
- numbers blend linearly
- booleans become 0 to 1 presence
- colours blend (exactly for hex and rgb(); `color-mix()` for the rest)
- other strings switch halfway between iterations

The last iteration should equal the shipped component.

### 2. Make the component morph

**With CSS variables** (no JavaScript needed). Every number, boolean and colour field is written to `--inb-<kebab-key>` around the component. Use the shipped value as the fallback, and production stays unchanged:

```css
.card  { border-radius: calc(var(--inb-radius, 12) * 1px); padding: calc(var(--inb-padding, 24) * 1px); }
.badge { opacity: var(--inb-badge, 1); }
.cta   { background: var(--inb-accent, #0b3cf0); }
```

**With hooks:** `useField(context, 'radius')` and `useFields(context, ['radius', 'padding'])` return framer-motion values. `mixColor(a, b, t)` blends any two CSS colours.

### 3. Register it and add the route

```tsx
'use client';
import { defineTimeline, TimelineRoute } from '@inbetween-kit/react';

const timelines = [defineTimeline({ name: 'card', iterations: cardHistory, render: () => <Card /> })];
export default function Timelines() { return <TimelineRoute timelines={timelines} />; }
```

Mount `<Timelines />` on a catch-all `/timeline/*` route, in development only. [AGENTS.md](./AGENTS.md) has the snippets for Next.js (App and Pages Router), React Router, Remix and Vite.

`defineTimeline` options:

| Option | Notes |
| --- | --- |
| `name` | URL slug |
| `title` | Shown in the corner. Defaults to the name. |
| `kind` | `'component'` (default) or `'screen'` |
| `width`, `height` | Layout size. Screens default to 1440×900. |
| `background` | White for components; the page's own background for screens |
| `iterations` | The history |
| `render(context)` | Renders the one persistent component |
| `settings` | Starting timeline settings |

`TimelineRoute` takes `timelines`, plus optional `basePath` (default `/timeline`) and `pathname`.

## Lower-level pieces

The route is built on components you can use directly, for example to put a timeline inside a page of your own.

### `Timeline`

```tsx
import { Timeline } from '@inbetween-kit/react';
import '@inbetween-kit/react/styles.css';

<Timeline title="Card" iterations={iterations} renderIteration={(iteration, context) => <Card context={context} />} />
```

| Prop | Notes |
| --- | --- |
| `title`, `description` | Accessible name and description |
| `iterations`, `renderIteration` | Required |
| `layout` | `'card'` (default): a self-sized panel whose preview scales down to fit `previewHeight`. `'fill'`: fills its parent. |
| `isolate` | Render the preview in a Shadow DOM root. Default `true`. |
| `initialIndex` | Uncontrolled starting iteration |
| `index` + `onIndexChange` | Controlled navigation; pass both |
| `settings` | `Partial<TimelineSettings>`, merged over `defaultSettingsFor(count)` |
| `toolbar` | A slot for your own control, such as a tweak-panel toggle |
| `controls` | Show play/pause and speed. Default `true`. |
| `loop`, `paused`, `hoverScrub` | Ambient autoplay, easing it to a stop, and following the mouse |
| `hint`, `onHintEnd` | A one-time intro that scrubs the timeline forward and back |
| `onSound` | `(cue: 'tick' \| 'notch', detail?: { at })` for scrub ticks and speed changes. Silent by default. |

`renderIteration` receives a context:
- `position`: a continuous `MotionValue<number>`
- `iterations`
- `reducedMotion`
- `previewWeights`: blend weights during a direct jump

Keyboard: the arrow keys step one iteration, Page Up/Down step five, and Home/End jump to the ends. Under reduced motion, the viewer lands only on whole iterations.

### `TweakPanel`

```tsx
<TweakPanel settings={settings} onChange={setSettings} onClose={close} defaults={defaultSettingsFor(count)} />
```

It has Timeline, Bars, Rubber band and Presets sections, with copy and reset on each. Presets are saved to `localStorage` under `storageKey`. `portalContainer` sets where its toast renders.

### Settings and helpers

- `defaultSettingsFor(count, phone?)`: defaults sized to the history, with a 960px ruler and a wider swell from 16 iterations, and a phone ruler (640px, 60px bars; 4 bars per version, or 2 with a wider swell from 20 iterations)
- `sanitizeSettings(value)`: validates untrusted input
- `isColor(value)`: checks for any CSS colour
- `validateHistory(iterations)`: lists problems in a history
- `cssVariablesAt(iterations, position)` and `useCssVariables(context, ref)`: the `--inb-*` values
- `spacing`, `radius`, `sizes`, `shadows`: design tokens as numbers

## License

MIT © [Deep Patel](https://deeepatel.com)
