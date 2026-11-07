import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import type { JourneySettings } from '@inbetween/react';
import { examples, settingsFor, type Example } from './gallery/examples';
import { ExampleTile } from './gallery/ExampleTile';
import { ExampleDrawer } from './gallery/ExampleDrawer';
import { CopyPromptButton } from './gallery/CopyPromptButton';
import { HeroTimeline } from './gallery/HeroTimeline';
import { WireframeSection } from './gallery/WireframeSection';
import { GetStartedSection, SiteFooter } from './gallery/GetStartedSection';

const lastIndex = (id: string) => (examples.find(e => e.id === id)?.revisions.length ?? 1) - 1;

/** Deep links: ?example=<id>&v=<1-based iteration>. Without v, an example opens at its first iteration. */
function readLocation() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('example');
  if (!id || !examples.some(e => e.id === id)) return { id: null, index: 0 };
  const v = Number(params.get('v'));
  return { id, index: Number.isFinite(v) && v > 0 ? Math.min(lastIndex(id), Math.round(v) - 1) : 0 };
}

/** Home link whose bars run a short wave on hover; the wave always finishes once started. */
function Logo() {
  const [waving, setWaving] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function wave() {
    if (waving) return;
    setWaving(true);
    timer.current = window.setTimeout(() => setWaving(false), 1800);
  }
  return <a className="brand logo" href="/" aria-label="inbetween home" data-waving={waving} onPointerEnter={wave}>
    <svg className="logo-mark" viewBox="0 0 40 40" width="32" height="32" aria-hidden="true"><rect width="40" height="40" rx="11" fill="#222" /><g stroke="#fff" strokeWidth="2" strokeLinecap="round"><path className="logo-bar" d="M11 16v8" /><path className="logo-bar" d="M17 11v18" /><path className="logo-bar" d="M23 11v18" /><path className="logo-bar" d="M29 16v8" /></g></svg>
    <span className="logo-name">inbetween</span>
  </a>;
}

export function App() {
  const [initial] = useState(readLocation);
  const [openId, setOpenId] = useState<string | null>(initial.id);
  const [index, setIndex] = useState(initial.index);
  const [settings, setSettings] = useState<JourneySettings>(() => settingsFor(examples.find(e => e.id === initial.id)));
  const trigger = useRef<HTMLButtonElement | null>(null);
  const open = examples.find(e => e.id === openId) ?? null;

  useEffect(() => {
    const url = new URL(window.location.href);
    if (openId) { url.searchParams.set('example', openId); url.searchParams.set('v', String(index + 1)); }
    else { url.searchParams.delete('example'); url.searchParams.delete('v'); }
    window.history.replaceState(null, '', url);
  }, [openId, index]);

  const close = useCallback(() => setOpenId(null), []);
  const openExample = useCallback((example: Example, button: HTMLButtonElement) => { trigger.current = button; setIndex(0); setSettings(settingsFor(example)); setOpenId(example.id); }, []);

  return <MotionConfig reducedMotion="user">
    <main className="home" inert={!!open}>
      <header className="home-header">
        <Logo />
        <CopyPromptButton />
      </header>
      <div className="hero">
        <h1> <span className="hero-nowrap"> The messy <HeroTimeline /> middle</span><br />of your designs<span className="hero-dot">.</span></h1>
        <p>Every iteration, detour, and dead end between the first draft and the final pixel, laid out so you can watch the work take shape.</p>
      </div>
      <section className="gallery" aria-label="Examples">
        {examples.map(example => <ExampleTile key={example.id} example={example} onOpen={openExample} />)}
      </section>
      <WireframeSection />
      <GetStartedSection />
      <SiteFooter />
    </main>
    <AnimatePresence onExitComplete={() => trigger.current?.focus()}>
      {open && <ExampleDrawer key={open.id} example={open} index={index} onIndexChange={setIndex} onClose={close} settings={settings} onSettingsChange={setSettings} />}
    </AnimatePresence>
  </MotionConfig>;
}
