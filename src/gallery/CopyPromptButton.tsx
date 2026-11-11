import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import { prompt } from './prompt';

type Status = 'idle' | 'copied' | 'failed';
const label: Record<Status, string> = { idle: 'Copy prompt', copied: 'Copied', failed: 'Copy failed' };

export function CopyPromptButton({ variant = 'solid' }: { variant?: 'solid' | 'soft' }) {
  const [status, setStatus] = useState<Status>('idle');
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try { await navigator.clipboard.writeText(prompt); setStatus('copied'); }
    catch { setStatus('failed'); }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus('idle'), 1800);
  }

  return <button type="button" className={variant === 'soft' ? 'copy-prompt copy-prompt-soft' : 'copy-prompt'} onClick={copy} title="Copy a prompt that adds a timeline to your own component">
    <span aria-live="polite">{label[status]}</span>
    <span className="copy-icon" aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span key={status === 'copied' ? 'check' : 'copy'} initial={{ opacity: 0, scale: 0.6, filter: 'blur(2px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 0.6, filter: 'blur(2px)' }} transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}>
          {status === 'copied' ? <IconCheck size={16} /> : <IconCopy size={16} />}
        </motion.span>
      </AnimatePresence>
    </span>
  </button>;
}
