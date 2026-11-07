import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';
import { IconPlayerPause, IconPlayerPlay } from '@tabler/icons-react';
import './wireframe-section.css';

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
  const radius = useTransform(progress, [0, 1], [2, 20]);
  const surface = useTransform(progress, [0, 1], ['#ffffff', '#f9fbfa']);
  const accent = useTransform(progress, [0, 1], ['#d4d4d4', '#2e7256']);
  const polish = useTransform(progress, [0.15, 0.85], [0, 1]);
  const draft = useTransform(polish, value => 1 - value);
  const barWidth = useTransform(progress, [0, 1], [78, 154]);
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
  const running = playing && !reduced;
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
          <motion.g style={{ opacity: draft }} fill="#e5e5e5"><rect x="32" y="73" width="180" height="18" rx="2" /><rect x="32" y="105" width="245" height="8" rx="2" /><rect x="32" y="122" width="195" height="8" rx="2" /></motion.g>
          <motion.g style={{ opacity: polish }}><text x="32" y="91" fontSize="24" fontWeight="500" fill="#303a33">A little more focused.</text><text x="32" y="116" fontSize="12" fill="#7b827c">A space for your next good idea.</text><rect x="431" y="75" width="96" height="32" rx="16" fill="#e2eee5" /><text x="479" y="95" textAnchor="middle" fontSize="11" fill="#427452">New project +</text></motion.g>
          {[32, 201, 370].map((x, index) => <g key={x}>
            <motion.rect x={x} y="151" width="157" height="143" rx={radius} fill="#fff" stroke="#dfe4df" />
            <motion.rect x={x + 12} y="163" width="133" height="66" rx={radius} fill={index === 1 ? '#edf0ec' : '#e6ede7'} />
            <motion.g style={{ opacity: polish }} fill={index === 1 ? '#a7b7a4' : '#8bad98'}>
              <rect x={x + 26} y="180" width="30" height="32" rx="5" /><rect x={x + 63} y="180" width="66" height="9" rx="4" /><rect x={x + 63} y="198" width="45" height="6" rx="3" />
            </motion.g>
            <motion.path d={`M${x + 12} 163l133 66m0-66l-133 66`} stroke="#c7cfc7" style={{ opacity: draft }} />
            <motion.rect x={x + 12} y="245" width="85" height="8" rx="4" fill={accent} /><rect x={x + 12} y="262" width="114" height="5" rx="2" fill="#e3e6e3" />
          </g>)}
          <motion.rect x="32" y="312" width={barWidth} height="3" rx="1.5" fill={accent} />
        </svg>
      </div>
      <div className="wireframe-timeline">
        <div className="wireframe-ruler" aria-hidden="true">{Array.from({ length: 49 }, (_, i) => <Tick key={i} at={i / 48} progress={progress} />)}<motion.i style={{ left: marker }} /></div>
        <input ref={range} type="range" min="0" max="100" step="0.1" defaultValue="0" aria-label="Explore wireframe evolution" onFocus={() => { progress.stop(); setPlaying(false); }} onChange={event => { progress.stop(); setPlaying(false); progress.set(Number(event.target.value) / 100); }} />
        <div className="wireframe-endpoints"><span>First draft</span><span>Finding its form</span></div>
      </div>
      <div className="wireframe-controls"><button type="button" aria-label={running ? 'Pause wireframe animation' : 'Play wireframe animation'} onClick={() => { if (playing) { progress.stop(); setPlaying(false); } else { setHovered(false); setPlaying(true); } }} disabled={!!reduced}>{running ? <IconPlayerPause size={14} /> : <IconPlayerPlay size={14} />}</button><span className="wireframe-hint">Hover to explore. Tap to pause and drag.</span></div>
    </div>
  </section>;
}
