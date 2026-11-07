import { memo, useEffect, useRef } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls, type MotionValue } from 'framer-motion';

/** A tiny, decorative take on the timeline that sits inside the hero headline. */
const BARS = 18;
const LAST = BARS - 1;
const REST = 0.2;
const SPREAD = 2.4;
const SWEEP = { duration: 3.4, ease: [0.45, 0, 0.55, 1] as const, repeat: Infinity, repeatType: 'mirror' as const, repeatDelay: 0.5 };

const Bar = memo(function Bar({ at, position }: { at: number; position: MotionValue<number> }) {
  const major = at % 3 === 0;
  const swell = (p: number) => Math.exp(-Math.pow((p - at) / SPREAD, 2));
  const scaleY = useTransform(position, p => REST + swell(p) * (major ? 1 : 0.8) * (1 - REST));
  const opacity = useTransform(position, p => 0.45 + swell(p) * 0.45);
  return <motion.span className="hero-tl-bar" style={{ scaleY, opacity }} />;
});

export function HeroTimeline() {
  const reduced = useReducedMotion();
  const position = useMotionValue(reduced ? 12 : 0);
  const left = useTransform(position, p => `${(p / LAST) * 100}%`);
  const track = useRef<HTMLSpanElement>(null);
  const playback = useRef<AnimationPlaybackControls>(undefined);

  function autoplay() {
    playback.current?.stop();
    if (reduced) return;
    // Resume from wherever the pointer left the playhead, heading to the far end first.
    const target = position.get() > LAST / 2 ? 0 : LAST;
    // The first leg keeps the full sweep's pace, so a short trip back isn't stretched over 3.4s.
    const duration = Math.max(0.4, SWEEP.duration * Math.abs(target - position.get()) / LAST);
    playback.current = animate(position, target, { ...SWEEP, duration, repeat: 0, onComplete: () => { playback.current = animate(position, [target, LAST - target], SWEEP); } });
  }

  useEffect(() => {
    if (reduced) { position.set(12); return; }
    autoplay();
    return () => playback.current?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  function follow(event: React.PointerEvent) {
    const box = track.current?.getBoundingClientRect();
    if (!box || event.pointerType === 'touch') return;
    playback.current?.stop();
    const p = Math.max(0, Math.min(LAST, ((event.clientX - box.left) / box.width) * LAST));
    playback.current = animate(position, p, { type: 'spring', stiffness: 500, damping: 40 });
  }

  return <span ref={track} className="hero-tl" aria-hidden="true" onPointerMove={follow} onPointerLeave={autoplay}>
    {Array.from({ length: BARS }, (_, i) => <Bar key={i} at={i} position={position} />)}
    <motion.span className="hero-tl-playhead" style={{ left }} />
  </span>;
}
