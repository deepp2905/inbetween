import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './app.css';

// Audio Settings (the sound playground) at /playground; loaded on demand so the homepage bundle is unchanged.
const Playground = lazy(() => import('./playground/Playground').then(m => ({ default: m.Playground })));
const Feedback = lazy(() => import('./feedback/Feedback').then(m => ({ default: m.Feedback })));
// Development only: every example as a scrubbable /timeline/<id> route, the same setup AGENTS.md has agents build.
const Timelines = import.meta.env.DEV ? lazy(() => import('./timeline/registry')) : null;
const path = window.location.pathname.replace(/\/+$/, '');
const page = path === '/playground' ? <Playground /> : path === '/feedback' ? <Feedback />
  : Timelines && (path === '/timeline' || path.startsWith('/timeline/')) ? <Timelines /> : null;

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode>
  {page ? <Suspense fallback={null}>{page}</Suspense> : <App />}
</React.StrictMode>);
