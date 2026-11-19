import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useReducedMotion, useTransform, type PanInfo } from 'framer-motion';
import { IconAdjustmentsHorizontal, IconArrowUpRight, IconX } from '@tabler/icons-react';
import { Journey, TweakPanel, type JourneySettings } from '@inbetween/react';
import { FitPreview } from './FitPreview';
import { MOBILE_QUERY, settingsFor, type Example } from './examples';
import { play, playCue } from '../sound';

const EASE = [0.32, 0.72, 0, 1] as const;
const PANEL_EASE = [0.23, 1, 0.32, 1] as const;

interface ExampleDrawerProps {
  example: Example;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  settings: JourneySettings;
  onSettingsChange: (settings: JourneySettings) => void;
  /** Play the first-open timeline hint, starting as the sheet opens. */
  hint?: boolean;
}

/** Full-width bottom sheet, 92% of the viewport tall, holding one example and its timeline. */
export function ExampleDrawer({ example, index, onIndexChange, onClose, settings, onSettingsChange, hint = false }: ExampleDrawerProps) {
  const reduced = useReducedMotion();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  // On phones the panel is a bottom card, so it rises in and drops out; on desktop it slides from the right.
  const [mobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  const panelOffset = mobile ? { y: 24 } : { x: 24 };
  const [hintDone, setHintDone] = useState(false);
  const hintActive = hint && !reduced && !hintDone;
  const dragControls = useDragControls();
  const y = useMotionValue(0);
  const didDrag = useRef(false);
  const releaseVelocity = useRef<number | null>(null);
  const backdropColor = useTransform(y, value => {
    const progress = typeof value === 'number' ? Math.max(0, Math.min(1, value / (dialog.current?.offsetHeight || 1))) : 0;
    return `rgba(0, 0, 0, ${0.32 * (1 - progress)})`;
  });

  function release(event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    y.stop();
    const distance = Math.max(0, y.get());
    const threshold = Math.min(180, (dialog.current?.offsetHeight || 600) * 0.25);
    const cancelled = event.type === 'pointercancel' || event.type === 'touchcancel';
    if (!cancelled && (distance > threshold || (distance > 12 && info.velocity.y > 500))) {
      releaseVelocity.current = Math.max(0, info.velocity.y);
      onClose();
    } else if (reduced) y.set(0);
    else animate(y, 0, { type: 'spring', stiffness: 600, damping: 45, velocity: info.velocity.y });
  }

  useEffect(() => {
    dialog.current?.focus({ preventScroll: true });
    const root = document.documentElement;
    const previous = { overflow: root.style.overflow, paddingRight: root.style.paddingRight };
    // Locking scroll hides a classic scrollbar; pad its width back so the page doesn't widen on open and snap back on close.
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = 'hidden';
    if (scrollbar > 0) root.style.paddingRight = `${scrollbar}px`;
    return () => { root.style.overflow = previous.overflow; root.style.paddingRight = previous.paddingRight; };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (panelOpen) closePanel(); else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen, onClose]);

  function closePanel() { play('notch'); setPanelOpen(false); toggle.current?.focus(); }
  function openPanel() { play('notch'); setPanelOpen(true); }
  const tweakToggle = <button ref={toggle} type="button" className="tweak-toggle" aria-label={panelOpen ? 'Collapse tweak panel' : 'Open tweak panel'} aria-expanded={panelOpen} onClick={() => panelOpen ? closePanel() : openPanel()} title="Tweak"><IconAdjustmentsHorizontal size={18} /></button>;

  return <>
    <motion.div className="drawer-backdrop" aria-hidden="true" onClick={onClose} style={{ backgroundColor: backdropColor }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} />
    <motion.div ref={dialog} className="drawer" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} data-hint={hintActive || undefined}
      style={{ y }} drag="y" dragControls={dragControls} dragListener={false}
      dragConstraints={{ top: 0 }} dragElastic={0} dragMomentum={false}
      onDragStart={() => { didDrag.current = true; }} onDragEnd={release}
      initial={reduced ? { opacity: 0 } : { y: '100%' }}
      animate={reduced ? { opacity: 1 } : { y: 0 }}
      exit="closed"
      variants={{ closed: () => reduced ? { opacity: 0, transition: { duration: 0.15 } } : {
        y: '100%', transition: releaseVelocity.current === null
          ? { duration: 0.3, ease: EASE }
          : { type: 'spring', stiffness: 400, damping: 40, velocity: releaseVelocity.current },
      } }}
      transition={{ duration: 0.5, ease: EASE }}>
      <header className="drawer-header">
        <button type="button" className="drawer-handle" aria-label="Drag down to close" onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          didDrag.current = false;
          dragControls.start(event);
        }} onClick={event => { if (event.detail === 0 || !didDrag.current) onClose(); }}><span aria-hidden="true" /></button>
        <div className="drawer-title"><h2 id={titleId}>{example.credit ? <a className="drawer-credit" href={example.credit.url} target="_blank" rel="noopener noreferrer" aria-label={`${example.title}, original design on ${example.credit.label} (opens in a new tab)`}>{example.title}<IconArrowUpRight size={14} stroke={2} aria-hidden="true" /></a> : example.title}</h2><span>{example.revisions.length} iterations</span></div>
        <button type="button" className="drawer-close" aria-label="Close" onClick={onClose}><IconX size={18} /></button>
      </header>
      <div className="drawer-body" style={{ ['--example-width' as string]: `${example.width}px` }}>
        <Journey className="drawer-journey" title={example.title} revisions={example.revisions} settings={settings} index={index} onIndexChange={onIndexChange}
          renderRevision={(_revision, context) => <FitPreview width={example.width}>{example.render(context)}</FitPreview>}
          toolbar={tweakToggle} hint={hintActive} onHintEnd={() => setHintDone(true)} onSound={playCue} />
        {/* Floats over the journey, so opening it never reflows the preview. */}
        <AnimatePresence>
          {panelOpen && <motion.div key="panel" className="drawer-panel"
            initial={reduced ? { opacity: 0 } : { opacity: 0, ...panelOffset }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ ...(reduced ? { opacity: 0 } : { opacity: 0, ...panelOffset }), transition: { duration: 0.15, ease: PANEL_EASE } }}
            transition={{ duration: reduced ? 0.15 : 0.3, ease: PANEL_EASE }}>
            <TweakPanel settings={settings} onChange={onSettingsChange} onClose={closePanel} defaults={settingsFor(example)} />
          </motion.div>}
        </AnimatePresence>
      </div>
    </motion.div>
  </>;
}
