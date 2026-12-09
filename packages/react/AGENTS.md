# inbetween: instructions for coding agents

The user wants to scrub through how one component or screen in their project evolved. Your job is to build that for them, end to end. The user's input should be as small as possible: they pasted a prompt, and the only thing you should normally ask is **which component or screen** (and only if it isn't obvious).

**The result:** a development-only route at `http://localhost:<port>/timeline/<name>`. It's a plain white full-screen page with the user's real component in the middle, morphing continuously through every iteration as the playhead is dragged or played. Below it sit the timeline, play/pause, speed and the tweak panel. All of that is built into the package; you supply the history, a render function and the route.

Work through the steps in order. Ask the user whenever something is genuinely ambiguous. Don't guess on the things marked **ask**.

---

## 0. Check the project and install

1. **Phase 1 supports React only** (React 18.2+ or 19, with a dev server: Vite, Next.js, React Router, Remix, CRA or similar). If the project isn't React, stop and tell the user that inbetween doesn't support their framework yet.
2. Install as dev dependencies with the project's own package manager. Pick it from the lockfile: `package-lock.json` means npm, `pnpm-lock.yaml` pnpm, `yarn.lock` yarn, `bun.lockb` or `bun.lock` bun. In a monorepo, install into the app that owns the component.
   - npm: `npm i -D @inbetween-kit/react framer-motion`
   - pnpm: `pnpm add -D @inbetween-kit/react framer-motion`
   - yarn: `yarn add -D @inbetween-kit/react framer-motion`
   - bun: `bun add -d @inbetween-kit/react framer-motion`

   Skip `framer-motion` if it's already a dependency. The package has no other runtime dependencies.
3. Find the dev command and port: the `dev` script, plus any `--port` or `server.port` in config. The usual defaults are Vite 5173, Next 3000 and CRA 3000. If a dev server is already running, reuse it.

## 1. Decide what the timeline is for (**ask** if it's not obvious)

This is the most important decision. Getting it wrong wastes everything after it.

It's **obvious** when:
- the user named it ("the pricing card", `<CheckoutForm>`, "the settings page"), or
- this conversation has been about building or iterating on one specific component or screen.

Otherwise, **ask before doing anything else.** Offer two to four likely candidates, taken from the components and pages that changed most in recent git history, plus "something else". One short question is enough.

