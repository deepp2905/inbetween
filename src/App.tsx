import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, motionValue, useReducedMotion } from 'framer-motion';
import type { TimelineSettings } from '@inbetween-kit/react';
import { examples, settingsFor, type Example } from './gallery/examples';
import { ExampleTile } from './gallery/ExampleTile';
import { ExampleDrawer } from './gallery/ExampleDrawer';
import { CopyPromptButton } from './gallery/CopyPromptButton';
import { SoundToggle } from './gallery/SoundToggle';
import { HeroTimeline } from './gallery/HeroTimeline';
import { WireframeSection } from './gallery/WireframeSection';
import { GetStartedSection, SiteFooter } from './gallery/GetStartedSection';
import { play } from './sound';

const LOGO_BARS = [10, 18, 25, 18, 10];
/** Each click kicks every bar's spring (left to right, 50ms apart): it overshoots, dips and settles. */
const LOGO_KICK = 9;
/** Fast click spamming keeps it lively but bounded: each kick shrinks with how far the bar is already stretched,
 *  reaching nothing at 1.5x, and velocity is capped. */
const LOGO_HEADROOM = 0.5;
const LOGO_MAX_VELOCITY = 16;
/** Spring per bar (mass 1): stiffness 400 and damping 8 overshoot, dip and settle in about a second. */
const LOGO_STIFFNESS = 400;
const LOGO_DAMPING = 8;

/** Brand mark (not a link): a click or tap plays the save sound and sends a springy wave through the bars.
 *  Each bar is a live spring; a click just adds velocity, so the wave is interruptible and click spamming stacks smoothly.
 *  (Integrated here rather than with animate(): Framer skips an animation whose start and target are both 1.) */
function Logo() {
  const reduced = useReducedMotion();
  const scales = useMemo(() => LOGO_BARS.map(() => motionValue(1)), []);
  const springs = useRef(LOGO_BARS.map(() => ({ x: 1, v: 0 })));
  const frame = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => { cancelAnimationFrame(frame.current); timers.current.forEach(window.clearTimeout); }, []);
  function run() {
    if (frame.current) return;
    let previous = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      let moving = false;
      springs.current.forEach((s, i) => {
        // Semi-implicit Euler in small substeps stays stable at this stiffness.
        for (let t = 0; t < dt; t += 1 / 240) {
          const h = Math.min(1 / 240, dt - t);
          s.v += (-LOGO_STIFFNESS * (s.x - 1) - LOGO_DAMPING * s.v) * h;
          s.x += s.v * h;
        }
        if (Math.abs(s.x - 1) < 0.001 && Math.abs(s.v) < 0.01) { s.x = 1; s.v = 0; } else moving = true;
        scales[i].set(s.x);
      });
      frame.current = moving ? requestAnimationFrame(step) : 0;
    };
    frame.current = requestAnimationFrame(step);
  }
  function kick() {
    play('save');
    if (reduced) return;
    springs.current.forEach((s, i) => {
      timers.current.push(window.setTimeout(() => {
        const room = Math.max(0, 1 - Math.max(0, s.x - 1) / LOGO_HEADROOM);
        s.v = Math.max(-LOGO_MAX_VELOCITY, Math.min(LOGO_MAX_VELOCITY, s.v + LOGO_KICK * room));
        run();
      }, i * 50));
    });
    if (timers.current.length > 50) timers.current = timers.current.slice(-25);
  }
  return <div className="brand-group">
    <span className="brand logo" onClick={kick}>
      <span className="logo-mark" aria-hidden="true">{LOGO_BARS.map((h, i) => <motion.span key={i} className="logo-bar" style={{ height: h, scaleY: scales[i] }} />)}</span>
      <span className="logo-name">inbetween</span>
    </span>
    <span className="badge-beta">BETA</span>
  </div>;
}

export function App() {
  // Drawer state lives only in memory: opening, scrubbing and closing never touch the URL.
  const [openId, setOpenId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [settings, setSettings] = useState<TimelineSettings>(() => settingsFor(undefined));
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
