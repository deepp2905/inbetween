import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import { CopyPromptButton } from './CopyPromptButton';
import './get-started.css';
import { play } from '../sound';

const INSTALL_COMMAND = 'npm i -D @inbetween-kit/react';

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
      <h2 id="get-started-title">For designers, developers and technologists</h2>
      <p>Show the thinking behind the finished thing. Paste the prompt into your coding agent: it installs the package, gathers every iteration from git and your chat, and hands you a timeline to scrub on localhost.</p>
    </div>
    <div className="get-started-card">
      <div className="get-started-content">
        <span className="get-started-eyebrow">Install</span>
        <div className="get-started-actions">
          <div className="get-started-command">
          <code><span className="get-started-shell" aria-hidden="true">$</span><span className="tok-bin">npm</span> <span className="tok-cmd">i -D</span> <span className="tok-pkg">@inbetween-kit/react</span></code>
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

export function SiteFooter() {
  return <footer className="site-footer">
    <p>Created by <a href="https://x.com/deepp2905" target="_blank" rel="noopener noreferrer">Deep Patel<FooterArrow /></a></p>
    <p className="site-footer-social">
      <a className="site-footer-playground" href="/playground">Audio settings</a>
      <a className="site-footer-feedback" href="/feedback">Write feedback</a>
    </p>
  </footer>;
}
