# inbetween

A minimal microsite for the messy middle: one component, thirty-one iterations, and a timeline that lets you feel the changes.

**React · TypeScript · Framer Motion · Tabler Icons.** Neutral grays, shared 4px spacing tokens, and a rounded radius scale.

## Run locally

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. This address is a local Vite development server, not public hosting. The GitHub repository stores the source. `?v=8` opens a particular iteration; navigation updates the query parameter.

## The experience

- A single isolated project-card preview, with no dashboard chrome or decision sidebar.
- A continuous ruler timeline, play/pause, iteration count, and playback speed.
- One persistent component instance: corners, padding, type, surface, shadows, and content presence interpolate as you scrub.
- Direct manipulation while dragging. Playback, keyboard jumps, and release settling use configurable easing or spring physics.
- A collapsed-by-default tweak panel. On desktop it sits alongside the preview; on small screens it stacks below it.
- Reduced motion uses discrete saved states. Keyboard arrows step one iteration; Page Up/Down step five; Home/End select the bounds.
- Playback is user initiated, interruptible, and stops at the last iteration or when the page is hidden.

The 31 project-card revisions and notes are illustrative data. Transitional values are visual interpolation between saved endpoints, not additional historical versions.

## Tweak panel

Sections open one at a time.

| Section | Controls |
| --- | --- |
| Bars | Spacing, bars per version, thickness, corner radius, max height, resting height |
| Swell | Width and strength of the rise around the active bar |
| Timeline | Max width, version labels on/off, bar and playhead colors |
| Rubber band | Max stretch, resistance, reach, edge bias, thinning, release time and bounce for dragging past either end |
| Layout | Preview-area height and independent component scale |
| Presets | Name, save/update, apply, and delete browser-local presets |

Every setting can be copied or reset. Section actions copy/reset the section; footer actions copy the complete configuration as JSON or reset all values. Resetting values preserves saved presets.

Presets persist in this browser under `inbetween.presets.v1`. A matching preset name updates that preset. They are not synchronized, exported, or imported. Stored data is validated and bounded before use; unavailable storage and clipboard operations report failure in the panel.

Movement between selections uses one fixed 280ms ease-out transition (slightly longer for longer jumps). The panel opens and closes without layout animation.

## Separation and reuse

```text
packages/react/src/
  Journey.tsx          Generic timeline and transport
  IsolatedPreview.tsx Persistent Shadow DOM preview boundary
  TweakPanel.tsx       Controlled settings UI and browser-local presets
  settings.ts          Defaults, curves, bounds, and preset validation
  types.ts             Public generic contracts
  tokens.json          Shared source of truth for spacing and radii
  tokens.ts            Numeric tokens for animatable endpoints
  tokens.css           Generated CSS custom properties
  styles.css           Scoped viewer and panel styles
src/
  App.tsx              Minimal composition, settings state, and deep links
  demo/history.ts      Ordered revisions and tokenized design endpoints
  demo/ProjectCard.tsx  Independent continuous-morph renderer
  demo/project-card.css The sample component's own styles
scripts/
  generate-tokens.mjs   CSS token generation and 4px-grid validation
```

The viewer has no dependency on Fieldnotes or a Git provider. Each preview lives in an open Shadow DOM root so its CSS is separate from the interface. Include preview CSS in the renderer, as the demo does; host application styles deliberately do not enter the preview. Shadow DOM is a style boundary, not a security sandbox. Use sandboxed iframe content for untrusted previews.

## Local package API

The provisional package `@inbetween/react` builds as ESM with TypeScript declarations and an exported stylesheet. It has **not been published to npm**.

```tsx
import { Journey, TweakPanel, defaultSettings } from '@inbetween/react';
import '@inbetween/react/styles.css';

<Journey
  title="Your component"
  revisions={revisions}
  settings={settings}
  renderRevision={(revision, context) => (
    <YourMorphingComponent
      revision={revision}
      position={context.position}
      revisions={context.revisions}
      reducedMotion={context.reducedMotion}
    />
  )}
/>
```

`context.position` is a continuous, zero-based Framer Motion `MotionValue<number>`. A renderer uses `useTransform` to map it to compatible properties. The renderer decides what can interpolate; the viewer does not infer DOM correspondences for arbitrary components or screenshots. Existing renderers that only use the first `revision` argument still work as discrete snapshots. `context.reducedMotion` identifies the preference; the viewer rounds pointer values and removes autonomous interpolation under reduced motion.

Revisions require unique IDs, labels, data, and a story record (kept as metadata, not shown in the minimal viewer). Optional milestone and commit metadata remain available to consuming applications. Empty and single-revision histories are supported. Supply `index` and `onIndexChange` together for controlled navigation, or use `initialIndex` for an uncontrolled viewer. `toolbar` accepts a local React control such as the tweak toggle.

`TweakPanel` accepts `settings`, `onChange`, `onClose`, and an optional namespaced `storageKey`. It is independent of the component renderer. The demo owns settings state and panel visibility.

## Design tokens

Edit `packages/react/src/tokens.json`, then regenerate CSS:

```sh
npm run tokens
```

Spacing uses a 4px grid. Radii use named tokens from tight through round/panel and pill. CSS spacing and radii reference custom properties; animated endpoints reference the same numeric tokens. The generator validates spacing multiples. Intermediate motion naturally produces fractional values between these endpoints.

The sample injects token CSS inside its isolated preview. Shared token definitions do not couple the viewer to any particular component. Typography, strokes, control dimensions, and editable motion parameters are independent from the spacing scale.

## Build and verify

```sh
npm run build
npm pack --workspace @inbetween/react --dry-run
```

The root build regenerates tokens, type-checks the project, builds the microsite into `dist/`, and builds the library into `packages/react/dist/`. Browser testing is handled by the project owner. Do not run Playwright unless explicitly requested. An optional suite is available in `tests/`; it is not executed by the build.

Tests cover actual fractional property interpolation, persistent preview DOM, pointer settling, keyboard and reduced-motion behavior, layout controls, copy/reset actions, saved presets across reloads, storage validation, playback interruption, and narrow-screen overflow.

To create a local installable tarball after building, run `npm pack --workspace @inbetween/react`.

## Scope

Git ingestion, historical builds, screenshot capture, hosted account storage, public deployment, and npm publication are separate integrations. This prototype demonstrates the interaction and reusable renderer boundary. The included project card is a visual sample, not an application that opens a real project. The package remains `UNLICENSED` pending a release decision.
