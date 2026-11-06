# inbetween

**A little space for the messy middle.**

A working prototype for exploring the decisions, detours, and small refinements behind one component. Built for **The Journey Matters** challenge: progress includes the experiments you revert and the judgment you develop along the way.

React · TypeScript · Framer Motion · Tabler Icons. Neutral grays throughout.

## Run locally

Requires Node.js 22.12+ and npm. Developed with Node 22.22.1.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. The viewer opens on the latest version. Use **Back to the beginning**, a turning-point button, or the timeline to explore. The `?v=8` query selects a revision and updates as you navigate; URLs can be copied to share a version on the same host.

## What works

- 24 individually defined versions of one project card; five annotated turning points.
- Continuous pointer tracking with discrete saved previews. No invented morphs between revisions.
- Preview updates at most once per animation frame, and only when the selected revision changes.
- Release settles to the nearest revision; its decision and learning become fully visible.
- Keyboard: arrows move one iteration, Page Up/Down move five, Home/End select the bounds.
- Comparison with the immediately preceding snapshot.
- User-initiated playback with 0.5×, 1×, and 2× speed; longer pauses at turning points.
- Playback stops when interrupted, at the final revision, or when the browser tab is hidden.
- Reduced-motion support, accessible native slider, visible focus, touch targets, and a responsive layout.
- Usage dialog with native focus management, Escape dismissal, and a copyable example.

## Viewer and component are separate

```text
packages/react/           Reusable viewer: @inbetween/react
  src/Journey.tsx         Timeline, transport, comparison, and decision inspector
  src/IsolatedPreview.tsx Shadow DOM boundary and preview error handling
  src/types.ts           Public generic revision and viewer contracts
  src/styles.css         Scoped, neutral-gray viewer styles
src/
  App.tsx                Demo shell, deep links, and usage dialog
  demo/history.ts        Illustrative history and independent component props
  demo/ProjectCard.tsx    Example renderer; the viewer does not import it
  demo/project-card.css  Example component's own styles
tests/                   Browser interaction checks
```

The viewer knows about ordered revisions, decisions, and a rendering callback. It has no dependency on the Fieldnotes component, a particular repository, or a Git provider. Preview content lives inside an open Shadow DOM root: viewer selectors cannot style the sample, and sample selectors cannot escape into the timeline.

**Supply preview CSS inside the renderer**, for example using `<style>{componentCss}</style>`. Global styles from a host app deliberately do not enter the preview. Shadow DOM provides style isolation, not a security sandbox; use a sandboxed iframe for untrusted previews. Full-page previews may need their own viewport sizing or an iframe renderer.

## Use the local package

The workspace builds a separate ESM library with TypeScript declarations and an exported stylesheet. The npm name is provisional and **has not been published**; this example applies to the workspace package or a locally installed tarball.

```tsx
import { Journey, type Revision } from '@inbetween/react';
import '@inbetween/react/styles.css';

type ButtonVersion = { label: string; radius: number };

const revisions: Revision<ButtonVersion>[] = [
  {
    id: 'first-pass',
    label: 'The first pass',
    milestone: { label: 'Start', kind: 'start' },
    story: {
      title: 'A starting point',
      body: 'A simple button to test the idea.',
      changes: ['Created the initial button'],
    },
    data: { label: 'Continue', radius: 2 },
  },
  {
    id: 'softer-shape',
    label: 'Finding the shape',
    story: {
      title: 'A softer invitation',
      body: 'Rounded corners fit the surrounding interface better.',
      changes: ['Softened the corners'],
      lesson: 'Context changes how a small detail feels.',
    },
    data: { label: 'Continue', radius: 8 },
  },
];

export function Example() {
  return (
    <Journey
      title="Continue button"
      revisions={revisions}
      renderRevision={({ data }) => (
        <button style={{ borderRadius: data.radius, padding: '12px 20px' }}>
          {data.label}
        </button>
      )}
    />
  );
}
```

`renderRevision` can return a saved React implementation, an image, or an embedded iframe. Each entry may include `date`, `hash`, and a real HTTPS `commitUrl`. The viewer displays a commit link only when provided. Revisions must have unique, stable IDs and appear in chronological order. Empty and single-revision histories are supported.

For controlled navigation pass `index` (zero-based) and `onIndexChange` together; otherwise use `initialIndex`. Leave both out to start at the first revision.

## Build and verify

```sh
npm run build
npm test
npm pack --workspace @inbetween/react --dry-run
```

`npm run build` type-checks the project, builds the demo into `dist/`, and builds the package into `packages/react/dist/`. `npm test` uses a locally installed Google Chrome through Playwright. Set another installed browser channel in `playwright.config.ts` if needed. Tests cover milestone selection, isolated rendering, scrubbing and release, comparison, keyboard boundaries and URLs, playback, reduced motion, dialog dismissal, and mobile overflow.

To create a local installable tarball after building:

```sh
npm pack --workspace @inbetween/react
```

## Prototype boundaries

The 24 versions and their notes are **illustrative data**, not captured Git commits. Git ingestion, historical builds, screenshot capture, account storage, and npm publication are future integrations. This demonstrates the viewing experience and package boundary, not automatic compatibility with arbitrary repositories. The example component is a visual snapshot; its project action is not a live app action.

The viewer is React-based; screenshots and iframe renderers can represent work from other frameworks. The package is currently unlicensed (`UNLICENSED`) pending a release decision.
