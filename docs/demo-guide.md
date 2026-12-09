# inbetween: how it works, how it got here, and how to demo it

## The idea in one line

Finished designs hide the work. **inbetween** turns a component's design history into a timeline you can scrub, play, and feel, so people see the decisions, detours, and dead ends between the first draft and the final pixel.

Live at `inbetween.deeepatel.com` (Vercel). Stack: React 19, TypeScript, Vite, Framer Motion, Tabler icons. 191 commits over about two weeks (Nov 6 to Nov 19).

---

## Part 1: How it works

### Two layers

| Layer | Where | What it is |
| --- | --- | --- |
| **The library** (`@inbetween/react`) | `packages/react/src` | A reusable timeline viewer. Knows nothing about any specific component. |
| **The microsite** | `src/` | The homepage, four example components, sounds, Audio Settings, Feedback page. |

The split matters: the site is a demo of a library that anyone could drop into their own project. The library is not published to npm yet (the install command on the site is a teaser).

### The core trick: one component, continuously morphing

Most "version history" tools show screenshots side by side. inbetween doesn't swap anything. There is **one live component** whose design values are interpolated as the playhead moves.

1. **History is data.** Each example has a `history.ts` with an ordered list of revisions. Each revision has a label, a short story (title, body, what changed, an optional lesson), and a `data` object of plain numbers and booleans: corner radius, padding, `notch: true`, `blue: true`, and so on. See `src/demo/ticket/history.ts`.
2. **Patches, not full snapshots.** `buildHistory()` in `src/demo/interpolate.ts` folds small patches (`{ notch: true }`) into cumulative designs, so writing a history reads like a changelog.
3. **Position is a float.** The timeline exposes `position` as a Framer Motion `MotionValue`. At `6.4` you are 40% of the way from version 7 to version 8.
4. **The renderer interpolates.** `useField(position, revisions, 'radius')` linearly blends any numeric field between neighbouring revisions. Booleans become 0 to 1 "presence", so elements fade, grow, or colour-mix in rather than popping. `mix()` blends colours.
5. **Isolation.** Every preview lives in a Shadow DOM root (`IsolatedPreview.tsx`), so the component's CSS and the viewer's CSS can't leak into each other. An error boundary catches a broken revision.

Because everything runs on motion values, scrubbing does not re-render React on every frame; it just updates styles.

### The timeline (`Journey.tsx`)

The ruler is a row of thin bars, several per version. Details worth knowing (and showing off):

- **Swell.** Bars near the playhead rise on a Gaussian curve, so the "now" is a soft hill, not a hard marker.
- **Direct drag.** The playhead tracks your pointer 1:1. Release settles with an ease-out. Clicking a far bar blends directly between the two endpoints instead of flashing through every version in between.
- **Rubber band.** Drag past either end and the ruler stretches like elastic (resistance that never quite reaches a limit), the edge bars spread and thin, then it snaps back in 280ms. The value itself never leaves the range.
- **Transport pill.** Play/pause plus 0.5x / 1x / 2x. Playback is user-started, interruptible, and stops at the end or when the tab is hidden.
- **Tooltip** rides a fixed gap above the hovered bar as it rises and falls with the swell; it hides while dragging.
- **First-open hint.** The first example you open per visit, the timeline (only, not the preview) glides forward to v8 and back, to show it's scrubbable.
- **Smart defaults.** `defaultSettingsFor(count, phone)` picks bar density by history length (16+ iterations get a wider, denser ruler) and a tighter ruler on phones.
- **Extra modes** for embedding: `controls`, `loop` (ambient autoplay), `hoverScrub`, and `paused` (eases the loop to a stop rather than cutting). The wireframe section on the homepage uses these.
- **Accessibility.** Keyboard: arrows step one, Page Up/Down step five, Home/End. Reduced motion uses discrete states and keeps fades but drops scale/movement. Focus ring shows on the playhead for keyboard only.

### The tweak panel (`TweakPanel.tsx`)

A floating, collapsible panel (sliders icon in each drawer) for tuning the timeline live: bars (spacing, density, thickness, height, swell width), timeline (width, labels, colours), and rubber band. Every value can be copied or reset; you can save named presets to the browser. It's a design tool for tuning the feel, left in production so visitors can play too.

