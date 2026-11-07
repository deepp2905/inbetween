import { useEffect, useRef, useState } from 'react';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import { CopyPromptButton } from './CopyPromptButton';
import './get-started.css';

const INSTALL_COMMAND = 'npm install inbetween';

export function GetStartedSection() {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);

  async function copyCommand() {
    clearTimeout(timeout.current);
    try {
      await navigator.clipboard.writeText(INSTALL_COMMAND);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
    timeout.current = setTimeout(() => setCopyStatus('idle'), 2400);
  }

  return <section className="get-started-section" aria-labelledby="get-started-title">
    <div className="get-started-intro">
      <h2 id="get-started-title">For designers, developers and technologists</h2>
      <p>Show the thinking behind the finished thing. Bring a timeline into your project, or give your coding agent a prompt to get started.</p>
    </div>
    <div className="get-started-card">
      <div className="get-started-content">
        <span className="get-started-eyebrow">Coming soon</span>
        <div className="get-started-actions">
          <div className="get-started-command">
          <code><span className="get-started-shell" aria-hidden="true">$</span>{INSTALL_COMMAND}</code>
          <button type="button" className="get-started-copy" onClick={copyCommand} aria-label={copyStatus === 'copied' ? 'Install command copied' : 'Copy install command'} title="Copy install command">
            {copyStatus === 'copied' ? <IconCheck size={18} aria-hidden="true" /> : <IconCopy size={18} aria-hidden="true" />}
          </button>
          </div>
          <CopyPromptButton />
        </div>
        <span className="get-started-copy-status" role="status">{copyStatus === 'copied' ? 'Copied' : copyStatus === 'failed' ? 'Couldn’t copy. Select the command above.' : ''}</span>
      </div>
    </div>
  </section>;
}

export function SiteFooter() {
  return <footer className="site-footer">
    <p>Created by <a href="https://deeepatel.com" target="_blank" rel="noopener noreferrer">Deep Patel<svg className="site-footer-arrow" aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 7.5l5-5M3.5 2.5h4v4" /></svg></a></p>
    <p>For UXC NYU Hackathon ’26</p>
  </footer>;
}
