import { useCallback, useEffect, useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, MotionConfig, useMotionValue, useReducedMotion } from 'framer-motion';
import { IconArrowLeft as ArrowLeft, IconArrowRight as ArrowRight, IconArrowUpRight as ArrowUpRight, IconBox as Box, IconCheck as Check, IconColumns2 as Columns2, IconCornerUpLeft as CornerUpLeft, IconGitCommit as GitCommitHorizontal, IconPlayerPause as Pause, IconPlayerPlay as Play, IconPlayerSkipBack as SkipBack, IconPlayerSkipForward as SkipForward } from '@tabler/icons-react';
import { IsolatedPreview } from './IsolatedPreview';
import type { JourneyProps } from './types';
import './styles.css';

const pad = (n: number) => String(n).padStart(2, '0');
const clamp = (n: number, length: number) => Math.min(Math.max(Math.round(Number.isFinite(n) ? n : 0), 0), Math.max(0, length - 1));

export function Journey<T>({ title, description, revisions, renderRevision, initialIndex = 0, index: controlledIndex, onIndexChange, className = '' }: JourneyProps<T>) {
  const count = revisions.length;
  const [localIndex, setLocalIndex] = useState(() => clamp(initialIndex, count));
  const index = clamp(controlledIndex ?? localIndex, count);
  const current = revisions[index];
  const [settledIndex, setSettledIndex] = useState(index);
  const [scrubbing, setScrubbing] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [compare, setCompare] = useState(false);
  const [speed, setSpeed] = useState('1');
  const [hover, setHover] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const pendingIndex = useRef(index);
  const pendingFrame = useRef<number | null>(null);
  const dragging = useRef(false);
  const selection = useRef(index);
  const onChange = useRef(onIndexChange);
  const reduceMotion = useReducedMotion();
  const railPosition = useMotionValue(count > 1 ? index / (count - 1) : 0);
  const uid = useId();
  onChange.current = onIndexChange;
  selection.current = index;
  const update = useCallback((n: number) => {
    const next = clamp(n, count);
    if (next !== selection.current) {
      selection.current = next;
      setLocalIndex(next);
      onChange.current?.(next);
    }
    return next;
  }, [count]);

  const choose = useCallback((n: number) => {
    const next = update(n);
    setSettledIndex(next);
    if (input.current) input.current.value = String(next);
    railPosition.set(count > 1 ? next / (count - 1) : 0);
  }, [count, railPosition, update]);

  useEffect(() => {
    if (!dragging.current) {
      setSettledIndex(index);
      if (input.current) input.current.value = String(index);
      railPosition.set(count > 1 ? index / (count - 1) : 0);
    }
  }, [index, count, railPosition]);

  useEffect(() => () => { if (pendingFrame.current !== null) cancelAnimationFrame(pendingFrame.current); }, []);
  useEffect(() => { if (reduceMotion) setPlaying(false); }, [reduceMotion]);
  useEffect(() => {
    if (!playing || count < 2) return;
    if (index >= count - 1) { setPlaying(false); return; }
    const timer = window.setTimeout(() => choose(index + 1), (current?.milestone ? 2300 : 900) / Number(speed));
    return () => clearTimeout(timer);
  }, [playing, index, count, current, choose, speed]);
  useEffect(() => {
    const stop = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', stop);
    return () => document.removeEventListener('visibilitychange', stop);
  }, []);

  function scrub(event: ChangeEvent<HTMLInputElement>) {
    const position = Number(event.currentTarget.value);
    railPosition.set(count > 1 ? position / (count - 1) : 0);
    pendingIndex.current = clamp(position, count);
    if (!dragging.current) { choose(position); return; }
    if (pendingFrame.current === null) pendingFrame.current = requestAnimationFrame(() => {
      update(pendingIndex.current);
      pendingFrame.current = null;
    });
  }

  function finishScrub() {
    if (!dragging.current) return;
    if (pendingFrame.current !== null) { cancelAnimationFrame(pendingFrame.current); pendingFrame.current = null; }
    dragging.current = false;
    choose(Number(input.current?.value ?? selection.current));
    setScrubbing(false);
    setHover(null);
  }

  function keyboard(event: KeyboardEvent<HTMLInputElement>) {
    const key = event.key;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(key)) return;
    event.preventDefault();
    setPlaying(false);
    const next = key === 'Home' ? 0 : key === 'End' ? count - 1 : index + (['ArrowRight', 'ArrowUp', 'PageUp'].includes(key) ? 1 : -1) * (key.startsWith('Page') ? 5 : 1);
    choose(next);
  }

  if (!current) return <div className={`ib-journey ${className}`}><div className="ib-empty"><Box size={24} /><h2>No iterations yet</h2><p>Add a revision and a preview renderer to start a journey.</p></div></div>;

  const settled = revisions[clamp(settledIndex, count)] ?? current;
  const milestones = revisions.map((r, i) => ({ ...r.milestone, index: i })).filter(m => m.label);
  const previous = revisions[Math.max(index - 1, 0)];
  const comparing = compare && index > 0;
  const kindLabel = current.milestone?.kind === 'experiment' ? 'Experiment' : current.milestone ? 'Turning point' : 'Small iteration';
  const labelEvery = Math.max(1, Math.ceil((count - 1) / 6));

  return <MotionConfig reducedMotion="user"><section className={`ib-journey ${className}`} aria-label={`${title} evolution`}>
    <header className="ib-workbench-header">
      <div className="ib-component-info"><span className="ib-component-icon"><Box size={19} strokeWidth={1.5} /></span><div><h2>{title}</h2><p>{description ?? 'Every little decision, in one place.'}</p></div></div>
      <div className="ib-view-actions"><span className="ib-history-count">{count} iterations</span><button type="button" className="ib-button" aria-pressed={compare} disabled={index === 0} onClick={() => setCompare(v => !v)}><Columns2 size={15} /><span>Compare previous</span></button></div>
    </header>

    <div className="ib-main">
      <div className="ib-canvas" data-comparing={comparing}>
        <div className="ib-canvas-top"><span className="ib-canvas-label"><span className="ib-tiny-square" />Component preview</span><span className="ib-version-pill">v{pad(index + 1)}<span>/</span>{pad(count)}</span></div>
        <div className={`ib-preview-stage ${comparing ? 'ib-split' : ''}`}>
          {comparing && <div className="ib-preview-cell"><span className="ib-comparison-label">v{pad(index)} · Previous</span><IsolatedPreview revisionId={previous.id} render={() => renderRevision(previous)} /></div>}
          <div className="ib-preview-cell">{comparing && <span className="ib-comparison-label">v{pad(index + 1)} · Selected</span>}<IsolatedPreview revisionId={current.id} render={() => renderRevision(current)} /></div>
        </div>
        <div className="ib-canvas-bottom"><span>{current.label}</span><span>{scrubbing ? 'Exploring…' : 'A saved moment in the process'}</span></div>
      </div>

      <aside className="ib-inspector" aria-label="The decision behind this iteration">
        <div className="ib-inspector-top"><span className="ib-eyebrow">Behind the iteration</span><span className="ib-inspector-version">{pad(settledIndex + 1)}</span></div>
        <div className="ib-story-status">{scrubbing ? <><span className="ib-status-dot" />Scrubbing · release to reflect</> : <><span className="ib-status-dot" />{settled.milestone?.kind === 'experiment' ? 'A detour worth taking' : settled.milestone ? 'A meaningful moment' : 'One detail at a time'}</>}</div>
        <motion.div className="ib-story" animate={{ opacity: scrubbing ? 0.32 : 1 }} transition={{ duration: 0.12 }}>
          <span className="ib-story-tag">{scrubbing ? 'Exploring the middle' : settled.milestone?.label ?? 'Refinement'}</span>
          <h3>{settled.story.title}</h3><p className="ib-story-body">{settled.story.body}</p>
          <div className="ib-changes"><span className="ib-eyebrow">What changed</span><ul>{settled.story.changes.map(change => <li key={change}><Check size={13} />{change}</li>)}</ul></div>
          {settled.story.lesson && <div className="ib-lesson"><CornerUpLeft size={15} /><div><span>Something I learned</span><p>{settled.story.lesson}</p></div></div>}
        </motion.div>
        <div className="ib-commit"><GitCommitHorizontal size={16} /><code>{settled.hash ?? settled.id}</code><span>{settled.date ?? 'Saved iteration'}</span>{settled.commitUrl && /^https:\/\//.test(settled.commitUrl) && <a href={settled.commitUrl} target="_blank" rel="noreferrer" aria-label="Open original commit"><ArrowUpRight size={15} /></a>}</div>
      </aside>
    </div>

    <div className="ib-timeline">
      <div className="ib-transport">
        <div className="ib-transport-left">
          <button type="button" className="ib-play" aria-label={playing ? 'Pause journey' : 'Play journey'} disabled={count < 2} onClick={() => { if (index === count - 1) choose(0); setPlaying(!playing); }}>
            <AnimatePresence mode="popLayout" initial={false}><motion.span key={playing ? 'pause' : 'play'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>{playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}</motion.span></AnimatePresence>
          </button>
          <button type="button" className="ib-icon-button" aria-label="Previous iteration" disabled={index === 0} onClick={() => { setPlaying(false); choose(index - 1); }}><SkipBack size={15} /></button>
          <button type="button" className="ib-icon-button" aria-label="Next iteration" disabled={index === count - 1} onClick={() => { setPlaying(false); choose(index + 1); }}><SkipForward size={15} /></button>
          <span className="ib-transport-divider" /><span className="ib-position"><strong>{pad(index + 1)}</strong> / {pad(count)}</span>
          <label className="ib-speed"><span className="ib-sr-only">Playback speed</span><select value={speed} onChange={e => setSpeed(e.target.value)}><option value="0.5">0.5×</option><option value="1">1×</option><option value="2">2×</option></select></label>
        </div>
        <div className="ib-rail-description"><span className="ib-marker-key" />Turning point<span className="ib-transport-divider" /><span>Drag through the details</span><ArrowLeft size={12} /><ArrowRight size={12} /></div>
      </div>

      <div className="ib-ruler" ref={rail} onPointerMove={event => {
        if (event.pointerType !== 'mouse' || dragging.current || !rail.current) return;
        const rect = rail.current.getBoundingClientRect();
        setHover(clamp((event.clientX - rect.left - 10) / Math.max(1, rect.width - 20) * (count - 1), count));
      }} onPointerLeave={() => setHover(null)}>
        <div className="ib-ruler-lines" aria-hidden="true">{revisions.map((revision, i) => <div key={revision.id} className={`ib-tick ${revision.milestone ? 'ib-tick-milestone' : ''} ${i <= index ? 'ib-tick-past' : ''}`}><span /><small>{i === 0 || i === count - 1 || i % labelEvery === 0 ? pad(i + 1) : ''}</small></div>)}</div>
        <motion.div className="ib-progress-wash" style={{ scaleX: railPosition }} aria-hidden="true" />
        <label htmlFor={uid} className="ib-sr-only">Scrub iterations</label>
        <input ref={input} id={uid} className="ib-scrubber" type="range" min={0} max={Math.max(1, count - 1)} step="0.001" defaultValue={index} disabled={count < 2} aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={count} aria-valuetext={`Iteration ${index + 1} of ${count}: ${current.label}. ${kindLabel}.`} onChange={scrub} onKeyDown={keyboard} onPointerDown={event => {
          setPlaying(false); dragging.current = true; setScrubbing(true); setHover(null); event.currentTarget.setPointerCapture(event.pointerId);
        }} onPointerUp={finishScrub} onPointerCancel={finishScrub} onLostPointerCapture={finishScrub} onBlur={finishScrub} />
        {hover !== null && <div className="ib-hover-label" style={{ left: `${Math.min(88, Math.max(12, hover / Math.max(1, count - 1) * 100))}%` }} aria-hidden="true"><strong>v{pad(hover + 1)}</strong>{revisions[hover].label}</div>}
      </div>

      <nav className="ib-milestones" aria-label="Turning points">{milestones.map((point, n) => <button key={point.index} type="button" className="ib-milestone" aria-current={index === point.index ? 'step' : undefined} onClick={() => { setPlaying(false); choose(point.index); }}><span className="ib-milestone-number">{pad(n + 1)}</span><span>{point.label}</span><span className="ib-milestone-version">v{pad(point.index + 1)}</span></button>)}</nav>
      <div className="ib-timeline-foot"><span>The detours are part of the work.</span><span><kbd>←</kbd><kbd>→</kbd> to step through<span className="ib-foot-extra"> · {count} moments, nothing skipped</span></span></div>
    </div>
    <span className="ib-sr-only" aria-live="polite" aria-atomic="true">{!scrubbing && !playing ? `Iteration ${settledIndex + 1}. ${settled.story.title}` : ''}</span>
  </section></MotionConfig>;
}