### The homepage (`src/App.tsx`)

Top to bottom:

1. **Header.** The bar logo (click it: each bar is a real spring, so spam-clicking stacks smoothly and stays bounded), BETA chip, Copy prompt button, sound toggle.
2. **Hero.** "The messy [mini timeline] middle of your designs." The headline itself contains a small animated timeline.
3. **Gallery.** Four tiles: **Train ticket** (12 steps), **Context meter**, **Music player**, **Project card** (31 iterations). Three are recreations of designs found online, credited in each drawer's title link.
4. **Drawer.** Clicking a tile opens a full-width bottom sheet with the live component and its timeline. Drag the handle down to dismiss.
5. **Wireframe section.** A low-fi grey wireframe screen evolving on a looping real `Journey` timeline. Drag to take over.
6. **Get started.** `npm install @inbetween/react` plus a **Copy prompt** button. The prompt (`src/gallery/prompt.ts`) tells a coding agent how to add an inbetween timeline to your own component: list 8 to 14 iterations, model them as interpolatable numbers, write one persistent renderer.
7. **Footer.** Full screen (desktop), Write feedback, Audio Settings link.

### Sound (`src/sound`)

A tiny Web Audio engine with **no audio files**: every sound is synthesized at play time. The character is "soft tactile presses with a bubbly lift": a low padded sine for the press, a whisper of noise for finger contact, and a rising sine "bubble" on confirming moments (open, copy, save). Ticks pitch up with position (`at` maps 0 to 1 onto 0.8x to 1.35x pitch) and are rate-limited during scrubs; drag ticks happen on every bar when slow and every fourth bar when fast.

**Audio Settings** (`/playground`) lets you audition every sound, shape them all at once (softness, brightness, length, pitch), save presets, apply a preset to the whole site, and flip a site-wide audio switch (off hides the homepage sound button).

### Other pages and plumbing

- **`/feedback`**: one big borderless field; sends via Web3Forms (`VITE_WEB3FORMS_KEY`).
- **Routing** is a simple path check in `src/main.tsx`; Vercel rewrites `/playground` and `/feedback` to `index.html`. Both pages lazy-load so the homepage bundle stays small.
- **Tokens**: `packages/react/src/tokens.json` is the source of truth for a 4px spacing grid, radii and easing; `npm run tokens` generates CSS variables.
- **Analytics**: Microsoft Clarity. **Social**: OG image plus an `og:video` preview.
- **Tests**: a Playwright suite in `tests/` exists but is only run on request.

Note: `README.md` predates the gallery and still describes the single-viewer version and older tweak panel sections.

---

## Part 2: The iterations, and why

### 1. Foundation (Nov 6, afternoon)
Built the generic viewer first: `Journey`, the Shadow DOM preview, a tweak panel, one project-card demo, and a 4px token system. **Why:** separate the reusable timeline from any one component from day one, so it could become a package.

### 2. Focus the tweak panel (Nov 6, evening)
Removed motion and easing controls, kept only what shapes the timeline bars. Made the panel open instantly with no layout animation. **Why:** the interesting knob was the *feel of the ruler*, not generic animation settings; animating the panel made the preview jump.

### 3. The gallery pivot (Nov 6, ~8pm)
Added shared interpolation helpers and three new examples (train ticket, music player, context meter rebuilt from a screenshot). Replaced the single viewer with a homepage gallery and a bottom drawer. Merged play/pause and speed into one pill. **Why:** one card proves the mechanic; several different components prove it's general and give people something to choose.

### 4. Story and scale (Nov 6, late)
"Messy middle" hero, a mini timeline inside the headline, memoised bars for performance, and extended the project card to **31 iterations**. **Why:** the headline states the thesis; a long history shows the ruler handling real volume.

### 5. Mobile and depth (Nov 7)
Drag-to-dismiss drawer, iOS slider fixes, phone hero spacing. Added Get started (copy prompt) and the wireframe evolution section, first as a hand-rolled mock and then driven from a real revision history. **Why:** it had to work on the phone in someone's hand, and visitors needed a "how do I use this" path.

