import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './feedback.css';

// Submissions are emailed through Web3Forms. The access key maps to the inbox
// it was created for, so no address lives in the code. Set it in .env.local and in Vercel.
const ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_KEY as string | undefined;

// Set to false to play the full flow without emailing (useful while designing).
const SEND_EMAIL = true;

// Timings for the in-place thanks: typed text leaves, thanks holds, placeholder returns.
const OUT_MS = 200;
const HOLD_MS = 1600;

type Status = 'idle' | 'sending' | 'thanks' | 'error';

async function deliver(message: string) {
  if (!SEND_EMAIL) {
    await new Promise(r => setTimeout(r, 350));
    return;
  }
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
}

export function Feedback() {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const ref = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Grow with the text so the field never scrolls inside itself.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  const message = value.trim();
  const thanking = status === 'thanks';

  async function send() {
    if (!message || status === 'sending' || thanking) return;
    setStatus('sending');
    try {
      await deliver(message);
      setStatus('thanks');
      // Clear only once the typed text has faded, so it never visibly snaps away.
      timers.current.push(window.setTimeout(() => setValue(''), OUT_MS));
      timers.current.push(window.setTimeout(() => {
        setStatus('idle');
        ref.current?.focus();
      }, OUT_MS + HOLD_MS));
    } catch (err) {
      console.error('Feedback failed to send', err);
      setStatus('error');
    }
  }

  return (
    <main className="fb">
      <label className="fb-question" htmlFor="fb-input">Any feedback or suggestions?</label>
      <div className="fb-stage" data-state={thanking ? 'thanks' : 'idle'}>
        <textarea
          id="fb-input"
          ref={ref}
          className="fb-input"
          rows={1}
          placeholder="Start typing"
          autoFocus
          spellCheck
          readOnly={thanking}
          value={value}
          onChange={e => {
            setValue(e.target.value);
            if (status === 'error') setStatus('idle');
          }}
        />
        <p className="fb-thanks" aria-hidden={!thanking}>Thank you.</p>
      </div>
      <p className="fb-sr" role="status">{thanking ? 'Thanks, your feedback was sent.' : ''}</p>
      <div className="fb-actions">
        {message && !thanking ? (
          <button type="button" className="fb-send" onClick={send} disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending' : 'Send'}
          </button>
        ) : null}
        {status === 'error' ? <p className="fb-note">Couldn't send that. Try again in a moment.</p> : null}
      </div>
    </main>
  );
}
