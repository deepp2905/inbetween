import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import { CopyPromptButton } from './CopyPromptButton';
import './get-started.css';
import { play } from '../sound';

const INSTALL_COMMAND = 'npm install @inbetween/react';

export function GetStartedSection() {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);

  // Only a click in the default state copies and plays the sound; repeat clicks are ignored until the icon is back to idle.
  const busy = useRef(false);

  async function copyCommand() {
    if (busy.current) return;
    busy.current = true;
    try {
      await navigator.clipboard.writeText(INSTALL_COMMAND);
      play('copy');
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
    timeout.current = setTimeout(() => { busy.current = false; setCopyStatus('idle'); }, 2400);
  }

  return <section className="get-started-section" aria-labelledby="get-started-title">
    <div className="get-started-intro">
      <h2 id="get-started-title">For designers, developers and technologists <span className="get-started-chip">Coming soon</span></h2>
      <p>Show the thinking behind the finished thing. Bring a timeline into your project, or give your coding agent a prompt to get started.</p>
    </div>
    <div className="get-started-card">
      <div className="get-started-content">
        <span className="get-started-eyebrow">Coming soon</span>
        <div className="get-started-actions">
          <div className="get-started-command">
          <code><span className="get-started-shell" aria-hidden="true">$</span><span className="tok-bin">npm</span> <span className="tok-cmd">install</span> <span className="tok-pkg">@inbetween/react</span></code>
          <button type="button" className="get-started-copy" onClick={copyCommand} aria-label={copyStatus === 'copied' ? 'Install command copied' : 'Copy install command'} title="Copy install command">
            <span className="copy-icon" style={{ width: 18, height: 18 }} aria-hidden="true">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span key={copyStatus === 'copied' ? 'check' : 'copy'} initial={{ opacity: 0, scale: 0.6, filter: 'blur(2px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.6, filter: 'blur(2px)' }} transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}>
                  {copyStatus === 'copied' ? <IconCheck size={18} /> : <IconCopy size={18} />}
                </motion.span>
              </AnimatePresence>
            </span>
          </button>
          </div>
          <CopyPromptButton />
        </div>
      </div>
    </div>
    {/* No toast: the icon swap is the visible feedback; this announces the result to screen readers. */}
    <div className="ib-sr-only" role="status">{copyStatus === 'copied' ? 'Install command copied' : copyStatus === 'failed' ? 'Couldn’t copy the install command' : ''}</div>
  </section>;
}

const FooterArrow = () => <svg className="site-footer-arrow" aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 7.5l5-5M3.5 2.5h4v4" /></svg>;

/** Toggles browser full screen for the whole site. Hidden where the browser can't do it (e.g. iPhone Safari). */
function FullscreenButton() {
  const [supported] = useState(() => typeof document !== 'undefined' && !!document.fullscreenEnabled);
  const [active, setActive] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);
  useEffect(() => {
    // Also catches leaving with Esc or the browser's own controls.
    const sync = () => setActive(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (!supported) return null;
  function toggle() {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen().catch(() => {});
  }
  return <button type="button" className="site-footer-button" onClick={toggle} aria-pressed={active}>{active ? 'Exit full screen' : 'Full screen'}</button>;
}

export function SiteFooter() {
  return <footer className="site-footer">
    <p>Created by <a href="https://deeepatel.com" target="_blank" rel="noopener noreferrer">Deep Patel<FooterArrow /></a></p>
    <p className="site-footer-social">
      <FullscreenButton />
      <a className="site-footer-playground" href="/playground">Playground</a>
      <a href="https://x.com/deepp2905" target="_blank" rel="noopener noreferrer">X</a>
      <a href="https://github.com/deepp2905/" target="_blank" rel="noopener noreferrer">GitHub</a>
    </p>
  </footer>;
}
