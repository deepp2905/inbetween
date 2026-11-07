import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { IconAdjustmentsHorizontal } from '@tabler/icons-react';
import { defaultSettings, Journey, spacing, TweakPanel, type JourneySettings } from '@inbetween/react';
import { history } from './demo/history';
import { ProjectCard } from './demo/ProjectCard';

export function App() {
  const [panelOpen, setPanelOpen] = useState(false);
  const [settings, setSettings] = useState<JourneySettings>({ ...defaultSettings });
  const [index, setIndex] = useState(() => {
    const v = Number(new URLSearchParams(window.location.search).get('v') ?? '24');
    return Math.max(0, Math.min(history.length - 1, Number.isFinite(v) ? Math.round(v) - 1 : 23));
  });
  const toggle = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => { const url = new URL(window.location.href); url.searchParams.set('v', String(index + 1)); window.history.replaceState(null, '', url); }, [index]);
  function closePanel() { setPanelOpen(false); toggle.current?.focus(); }

  return <MotionConfig reducedMotion="user"><main className="microsite" data-panel-open={panelOpen} onKeyDown={event => { if (event.key === 'Escape' && panelOpen) closePanel(); }}>
    <motion.div className="microsite-viewer" layout={!reduced} transition={{ type: 'spring', duration: 0.35, bounce: 0 }}>
      <Journey title="Project card" revisions={history} settings={settings} index={index} onIndexChange={setIndex} renderRevision={(_revision, context) => <ProjectCard context={context} />} toolbar={<button ref={toggle} type="button" className="tweak-toggle" aria-label={panelOpen ? 'Collapse tweak panel' : 'Open tweak panel'} aria-expanded={panelOpen} onClick={() => panelOpen ? closePanel() : setPanelOpen(true)} title="Tweak"><IconAdjustmentsHorizontal size={18} /></button>} />
    </motion.div>
    <AnimatePresence initial={false}>{panelOpen && <motion.div className="microsite-panel" key="tweaks" initial={{ opacity: 0, transform: reduced ? 'none' : `translateX(${spacing[3]}px)` }} animate={{ opacity: 1, transform: 'translateX(0px)' }} exit={{ opacity: 0, transform: reduced ? 'none' : `translateX(${spacing[2]}px)` }} transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}><TweakPanel settings={settings} onChange={setSettings} onClose={closePanel} /></motion.div>}</AnimatePresence>
  </main></MotionConfig>;
}
