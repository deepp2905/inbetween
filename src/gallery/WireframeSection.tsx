import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';
import { useField, type NumericKey } from '../demo/interpolate';
import { wireframeHistory, type WireframeDesign } from './wireframe-history';
import { play } from '../sound';
import './wireframe-section.css';

const STEPS = wireframeHistory.length;
/** Eight ruler ticks per iteration, like the example timelines. */
const TICKS = (STEPS - 1) * 8 + 1;
/** How much faster the mock scrubs than the pointer moves outside the timeline. */
const SCRUB_GAIN = 1.5;
/** The shared `--ib-ease-in-out` token, for the rewind. */
const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;
/** Autoplay runs 1.5× the original pace: about 4.7s forward and a 400ms rewind. */
const PLAYBACK_SPEED = 1.5;

function Tick({ at, progress }: { at: number; progress: MotionValue<number> }) {
  const scaleY = useTransform(progress, value => 0.22 + Math.exp(-Math.pow((value - at) / 0.14, 2)) * 0.78);
  return <motion.span style={{ scaleY }} />;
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

export function WireframeSection() {
  const reduced = useReducedMotion();
  const card = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const inView = useInView(card, { amount: 0.25 });
  const progress = useMotionValue(0);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(!document.hidden);
  const touch = useRef<{ id: number; x: number } | null>(null);
  const timeline = useRef<HTMLDivElement>(null);
  const onRuler = useRef(false);
  const catchUntil = useRef(0);
  const direction = useRef(1);
  // Progress spans the whole history; each design field morphs only between neighbouring iterations.
  const position = useTransform(progress, value => value * (STEPS - 1));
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
  const marker = useTransform(progress, value => `${value * 100}%`);

  const playingRef = useRef(playing);
  playingRef.current = playing;
  const step = useRef(0);
  useMotionValueEvent(progress, 'change', value => {
    if (range.current) range.current.value = String(value * 100);
    // Tick on each version the user scrubs past (hover, touch drag, keys), like the real timeline; autoplay stays quiet.
    const next = Math.round(value * (STEPS - 1));
    if (next === step.current) return;
    step.current = next;
    if (onRuler.current || touch.current || !playingRef.current) play('tick', { gap: 40, at: next / (STEPS - 1) });
  });
  useEffect(() => {
    const change = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, []);
  useEffect(() => {
    if (!playing || hovered || reduced || !inView || !visible) return;
    let stopped = false;
    let animation: ReturnType<typeof animate>;
    const next = () => {
      if (stopped) return;
      // Plays forward slowly (7s at 1×), then rewinds the whole timeline (600ms at 1×), both sped up by PLAYBACK_SPEED.
      const forward = direction.current > 0;
      const target = forward ? 1 : 0;
      const distance = Math.abs(target - progress.get());
      animation = animate(progress, target, {
        ...(forward ? { duration: Math.max(0.2, distance * 7) / PLAYBACK_SPEED, ease: 'linear' } : { duration: Math.max(0.1, distance * 0.6) / PLAYBACK_SPEED, ease: EASE_IN_OUT }),
        onComplete: () => { direction.current *= -1; next(); },
      });
    };
    next();
    return () => { stopped = true; animation?.stop(); };
  }, [playing, hovered, reduced, inView, visible, progress]);

  /** Relative touch scrub: dragging across two thirds of the card covers the whole timeline. */
  function scrub(dx: number) {
    const width = card.current?.getBoundingClientRect().width;
    if (width) progress.set(Math.max(0, Math.min(1, progress.get() + dx / width * SCRUB_GAIN)));
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('button')) return;
    if (event.pointerType === 'mouse') {
      const ruler = timeline.current?.getBoundingClientRect();
      const now = performance.now();
      if (ruler && event.clientY >= ruler.top && event.clientY <= ruler.bottom && event.clientX >= ruler.left && event.clientX <= ruler.right) {
        // Hover only takes over on the timeline: the playhead sits right under the cursor (1×).
        // Arriving from elsewhere it eases there over 200ms instead of snapping, retargeting if the cursor keeps moving.
        const target = (event.clientX - ruler.left) / ruler.width;
        if (!onRuler.current) { catchUntil.current = now + 200; setHovered(true); }
        onRuler.current = true;
        const remaining = catchUntil.current - now;
        if (remaining > 0) animate(progress, target, { duration: remaining / 1000, ease: [0.23, 1, 0.32, 1] });
        else { progress.stop(); progress.set(target); }
      } else if (onRuler.current) {
        // Leaving the timeline hands control back to autoplay.
        onRuler.current = false;
        setHovered(false);
      }
    } else if (touch.current?.id === event.pointerId && Math.abs(event.clientX - touch.current.x) > 3) {
      scrub(event.clientX - touch.current.x); touch.current.x = event.clientX;
    }
  }
  return <section className="wireframe-section" aria-labelledby="wireframe-title">
    <div className="wireframe-heading"><h2 id="wireframe-title">Works on any component or screen</h2><p>From a rough idea to the details that make it feel right. Give every step a place on the timeline.</p></div>
    <div ref={card} className="wireframe-card" onPointerLeave={() => { setHovered(false); onRuler.current = false; }} onPointerMove={move}
      onPointerDown={event => {
        if (event.pointerType === 'mouse' || (event.target as HTMLElement).closest('button,input')) return;
        progress.stop(); setPlaying(false); touch.current = { id: event.pointerId, x: event.clientX }; event.currentTarget.setPointerCapture(event.pointerId);
      }} onPointerUp={() => { touch.current = null; }} onPointerCancel={() => { touch.current = null; }}>
      <div className="wireframe-stage" aria-hidden="true">
        <svg viewBox="0 0 560 330" className="wireframe-screen">
          <motion.rect x="1" y="1" width="558" height="328" rx={radius} fill="#fff" stroke="#dcdcdc" />
          <path d="M1 46H559" stroke="#e5e5e5" /><circle cx="20" cy="24" r="3" fill="#d8d8d8" /><circle cx="32" cy="24" r="3" fill="#d8d8d8" /><circle cx="44" cy="24" r="3" fill="#d8d8d8" />
          <motion.rect x="32" y="73" width={headlineWidth} height={headlineHeight} rx="5" fill="#dedede" />
          <motion.rect x="32" y={copyY} width="245" height="8" rx="4" fill="#e8e8e8" />
          <motion.rect x="32" y={secondY} width={secondWidth} height="8" rx="4" fill="#e8e8e8" style={{ opacity: twoLines }} />
          <motion.rect x="431" y="75" width="96" height="32" rx="16" fill="#ececec" stroke="#dcdcdc" style={{ opacity: pill }} />
          <motion.rect x={labelX} y="87" width="48" height="8" rx="4" fill="#cfcfcf" style={{ opacity: button }} />
          <motion.rect x={iconX} y={iconY} width={iconSize} height={iconSize} rx="3" fill="#cfcfcf" />
          {[32, 201, 370].map(x => <WireCard key={x} x={x} radius={cardRadius} thumbHeight={thumbHeight} metaWidth={metaWidth} avatar={avatar} />)}
        </svg>
      </div>
      <div ref={timeline} className="wireframe-timeline">
        <div className="wireframe-ruler" aria-hidden="true">{Array.from({ length: TICKS }, (_, i) => <Tick key={i} at={i / (TICKS - 1)} progress={progress} />)}<motion.i style={{ left: marker }} /></div>
        <div className="wireframe-labels" aria-hidden="true">{Array.from({ length: STEPS }, (_, i) => <span key={i} style={{ left: `${i / (STEPS - 1) * 100}%` }}>{String(i + 1).padStart(2, '0')}</span>)}</div>
        <input ref={range} type="range" min="0" max="100" step="0.1" defaultValue="0" aria-label="Explore wireframe evolution" onFocus={() => { progress.stop(); setPlaying(false); }} onChange={event => { progress.stop(); setPlaying(false); progress.set(Number(event.target.value) / 100); }} />
      </div>
    </div>
  </section>;
}
