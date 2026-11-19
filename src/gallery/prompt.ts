/** Copied by the homepage button: asks a coding agent to add a timeline to the reader's own component. */
export const prompt = `Add an inbetween timeline to one component in this project so people can scrub through its design history.

## About inbetween

inbetween is a small React library that turns a component's design history into a timeline people can scrub, play, and tweak. It shows the decisions, detours, and details behind how a component evolved.

Status: this is a mock for now. inbetween is coming soon as an npm package and is not published yet, so the command below will not install anything today. Build against the API described here, and swap in the real package when it ships.

\`\`\`
npm install @inbetween/react
\`\`\`

## Task

1. Pick one component and list 8–14 meaningful iterations, from the first generated pass to the current version. For each, write a short label, a one-sentence story, and the design values that changed.
2. Model each iteration as a Revision<T> with a unique id, a label, story { title, body, changes }, and data: T. Keep T to numbers and booleans that can interpolate: radius, padding, sizes, 0/1 presence flags, and color-mix amounts.
3. Write ONE persistent renderer that receives { position, revisions } and uses framer-motion's useTransform to interpolate every field between neighbouring revisions. Never swap components per revision; fade, collapse, or color-mix elements in and out instead.
4. Render it with <Journey title="…" revisions={revisions} renderRevision={(_, context) => <YourComponent context={context} />} /> from @inbetween/react. Inject the component's CSS inside the renderer, because each preview lives in its own Shadow DOM.
5. Mark the first pass, any experiment you backed out of, the turning point, and the final refinement as milestones.

The final revision must match the shipped component exactly.`;
