# @inbetween/react

A minimal, neutral-gray evolution viewer and optional tweak panel. Local prototype package; the provisional name is not published to npm.

```tsx
import { Journey, TweakPanel, defaultSettings } from '@inbetween/react';
import '@inbetween/react/styles.css';

<Journey
  title="Your component"
  revisions={revisions}
  settings={settings}
  renderRevision={(revision, context) => (
    <YourComponent revision={revision} position={context.position} />
  )}
/>
```

The second renderer argument exposes a continuous Framer Motion `position` value, ordered `revisions`, and `reducedMotion`. Use `useTransform` in your renderer to interpolate compatible properties. The viewer does not automatically morph arbitrary DOM, images, or unrelated screens. Single-argument renderers remain valid discrete previews.

Preview CSS lives in an isolated Shadow DOM root. Include the component's styles inside the renderer. Shadow DOM provides style isolation, not security isolation. A custom renderer can also return an image or sandboxed iframe.

Each `Revision<T>` has `id`, `label`, `data`, and `story: { title, body, changes, lesson? }`. Optional metadata: `date`, `hash`, `commitUrl`, and `milestone`. Metadata is retained but not rendered in the minimal interface. IDs must be unique and revisions ordered chronologically.

Use `initialIndex` for initial zero-based selection, or `index` and `onIndexChange` together for controlled navigation. `settings` accepts layout and transition configuration. `toolbar` is an optional React control slot.

`TweakPanel` takes `settings`, `onChange`, `onClose`, and an optional `storageKey`. It provides collapsible Bars, Swell, Timeline, Layout, and Presets sections, copy/reset controls, and validated browser-only named presets. The caller controls its visibility. Presets have no import/export or account synchronization.

Exports include `JourneySettings`, `RevisionRenderContext`, `defaultSettings`, `sanitizeSettings`, and the numeric `spacing`, `radius`, `sizes`, and `shadows` tokens. The stylesheet includes generated CSS variables from the same token source. Spacing uses a 4px grid; renderers can interpolate between tokenized endpoints.

Build from the workspace root with `npm run build`; package locally with `npm pack --workspace @inbetween/react`. See the root README for the full demo and validation workflow.

Peer dependencies: React, React DOM, Framer Motion. Icons: Tabler.
