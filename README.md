# inbetween

**See the messy middle of your designs.**

[![npm](https://img.shields.io/npm/v/@inbetween-kit/react?color=111&label=npm)](https://www.npmjs.com/package/@inbetween-kit/react) [![MIT licence](https://img.shields.io/badge/licence-MIT-111)](packages/react/LICENSE)

[![The inbetween homepage: "The messy middle of your designs" above a gallery of example components](public/social/social-preview-1200x630.png)](https://inbetween.deeepatel.com)

A finished component only shows you the last frame. inbetween shows you every iteration before it: one live component that morphs as you drag a timeline through its history. You see the drafts, the detours and the things that got pulled back.

**[Try it on inbetween.deeepatel.com →](https://inbetween.deeepatel.com)**

## Add it to your project

Paste this into Claude Code, Cursor, Codex or any coding agent, inside your React project:

```text
Add an inbetween timeline to this project, so I can scrub through how one of my components or screens evolved.

1. Install the latest version as a dev dependency with this project's package manager: npm i -D @inbetween-kit/react@latest (or the pnpm, yarn or bun equivalent). If the install fails, stop and tell me.
2. Read node_modules/@inbetween-kit/react/AGENTS.md and follow every step in it. If you can't open that file, read https://unpkg.com/@inbetween-kit/react/AGENTS.md instead.
3. If it isn't obvious which component or screen I mean, ask me before you start. Ask about anything else that's ambiguous too.

When you're done, give me the localhost link to the timeline.
```

That's the whole setup. Your agent:

1. asks which component or screen you mean, if it isn't obvious
2. collects every iteration it can find in git and your conversation
3. makes the component morph between them, without changing what ships to production
4. gives you a link like `localhost:5173/timeline/pricing-card`

## What you get

A full-screen page, only in development:

- **Your real component** on top, with your own CSS, fonts and providers. Big screens are scaled down to fit, never cropped.
- **A timeline** below it. Drag it, click any iteration, use the arrow keys, or press play at 0.5×, 1× or 2×.
- **A tweak panel** to adjust how the timeline looks and feels, with presets.

Nothing is swapped or crossfaded. Corners, spacing, colour and type blend continuously, so halfway between two iterations you see a real halfway design.

Works with React 18.2+ and 19 on Next.js, Vite, React Router, Remix and Create React App. It needs `framer-motion` 12+ and has no other dependencies.

Prefer to wire it up yourself, or embed a timeline in your own page? See the [package README](packages/react/README.md).

## This repo

| | |
| --- | --- |
| [`packages/react`](packages/react) | The npm package, `@inbetween-kit/react` |
| [`src`](src) | The site at [inbetween.deeepatel.com](https://inbetween.deeepatel.com): the example gallery, sound design and the get-started prompt |
| [`docs/craft.md`](docs/craft.md) | How it's built: the swell, detents, rubber band, synthesized sound, and what was tried and cut |
| [`docs/publishing.md`](docs/publishing.md) | Releasing a new version |

To run the site locally (Node.js 22.12+):

```sh
npm ci
npm run dev
```

In development, [localhost:5173/timeline](http://localhost:5173/timeline) lists the site's own timelines.

## Credits

Three of the examples recreate designs found online: the train ticket by [Oria Studio](https://www.instagram.com/p/DF8HR9boBzl/), the context meter by [bencho.dev](https://bencho.dev/?c=context-meter&theme=dark) and the music player by [Aloma Ika](https://in.pinterest.com/pin/578853358388833778/). Their histories are illustrative.

MIT © [Deep Patel](https://deeepatel.com)
