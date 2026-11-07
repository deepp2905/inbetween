import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { defaultSettings, type JourneySettings } from '@inbetween/react';
import { examples } from './gallery/examples';
import { ExampleTile } from './gallery/ExampleTile';
import { ExampleDrawer } from './gallery/ExampleDrawer';
import { CopyPromptButton } from './gallery/CopyPromptButton';

const lastIndex = (id: string) => (examples.find(e => e.id === id)?.revisions.length ?? 1) - 1;

/** Deep links: ?example=<id>&v=<1-based iteration>. */
function readLocation() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('example');
  if (!id || !examples.some(e => e.id === id)) return { id: null, index: 0 };
  const v = Number(params.get('v'));
  const last = lastIndex(id);
  return { id, index: Number.isFinite(v) && v > 0 ? Math.min(last, Math.round(v) - 1) : last };
}

export function App() {
  const [initial] = useState(readLocation);
  const [openId, setOpenId] = useState<string | null>(initial.id);
  const [index, setIndex] = useState(initial.index);
  const [settings, setSettings] = useState<JourneySettings>({ ...defaultSettings });
  const trigger = useRef<HTMLButtonElement | null>(null);
  const open = examples.find(e => e.id === openId) ?? null;

  useEffect(() => {
    const url = new URL(window.location.href);
    if (openId) { url.searchParams.set('example', openId); url.searchParams.set('v', String(index + 1)); }
    else { url.searchParams.delete('example'); url.searchParams.delete('v'); }
    window.history.replaceState(null, '', url);
  }, [openId, index]);

  const close = useCallback(() => setOpenId(null), []);

  return <MotionConfig reducedMotion="user">
    <main className="home" inert={!!open}>
      <header className="home-header">
        <a className="brand" href="/" aria-label="inbetween home">
          <img src="/favicon.svg" width={28} height={28} alt="" />
          <span>inbetween</span>
        </a>
        <CopyPromptButton />
      </header>
      <section className="gallery" aria-label="Examples">
        {examples.map(example => <ExampleTile key={example.id} example={example} onOpen={button => { trigger.current = button; setIndex(lastIndex(example.id)); setOpenId(example.id); }} />)}
      </section>
    </main>
    <AnimatePresence onExitComplete={() => trigger.current?.focus()}>
      {open && <ExampleDrawer key={open.id} example={open} index={index} onIndexChange={setIndex} onClose={close} settings={settings} onSettingsChange={setSettings} />}
    </AnimatePresence>
  </MotionConfig>;
}
