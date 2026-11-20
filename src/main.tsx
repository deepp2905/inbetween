import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './app.css';

// Audio Settings (the sound playground) at /playground; loaded on demand so the homepage bundle is unchanged.
const Playground = lazy(() => import('./playground/Playground').then(m => ({ default: m.Playground })));
const Feedback = lazy(() => import('./feedback/Feedback').then(m => ({ default: m.Feedback })));
const path = window.location.pathname.replace(/\/+$/, '');
const page = path === '/playground' ? <Playground /> : path === '/feedback' ? <Feedback /> : null;

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode>
  {page ? <Suspense fallback={null}>{page}</Suspense> : <App />}
</React.StrictMode>);
