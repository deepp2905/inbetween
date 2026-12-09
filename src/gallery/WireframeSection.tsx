import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { motion, useTransform, type MotionValue } from 'framer-motion';
import { isPhone, Timeline, PHONE_QUERY, type TimelineSettings } from '@inbetween-kit/react';
import { useField, type NumericKey } from '../demo/interpolate';
import { wireframeHistory, type WireframeDesign } from './wireframe-history';
import { playCue } from '../sound';
import './wireframe-section.css';

/** The real timeline, kept narrow like a teaser and without version numbers (a hint sits there instead); the rest is the library's defaults. */
const SETTINGS: Partial<TimelineSettings> = { timelineWidth: 540, showLabels: false };
/** Phones: a denser ruler than the library's phone default (3 per version): 6 bars per version, 61 bars across the 11 versions. */
const PHONE_SETTINGS: Partial<TimelineSettings> = { ...SETTINGS, barsPerIteration: 6 };

function subscribePhone(onChange: () => void) {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** One grey card: an image box, a title bar and a meta line, with an optional round avatar. */
function WireCard({ x, radius, thumbHeight, metaWidth, avatar }: { x: number; radius: MotionValue<number>; thumbHeight: MotionValue<number>; metaWidth: MotionValue<number>; avatar: MotionValue<number> }) {
  const height = useTransform(thumbHeight, value => value + 77);
  const thumbRadius = useTransform(radius, value => value * 0.6);
  const titleY = useTransform(thumbHeight, value => 163 + value + 16);
  const metaY = useTransform(titleY, value => value + 17);
  const avatarY = useTransform(titleY, value => value - 2);
  const textX = useTransform(avatar, value => x + 12 + 28 * value);
  const avatarSize = useTransform(avatar, value => 20 * value);
  return <g>
    <motion.rect x={x} y="151" width="157" height={height} rx={radius} fill="#fff" stroke="#e0e0e0" />
    <motion.rect x={x + 12} y="163" width="133" height={thumbHeight} rx={thumbRadius} fill="#f3f3f3" stroke="#e3e3e3" />
    <motion.rect x={x + 12} y={avatarY} width={avatarSize} height={avatarSize} rx="10" fill="#dcdcdc" />
    <motion.rect x={textX} y={titleY} width="85" height="8" rx="4" fill="#d6d6d6" />
    <motion.rect x={textX} y={metaY} width={metaWidth} height="5" rx="2.5" fill="#e6e6e6" />
  </g>;
}

/** The wireframe screen, morphing continuously with the timeline's playhead (`position` counts versions). */
export function WireframeScreen({ position }: { position: MotionValue<number> }) {
  const f = (key: NumericKey<WireframeDesign>) => useField(position, wireframeHistory, key);
  const radius = f('radius'), cardRadius = f('cardRadius');
  const headlineWidth = f('headlineWidth'), headlineHeight = f('headlineHeight'), twoLines = f('twoLines');
  const button = f('button'), textButton = f('textButton'), icon = f('icon');
  const thumbHeight = f('thumbHeight'), metaWidth = f('metaWidth'), avatar = f('avatar');
  const copyY = useTransform(headlineHeight, value => 73 + value + 14);
  const secondY = useTransform(copyY, value => value + 17);
  const secondWidth = useTransform(twoLines, value => 195 * value);
  // Filled pill → bare text link: the container fades, the label slides to the right edge.
  const pill = useTransform(() => button.get() * (1 - textButton.get()));
  const labelX = useTransform(textButton, value => 455 + 24 * value);
  const iconX = useTransform(labelX, value => value - 16);
  const iconSize = useTransform(icon, value => 10 * value);
  const iconY = useTransform(icon, value => 91 - 5 * value);
  // Inline styles: this renders inside the timeline's Shadow DOM preview, where page CSS doesn't reach.
  return <svg viewBox="0 0 560 330" aria-hidden="true" style={{ display: 'block', width: '100%', height: 'auto', overflow: 'visible' }}>
    <motion.rect x="1" y="1" width="558" height="328" rx={radius} fill="#fff" stroke="#dcdcdc" />
    <path d="M1 46H559" stroke="#e5e5e5" /><circle cx="20" cy="24" r="3" fill="#d8d8d8" /><circle cx="32" cy="24" r="3" fill="#d8d8d8" /><circle cx="44" cy="24" r="3" fill="#d8d8d8" />
    <motion.rect x="32" y="73" width={headlineWidth} height={headlineHeight} rx="5" fill="#dedede" />
    <motion.rect x="32" y={copyY} width="245" height="8" rx="4" fill="#e8e8e8" />
    <motion.rect x="32" y={secondY} width={secondWidth} height="8" rx="4" fill="#e8e8e8" style={{ opacity: twoLines }} />
    <motion.rect x="431" y="75" width="96" height="32" rx="16" fill="#ececec" stroke="#dcdcdc" style={{ opacity: pill }} />
    <motion.rect x={labelX} y="87" width="48" height="8" rx="4" fill="#cfcfcf" style={{ opacity: button }} />
    <motion.rect x={iconX} y={iconY} width={iconSize} height={iconSize} rx="3" fill="#cfcfcf" />
    {[32, 201, 370].map(x => <WireCard key={x} x={x} radius={cardRadius} thumbHeight={thumbHeight} metaWidth={metaWidth} avatar={avatar} />)}
  </svg>;
}

/** After the mouse has been in the section (hovering or dragging), the loop waits this long once it leaves before easing back in. */
const RESUME_DELAY_MS = 4500;

export function WireframeSection() {
  // The loop only runs while the mouse is outside this section; inside, it holds wherever the playhead is,
  // and after leaving it holds a few seconds more so what the visitor left on stays put for a moment.
  const [pointerInside, setPointerInside] = useState(false);
  const phone = useSyncExternalStore(subscribePhone, isPhone, () => false);
  const [holding, setHolding] = useState(false);
  const resumeTimer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);
  function enter() { window.clearTimeout(resumeTimer.current); setPointerInside(true); }
  function leave() {
    setPointerInside(false);
    setHolding(true);
    window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => setHolding(false), RESUME_DELAY_MS);
  }
  return <section className="wireframe-section" aria-labelledby="wireframe-title"
    onPointerEnter={event => { if (event.pointerType === 'mouse') enter(); }}
    onPointerLeave={event => { if (event.pointerType === 'mouse') leave(); }}>
    <div className="wireframe-heading"><h2 id="wireframe-title">Works on any component or screen</h2><p>From a rough idea to the details that make it feel right. Give every step a place on the timeline.</p></div>
    <div className="wireframe-card">
      {/* The real timeline: loops on its own, drag (or tap) to take over; hovering never moves it, and there are no play controls. */}
      <Timeline className="wireframe-timeline" title="Wireframe" iterations={wireframeHistory} settings={phone ? PHONE_SETTINGS : SETTINGS} controls={false} loop paused={pointerInside || holding} onSound={playCue}
        renderIteration={(_, context) => <WireframeScreen position={context.position} />} />
      <p className="wireframe-hint">Drag to watch it take shape</p>
    </div>
  </section>;
}
