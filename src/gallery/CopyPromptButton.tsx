import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import { prompt } from './prompt';
import { play } from '../sound';

type Status = 'idle' | 'copied' | 'failed';
const label: Record<Status, string> = { idle: 'Copy prompt', copied: 'Copied', failed: 'Copy failed' };

export function CopyPromptButton({ variant = 'solid' }: { variant?: 'solid' | 'soft' }) {
  const [status, setStatus] = useState<Status>('idle');
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Only a click in the default state copies and plays the sound; repeat clicks are ignored until the button is back to idle.
  const busy = useRef(false);

  async function copy() {
    if (busy.current) return;
    busy.current = true;
    try { await navigator.clipboard.writeText(prompt); play('save'); setStatus('copied'); }
    catch { setStatus('failed'); }
    timer.current = window.setTimeout(() => { busy.current = false; setStatus('idle'); }, 1800);
  }

  // Label and icon are one unit: the whole old state blurs out as the whole new one blurs in, centred in the same cell.
  return <button type="button" className={variant === 'soft' ? 'copy-prompt copy-prompt-soft' : 'copy-prompt'} onClick={copy} title="Copy a prompt that adds a timeline to your own component or screen">
    <span className="copy-swap" aria-live="polite">
      <AnimatePresence initial={false}>
        <motion.span key={status} className="copy-state" initial={{ opacity: 0, filter: 'blur(4px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, filter: 'blur(4px)' }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}>
          {label[status]}
          <span className="copy-icon" aria-hidden="true">{status === 'copied' ? <IconCheck size={16} /> : <IconCopy size={16} />}</span>
        </motion.span>
      </AnimatePresence>
    </span>
  </button>;
}
