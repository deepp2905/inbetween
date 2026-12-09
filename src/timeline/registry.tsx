import { defineTimeline, TimelineRoute, useField, type RevisionRenderContext } from '@inbetween/react';
import { useMotionValueEvent } from 'framer-motion';
import { useState } from 'react';
import { CssCard, cssCardHistory, type CssCardDesign } from './CssCard';
import { examples } from '../gallery/examples';
import { WireframeScreen } from '../gallery/WireframeSection';
import { wireframeHistory } from '../gallery/wireframe-history';

/** Dogfood: every homepage example as a /timeline/<id> route, plus the wireframe as a full screen. Development only. */
const timelines = [
  ...examples.map(example => defineTimeline({ name: example.id, title: example.title, width: example.width, revisions: example.revisions, render: example.render, settings: example.timeline })),
  defineTimeline({ name: 'css-card', title: 'CSS variables card', revisions: cssCardHistory, render: context => <CssCardTimeline context={context} /> }),
  defineTimeline({ name: 'wireframe', title: 'Wireframe screen', kind: 'screen', width: 1280, height: 800, revisions: wireframeHistory, render: context => <WireframeScreen position={context.position} /> }),
];

/** Approach A plus one string field (the button copy) passed in through useField. */
function CssCardTimeline({ context }: { context: RevisionRenderContext<CssCardDesign> }) {
  const cta = useField(context, 'cta');
  const [text, setText] = useState(cta.get());
  useMotionValueEvent(cta, 'change', setText);
  return <CssCard cta={text} />;
}

export default function Timelines() {
  return <TimelineRoute timelines={timelines} />;
}
