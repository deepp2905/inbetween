import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './app.css';

// Audio Settings (the sound playground) at /playground; loaded on demand so the homepage bundle is unchanged.
const Playground = lazy(() => import('./playground/Playground').then(m => ({ default: m.Playground })));
const Feedback = lazy(() => import('./feedback/Feedback').then(m => ({ default: m.Feedback })));
// Every example as a scrubbable /timeline/<id> route, the setup AGENTS.md has agents build. Unlike in a user's app
// (where AGENTS.md keeps it development-only), the site serves it in production too, as a public demo.
const Timelines = lazy(() => import('./timeline/registry'));
const path = window.location.pathname.replace(/\/+$/, '');
const isTimeline = path === '/timeline' || path.startsWith('/timeline/');
const page = path === '/playground' ? <Playground /> : path === '/feedback' ? <Feedback /> : isTimeline ? <Timelines /> : null;

// Demo pages, not content: keep them out of search results.
if (isTimeline) document.head.append(Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' }));

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode>
  {page ? <Suspense fallback={null}>{page}</Suspense> : <App />}
</React.StrictMode>);
