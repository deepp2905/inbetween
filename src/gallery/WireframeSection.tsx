import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';
import { mix, useField, type NumericKey } from '../demo/interpolate';
import { wireframeHistory, type WireframeDesign } from './wireframe-history';
import './wireframe-section.css';

const STEPS = wireframeHistory.length;
/** Eight ruler ticks per iteration, like the example timelines. */
const TICKS = (STEPS - 1) * 8 + 1;

function Tick({ at, progress }: { at: number; progress: MotionValue<number> }) {
  const scaleY = useTransform(progress, value => 0.22 + Math.exp(-Math.pow((value - at) / 0.14, 2)) * 0.78);
  return <motion.span style={{ scaleY }} />;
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
  const direction = useRef(1);
  // Progress spans the whole history; each design field morphs only between neighbouring iterations.
  const position = useTransform(progress, value => value * (STEPS - 1));
  const f = (key: NumericKey<WireframeDesign>) => useField(position, wireframeHistory, key);
  const radius = f('radius'), cardRadius = f('cardRadius');
  const headline = f('headline'), subtitle = f('subtitle'), cta = f('cta');
  const thumbs = f('thumbs'), thumbTint = f('thumbTint'), accentOn = f('accent');
  const progressOn = f('progress'), surfaceOn = f('surface');
  const thumbRadius = useTransform(cardRadius, value => value * 0.6);
  const headlineDraft = useTransform(headline, value => 1 - value);
  const subtitleDraft = useTransform(subtitle, value => 1 - value);
  const crosses = useTransform(thumbs, value => 1 - value);
  const surface = useTransform(surfaceOn, value => mix('#ffffff', '#f9fbfa', value));
  const accent = useTransform(accentOn, value => mix('#d4d4d4', '#2e7256', value));
  const thumbFill = [useTransform(thumbTint, value => mix('#ededed', '#e6ede7', value)), useTransform(thumbTint, value => mix('#ededed', '#edf0ec', value))];
  const iconFill = [useTransform(thumbTint, value => mix('#d2d6d2', '#8bad98', value)), useTransform(thumbTint, value => mix('#d2d6d2', '#a7b7a4', value))];
  const barWidth = useTransform(progressOn, value => 78 + 76 * value);
  const marker = useTransform(progress, value => `${value * 100}%`);

  useMotionValueEvent(progress, 'change', value => {
    if (range.current) range.current.value = String(value * 100);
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
      const target = direction.current > 0 ? 1 : 0;
      animation = animate(progress, target, {
        duration: Math.max(0.2, Math.abs(target - progress.get()) * 7), ease: 'linear',
        onComplete: () => { direction.current *= -1; next(); },
      });
    };
    next();
    return () => { stopped = true; animation?.stop(); };
  }, [playing, hovered, reduced, inView, visible, progress]);

  function scrub(clientX: number) {
    const rect = card.current?.getBoundingClientRect();
    if (rect) progress.set(Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)));
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('button')) return;
    if (event.pointerType === 'mouse') {
      progress.stop(); setHovered(true); scrub(event.clientX);
    } else if (touch.current?.id === event.pointerId && Math.abs(event.clientX - touch.current.x) > 3) scrub(event.clientX);
  }
  return <section className="wireframe-section" aria-labelledby="wireframe-title">
    <div className="wireframe-heading"><h2 id="wireframe-title">Works on any component or screen</h2><p>From a rough idea to the details that make it feel right. Give every step a place on the timeline.</p></div>
    <div ref={card} className="wireframe-card" onPointerEnter={event => { if (event.pointerType === 'mouse') { progress.stop(); setHovered(true); } }} onPointerLeave={() => setHovered(false)} onPointerMove={move}
      onPointerDown={event => {
        if (event.pointerType === 'mouse' || (event.target as HTMLElement).closest('button,input')) return;
        progress.stop(); setPlaying(false); touch.current = { id: event.pointerId, x: event.clientX }; event.currentTarget.setPointerCapture(event.pointerId);
      }} onPointerUp={() => { touch.current = null; }} onPointerCancel={() => { touch.current = null; }}>
      <div className="wireframe-stage" aria-hidden="true">
        <svg viewBox="0 0 560 330" className="wireframe-screen">
          <motion.rect x="1" y="1" width="558" height="328" rx={radius} fill={surface} stroke="#dcdedc" />
          <path d="M1 46H559" stroke="#e3e5e3" /><circle cx="20" cy="24" r="3" fill="#d6d8d6" /><circle cx="32" cy="24" r="3" fill="#d6d8d6" /><circle cx="44" cy="24" r="3" fill="#d6d8d6" />
          <motion.rect style={{ opacity: headlineDraft }} fill="#e5e5e5" x="32" y="73" width="180" height="18" rx="2" />
          <motion.g style={{ opacity: subtitleDraft }} fill="#e5e5e5"><rect x="32" y="105" width="245" height="8" rx="2" /><rect x="32" y="122" width="195" height="8" rx="2" /></motion.g>
          <motion.text style={{ opacity: headline }} x="32" y="91" fontSize="24" fontWeight="500" fill="#303a33">A little more focused.</motion.text>
          <motion.text style={{ opacity: subtitle }} x="32" y="116" fontSize="12" fill="#7b827c">A space for your next good idea.</motion.text>
          <motion.g style={{ opacity: cta }}><rect x="431" y="75" width="96" height="32" rx="16" fill="#e2eee5" /><text x="479" y="95" textAnchor="middle" fontSize="11" fill="#427452">New project +</text></motion.g>
          {[32, 201, 370].map((x, index) => <g key={x}>
            <motion.rect x={x} y="151" width="157" height="143" rx={cardRadius} fill="#fff" stroke="#dfe4df" />
            <motion.rect x={x + 12} y="163" width="133" height="66" rx={thumbRadius} fill={thumbFill[index === 1 ? 1 : 0]} />
            <motion.g style={{ opacity: thumbs }} fill={iconFill[index === 1 ? 1 : 0]}>
              <rect x={x + 26} y="180" width="30" height="32" rx="5" /><rect x={x + 63} y="180" width="66" height="9" rx="4" /><rect x={x + 63} y="198" width="45" height="6" rx="3" />
            </motion.g>
            <motion.path d={`M${x + 12} 163l133 66m0-66l-133 66`} stroke="#c7cfc7" style={{ opacity: crosses }} />
            <motion.rect x={x + 12} y="245" width="85" height="8" rx="4" fill={accent} /><rect x={x + 12} y="262" width="114" height="5" rx="2" fill="#e3e6e3" />
          </g>)}
          <motion.rect x="32" y="312" width={barWidth} height="3" rx="1.5" fill={accent} />
        </svg>
      </div>
      <div className="wireframe-timeline">
        <div className="wireframe-ruler" aria-hidden="true">{Array.from({ length: TICKS }, (_, i) => <Tick key={i} at={i / (TICKS - 1)} progress={progress} />)}<motion.i style={{ left: marker }} /></div>
        <div className="wireframe-labels" aria-hidden="true">{Array.from({ length: STEPS }, (_, i) => <span key={i} style={{ left: `${i / (STEPS - 1) * 100}%` }}>{String(i + 1).padStart(2, '0')}</span>)}</div>
        <input ref={range} type="range" min="0" max="100" step="0.1" defaultValue="0" aria-label="Explore wireframe evolution" onFocus={() => { progress.stop(); setPlaying(false); }} onChange={event => { progress.stop(); setPlaying(false); progress.set(Number(event.target.value) / 100); }} />
        <div className="wireframe-endpoints"><span>First draft</span><span>Finding its form</span></div>
      </div>
    </div>
  </section>;
}
