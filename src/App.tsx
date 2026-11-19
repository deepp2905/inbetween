import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import type { JourneySettings } from '@inbetween/react';
import { examples, settingsFor, type Example } from './gallery/examples';
import { ExampleTile } from './gallery/ExampleTile';
import { ExampleDrawer } from './gallery/ExampleDrawer';
import { CopyPromptButton } from './gallery/CopyPromptButton';
import { SoundToggle } from './gallery/SoundToggle';
import { HeroTimeline } from './gallery/HeroTimeline';
import { WireframeSection } from './gallery/WireframeSection';
import { GetStartedSection, SiteFooter } from './gallery/GetStartedSection';
import { play } from './sound';

/** Brand mark (not a link): its bars run a short wave on hover (the wave always finishes once started), and a click plays the save sound. */
function Logo() {
  const [waving, setWaving] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function wave() {
    if (waving) return;
    setWaving(true);
    timer.current = window.setTimeout(() => setWaving(false), 1800);
  }
  return <div className="brand-group">
    <span className="brand logo" data-waving={waving} onPointerEnter={wave} onClick={() => play('save')}>
      <span className="logo-mark" aria-hidden="true">{[10, 18, 25, 18, 10].map((h, i) => <span key={i} className="logo-bar" style={{ height: h }} />)}</span>
      <span className="logo-name">inbetween</span>
    </span>
    <span className="badge-beta">BETA</span>
  </div>;
}

export function App() {
  // Drawer state lives only in memory: opening, scrubbing and closing never touch the URL.
  const [openId, setOpenId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [settings, setSettings] = useState<JourneySettings>(() => settingsFor(undefined));
  const trigger = useRef<HTMLButtonElement | null>(null);
  // The timeline hint plays on the first example opened per page load.
  const hintShown = useRef(false);
  const [hint, setHint] = useState(false);
  const open = examples.find(e => e.id === openId) ?? null;

  // The backdrop stays clickable while the drawer animates out, so repeat closes must be no-ops (no second sound).
  const isOpen = useRef(false);
  const close = useCallback(() => { if (!isOpen.current) return; isOpen.current = false; play('close'); setOpenId(null); }, []);
  const openExample = useCallback((example: Example, button: HTMLButtonElement) => { isOpen.current = true; play('open'); trigger.current = button; setIndex(0); setSettings(settingsFor(example)); setHint(!hintShown.current); hintShown.current = true; setOpenId(example.id); }, []);

  return <MotionConfig reducedMotion="user">
    <main className="home" inert={!!open}>
      <header className="home-header">
        <Logo />
        <div className="header-actions">
          <CopyPromptButton variant="soft" />
          <SoundToggle />
        </div>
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
      {open && <ExampleDrawer key={open.id} example={open} index={index} onIndexChange={setIndex} onClose={close} settings={settings} onSettingsChange={setSettings} hint={hint} />}
    </AnimatePresence>
  </MotionConfig>;
}
