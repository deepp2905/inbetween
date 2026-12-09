# inbetween

**See the messy middle of your designs.** → [inbetween.deeepatel.com](https://inbetween.deeepatel.com)

Finished designs hide the work. A Figma file or a shipped component shows you the last frame, never the drafts, detours and dead ends that got it there. I built inbetween to make that middle visible: a timeline you can scrub, play and *feel*, driving one live component as it morphs through every saved iteration.

It is two things in one repo:

- **`@inbetween-kit/react`** (`packages/react`): a small, component-agnostic timeline viewer. It knows nothing about the thing it's showing.
- **The microsite** (`src/`): the homepage gallery, four example components, a synthesized sound set, Audio Settings and a feedback page. It's the library's first real consumer.

React 19 · TypeScript · Vite · Framer Motion · Tabler Icons · DM Sans + IBM Plex Mono.

---

## The core idea: one component, never swapped

Most version-history UIs put screenshots side by side, or crossfade between them. I wanted the opposite: **a single persistent component whose design values are interpolated as the playhead moves.** At position `6.4` you are looking at a real component that is 40% of the way from version 7 to version 8. Corners, padding, type, shadows and colour are all mid-flight.

How that works:

1. **History is data.** Each example has a `history.ts`: an ordered list of iterations, each with a label, a short story (title, body, what changed, an optional lesson) and a `data` object of plain numbers and booleans: `radius`, `padding`, `notch: true`, `blue: true`.
2. **Patches, not snapshots.** `buildHistory()` in [src/demo/interpolate.ts](src/demo/interpolate.ts) folds small patches like `{ notch: true }` into cumulative designs, so a history reads like a changelog instead of thirty copies of the same object.
3. **Position is a float.** The timeline exposes `position` as a Framer Motion `MotionValue<number>`, not React state.
4. **The renderer interpolates.** `useField(position, iterations, 'radius')` linearly blends a numeric field between neighbouring iterations. Booleans become 0→1 *presence*, so an element grows, fades or colour-mixes in instead of popping. `mix()` blends hex colours, alpha included.
5. **Isolation.** Every preview renders inside an open Shadow DOM root ([IsolatedPreview.tsx](packages/react/src/IsolatedPreview.tsx)), so the component's CSS and the viewer's CSS can't leak into each other. An error boundary catches a broken iteration.

Because all of this runs on motion values, scrubbing doesn't re-render React per frame. It only writes styles.

One deliberate boundary: **the renderer decides what can interpolate.** The viewer never guesses DOM correspondences between arbitrary screens or images. That's what keeps the morph honest.

---

## The timeline, in detail

The ruler ([Timeline.tsx](packages/react/src/Timeline.tsx)) is where most of the craft lives. It's a row of thin bars, several per version, and every one of them reacts to the playhead.

### The swell

Bars near the playhead rise on a **Gaussian curve**, `exp(-((p - at) / spread)²)`, so "now" reads as a soft hill rather than a hard marker. Major bars (one per version) rise to full height; the decorative bars between them peak at 80%. Opacity follows a slightly narrower curve (`spread × 0.95`), so the hill is brightest at the crest. Bars are memoised, because a long jump crosses many iterations and only the hovered state actually changes.

### Direct manipulation

- The playhead tracks the pointer **1:1**. No lag, no smoothing on the way in.
- The drag catches on each bar through a **detent curve**: between two bars, the playhead follows a sigmoid `fᵏ / (fᵏ + (1−f)ᵏ)`. It holds near each bar and snaps quickly through the middle, like a notched knob, but stays mathematically continuous so the swell and the preview never jump.
- Clicking a far bar **blends directly between the two endpoints** instead of flashing through every version in between. The renderer gets blend weights (`previewWeights`) for exactly this.
- Playback and keyboard jumps use one calm **280ms ease-out** (`cubic-bezier(0.19, 1, 0.22, 1)`), stretched slightly for longer jumps.
- The cursor closes into a fist the moment you press the playhead, before the drag even starts.

### Rubber band

Drag past either end and the ruler stretches like elastic: a resistance curve that approaches its max but never reaches it. Only the reach nearest the pulled edge moves, with a falloff exponent that piles most of the spread onto the edge bars, and those bars thin as they're pulled, like a band under tension. On release it springs back in 280ms with no bounce, so the edge never reads as springy. **The value itself never leaves the range;** only the ruler stretches. Every one of these parameters is tunable in the tweak panel.

### Smaller touches

- **Tooltip** rides a fixed 12px gap above the hovered bar, rising and falling with the swell. It hides while you drag.
- **Transport pill**: play/pause plus 0.5× / 1× / 2× in one control. Playback is always user-started, interruptible, and stops at the end or when the tab is hidden.
- **First-open hint.** The first example you open each visit, the *timeline only* (not the preview) glides forward to v8 and back, 800ms each way on an ease-in-out. It teaches scrubbing without a tooltip or a coach mark, and any touch interrupts it.
- **Length- and device-aware defaults.** `defaultSettingsFor(count, phone)` gives histories of 16+ iterations a wider 960px ruler, fewer bars per version and a wider swell; phones get thinner, tighter, shorter bars. Consumers shouldn't need to know a 12-step and a 31-step history want different rulers.
- **Embedding modes**: `controls`, `loop` (ambient autoplay that rewinds on an ease-in-out), `paused` (eases the loop to a stop over ~0.5s and back up over ~0.8s with exponential time constants, instead of cutting) and `hoverScrub`.

### Accessibility

- Arrow keys step one iteration, Page Up/Down step five, Home/End jump to the bounds.
- The focus ring shows on the playhead for keyboard focus only, and hides after a mouse or touch press.
- Under `prefers-reduced-motion` the timeline uses discrete saved states, drops the rubber band and the hint, and keeps fades while removing scale and movement.

---

## The microsite

Top to bottom, [src/App.tsx](src/App.tsx):

1. **Logo.** Five bars, each a live spring (stiffness 400, damping 8), integrated with semi-implicit Euler in substeps. A click just adds velocity, left to right 50ms apart, so the wave is interruptible. Spam-clicking stacks smoothly but stays bounded, because each kick shrinks with how far the bar is already stretched.
2. **Hero.** "The messy *[timeline]* middle of your designs." The headline contains a small animated timeline of its own.
3. **Gallery.** Four examples, previewed at their natural width and only ever scaled *down*:
   - **Train ticket**: 12 steps. Becomes a ticket at v7 when the notches cut in; goes "too loud" with a red badge at v10 and gets pulled back.
   - **Context meter**
   - **Music player**
   - **Project card**: 31 iterations, to show the ruler handling real volume.
4. **Drawer.** A tile opens a full-width bottom sheet with the live component and its timeline. Drag the handle to dismiss: it closes past 25% of its height (capped at 180px) or on a flick over 500px/s, and the exit spring inherits your release velocity. Otherwise it springs back.
5. **Wireframe section.** A low-fi grey screen evolving on a real, looping `Timeline`. It loops only while your pointer is outside the section, and you drag to take over.
6. **Get started.** `npm install @inbetween-kit/react` and a **Copy prompt** button. The prompt ([src/gallery/prompt.ts](src/gallery/prompt.ts)) tells a coding agent how to add a timeline to your own component: list 8 to 14 iterations, model them as interpolatable numbers, write one persistent renderer.
7. **Footer.** Audio Settings and Write feedback.

`/playground` (Audio Settings) and `/feedback` are lazy-loaded so the homepage bundle stays small.

### Sound

There are **no audio files**. Every sound is synthesized with Web Audio at play time ([src/sound](src/sound)). The character I was after was *soft tactile presses with a bubbly lift*:

- **Body**: a short, low sine (150–250Hz) through a low-pass, with a fast attack and a slight downward bend, like pressing into something padded.
- **Texture**: a few milliseconds of very quiet band-passed noise, the "contact" of a finger.
- **Bubble**: a mid sine that glides *up* quickly, the way a bubble's pitch rises as it pops free. Reserved for moments that confirm something: open, copy, save.

Scrub ticks pitch up with position (0.8× to 1.35×) and are rate-limited. While dragging they land on every bar when you move slowly and every fourth bar when you move fast, so a fast fling doesn't turn into a buzz. The speed notch is pitched by speed, and closing the drawer is shorter and higher than opening it.

**Audio Settings** lets you audition every sound, reshape them all at once (softness, brightness, bubble, texture, length, pitch), start from built-in presets (Default, Bubbly, Tactile) or save your own, apply one to the whole site, and flip a site-wide audio switch that also hides the homepage sound button.

### Craft details that are easy to miss

- **Type**: DM Sans for UI, IBM Plex Mono for numbers and code; `tabular-nums` wherever values change, so digits don't jitter while scrubbing; `text-wrap: balance` on headings and `pretty` on body copy.
- **Tokens**: one JSON source of truth for a 4px spacing grid, a named radius scale (tight → panel → pill), three shadow elevations and three easing curves. Interpolation naturally produces fractional values *between* tokenized endpoints; the endpoints themselves stay on the grid.
- **Page width** is locked while the drawer is open, so the scrollbar disappearing doesn't shift the layout.
- **Hover** effects are gated behind `(hover: hover)`, so touch devices don't get sticky hover states.

---

## Decisions: what stayed and what I cut

I judged most of this by feel, so a lot landed and was undone within minutes. The cuts shaped the product as much as the keeps.

- **One live component over screenshots.** A slideshow tells you *that* something changed. Interpolation lets you feel *how*.
- **A gallery over a single demo.** One card proves the mechanic; four different components prove it's general.
- **The tweak panel shrank, twice.** It started with motion and easing controls, then lost Detents, Layout and Swell. What's left (Timeline, Bars, Rubber band, Presets) is what actually shapes the feel of the ruler. It opens instantly with no layout animation, because animating it made the preview jump.
- **Detents: kept in the drag, cut from playback.** Running playback through the detents made it stutter, so that was reverted the same minute. The notched drag stayed, and its tuning moved out of the panel.
- **Tick cadence went every bar → every 2nd → every 3rd → speed-adaptive.** Only the adaptive version felt right at both slow and fast scrubs.
- **Sounds were removed as often as added.** Grab and release sounds were too busy; a tick during the first-open hint was added and reverted.
- **Hover-to-pause and hover scrub on the wireframe section** were both tried and dropped for drag-only.
- **Make the fake real.** The wireframe section started as a hand-rolled mock and now runs on the real `Timeline`. Length-aware defaults moved from the site into the library.
- **Credit the source.** Three examples are recreations of designs I found online, and each drawer title links back to the original.

---

## Using the library

`@inbetween-kit/react` is on npm (`npm i -D @inbetween-kit/react`). It builds as ESM with type declarations and a stylesheet. See [packages/react/README.md](packages/react/README.md) for the full API.

The intended path takes almost no effort from the user: paste the **Copy prompt** into a coding agent. The agent installs the package, reads [AGENTS.md](packages/react/AGENTS.md) (which ships inside the package), asks which component or screen if that isn't obvious, then does the rest:
- collects every iteration from git and the chat
- writes the history
- makes the component morph through `--inb-*` CSS variables (with the shipped values as fallbacks) or `useField`
- adds a development-only `/timeline/<name>` route

That route (`TimelineRoute`) shows the user's real component in an iframe of their own app, scaled to fit and never clipped, above the timeline, the transport and the tweak panel.

This site dogfoods it: in development, `/timeline` lists every example, plus a CSS-variables card and a full-screen wireframe.

---

## Run it locally

Requires Node.js 22.12+.

```sh
npm ci
npm run dev        # http://127.0.0.1:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Regenerates tokens, type-checks, builds the site to `dist/` and the library to `packages/react/dist/` |
| `npm run tokens` | Regenerates CSS variables from `packages/react/src/tokens.json` and validates the 4px grid |
| `npm run preview` | Serves the production build |
| `npm test` | Playwright suite in `tests/` (not part of the build; run only when needed) |

To try unreleased changes: `npm pack --workspace @inbetween-kit/react`, install the tarball in any React app, and follow `AGENTS.md`. Releasing is covered in [docs/publishing.md](docs/publishing.md).

### Where things live

```text
packages/react/src/
  Timeline.tsx          Timeline, transport, swell, detents, rubber band
  IsolatedPreview.tsx  Shadow DOM preview boundary
  TweakPanel.tsx       Settings UI with copy/reset and browser-local presets
  TimelineRoute.tsx    The /timeline/<name> page: viewer, iframe frame, fit-to-scale
  interpolate.ts       useField, useFields, mixColor, buildHistory, --inb-* variables
  AGENTS.md            Instructions an agent follows to build a timeline end to end
  settings.ts          Defaults, bounds, length/phone-aware defaults, validation
  types.ts             Public contracts
  tokens.json          Spacing, radii, sizes, shadows, easing
src/
  App.tsx              Homepage composition and the spring logo
  gallery/             Tiles, drawer, hero timeline, wireframe and get-started sections
  demo/                Example histories and their morphing renderers
  sound/               Synthesized sound set and engine
  playground/          Audio Settings (/playground)
  feedback/            Feedback page (/feedback)
  timeline/            Dogfood registry for /timeline (development only)
```

---

## Credits

Three of the examples recreate designs I found online and rebuilt as morphing components:

- Train ticket by Oria Studio: [Instagram](https://www.instagram.com/p/DF8HR9boBzl/)
- Context meter by bencho.dev: [bencho.dev](https://bencho.dev/?c=context-meter&theme=dark)
- Music player by Aloma Ika: [Pinterest](https://in.pinterest.com/pin/578853358388833778/)

The iteration histories are illustrative. Values between saved iterations are interpolation, not extra historical versions.
