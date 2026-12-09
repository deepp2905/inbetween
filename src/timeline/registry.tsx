import { defineTimeline, TimelineRoute } from '@inbetween/react';
import { examples } from '../gallery/examples';
import { WireframeScreen } from '../gallery/WireframeSection';
import { wireframeHistory } from '../gallery/wireframe-history';

/** Dogfood: every homepage example as a /timeline/<id> route, plus the wireframe as a full screen. Development only. */
const timelines = [
  ...examples.map(example => defineTimeline({ name: example.id, title: example.title, width: example.width, revisions: example.revisions, render: example.render, settings: example.timeline })),
  defineTimeline({ name: 'wireframe', title: 'Wireframe screen', kind: 'screen', width: 1280, height: 800, revisions: wireframeHistory, render: context => <WireframeScreen position={context.position} /> }),
];

export default function Timelines() {
  return <TimelineRoute timelines={timelines} />;
}
