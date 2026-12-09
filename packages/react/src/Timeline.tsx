import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { animate, AnimatePresence, cubicBezier, motion, MotionConfig, useInView, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type AnimationPlaybackControls, type MotionValue } from 'framer-motion';
import { IconPlayerPause, IconPlayerPlay } from './icons';
import { IsolatedPreview } from './IsolatedPreview';
import { defaultSettingsFor, PHONE_QUERY, sanitizeSettings } from './settings';
import { motionTokens } from './tokens';
import type { TimelineProps, TimelineContext, SoundHandler } from './types';
import './styles.css';

const pad = (n: number) => String(n).padStart(2, '0');
const bound = (value: number, count: number) => Math.max(0, Math.min(Math.max(0, count - 1), Number.isFinite(value) ? value : 0));

// Fixed playback transition: one calm ease-out, slightly longer for longer jumps.
const PLAYBACK_MS = 280;
const PLAYBACK_EASE: [number, number, number, number] = [0.19, 1, 0.22, 1];
// Labels are relative to the default pace; `rate` is iterations per second.
const SPEEDS = [{ label: '0.5×', rate: 1 }, { label: '1×', rate: 2 }, { label: '2×', rate: 4 }] as const;
const DEFAULT_RATE = 2;
// Intro hint: the timeline (not the preview) scrubs forward up to 7 iterations (version 1 to 8), then back, 800ms each way on the shared ease-in-out.
const HINT_STEPS = 7;
/** Drag ticks: above this scrub speed (bars/second) click every 4th bar; back to every bar below the lower one. */
const TICK_FAST_ABOVE = 14;
const TICK_SLOW_BELOW = 8;
/** Ambient loop (`loop`): one pass across the whole timeline, then a quick ease-in-out rewind. */
const LOOP_FORWARD_MS = 4700;
const LOOP_REWIND_MS = 400;
/** Pausing glides the loop to a stop (~0.5s) and resuming eases it back up (~0.8s): exponential time constants. */
const LOOP_SLOW_TAU_MS = 160;
const LOOP_SPEED_UP_TAU_MS = 260;
/** Hover scrub: arriving on the timeline, the playhead eases to the cursor over this long instead of snapping. */
const HOVER_CATCH_MS = 200;
const HINT_LEG_MS = 800;
const HINT_EASE = motionTokens.easeInOut.match(/[\d.]+/g)!.map(Number) as [number, number, number, number];
// Rubber band: dragging past either end stretches the ruler (never the value). Tuned from the tweak panel's Rubber band section.
/** Ever-growing resistance: approaches `max` px but never reaches it; `resistance` scales how long a pull that takes. */
const rubberBand = (overshoot: number, max: number, resistance: number) =>
  max <= 0 ? 0 : Math.sign(overshoot) * max * (1 - 1 / (Math.abs(overshoot) / (max * resistance) + 1));
interface StretchShape { reach: number; falloff: number; max: number; thinning: number }
/** How far a point at `t` (0 = first, 1 = last) moves for a given stretch. Only the `reach` nearest the pulled edge moves,
 *  with a power falloff, so the bars nearest that edge spread the most and the playhead at the edge moves the full amount. */
const stretchAt = (stretch: number, t: number, { reach, falloff }: StretchShape) =>
  stretch * Math.pow(Math.max(0, 1 - (stretch > 0 ? 1 - t : t) / reach), falloff);
/** Height multiplier while stretched: a bar thins by how far it has moved, relative to the max stretch, like a band under tension.
 *  So bars outside the reach keep their height, the edge bars thin most, and the thinning eases back out with the release spring. */
const thinningAt = (stretch: number, t: number, band: StretchShape) =>
  band.max <= 0 ? 1 : 1 - band.thinning * Math.min(1, Math.abs(stretchAt(stretch, t, band)) / band.max);

/** Detents: the drag catches on every bar and snaps across to the next, like a notched knob. `perUnit` is bars per version.
 *  Between two bars the playhead follows a sigmoid f^k / (f^k + (1-f)^k): k = 1 is a plain 1:1 drag, higher k holds it near
 *  each bar longer and snaps faster through the middle. Still continuous, so the swell and preview never jump. */
const detent = (value: number, strength: number, perUnit: number) => {
  if (strength <= 0 || perUnit <= 0) return value;
  const k = 1 + strength * 9;
  const u = value * perUnit, n = Math.floor(u), f = u - n;
  const a = Math.pow(f, k), b = Math.pow(1 - f, k);
  return (n + (a + b > 0 ? a / (a + b) : f)) / perUnit;
};

