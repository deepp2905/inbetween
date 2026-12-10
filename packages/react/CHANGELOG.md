# Changelog

## 0.1.1

- **New phone defaults.** On screens up to 760px wide, the ruler is 640px max, with 4px spacing, 2px bars and a 60px max height. Short histories get 4 bars per iteration and a 1.6 swell; histories of 20 or more iterations get 2 bars per iteration and a 6.4 swell (`PHONE_LONG_HISTORY`).
- The README and the copy prompt now install `@latest` and fall back to `AGENTS.md` on unpkg.

## 0.1.0

First public release.

- **Agent-built timelines.** Paste the prompt from the README into a coding agent. It reads `AGENTS.md` (shipped in the package), collects every iteration from git and the chat, makes the component morph, and adds a development-only `/timeline/<name>` route.
- **`TimelineRoute`:** a full-screen viewer with the component above, and the timeline, play/pause, speed and tweak panel below. The component renders in an iframe of the user's own app, scaled to fit and never clipped.
- **Helpers:** `useField`, `useFields`, `mixColor`, `buildHistory` and `validateHistory`, plus `--inb-*` CSS variables so a component can morph from CSS.
- **`Timeline`:** `layout="fill"`, `isolate`, and fit-to-scale previews. Colour settings accept any CSS colour.
- React 18.2+ and 19. Peers: `react`, `react-dom`, `framer-motion` 12+. No other runtime dependencies.
