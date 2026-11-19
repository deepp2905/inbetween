import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './app.css';

// Hidden sound playground at /playground; loaded on demand so the homepage bundle is unchanged.
const Playground = lazy(() => import('./playground/Playground').then(m => ({ default: m.Playground })));
const isPlayground = window.location.pathname.replace(/\/+$/, '') === '/playground';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode>
  {isPlayground ? <Suspense fallback={null}><Playground /></Suspense> : <App />}
</React.StrictMode>);
