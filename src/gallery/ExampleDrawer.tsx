import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { IconAdjustmentsHorizontal, IconX } from '@tabler/icons-react';
import { Journey, TweakPanel, type JourneySettings } from '@inbetween/react';
import { FitPreview } from './FitPreview';
import type { Example } from './examples';

const EASE = [0.32, 0.72, 0, 1] as const;
/** The tweak panel is an authoring tool: `vite build` replaces this with false and drops it. */
const TWEAKS_ENABLED = import.meta.env.DEV;

interface ExampleDrawerProps {
  example: Example;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  settings: JourneySettings;
  onSettingsChange: (settings: JourneySettings) => void;
}

/** Full-width bottom sheet, 98% of the viewport tall, holding one example and its timeline. */
export function ExampleDrawer({ example, index, onIndexChange, onClose, settings, onSettingsChange }: ExampleDrawerProps) {
  const reduced = useReducedMotion();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    dialog.current?.focus({ preventScroll: true });
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (panelOpen) { setPanelOpen(false); toggle.current?.focus(); } else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen, onClose]);

  const closePanel = () => { setPanelOpen(false); toggle.current?.focus(); };
  const tweakToggle = <button ref={toggle} type="button" className="tweak-toggle" aria-label={panelOpen ? 'Collapse tweak panel' : 'Open tweak panel'} aria-expanded={panelOpen} onClick={() => panelOpen ? closePanel() : setPanelOpen(true)} title="Tweak"><IconAdjustmentsHorizontal size={18} /></button>;

  return <>
    <motion.div className="drawer-backdrop" aria-hidden="true" onClick={onClose}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} />
    <motion.div ref={dialog} className="drawer" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
      initial={reduced ? { opacity: 0 } : { y: '100%' }}
      animate={reduced ? { opacity: 1 } : { y: 0 }}
      exit={reduced ? { opacity: 0, transition: { duration: 0.15 } } : { y: '100%', transition: { duration: 0.3, ease: EASE } }}
      transition={{ duration: 0.5, ease: EASE }}>
      <header className="drawer-header">
        <div className="drawer-title"><h2 id={titleId}>{example.title}</h2><span>{example.revisions.length} iterations</span></div>
        <button type="button" className="drawer-close" aria-label="Close" onClick={onClose}><IconX size={18} /></button>
      </header>
      <div className="drawer-body" data-panel-open={panelOpen} style={{ ['--example-width' as string]: `${example.width}px` }}>
        <Journey className="drawer-journey" title={example.title} revisions={example.revisions} settings={settings} index={index} onIndexChange={onIndexChange}
          renderRevision={(_revision, context) => <FitPreview width={example.width}>{example.render(context)}</FitPreview>}
          toolbar={TWEAKS_ENABLED ? tweakToggle : undefined} />
        <AnimatePresence initial={false}>{TWEAKS_ENABLED && panelOpen &&<motion.div className="drawer-panel" key="tweaks"
          initial={{ opacity: 0, x: reduced ? 0 : 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduced ? 0 : 8 }} transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}>
          <TweakPanel settings={settings} onChange={onSettingsChange} onClose={closePanel} />
        </motion.div>}</AnimatePresence>
      </div>
    </motion.div>
  </>;
}