/** Live phone-breakpoint match, so the default ruler follows a resize or rotation. */
function subscribePhone(onChange: () => void) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
const readPhone = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(PHONE_QUERY).matches;
const usePhone = () => useSyncExternalStore(subscribePhone, readPhone, () => false);

interface SwellShape { rest: number; spread: number; strength: number }

/** A bar's height as a fraction of the max: the swell around the playhead, times any rubber-band thinning. */
const tickScale = (p: number, s: number, at: number, t: number, major: boolean, { rest, spread, strength }: SwellShape, band: StretchShape) =>
  (rest + Math.exp(-Math.pow((p - at) / spread, 2)) * (major ? 1 : 0.8) * (1 - rest) * strength) * thinningAt(s, t, band);

/** Memoized: the playhead crosses iterations many times per jump, and only `hovered` changes then. */
const RulerTick = memo(function RulerTick({ at, t, major, hovered, position, stretch, band, shape }: { at: number; t: number; major: boolean; hovered: boolean; position: TimelineContext<unknown>['position']; stretch: MotionValue<number>; band: StretchShape; shape: SwellShape }) {
  const { spread, strength } = shape;
  const scale = useTransform([position, stretch], ([p, s]: number[]) => tickScale(p, s, at, t, major, shape, band));
  const opacity = useTransform(position, p => 0.25 + Math.exp(-Math.pow((p - at) / (spread * 0.95), 2)) * 0.4 * strength);
  const x = useTransform(stretch, s => stretchAt(s, t, band));
  return <motion.span className="ib-ruler-tick" data-hovered={hovered || undefined} style={{ x, scaleY: scale, opacity }} />;
});

/** The hover label: it sits a fixed gap above the hovered bar's current top, so it rises and falls with the swell. */
const VersionTooltip = memo(function VersionTooltip({ at, t, major, position, stretch, band, shape, barHeight, children }: { at: number; t: number; major: boolean; position: MotionValue<number>; stretch: MotionValue<number>; band: StretchShape; shape: SwellShape; barHeight: number; children: string }) {
  const y = useTransform([position, stretch], ([p, s]: number[]) => (1 - tickScale(p, s, at, t, major, shape, band)) * barHeight);
  const x = useTransform(stretch, s => stretchAt(s, t, band));
  return <motion.span className="ib-version-tooltip" role="tooltip" style={{ left: `${t * 100}%`, x, y }}>{children}</motion.span>;
});

/** A version label under the ruler; it rides the same stretch as the tick above it. */
const RulerLabel = memo(function RulerLabel({ t, current, stretch, band, children }: { t: number; current: boolean; stretch: MotionValue<number>; band: StretchShape; children: string }) {
  const x = useTransform(stretch, s => stretchAt(s, t, band));
  return <motion.span style={{ left: `${t * 100}%`, x }} data-current={current}>{children}</motion.span>;
});

