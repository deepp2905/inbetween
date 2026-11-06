# @inbetween/react

A neutral-gray, reusable viewer for the iterations behind a component or screen.

This is a local prototype package. The name is provisional; it is not published to npm.

```tsx
import { Journey, type Revision } from '@inbetween/react';
import '@inbetween/react/styles.css';

<Journey
  title="Your component"
  revisions={revisions}
  renderRevision={(revision) => <YourComponent {...revision.data} />}
/>
```

Each `Revision<T>` has `id`, `label`, `data`, and `story: { title, body, changes, lesson? }`. Optional metadata: `date`, `hash`, `commitUrl`, and `milestone: { label, kind }`. Milestone kinds are `start`, `experiment`, `turning-point`, and `refinement`.

Supply unique IDs and chronologically ordered revisions. `initialIndex` selects the initial zero-based position. Use `index` and `onIndexChange` together for controlled navigation.

Preview content is isolated with Shadow DOM. Include its CSS in the renderer using a style element, or return an image or sandboxed iframe. Global application styles do not enter the preview. Shadow DOM is a style boundary, not a security boundary.

The package includes scrubbing, keyboard navigation, playback, previous-version comparison, and a decision inspector. It does not capture Git history, build historical commits, or take screenshots.

Peer dependencies: React, React DOM, Framer Motion. Icons: Tabler.

Build from the workspace root with `npm run build`; create a local installable tarball with `npm pack --workspace @inbetween/react`.
