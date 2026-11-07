import { useCallback, useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { animate, motion, MotionConfig, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type AnimationPlaybackControls } from 'framer-motion';
import { IconPlayerPause, IconPlayerPlay } from '@tabler/icons-react';
import { IsolatedPreview } from './IsolatedPreview';
import { defaultSettings, sanitizeSettings } from './settings';
import type { JourneyProps, RevisionRenderContext } from './types';
import './styles.css';

const pad = (n: number) => String(n).padStart(2, '0');
const bound = (value: number, count: number) => Math.max(0, Math.min(Math.max(0, count - 1), Number.isFinite(value) ? value : 0));

function RulerTick({ at, major, position }: { at: number; major: boolean; position: RevisionRenderContext<unknown>['position'] }) {
  const scale = useTransform(position, p => 0.13 + Math.exp(-Math.pow((p - at) / 4.2, 2)) * (major ? 0.83 : 0.67));
  const opacity = useTransform(position, p => 0.25 + Math.exp(-Math.pow((p - at) / 4, 2)) * 0.4);
  return <motion.span className="ib-ruler-tick" style={{ scaleY: scale, opacity }} />;
}

export function Journey<T>({ title, revisions, renderRevision, initialIndex = 0, index: controlledIndex, onIndexChange, className = '', settings: supplied, toolbar }: JourneyProps<T>) {
  const count = revisions.length;
  const settings = useMemo(() => sanitizeSettings({ ...defaultSettings, ...supplied }), [supplied]);
  const initial = Math.round(bound(controlledIndex ?? initialIndex, count));
  const position = useMotionValue(initial);
  const [selected, setSelected] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [speed, setSpeed] = useState('1');
  const slider = useRef<HTMLInputElement>(null);
  const dragging = useRef(false);
  const selectedRef = useRef(initial);
  const targetRef = useRef(initial);
  const externalChange = useRef(onIndexChange);
  const animation = useRef<AnimationPlaybackControls | null>(null);
  const reducedMotion = !!useReducedMotion();
  const sliderId = useId();
  externalChange.current = onIndexChange;

  useMotionValueEvent(position, 'change', value => {
    const next = Math.round(bound(value, count));
    if (!dragging.current && slider.current) slider.current.value = String(bound(value, count));
    if (next !== selectedRef.current) {
      selectedRef.current = next;
      setSelected(next);
    }
  });

  const seek = useCallback((value: number, immediate = false, notify = true) => {
    const next = bound(value, count);
    targetRef.current = next;
    if (notify) externalChange.current?.(Math.round(next));
    animation.current?.stop();
    if (immediate || reducedMotion || (settings.mode === 'easing' && settings.duration === 0)) position.set(next);
    else if (settings.mode === 'spring') animation.current = animate(position, next, { type: 'spring', stiffness: settings.stiffness, damping: settings.damping, mass: settings.mass });
    else animation.current = animate(position, next, { type: 'tween', duration: settings.duration / 1000, ease: [settings.x1, settings.y1, settings.x2, settings.y2] });
    if (slider.current && immediate) slider.current.value = String(next);
  }, [count, position, reducedMotion, settings]);

  useEffect(() => {
    if (controlledIndex !== undefined && Math.round(bound(controlledIndex, count)) !== Math.round(targetRef.current) && !dragging.current) seek(Math.round(bound(controlledIndex, count)), false, false);
  }, [controlledIndex, count, seek]);
  useEffect(() => {
    if (selectedRef.current >= count && count) seek(count - 1, true);
  }, [count, seek]);
  useEffect(() => () => animation.current?.stop(), []);
  useEffect(() => { if (reducedMotion) { animation.current?.stop(); targetRef.current = selectedRef.current; position.set(selectedRef.current); externalChange.current?.(selectedRef.current); setPlaying(false); } }, [reducedMotion, position]);
  useEffect(() => {
    const pauseHidden = () => { if (document.hidden) { setPlaying(false); animation.current?.stop(); const stopped = Math.round(bound(position.get(), count)); targetRef.current = stopped; position.set(stopped); externalChange.current?.(stopped); } };
    document.addEventListener('visibilitychange', pauseHidden);
    return () => document.removeEventListener('visibilitychange', pauseHidden);
  }, [count, position]);
  useEffect(() => {
    if (!playing || count < 2) return;
    if (selected >= count - 1) { setPlaying(false); return; }
    const timer = window.setTimeout(() => seek(selected + 1), Math.max(settings.duration + 120, 1000 / Number(speed)));
    return () => clearTimeout(timer);
  }, [playing, selected, count, speed, seek, settings.duration]);

  function scrub(event: ChangeEvent<HTMLInputElement>) {
    animation.current?.stop();
    const value = Number(event.currentTarget.value);
    const changed = Math.round(bound(value, count)) !== targetRef.current;
    targetRef.current = Math.round(bound(value, count));
    position.set(reducedMotion ? Math.round(bound(value, count)) : bound(value, count));
    if (changed) externalChange.current?.(targetRef.current);
    if (reducedMotion && slider.current) slider.current.value = String(position.get());
  }
  function finish() {
    if (!dragging.current) return;
    dragging.current = false;
    setScrubbing(false);
    seek(Math.round(bound(position.get(), count)));
  }
  function keyboard(event: KeyboardEvent<HTMLInputElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) return;
    event.preventDefault(); setPlaying(false);
    const key = event.key;
    seek(key === 'Home' ? 0 : key === 'End' ? count - 1 : targetRef.current + (['ArrowRight', 'ArrowUp', 'PageUp'].includes(key) ? 1 : -1) * (key.startsWith('Page') ? 5 : 1));
  }

  const context: RevisionRenderContext<T> = { position, revisions, reducedMotion };
  const current = revisions[selected] ?? revisions[0];
  const divisions = Math.max(1, Math.min(120, (count - 1) * 4));
  const labelStep = Math.max(1, Math.ceil((count - 1) / 6));
  const labels = revisions.map((revision, i) => ({ revision, i })).filter(({ i }) => i % labelStep === 0 || i === count - 1);

  return <MotionConfig reducedMotion="user"><section className={`ib-journey ${className}`} aria-label={`${title} evolution`}>
    <h1 className="ib-sr-only">{title} evolution</h1>
    {toolbar && <div className="ib-view-toolbar">{toolbar}</div>}
    <div className="ib-visual" style={{ height: settings.previewHeight }}>
      <motion.div className="ib-preview-scale" style={{ scale: settings.scale }}>
        {current ? <IsolatedPreview revisionId={current.id} render={() => renderRevision(current, context)} /> : <p className="ib-empty">No iterations yet.</p>}
      </motion.div>
    </div>
    <div className="ib-timeline">
      <div className="ib-ruler" aria-hidden="true"><div className="ib-ticks">{Array.from({ length: divisions + 1 }, (_, i) => <RulerTick key={i} at={i / divisions * Math.max(0, count - 1)} major={i % 4 === 0} position={position} />)}</div></div>
      <div className="ib-slider-hit-area">
        <label className="ib-sr-only" htmlFor={sliderId}>Scrub iterations</label>
        <input id={sliderId} ref={slider} className="ib-scrubber" type="range" min="0" max={Math.max(1, count - 1)} step="0.001" defaultValue={initial} disabled={count < 2} aria-valuenow={selected + 1} aria-valuemin={1} aria-valuemax={Math.max(1, count)} aria-valuetext={current ? `Iteration ${selected + 1} of ${count}: ${current.label}` : 'No iterations'} onChange={scrub} onKeyDown={keyboard} onPointerDown={event => {
          animation.current?.stop(); setPlaying(false); setScrubbing(true); dragging.current = true; event.currentTarget.setPointerCapture(event.pointerId);
        }} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} onBlur={finish} />
      </div>
      <div className="ib-ruler-labels" aria-hidden="true">{labels.map(({ revision, i }) => <span key={revision.id} style={{ left: `${i / Math.max(1, count - 1) * 100}%` }} data-current={i === selected}>{pad(i + 1)}</span>)}</div>
      <div className="ib-transport">
        <button type="button" className="ib-play" aria-label={playing ? 'Pause journey' : 'Play journey'} disabled={count < 2} onClick={() => {
          if (playing) { animation.current?.stop(); seek(Math.round(position.get())); setPlaying(false); }
          else { if (selected >= count - 1) seek(0, true); setPlaying(true); }
        }}>{playing ? <IconPlayerPause size={15} fill="currentColor" /> : <IconPlayerPlay size={15} fill="currentColor" />}</button>
        <span className="ib-position"><span>{pad(selected + (count ? 1 : 0))}</span><span className="ib-position-slash">/</span>{pad(count)}</span>
        <span className="ib-transport-divider" />
        <label className="ib-speed"><span className="ib-sr-only">Playback speed</span><select aria-label="Playback speed" value={speed} onChange={event => setSpeed(event.target.value)}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option></select></label>
      </div>
    </div>
    <span className="ib-sr-only" aria-live="polite">{!playing && !scrubbing && current ? `Iteration ${selected + 1}. ${current.label}` : ''}</span>
  </section></MotionConfig>;
}
