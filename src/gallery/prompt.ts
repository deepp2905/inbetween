/**
 * Copied by the homepage button. Deliberately short: the real instructions ship inside the package (AGENTS.md),
 * versioned with the code, so a copied prompt never goes stale.
 */
export const prompt = `Add an inbetween timeline to this project, so I can scrub through how one of my components or screens evolved.

1. Install the latest version as a dev dependency with this project's package manager: npm i -D @inbetween-kit/react@latest (or the pnpm, yarn or bun equivalent). If the install fails, stop and tell me.
2. Read node_modules/@inbetween-kit/react/AGENTS.md and follow every step in it. If you can't open that file, read https://unpkg.com/@inbetween-kit/react/AGENTS.md instead.
3. If it isn't obvious which component or screen I mean, ask me before you start. Ask about anything else that's ambiguous too.

When you're done, give me the localhost link to the timeline.`;