/** `base` × the largest scale (≤ 1) at which the box's natural size fits inside the area's content box. */
function useFitScale(area: RefObject<HTMLElement | null>, box: RefObject<HTMLElement | null>, base: number, enabled: boolean) {
  const scale = useMotionValue(base);
  useEffect(() => {
    const outer = area.current, inner = box.current;
    if (!enabled || !outer || !inner || typeof ResizeObserver === 'undefined') { scale.set(base); return; }
    const measure = () => {
      const style = getComputedStyle(outer);
      const width = outer.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const height = outer.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const naturalWidth = Math.max(inner.offsetWidth, inner.scrollWidth), naturalHeight = Math.max(inner.offsetHeight, inner.scrollHeight);
      if (!naturalWidth || !naturalHeight || width <= 0 || height <= 0) { scale.set(base); return; }
      scale.set(base * Math.min(1, width / (naturalWidth * base), height / (naturalHeight * base)));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(inner);
    // The preview renders into a shadow root after mount; watch its host too.
    const host = inner.querySelector('.ib-preview-host');
    if (host) observer.observe(host);
    measure();
    return () => observer.disconnect();
  }, [area, box, base, enabled, scale]);
  return scale;
}

export function Timeline<T>({ title, iterations, renderIteration, initialIndex = 0, index: controlledIndex, onIndexChange, className = '', settings: supplied, toolbar, hint = false, onHintEnd, onSound, controls = true, loop = false, hoverScrub = false, paused = false, layout = 'card', isolate = true }: TimelineProps<T>) {
  const count = iterations.length;
  const phone = usePhone();
  // Starts from defaults that fit this many iterations (and phones); anything the host passes in `settings` wins.
  const settings = useMemo(() => sanitizeSettings({ ...defaultSettingsFor(count, phone), ...supplied }), [supplied, count, phone]);
  const initial = Math.round(bound(controlledIndex ?? initialIndex, count));
  const position = useMotionValue(initial);
  // What the ruler and playhead show: mirrors `position`, except during the intro hint, when only it moves.
  const ruler = useMotionValue(initial);
  // Visual-only playhead offset while a drag overshoots the track; the value itself never leaves 0…count-1.
  const stretch = useMotionValue(0);
  const weightsAt = useCallback((value: number): number[] => {
    const p = bound(value, count);
    return iterations.map((_, i) => Math.max(0, 1 - Math.abs(i - p)));
  }, [count, iterations]);
  const previewWeights = useMotionValue<readonly number[]>(weightsAt(initial));
  const directPreview = useRef<{ from: number; to: number; weights: readonly number[] } | null>(null);
  const [selected, setSelected] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  // True from pressing the playhead itself until release, so the cursor closes into a fist before the drag starts.
  const [grabbing, setGrabbing] = useState(false);
  const [speed, setSpeed] = useState<number>(DEFAULT_RATE);
  const slider = useRef<HTMLInputElement>(null);
  const tickTrack = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; startX: number; moved: boolean } | null>(null);
  const [hoveredTick, setHoveredTick] = useState<number | null>(null);
  const dragging = useRef(false);
  const selectedRef = useRef(initial);
  const barRef = useRef(-1);
  const scrubSpeed = useRef({ at: 0, barsPerSecond: 0, fast: false });
  const targetRef = useRef(initial);
  const externalChange = useRef(onIndexChange);
  const animation = useRef<AnimationPlaybackControls | null>(null);
  const reducedMotion = !!useReducedMotion();
  const sliderId = useId();
  const hinting = useRef(false);
  const hintEnd = useRef(onHintEnd);
  const soundHandler = useRef(onSound);
  // Hover scrub and the ambient loop.
  const root = useRef<HTMLElement>(null);
  const visual = useRef<HTMLDivElement>(null);
  const previewBox = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.25 });
  const [pageVisible, setPageVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  const [hovering, setHovering] = useState(false);
  const hoverRef = useRef(false);
  const hoverCatchUntil = useRef(0);
  const looping = useRef(false);
  const [loopStopped, setLoopStopped] = useState(false);
  const loopActive = loop && !loopStopped;
  externalChange.current = onIndexChange;
  hintEnd.current = onHintEnd;
  soundHandler.current = onSound;
  const cue: SoundHandler = (name, detail) => soundHandler.current?.(name, detail);

  useMotionValueEvent(ruler, 'change', value => {
    if (!dragging.current && slider.current) slider.current.value = String(bound(value, count));
  });
  useMotionValueEvent(position, 'change', value => {
    if (!hinting.current) ruler.set(value);
    const direct = directPreview.current;
    if (direct && direct.to !== direct.from) {
      const progress = Math.max(0, Math.min(1, (value - direct.from) / (direct.to - direct.from)));
      previewWeights.set(iterations.map((_, i) => (direct.weights[i] ?? 0) * (1 - progress) + (i === direct.to ? progress : 0)));
    } else previewWeights.set(weightsAt(value));
    // While dragging, the tick follows scrub speed: a slow scrub clicks on every bar, a fast one only on every fourth bar
    // (counted from each version's own bar, so versions always click). Speed is smoothed bars/second with hysteresis,
    // so it doesn't flip between the two around one speed.
    const bar = Math.round(bound(value, count) / Math.max(1, count - 1) * divisions);
    const previousBar = barRef.current;
    if (bar !== previousBar) {
      barRef.current = bar;
      if ((dragging.current || hoverRef.current) && !playing && !hinting.current && previousBar >= 0) {
        const now = performance.now(), scrub = scrubSpeed.current;
        const instant = Math.abs(bar - previousBar) / Math.max(1, now - scrub.at) * 1000;
        scrub.barsPerSecond = now - scrub.at > 250 ? instant * 0.5 : scrub.barsPerSecond * 0.6 + instant * 0.4;
        scrub.at = now;
        if (scrub.fast ? scrub.barsPerSecond < TICK_SLOW_BELOW : scrub.barsPerSecond > TICK_FAST_ABOVE) scrub.fast = !scrub.fast;
        const step = scrub.fast ? 4 : 1;
        const perVersion = Math.max(1, Math.round(divisions / Math.max(1, count - 1)));
        // A fast move can skip bars in one update: click if any bar crossed lands on the step.
        const dir = Math.sign(bar - previousBar);
        for (let b = bar; b !== previousBar; b -= dir) {
          if ((b % perVersion) % step === 0) { cue('tick', { at: b / divisions }); break; }
        }
      }
    }
    const next = Math.round(bound(value, count));
    if (next !== selectedRef.current) {
      selectedRef.current = next;
      // Otherwise tick once per version the user moves through (keys, a tap's glide); stay quiet for autoplay and the hint.
      if (!dragging.current && !hoverRef.current && !looping.current && !playing && !hinting.current) cue('tick', { at: next / Math.max(1, count - 1) });
      if (playing) {
        targetRef.current = next;
        externalChange.current?.(next);
      }
      setSelected(next);
    }
  });

  const seek = useCallback((value: number, immediate = false, notify = true, direct = false) => {
    const next = bound(value, count);
    // Keep long jumps only modestly slower; measure from the current visual position.
    const distance = Math.abs(next - position.get());
    const travelFactor = 1 + 0.25 * Math.min(1, Math.max(0, distance - 1) / Math.max(1, count - 2));
    directPreview.current = direct && !immediate && !reducedMotion && distance > 0
      ? { from: position.get(), to: next, weights: [...previewWeights.get()] }
      : null;
    if (distance === 0) previewWeights.set(weightsAt(next));
    targetRef.current = next;
    if (notify) externalChange.current?.(Math.round(next));
    animation.current?.stop();
    if (immediate || reducedMotion) position.set(next);
    else animation.current = animate(position, next, { type: 'tween', duration: PLAYBACK_MS * travelFactor / 1000, ease: PLAYBACK_EASE });
    if (slider.current && immediate) slider.current.value = String(next);
  }, [count, position, previewWeights, reducedMotion, weightsAt]);

  useEffect(() => {
    if (controlledIndex !== undefined && Math.round(bound(controlledIndex, count)) !== Math.round(targetRef.current) && !dragging.current) seek(Math.round(bound(controlledIndex, count)), false, false);
  }, [controlledIndex, count, seek]);
  useEffect(() => {
    if (selectedRef.current >= count && count) seek(count - 1, true);
  }, [count, seek]);
  useEffect(() => () => animation.current?.stop(), []);
  useEffect(() => {
    if (!hint) return;
    const from = Math.round(bound(position.get(), count));
    const to = Math.min(count - 1, from + HINT_STEPS);
    if (reducedMotion || to === from) { hintEnd.current?.(); return; }
    // The hint moves only the ruler: the preview, selected index and app state stay on `from`.
    hinting.current = true;
    animation.current = animate(ruler, [from, to, from], {
      duration: HINT_LEG_MS * 2 / 1000, times: [0, 0.5, 1], ease: [HINT_EASE, HINT_EASE],
      onComplete: () => { hinting.current = false; ruler.set(position.get()); hintEnd.current?.(); },
    });
  }, [hint]); // eslint-disable-line react-hooks/exhaustive-deps -- run once when the hint is requested
  /** Any user input stops the hint and takes over from wherever the timeline is. */
  function interruptHint() {
    if (!hinting.current) return;
    hinting.current = false;
    animation.current?.stop();
    const at = bound(ruler.get(), count);
    targetRef.current = Math.round(at);
    position.set(at);
    hintEnd.current?.();
  }
  useEffect(() => { if (reducedMotion) { directPreview.current = null; previewWeights.set(weightsAt(selectedRef.current)); animation.current?.stop(); targetRef.current = selectedRef.current; position.set(selectedRef.current); externalChange.current?.(selectedRef.current); setPlaying(false); } }, [reducedMotion, position, previewWeights, weightsAt]);
  useEffect(() => {
    const pauseHidden = () => { if (document.hidden) { if (hinting.current) { hinting.current = false; ruler.set(position.get()); hintEnd.current?.(); } directPreview.current = null; setPlaying(false); animation.current?.stop(); const stopped = Math.round(bound(position.get(), count)); targetRef.current = stopped; position.set(stopped); externalChange.current?.(stopped); } };
    document.addEventListener('visibilitychange', pauseHidden);
    return () => document.removeEventListener('visibilitychange', pauseHidden);
  }, [count, position]);
  useEffect(() => {
    if (!playing || count < 2) return;
    animation.current?.stop();
    directPreview.current = null;
    previewWeights.set(weightsAt(position.get()));
    if (position.get() >= count - 1) { setPlaying(false); return; }
    if (reducedMotion) {
      const timer = window.setInterval(() => {
        const next = Math.min(count - 1, Math.floor(position.get()) + 1);
        position.set(next);
        if (next === count - 1) setPlaying(false);
      }, 1000 / speed);
      return () => clearInterval(timer);
    }
    // One clock for the entire timeline: no per-iteration dwell or easing restart.
    const playback = animate(position, count - 1, {
      type: 'tween', ease: 'linear',
      duration: (count - 1 - position.get()) / speed,
      onComplete: () => setPlaying(false),
    });
    animation.current = playback;
    return () => playback.stop();
  }, [playing, count, speed, position, previewWeights, reducedMotion, weightsAt]);
  useEffect(() => {
    if (!loop) return;
    const change = () => setPageVisible(!document.hidden);
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, [loop]);
  // Ambient loop: forward across the whole timeline, a quick rewind, repeat. It runs on its own frame clock with a
  // speed that eases, so `paused` glides it to a stop and back up to speed instead of cutting in and out. Dragging,
  // hover scrub, off screen or a hidden tab stop it outright; it always resumes from wherever the playhead was left.
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const loopSpeed = useRef(0);
  useEffect(() => {
    if (!loopActive || hovering || scrubbing || grabbing || playing || reducedMotion || !inView || !pageVisible || count < 2) return;
    looping.current = true;
    directPreview.current = null;
    const last = count - 1;
    const rewindEase = cubicBezier(...HINT_EASE);
    let rewind: { from: number; t: number } | null = position.get() >= last - 0.001 ? { from: position.get(), t: 0 } : null;
    let previous = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const dt = Math.min(64, now - previous);
      previous = now;
      // Ease the speed toward 0 (paused) or 1 (running): exponential, so it glides rather than ramps.
      const target = pausedRef.current ? 0 : 1;
      const tau = target === 0 ? LOOP_SLOW_TAU_MS : LOOP_SPEED_UP_TAU_MS;
      loopSpeed.current += (target - loopSpeed.current) * (1 - Math.exp(-dt / tau));
      if (Math.abs(target - loopSpeed.current) < 0.002) loopSpeed.current = target;
      const speed = loopSpeed.current;
      // Leave a running settle animation (after a drag) alone, and don't touch the value at rest.
      if (speed > 0 && !position.isAnimating()) {
        if (rewind) {
          rewind.t = Math.min(1, rewind.t + speed * dt / (Math.max(0.1, rewind.from / last) * LOOP_REWIND_MS));
          position.set(rewind.from * (1 - rewindEase(rewind.t)));
          if (rewind.t >= 1) rewind = null;
        } else {
          const next = Math.min(last, position.get() + speed * dt * last / LOOP_FORWARD_MS);
          position.set(next);
          if (next >= last) rewind = { from: last, t: 0 };
        }
      }
      frame = requestAnimationFrame(tick);
    });
    return () => { cancelAnimationFrame(frame); looping.current = false; };
  }, [loopActive, hovering, scrubbing, grabbing, playing, reducedMotion, inView, pageVisible, count, position]);

  function scrub(event: ChangeEvent<HTMLInputElement>) {
    scrubTo(Number(event.currentTarget.value));
  }
  function scrubTo(value: number) {
    interruptHint();
    directPreview.current = null;
    animation.current?.stop();
    const changed = Math.round(bound(value, count)) !== targetRef.current;
    targetRef.current = Math.round(bound(value, count));
    previewWeights.set(weightsAt(reducedMotion ? Math.round(bound(value, count)) : bound(value, count)));
    position.set(reducedMotion ? Math.round(bound(value, count)) : bound(value, count));
    if (changed) externalChange.current?.(targetRef.current);
    if (slider.current) slider.current.value = String(position.get());
  }
  function finish() {
    gesture.current = null;
    // Let go fast: a short spring with no bounce, so the edge never reads as springy.
    setGrabbing(false);
    if (stretch.get() !== 0) animate(stretch, 0, { type: 'spring', duration: settings.stretchRelease / 1000, bounce: settings.stretchBounce });
    if (!dragging.current) return;
    dragging.current = false;
    setScrubbing(false);
    seek(Math.round(bound(position.get(), count)));
  }
  function pointerPosition(clientX: number) {
    const rect = tickTrack.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    return bound((clientX - rect.left) / rect.width * Math.max(0, count - 1), count);
  }
  /** How far past either end of the track the pointer is, in px (0 inside it). */
  function pointerOvershoot(clientX: number) {
    const rect = tickTrack.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return 0;
    return clientX < rect.left ? clientX - rect.left : clientX > rect.right ? clientX - rect.right : 0;
  }
  function pointerTick(clientX: number) {
    return Math.round(pointerPosition(clientX) / Math.max(1, count - 1) * divisions);
  }
  /** Hover scrub: the playhead follows the mouse, easing over on arrival so it never snaps across the ruler. */
  function hoverTo(clientX: number) {
    const value = pointerPosition(clientX);
    const target = reducedMotion ? Math.round(value) : detent(value, settings.detentStrength, divisions / Math.max(1, count - 1));
    const now = performance.now();
    if (!hoverRef.current) {
      hoverRef.current = true;
      setHovering(true);
      interruptHint();
      hoverCatchUntil.current = now + HOVER_CATCH_MS;
      scrubSpeed.current = { at: now, barsPerSecond: 0, fast: false };
    }
    const remaining = hoverCatchUntil.current - now;
    if (remaining > 0 && !reducedMotion) {
      directPreview.current = null;
      targetRef.current = Math.round(target);
      animation.current?.stop();
      animation.current = animate(position, target, { duration: remaining / 1000, ease: [0.23, 1, 0.32, 1] });
    } else scrubTo(target);
  }
  function hoverLeave() {
    if (!hoverRef.current) return;
    hoverRef.current = false;
    setHovering(false);
    // With the loop running it takes over from here; otherwise settle on the nearest version.
    if (!loopActive && !dragging.current) seek(Math.round(bound(position.get(), count)));
  }
  function pointerMove(event: PointerEvent<HTMLInputElement>) {
    const value = pointerPosition(event.clientX);
    const fineMouse = event.pointerType === 'mouse' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fineMouse && !hoverScrub) setHoveredTick(pointerTick(event.clientX));
    if (fineMouse && hoverScrub && !gesture.current) { hoverTo(event.clientX); return; }
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    if (Math.abs(event.clientX - active.startX) > 4) active.moved = true;
    if (active.moved) {
      dragging.current = true;
      setScrubbing(true);
      scrubTo(reducedMotion ? value : detent(value, settings.detentStrength, divisions / Math.max(1, count - 1)));
      const pulled = reducedMotion ? 0 : rubberBand(pointerOvershoot(event.clientX), settings.stretchMax, settings.stretchResistance);
      stretch.set(pulled);
    }
  }
  function pointerDown(event: PointerEvent<HTMLInputElement>) {
    if (event.button !== 0 || !event.isPrimary || gesture.current || count < 2) return;
    // A touch or pen takes the timeline over from the ambient loop for good; a mouse just pauses it while hovering.
    if (event.pointerType !== 'mouse') setLoopStopped(true);
    interruptHint();
    // Native range track presses jump immediately; handle taps separately from drags.
    event.preventDefault();
    // Focus comes from code after preventDefault, so browsers treat it as keyboard focus and would show the ring;
    // mark it as pointer focus (styles.css hides the ring) until a key is pressed or focus leaves.
    event.currentTarget.dataset.pointerFocus = '';
    event.currentTarget.focus({ preventScroll: true });
    animation.current?.stop();
    setPlaying(false);
    gesture.current = { id: event.pointerId, startX: event.clientX, moved: false };
    scrubSpeed.current = { at: performance.now(), barsPerSecond: 0, fast: false };
    // Pressed on the playhead (its 24px-wide thumb), not the track around it.
    const rect = tickTrack.current?.getBoundingClientRect();
    if (rect) setGrabbing(Math.abs(event.clientX - (rect.left + bound(ruler.get(), count) / Math.max(1, count - 1) * rect.width + stretch.get())) <= 12);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerUp(event: PointerEvent<HTMLInputElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    gesture.current = null;
    setGrabbing(false);
    if (active.moved) finish();
    else { seek(Math.round(pointerTick(event.clientX) * Math.max(0, count - 1) / divisions), false, true, true); }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (event.pointerType !== 'mouse') setHoveredTick(null);
  }
  function keyboard(event: KeyboardEvent<HTMLInputElement>) {
    delete event.currentTarget.dataset.pointerFocus;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) return;
    event.preventDefault(); setPlaying(false); setLoopStopped(true); interruptHint();
    const key = event.key;
    seek(key === 'Home' ? 0 : key === 'End' ? count - 1 : targetRef.current + (['ArrowRight', 'ArrowUp', 'PageUp'].includes(key) ? 1 : -1) * (key.startsWith('Page') ? 5 : 1), true);
  }

  function speedKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    const step = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const current = SPEEDS.findIndex(option => option.rate === speed);
    const next = (current + step + SPEEDS.length) % SPEEDS.length;
    setSpeed(SPEEDS[next].rate);
    cue('notch', { at: next / Math.max(1, SPEEDS.length - 1) });
    event.currentTarget.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
  }

  // Never clip the preview: scale it down (never up) until its natural size fits the preview area. `fill` previews size themselves.
  const fitScale = useFitScale(visual, previewBox, settings.scale, layout === 'card');
  const context: TimelineContext<T> = { position, iterations, reducedMotion, previewWeights };
  const current = iterations[selected] ?? iterations[0];
  const divisions = Math.max(1, Math.min(240, (count - 1) * settings.barsPerIteration));
  const band = useMemo<StretchShape>(() => ({ reach: settings.stretchReach, falloff: settings.stretchFalloff, max: settings.stretchMax, thinning: settings.stretchThinning }), [settings.stretchReach, settings.stretchFalloff, settings.stretchMax, settings.stretchThinning]);
  const bandKey = `${band.reach}-${band.falloff}-${band.max}-${band.thinning}`;
  const shape = useMemo<SwellShape>(() => ({ rest: settings.restHeight, spread: settings.swellWidth, strength: settings.swellStrength }), [settings.restHeight, settings.swellWidth, settings.swellStrength]);
  // Bars are centre-to-centre, 12px in from each edge, so the playhead thumb lines up with them.
  const naturalWidth = 24 + divisions * (settings.barThickness + settings.barSpacing);
  const timelineStyle = {
    '--ib-timeline-w': `${Math.min(settings.timelineWidth, naturalWidth)}px`,
    '--ib-bar-h': `${settings.maxBarHeight}px`,
    '--ib-bar-w': `${settings.barThickness}px`,
    '--ib-bar-radius': `${settings.barRadius}px`,
    '--ib-bar-color': settings.barColor,
    '--ib-playhead': settings.playheadColor,
  } as CSSProperties;
  const hoveredVersion = hoveredTick === null ? null : Math.round(hoveredTick * Math.max(0, count - 1) / divisions);
  const labelStep = Math.max(1, Math.ceil((count - 1) / 6));
  const labels = iterations.map((iteration, i) => ({ iteration, i })).filter(({ i }) => i % labelStep === 0 || i === count - 1);

  return <MotionConfig reducedMotion="user"><section ref={root} className={`ib-viewer ${className}`} data-layout={layout} aria-label={`${title} evolution`}>
    <div className="ib-visual" ref={visual} style={layout === 'fill' ? undefined : { height: settings.previewHeight }}>
      <motion.div className="ib-preview-scale" ref={previewBox} style={{ scale: fitScale }}>
        {current ? isolate ? <IsolatedPreview iterationId={current.id} render={() => renderIteration(current, context)} /> : <div className="ib-preview-host" data-iteration={current.id}>{renderIteration(current, context)}</div> : <p className="ib-empty">No iterations yet.</p>}
      </motion.div>
    </div>
    <div className="ib-timeline" style={timelineStyle}>
      <div className="ib-ruler"><div className="ib-ticks" ref={tickTrack}>
        {Array.from({ length: divisions + 1 }, (_, i) => <RulerTick key={`${i}-${shape.rest}-${shape.spread}-${shape.strength}-${bandKey}`} at={i / divisions * Math.max(0, count - 1)} t={i / divisions} stretch={stretch} band={band} major={i % settings.barsPerIteration === 0} hovered={hoveredTick === i} position={ruler} shape={shape} />)}
        {/* Hidden mid-drag: it tracks the bar under the cursor, so it would hop and bounce between bars. */}
        {!scrubbing && !grabbing && hoveredTick !== null && hoveredVersion !== null && count > 0 && <VersionTooltip key={`${hoveredTick}-${bandKey}`} at={hoveredTick / divisions * Math.max(0, count - 1)} t={hoveredTick / divisions} major={hoveredTick % settings.barsPerIteration === 0} position={ruler} stretch={stretch} band={band} shape={shape} barHeight={settings.maxBarHeight}>{`Iteration ${hoveredVersion + 1}`}</VersionTooltip>}
      </div></div>
      <div className="ib-slider-hit-area">
        <label className="ib-sr-only" htmlFor={sliderId}>Scrub iterations</label>
        <motion.input id={sliderId} ref={slider} className="ib-scrubber" style={{ x: stretch }} data-grabbing={grabbing || scrubbing || undefined} type="range" min="0" max={Math.max(1, count - 1)} step="0.001" defaultValue={initial} disabled={count < 2} aria-valuenow={selected + 1} aria-valuemin={1} aria-valuemax={Math.max(1, count)} aria-valuetext={current ? `Iteration ${selected + 1} of ${count}: ${current.label}` : 'No iterations'} onChange={scrub} onKeyDown={keyboard} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerLeave={() => { setHoveredTick(null); hoverLeave(); }} onPointerCancel={finish} onLostPointerCapture={finish} onBlur={event => { delete event.currentTarget.dataset.pointerFocus; finish(); setHoveredTick(null); hoverLeave(); }} />
      </div>
      {settings.showLabels && <div className="ib-ruler-labels" aria-hidden="true">{labels.map(({ iteration, i }) => <RulerLabel key={`${iteration.id}-${bandKey}`} t={i / Math.max(1, count - 1)} current={i === selected} stretch={stretch} band={band}>{pad(i + 1)}</RulerLabel>)}</div>}
      {controls && <div className="ib-transport">
        <div className="ib-transport-pill">
          <button type="button" className="ib-play" aria-label={playing ? 'Pause timeline' : 'Play timeline'} disabled={count < 2} onClick={() => {
            interruptHint();
            cue('notch');
            if (playing) { animation.current?.stop(); seek(Math.round(position.get())); setPlaying(false); }
            else { if (selected >= count - 1) seek(0, true); setPlaying(true); }
          }}>
            {/* Both glyphs share one grid cell (styles.css), so the swap never reflows, even inside a shadow root where popLayout can't reach. */}
            <AnimatePresence initial={false}>
              <motion.span key={playing ? 'pause' : 'play'} className="ib-play-glyph" data-icon={playing ? 'pause' : 'play'} initial={{ opacity: 0, scale: 0.5, filter: 'blur(3px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.5, filter: 'blur(3px)' }} transition={{ type: 'spring', duration: 0.3, bounce: 0 }}>
                {playing ? <IconPlayerPause size={14} fill="currentColor" /> : <IconPlayerPlay size={14} fill="currentColor" />}
              </motion.span>
            </AnimatePresence>
          </button>
          <div className="ib-speed" data-edge={speed === SPEEDS[0].rate ? 'start' : speed === SPEEDS[SPEEDS.length - 1].rate ? 'end' : undefined} role="radiogroup" aria-label="Playback speed" onKeyDown={speedKeyboard} style={{ '--ib-speed-index': Math.max(0, SPEEDS.findIndex(option => option.rate === speed)) } as CSSProperties}>
            {/* One indicator positioned within the group, so page layout shifts never animate it. */}
            <span className="ib-speed-indicator" aria-hidden="true" />
            {SPEEDS.map(option => {
              const active = option.rate === speed;
              return <button key={option.rate} type="button" role="radio" aria-checked={active} tabIndex={active ? 0 : -1} data-active={active} onClick={() => { if (!active) cue('notch', { at: SPEEDS.indexOf(option) / Math.max(1, SPEEDS.length - 1) }); setSpeed(option.rate); }}>
                <span className="ib-speed-label">{option.label}</span>
              </button>;
            })}
          </div>
          {toolbar && <div className="ib-view-toolbar">{toolbar}</div>}
        </div>
      </div>}
    </div>
    <span className="ib-sr-only" aria-live="polite">{!playing && !scrubbing && !hovering && !loopActive && current ? `Iteration ${selected + 1}. ${current.label}` : ''}</span>
  </section></MotionConfig>;
}