Then settle these from the code (ask only if you really can't tell):
- **The kind.** A page or route file, or anything that fills the window, is `kind: 'screen'`. Anything smaller is `kind: 'component'` (the default).
- **The name.** A URL slug of lowercase letters, digits and dashes, such as `pricing-card` or `settings-page`.
- **The files.** The component's own file, its styles (CSS, CSS modules, Tailwind classes inside it, styled-components), its child components, and any tokens or theme values it reads. Their history is the component's history.

## 2. Collect every iteration (no cap)

Get **as many real iterations as the evidence supports**. Don't pick a "best of" set. Sources, in this order:

1. **Git history** of every file from step 1:
   ```sh
   git log --follow --reverse --format="%h|%ad|%s" --date=short -- <file>
   git show <hash> -- <file>
   ```
   Every commit that changed what the component **looks like** is an iteration. Skip commits with no visual effect (types, tests, refactors with identical output, renames). Remember what you skipped so you can report it. Uncommitted changes in the working tree count as the latest iteration.
2. **This conversation.** If the component was built or reworked in this chat, every visual change you made or the user asked for is an iteration, including ones that were never committed. Use `source: 'chat'` for these.
3. **Other agent transcripts or design files**, only if the user points you to them or agrees.

Then:
- Order the iterations chronologically. Merge neighbours whose design values come out identical.
- Long histories are fine; the viewer is built for them. If there are more than about 150, tell the user and ask whether to keep them all.
- If you find fewer than two real iterations, tell the user, and **ask** whether to reconstruct plausible earlier steps from the current code. Mark every reconstructed iteration `reconstructed: true`; the viewer shows the count. Never present reconstructed steps as history.

## 3. Write the history (never ask the user to write it)

Pick the values that **change across iterations** and put them in one `data` object with the **same keys in every iteration**:

| Value | Type in `data` | Example |
|---|---|---|
| sizes, spacing, radius, font size, weight, opacity, shadow strength | number (px, unitless) | `radius: 12` |
| an element that appears or disappears | boolean (presence, blends 0 to 1) | `badge: true` |
| colours | string (hex or rgb() blend exactly; any other CSS colour uses color-mix()) | `accent: '#0b3cf0'` |
| copy, icon names, variants, layout modes | string (switches halfway between iterations) | `cta: 'Book now'` |

The **last iteration must equal the current shipped values exactly.**

Write `inbetween/<name>.history.ts`, using `src/inbetween/` if the project has a `src` folder. Use patches, so each step lists only what changed:

```ts
import { buildHistory } from '@inbetween-kit/react';

export interface PricingCardDesign {
  radius: number; padding: number; gap: number;
  badge: boolean; shadow: number;
  accent: string; cta: string;
}

// Every field, with its value in the FIRST iteration.
const initial: PricingCardDesign = { radius: 4, padding: 16, gap: 8, badge: false, shadow: 0, accent: '#6b7280', cta: 'Buy' };

export const pricingCardHistory = buildHistory<PricingCardDesign>('pricing-card', initial, [
  { label: 'First pass', patch: {}, source: 'a1b2c3d', date: '2026-03-02', milestone: { label: 'First pass', kind: 'start' } },
  { label: 'More breathing room', patch: { padding: 24, gap: 12, radius: 12 }, source: 'd4e5f6a', story: { title: 'Space before style', body: 'From the commit message or chat.', changes: ['Padding 16 → 24', 'Radius 4 → 12'] } },
  { label: 'Popular badge', patch: { badge: true }, source: 'chat' },
  { label: 'Brand accent', patch: { accent: '#0b3cf0', cta: 'Get started' }, source: '0f1e2d3' },
  // …every iteration you found, in order. The last one equals the shipped component.
]);
```

- `label`: short, under about 30 characters. It's announced to screen readers.
- `source`: the short commit hash, `'chat'` or `'working tree'`.
- `story`, `date` and `milestone` are optional. Fill them in when the commit or chat says why something changed. Mark the first pass (`start`), any experiment that was backed out (`experiment`), the turning point (`turning-point`) and the final polish (`refinement`).
- `reconstructed: true` on any step you inferred rather than read.

## 4. Make the component morph

The viewer drives one continuous `position` (for example `6.4`, meaning 40% of the way from iteration 7 to 8). Render **one persistent component** whose values follow it. **Never swap whole components per iteration.** Choose an approach per value:

### A. CSS variables (preferred): a tiny, production-safe edit to the real component

Inside the timeline, every number, boolean and colour field is written to a CSS custom property on the element around the component. `camelCase` keys become kebab-case: `radius` becomes `--inb-radius` and `priceBlue` becomes `--inb-price-blue`. Numbers are unitless, booleans run 0 to 1, and colours are colour strings.

Replace each hard-coded value that changed with the variable, **using the shipped value as the fallback**. In production the variable is never set, so the component renders exactly as before:

```css
.card  { border-radius: calc(var(--inb-radius, 12) * 1px); padding: calc(var(--inb-padding, 24) * 1px); }
.card  { box-shadow: 0 8px 24px rgb(0 0 0 / calc(var(--inb-shadow, 0.12))); }
.badge { opacity: var(--inb-badge, 1); scale: calc(0.9 + 0.1 * var(--inb-badge, 1)); }
.cta   { background: var(--inb-accent, #0b3cf0); }
/* Collapse an element that didn't exist yet, without changing production: */
.badge-row { max-height: calc(var(--inb-badge, 1) * 40px); overflow: hidden; } /* 40px ≥ its real height; skip when production must not clip */
```
- **Tailwind:** use arbitrary values, such as `rounded-[calc(var(--inb-radius,12)*1px)]`, `p-[calc(var(--inb-padding,24)*1px)]`, `opacity-[var(--inb-badge,1)]` and `bg-[var(--inb-accent,#0b3cf0)]`.
- **Inline styles in JSX:** `style={{ borderRadius: 'calc(var(--inb-radius, 12) * 1px)' }}`.
- An element that didn't exist in early iterations stays rendered, and is hidden by its presence variable (opacity plus collapse) when the value is 0.
- Check that **every fallback equals the shipped value.** The final iteration and production must look identical.

### B. A render function with `useField` (for strings, or when CSS isn't enough)

Use this approach for copy, icons and variant switches, for values you need in JavaScript (SVG paths, numbers shown as text), or when the user doesn't want the component file edited. Then write `inbetween/<name>.render.tsx`, either passing values into the real component's props, or copying the component's markup into a renderer:

```tsx
import { motion, useTransform } from 'framer-motion';
import { useField, useFields, mixColor, type TimelineContext } from '@inbetween-kit/react';
import type { PricingCardDesign } from './pricing-card.history';

export function PricingCardTimeline({ context }: { context: TimelineContext<PricingCardDesign> }) {
  // Hooks: same keys, same order, every render.
  const { radius, padding, badge } = useFields(context, ['radius', 'padding', 'badge']);
  const cta = useField(context, 'cta');                       // MotionValue<string>, switches halfway
  const badgeScale = useTransform(badge, v => 0.9 + 0.1 * v);
  return <motion.div className="card" style={{ borderRadius: radius, padding }}>
    <motion.span className="badge" style={{ opacity: badge, scale: badgeScale }}>Popular</motion.span>
    <motion.button>{cta}</motion.button>
  </motion.div>;
}
```
`useField(context, key)` returns a motion value: numbers and booleans become numbers, colours blend, and other strings switch halfway. Also available: `useFields`, `mixColor(a, b, t)` and `useCssVariables(context, ref)`. Structural changes, such as a row becoming a column, are crossfaded: render both arrangements and drive their opacity from a presence field.

### Rendering in context
- The component renders **inside the user's own app** (the route loads it in an iframe), so global CSS, Tailwind, fonts and CSS-in-JS all apply. You don't need to inject styles.
- Give it the **props and data it needs**: realistic fixture values from the component's own usage, stories or tests. If it reads context (theme, router, query client, i18n, auth), wrap it in the same providers the app root uses, with mock values. Never hit real APIs or require a login.
- If the component's width comes from its parent, set the timeline's `width` to its width in the app, or wrap it in a box of that width.

## 5. Register the timeline and add the route

Create `inbetween/timelines.tsx`, next to the history:

```tsx
'use client';
import { defineTimeline, TimelineRoute } from '@inbetween-kit/react';
import { PricingCard } from '../components/PricingCard';
import { pricingCardHistory } from './pricing-card.history';

const timelines = [
  defineTimeline({
    name: 'pricing-card',
    title: 'Pricing card',
    kind: 'component',          // or 'screen' (laid out at 1440×900 by default; set width/height to change)
    iterations: pricingCardHistory,
    render: () => <PricingCard plan={fixturePlan} />,   // approach A
    // render: context => <PricingCardTimeline context={context} />,  // approach B
  }),
];

export default function Timelines() {
  return <TimelineRoute timelines={timelines} />;
}
```

Add **one catch-all route** at `/timeline/*` that renders `<Timelines />` **in development only**. Use the snippet for the project's setup:

**Next.js App Router:** `app/timeline/[[...slug]]/page.tsx` (or `src/app/...`):
```tsx
import { notFound } from 'next/navigation';
import Timelines from '@/inbetween/timelines'; // adjust the path or alias

export default function TimelinePage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <Timelines />;
}
```
**Next.js Pages Router:** `pages/timeline/[[...slug]].tsx`:
```tsx
import dynamic from 'next/dynamic';
const Timelines = dynamic(() => import('../../inbetween/timelines'), { ssr: false });
export const getServerSideProps = () => process.env.NODE_ENV === 'development' ? { props: {} } : { notFound: true };
export default function TimelinePage() { return <Timelines />; }
```
**React Router (any version) or Remix:** add a splat route for `timeline/*` with a lazy `<Timelines />` element, registered only when `import.meta.env.DEV` is true. Put the `import()` behind that check too, so production builds drop the code. In file-based routing, that's `routes/timeline.$.tsx`.

**Vite, or CRA without a router:** branch in the entry file before rendering the app:
```tsx
// The DEV check around the import lets the production build drop the timeline code entirely.
const Timelines = import.meta.env.DEV ? lazy(() => import('./inbetween/timelines')) : null; // CRA: process.env.NODE_ENV === 'development'
const isTimeline = Timelines && /^\/timeline(\/|$)/.test(location.pathname);
root.render(isTimeline ? <Suspense fallback={null}><Timelines /></Suspense> : <App />);
```

Also check:
- **Auth or middleware** (Next `middleware.ts` matchers, protected layouts, route guards) must let `/timeline` through in development.
- **If `/timeline` is already taken**, mount the route at `/__inbetween` instead, and pass `basePath="/__inbetween"` to `TimelineRoute`.
- The route covers the app's own header and layout with a full-screen white layer, so nothing else needs to change.
- **Several timelines** go in the same `timelines` array. `/timeline` lists them all.

## 6. Verify before you report

1. Type-check or build the project. Fix any errors.
2. Start or reuse the dev server. Open `http://localhost:<port>/timeline/<name>/frame`: it shows the **final** iteration alone. It must look identical to the real component in the app.
3. Open `http://localhost:<port>/timeline/<name>`. Check that no red issues box appears (it lists history problems such as missing fields or duplicate ids), and that dragging the playhead and pressing play visibly morph the component.
4. Confirm that the production build doesn't serve the route (the development guard).

If you can't open a browser, say so in your report and list what you couldn't verify.

## 7. Report to the user

Keep it short:
- the link: `http://localhost:<port>/timeline/<name>`
- how many iterations, and where they came from: for example 23 from git, 4 from this chat, 0 reconstructed, plus how many commits you skipped as non-visual
- the files you created or changed, especially any edits to the real component (approach A), and confirmation that production output is unchanged
- anything you couldn't do or verify

Don't commit unless the user asks you to.

---

## API reference

| Export | What it is |
|---|---|
| `TimelineRoute` | The whole route. Props: `timelines`, `basePath` (default `/timeline`), `pathname` (optional override). |
| `defineTimeline(entry)` | Typed timeline entry: `name`, `title`, `kind` (`'component'` or `'screen'`), `width`, `height`, `background`, `iterations`, `render(context)`, `settings`. |
| `buildHistory(prefix, initial, steps)` | Folds patches into iterations. Each step has `label`, `patch`, and optionally `story`, `milestone`, `date`, `source`, `reconstructed`. |
| `validateHistory(iterations)` | The issues the viewer shows: missing or mismatched fields, duplicate ids, non-finite numbers. |
| `useField(context, key)`, `useFields(context, keys)` | Live motion values for a renderer. |
| `useCssVariables(context, ref)`, `cssVariablesAt(iterations, position)`, `cssVariableName(key)` | The `--inb-*` variables, in case you need them elsewhere. |
| `mixColor(a, b, t)` | Blends any two CSS colours. |
| `Timeline`, `TweakPanel` | The lower-level viewer and panel, for embedding a timeline in a page of your own. See the README. |

Timeline look and behaviour (bar density, swell, rubber band, detents, speed steps, keyboard, reduced motion) have built-in defaults that adapt to the history's length and to phones. The tweak panel on the route tunes them live. Only pass `settings` when the user asks for something specific.
