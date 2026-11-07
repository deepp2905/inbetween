import { useEffect, useRef, useState } from 'react';
import { IconAdjustmentsHorizontal } from '@tabler/icons-react';
import { defaultSettings, Journey, TweakPanel, type JourneySettings } from '@inbetween/react';
import { history } from './demo/history';
import { ProjectCard } from './demo/ProjectCard';

function Logo() {
  const [waving, setWaving] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // The wave runs to completion once started, even after the pointer leaves.
  function wave() {
    if (waving) return;
    setWaving(true);
    timer.current = window.setTimeout(() => setWaving(false), 1800);
  }
  return <div className="logo" data-waving={waving} onPointerEnter={wave}>
    <svg className="logo-mark" viewBox="0 0 40 40" width="32" height="32" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#222" /><g stroke="#fff" strokeWidth="2" strokeLinecap="round"><path className="logo-bar" d="M11 16v8" /><path className="logo-bar" d="M17 11v18" /><path className="logo-bar" d="M23 11v18" /><path className="logo-bar" d="M29 16v8" /></g></svg>
    <span className="logo-name">inbetween</span>
  </div>;
}

export function App() {
  const [panelOpen, setPanelOpen] = useState(false);
  const [settings, setSettings] = useState<JourneySettings>({ ...defaultSettings });
  const [index, setIndex] = useState(() => {
    const v = Number(new URLSearchParams(window.location.search).get('v') ?? '24');
    return Math.max(0, Math.min(history.length - 1, Number.isFinite(v) ? Math.round(v) - 1 : 23));
  });
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => { const url = new URL(window.location.href); url.searchParams.set('v', String(index + 1)); window.history.replaceState(null, '', url); }, [index]);
  function closePanel() { setPanelOpen(false); toggle.current?.focus(); }

  return <main className="microsite" data-panel-open={panelOpen} onKeyDown={event => { if (event.key === 'Escape' && panelOpen) closePanel(); }}>
    <Logo />
    <div className="microsite-viewer">
      <Journey title="Project card" revisions={history} settings={settings} index={index} onIndexChange={setIndex} renderRevision={(_revision, context) => <ProjectCard context={context} />} toolbar={<button ref={toggle} type="button" className="tweak-toggle" aria-label={panelOpen ? 'Collapse tweak panel' : 'Open tweak panel'} aria-expanded={panelOpen} onClick={() => { if (panelOpen) closePanel(); else setPanelOpen(true); }} title="Tweak"><IconAdjustmentsHorizontal size={18} /></button>} />
    </div>
    {panelOpen && <div className="microsite-panel"><TweakPanel settings={settings} onChange={setSettings} onClose={closePanel} /></div>}
  </main>;
}
