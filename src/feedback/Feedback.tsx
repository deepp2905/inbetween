import { useLayoutEffect, useRef, useState } from 'react';
import './feedback.css';

// Submissions are emailed through Web3Forms. The access key maps to the inbox
// it was created for, so no address lives in the code. Set it in .env.local and in Vercel.
const ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_KEY as string | undefined;

type Status = 'idle' | 'sending' | 'sent' | 'error';

export function Feedback() {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const ref = useRef<HTMLTextAreaElement>(null);

  // Grow with the text so the field never scrolls inside itself.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const message = value.trim();

  async function send() {
    if (!message || status === 'sending') return;
    setStatus('sending');
    try {
      if (!ACCESS_KEY) throw new Error('VITE_WEB3FORMS_KEY is not set');
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: ACCESS_KEY,
          subject: 'New feedback from inbetween',
          from_name: 'inbetween feedback',
          message,
          page: window.location.href,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.message || `HTTP ${res.status}`);
      setValue('');
      setStatus('sent');
      ref.current?.focus();
    } catch (err) {
      console.error('Feedback failed to send', err);
      setStatus('error');
    }
  }

  return (
    <main className="fb">
      <label className="fb-question" htmlFor="fb-input">Any feedback or suggestions?</label>
      <textarea
        id="fb-input"
        ref={ref}
        className="fb-input"
        rows={1}
        placeholder="Start typing"
        autoFocus
        spellCheck
        value={value}
        onChange={e => {
          setValue(e.target.value);
          if (status !== 'sending') setStatus('idle');
        }}
      />
      <div className="fb-actions">
        {message ? (
          <button type="button" className="fb-send" onClick={send} disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending' : 'Send'}
          </button>
        ) : null}
        {status === 'sent' ? <p className="fb-note">Thanks, it's on its way.</p> : null}
        {status === 'error' ? <p className="fb-note">Couldn't send that. Try again in a moment.</p> : null}
      </div>
    </main>
  );
}