### 6. Shareability (Nov 9)
Social preview image and video, absolute URLs on the custom domain. **Why:** links get shared; the preview is the first impression.

### 7. Brand and polish pass (Nov 11)
New bar logo and favicon, BETA chip, tile hover scrim tuned several times, **first-open hint** that scrubs only the timeline, transport bar and tweak panel restyled to one design language, page width locked when the drawer opens. **Why:** turn a prototype into something that looks intentional, and teach scrubbing without a tooltip.

### 8. Credit and elasticity (Nov 16 to 17)
Credited the original designers in each drawer title. Added toasts. Added the **rubber band** stretch and bar thinning. Tried pausing the wireframe on hover anywhere, then **reverted** it. **Why:** respect for source work; the elastic edge makes the ruler feel physical instead of hitting a wall.

### 9. Motion audit and sound (Nov 18)
A careful motion pass: focus ring on the playhead only, reduced motion keeps fades, 200ms speed highlight, tooltip follows bar height. Then a whole **synthesized sound set** and the `/playground`. Lots of tuning by ear: grab and release sounds dropped as too busy, the speed notch pitched by speed, close sound made shorter and higher than open, a tick during the first-open hint **added and then reverted**. **Why:** the product is about *feeling* changes; sound adds a tactile layer, but only where it earns its place.

### 10. Detents, library hardening, launch prep (Nov 19)
- **Detents experiment:** the drag caught on each bar like a notched knob; tick cadence tuned (every bar, every 2nd, 3rd, then speed-adaptive). Running detents through playback was **reverted** the same minute, and later the whole Detents section was removed. **Why:** it felt clever but fought the smooth "continuous" idea; the speed-adaptive ticks survived.
- **Length-aware defaults moved into the library** (`defaultSettingsFor`). **Why:** a 12-step and a 31-step history need different rulers, and consumers shouldn't have to know that.
- **Journey gained `loop`, `hoverScrub`, `paused`, `controls`**, so the wireframe section uses the real timeline instead of a fake. Hover scrub then dropped there in favour of drag only.
- **Logo became a per-bar spring**, then made interruptible and bounded under spam clicking.
- `npm install @inbetween/react` shown with a coloured command; "Coming soon" chip tried and **reverted**.
- **`/feedback` page**, tweak panel trimmed (Detents, Layout, Swell removed), **Audio Settings** with a site-wide audio switch.
- Uncommitted right now: a layout rework of Audio Settings (switch moved into the intro, sound grid moved to the top, presets header simplified).

### Patterns across the history
- **Try, feel, revert.** Many changes landed and were undone within minutes (hint tick, detents in playback, hover pause, Coming soon chip). Judgement by feel, not by spec.
- **Subtract.** The tweak panel shrank twice. Sounds were removed as often as added.
- **Make the fake real.** The wireframe mock became a real `Journey`; settings logic moved from the site into the library.

---

## Part 3: 30-second demo script

> Every polished design hides a messy middle: the drafts, the detours, the ideas that got cut. inbetween lets you scrub through it.
>
> *(Open the Train ticket, drag the playhead slowly.)* This isn't a slideshow of screenshots. It's one live component, morphing between every saved version. Watch it become a ticket the moment the notches appear... and here's where we went too loud with a red badge, and pulled it back.
>
> *(Drag past the end so it stretches; hit play.)* It's a small React library, so any team can drop their own component's history in and let people feel how it evolved.

About 75 words, roughly 30 seconds at a relaxed pace.

### Demo tips for tonight
- **Open with the Train ticket**: its 12 steps tell a clear story (milestone "It became a ticket" at v7, the "Too loud" experiment at v10).
- **Drag slowly** near v6 to v7 to show the notches cutting in; then **fling past the end** to show the rubber band.
- **Turn sound on** if the room is quiet, off if it's loud (the header toggle, or the site switch in Audio Settings).
- **Click the logo** a few times for a crowd-pleaser.
- If someone asks "can I use it?": Copy prompt at the bottom, and the package is coming soon.
- Use **Full screen** in the footer on a laptop. The Project card (31 iterations) is the one to show if someone asks about scale.
