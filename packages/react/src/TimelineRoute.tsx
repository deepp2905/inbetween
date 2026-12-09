import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, MotionConfig, useMotionValue, useReducedMotion, type MotionValue } from 'framer-motion';
import { Timeline } from './Timeline';
import { TweakPanel } from './TweakPanel';
import { IconAdjustmentsHorizontal } from './icons';
import { useCssVariables, validateHistory } from './interpolate';
import { defaultSettingsFor, sanitizeSettings } from './settings';
import type { TimelineSettings, Revision, RevisionRenderContext } from './types';
import styles from './styles.css?inline';

/** One timeline: a component or screen, its history, and how to render it. Usually written by an agent from AGENTS.md. */
export interface TimelineEntry<T = any> { // eslint-disable-line @typescript-eslint/no-explicit-any
  /** URL slug: lowercase letters, digits and dashes. The timeline lives at `<basePath>/<name>`. */
  name: string;
  /** Shown in the corner and the index. Defaults to the name, title-cased. */
  title?: string;
  /**
   * `component` (default): rendered at its natural size, centred, scaled down only if it doesn't fit.
   * `screen`: a full page, laid out at `width` × `height` like a browser window, then scaled down to fit.
   */
  kind?: 'component' | 'screen';
  /** Layout width in px. Screens default to 1440. For components, give the width the component has in the app if its parent sets it. */
  width?: number;
  /** Screens only: the browser-window height the page is laid out against (100vh). Default 900. The page is never clipped to it. */
  height?: number;
  /** Background behind the component. Defaults to white for components and the page's own body background for screens. */
  background?: string;
  revisions: readonly Revision<T>[];
  /**
   * Renders the one persistent component. Runs inside the user's own app (an iframe of this route), so its CSS, fonts and
   * providers apply. Every field is also written as a CSS custom property (`--inb-radius`) on the element around it.
   */
  render: (context: RevisionRenderContext<T>) => ReactNode;
  /** Starting timeline settings, merged over the defaults for this history's length. */
  settings?: Partial<TimelineSettings>;
}

/** Identity helper that keeps `render`'s context typed to the history: `defineTimeline({ name, revisions, render })`. */
export function defineTimeline<T>(entry: TimelineEntry<T>): TimelineEntry<T> { return entry; }

export interface TimelineRouteProps {
  timelines: readonly TimelineEntry[];
  /** Where the route is mounted. Default `/timeline`. */
  basePath?: string;
  /** Override the current path (for routers that don't use the browser location). Defaults to `window.location.pathname`. */
  pathname?: string;
}

interface Bridge {
  position: MotionValue<number>;
  weights: MotionValue<readonly number[]>;
  report: (size: { width: number; height: number }) => void;
}
type BridgeWindow = Window & { __inbetween?: Record<string, Bridge> };

const NAME = /^[a-z0-9][a-z0-9-]{0,80}$/;
const MAX_FRAME_HEIGHT = 20000;
const titleCase = (name: string) => name.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
const trimSlash = (path: string) => path.length > 1 ? path.replace(/\/+$/, '') : path;

function subscribeLocation(change: () => void) {
  window.addEventListener('popstate', change);
  return () => window.removeEventListener('popstate', change);
}

/** The browser path, read only after hydration so server and client render the same thing. */
function useBrowserPath(override?: string) {
  const path = useSyncExternalStore(subscribeLocation, () => window.location.pathname, () => null);
  return override ?? path;
}

/**
 * Serves every timeline in a project from one route:
 *   <basePath>              an index of timelines
 *   <basePath>/<name>       the viewer: the component above, the timeline, play/speed and the tweak panel below
 *   <basePath>/<name>/frame the component alone, loaded by the viewer in an iframe
 * Mount it on a catch-all route and guard it to development (see AGENTS.md).
 */
export function TimelineRoute({ timelines, basePath = '/timeline', pathname }: TimelineRouteProps) {
  const path = useBrowserPath(pathname);
  if (path === null) return null;
  const base = trimSlash(basePath);
  const rest = trimSlash(decodeURIComponent(path)).slice(base.length).split('/').filter(Boolean);
  const entry = rest[0] ? timelines.find(t => t.name === rest[0]) : undefined;
  if (entry && rest[1] === 'frame' && rest.length === 2) return <TimelineFrame entry={entry} />;
  return <ShadowOverlay>
    {entry && rest.length === 1 ? <TimelineViewer entry={entry} base={base} /> : <TimelineIndex timelines={timelines} base={base} missing={rest.join('/') || undefined} />}
  </ShadowOverlay>;
}

/** A full-screen white layer above the app's own layout, isolated in a shadow root so the app's CSS can't restyle the viewer. */
function ShadowOverlay({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const element = host.current;
    if (!element) return;
    const shadow = element.shadowRoot ?? element.attachShadow({ mode: 'open' });
    shadow.replaceChildren();
    const style = document.createElement('style');
    style.textContent = `:host{all:initial}${styles}`;
    const mount = document.createElement('div');
    mount.className = 'ib-route';
    shadow.append(style, mount);
    setRoot(mount);
    const html = document.documentElement, previous = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => { html.style.overflow = previous; };
  }, []);
  return <div ref={host} style={{ position: 'fixed', inset: 0, zIndex: 2147483646 }}>{root && createPortal(children, root)}</div>;
}

function TimelineIndex({ timelines, base, missing }: { timelines: readonly TimelineEntry[]; base: string; missing?: string }) {
  return <main className="ib-route-index">
    <h1>Timelines</h1>
    {missing && <p className="ib-route-note" role="alert">No timeline named “{missing}”.</p>}
    {timelines.length ? <ul>{timelines.map(t => <li key={t.name}>
      <a href={`${base}/${t.name}`}>{t.title ?? titleCase(t.name)}</a>
      <span>{t.revisions.length} iteration{t.revisions.length === 1 ? '' : 's'}{t.kind === 'screen' ? ' · screen' : ''}</span>
    </li>)}</ul> : <p className="ib-route-note">No timelines yet. Ask your agent to add one.</p>}
  </main>;
}

function TimelineViewer({ entry, base }: { entry: TimelineEntry; base: string }) {
  const count = entry.revisions.length;
  const title = entry.title ?? titleCase(entry.name);
  const defaults = useMemo(() => sanitizeSettings({ ...defaultSettingsFor(count), ...entry.settings }), [count, entry.settings]);
  const [settings, setSettings] = useState<TimelineSettings>(defaults);
  const [panelOpen, setPanelOpen] = useState(false);
  const [hint, setHint] = useState(true);
  const toggle = useRef<HTMLButtonElement>(null);
  const panelRoot = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const issues = useMemo(() => validateHistory(entry.revisions), [entry.revisions]);
  const errors = issues.filter(issue => issue.level === 'error');
  const reconstructed = entry.revisions.filter(r => r.reconstructed).length;
  const validName = NAME.test(entry.name);

  useEffect(() => { setSettings(defaults); }, [defaults]);
  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setPanelOpen(false); toggle.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen]);

  const tweakToggle = <button ref={toggle} type="button" className="ib-tweak-toggle" aria-label={panelOpen ? 'Close tweak panel' : 'Open tweak panel'} aria-expanded={panelOpen} title="Tweak" onClick={() => setPanelOpen(open => !open)}>
    <IconAdjustmentsHorizontal size={18} />
  </button>;

  return <MotionConfig reducedMotion="user"><div className="ib-route-viewer" ref={panelRoot}>
    <header className="ib-route-header">
      <a href={base} className="ib-route-title">{title}</a>
      <span>{count} iteration{count === 1 ? '' : 's'}{reconstructed ? ` · ${reconstructed} reconstructed` : ''}</span>
    </header>
    {(errors.length > 0 || !validName) && <div className="ib-route-issues" role="alert">
      {!validName && <p>Rename “{entry.name}”: use lowercase letters, digits and dashes.</p>}
      {errors.slice(0, 4).map((issue, i) => <p key={i}>{issue.revision ? `${issue.revision}: ` : ''}{issue.message}</p>)}
      {errors.length > 4 && <p>…and {errors.length - 4} more.</p>}
    </div>}
    <Timeline layout="fill" isolate={false} title={title} revisions={entry.revisions} settings={settings} toolbar={tweakToggle} hint={hint} onHintEnd={() => setHint(false)}
      renderRevision={(_revision, context) => <FrameStage entry={entry} context={context} src={`${base}/${entry.name}/frame`} title={title} />} />
    <AnimatePresence>
      {panelOpen && <motion.div key="panel" className="ib-route-panel" initial={{ opacity: 0, x: reduced ? 0 : 16 }} animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: reduced ? 0 : 16, transition: { duration: 0.15 } }} transition={{ duration: reduced ? 0.15 : 0.3, ease: [0.23, 1, 0.32, 1] }}>
        <TweakPanel settings={settings} onChange={setSettings} onClose={() => { setPanelOpen(false); toggle.current?.focus(); }} defaults={defaults} portalContainer={panelRoot.current} />
      </motion.div>}
    </AnimatePresence>
  </div></MotionConfig>;
}

/**
 * Shows the frame route in an iframe sized to the component's natural size, then scales it down (never up) to fit.
 * The size only grows while you scrub, so the component doesn't zoom in and out between iterations.
 */
function FrameStage({ entry, context, src, title }: { entry: TimelineEntry; context: RevisionRenderContext<unknown>; src: string; title: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const screen = entry.kind === 'screen';
  const frameWidth = screen ? entry.width ?? 1440 : Math.max(1, entry.width ?? Math.floor(area.width));
  const [natural, setNatural] = useState<{ key: number; width: number; height: number } | null>(null);
  const fallbackWeights = useMotionValue<readonly number[]>([]);
  // The bridge outlives renders; it reads the current layout width from here.
  const widthKey = useRef(frameWidth);
  widthKey.current = frameWidth;

  useLayoutEffect(() => {
    const element = stage.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    // Measure now too: ResizeObserver only reports on a rendering update, which a background tab may not get.
    const rect = element.getBoundingClientRect();
    setArea({ width: rect.width, height: rect.height });
    const observer = new ResizeObserver(([item]) => setArea({ width: item.contentRect.width, height: item.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const target = window as BridgeWindow;
    target.__inbetween ??= {};
    target.__inbetween[entry.name] = {
      position: context.position,
      weights: context.previewWeights ?? fallbackWeights,
      // Grow-only while the layout width stays the same; a new width (window resize) starts over.
      report: ({ width, height }) => setNatural(previous => {
        const key = widthKey.current;
        const next = { key, width: Math.ceil(width), height: Math.min(MAX_FRAME_HEIGHT, Math.ceil(height)) };
        if (!previous || previous.key !== key) return next;
        if (next.width <= previous.width && next.height <= previous.height) return previous;
        return { key, width: Math.max(previous.width, next.width), height: Math.max(previous.height, next.height) };
      }),
    };
    return () => { delete target.__inbetween?.[entry.name]; };
  }, [entry.name, context.position, context.previewWeights, fallbackWeights]);

  // A stale measurement (from before a resize) is still better than nothing until the frame reports again.
  const measured = natural;
  const width = Math.max(frameWidth, measured?.width ?? 0);
  const height = measured ? Math.max(screen ? entry.height ?? 900 : 1, measured.height) : screen ? entry.height ?? 900 : Math.max(1, Math.floor(area.height));
  const scale = area.width && area.height ? Math.min(1, area.width / width, area.height / height) : 1;
  const style: CSSProperties = { width, height, transform: `translate(-50%, -50%) scale(${scale})`, opacity: measured ? 1 : 0 };
  return <div className="ib-route-stage" ref={stage}>
    {area.width > 0 && <iframe className="ib-route-frame" src={src} title={`${title} preview`} style={style} />}
  </div>;
}

/** The component alone, inside the user's app. Follows the viewer's playhead through the bridge and reports its size. */
function TimelineFrame({ entry }: { entry: TimelineEntry }) {
  const last = Math.max(0, entry.revisions.length - 1);
  const position = useMotionValue(last);
  const weights = useMotionValue<readonly number[]>(entry.revisions.map((_, i) => i === last ? 1 : 0));
  const reducedMotion = !!useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const report = useRef<Bridge['report'] | null>(null);
  const screen = entry.kind === 'screen';
  const [pageBackground, setPageBackground] = useState<string | null>(null);
  const context = useMemo<RevisionRenderContext<unknown>>(() => ({ position, revisions: entry.revisions, reducedMotion, previewWeights: weights }), [position, entry.revisions, reducedMotion, weights]);
  useCssVariables(context, box);

  useLayoutEffect(() => {
    const html = document.documentElement, previous = html.style.overflow;
    html.style.overflow = 'hidden';
    if (screen) {
      const body = getComputedStyle(document.body).backgroundColor;
      setPageBackground(body && body !== 'rgba(0, 0, 0, 0)' && body !== 'transparent' ? body : null);
    }
    return () => { html.style.overflow = previous; };
  }, [screen]);

  useEffect(() => {
    let stops: (() => void)[] = [];
    let tries = 0;
    const connect = () => {
      let bridge: Bridge | undefined;
      try { bridge = window.parent !== window ? (window.parent as BridgeWindow).__inbetween?.[entry.name] : undefined; } catch { return true; }
      if (!bridge) return ++tries > 50;
      const source = bridge;
      position.set(source.position.get());
      weights.set(source.weights.get());
      stops = [source.position.on('change', v => position.set(v)), source.weights.on('change', v => weights.set(v))];
      report.current = source.report;
      measure();
      return true;
    };
    const measure = () => {
      const element = box.current;
      if (!element || !report.current) return;
      const rect = element.getBoundingClientRect();
      report.current({ width: Math.max(rect.width, element.scrollWidth), height: Math.max(rect.height, element.scrollHeight) });
    };
    const timer = connect() ? undefined : window.setInterval(() => { if (connect()) window.clearInterval(timer); }, 100);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    if (box.current) observer?.observe(box.current);
    // The viewer resizes the iframe when the window changes; re-measure even if the component's box didn't change.
    observer?.observe(document.documentElement);
    return () => { window.clearInterval(timer); observer?.disconnect(); stops.forEach(stop => stop()); };
  }, [entry.name, position, weights]);

  const background = entry.background ?? (screen ? pageBackground ?? '#fff' : '#fff');
  const layer: CSSProperties = screen
    ? { position: 'fixed', inset: 0, zIndex: 2147483646, overflow: 'hidden', background }
    : { position: 'fixed', inset: 0, zIndex: 2147483646, overflow: 'hidden', background, display: 'flex', alignItems: 'center', justifyContent: 'center' };
  const frame: CSSProperties = screen ? { width: '100%' } : { width: 'fit-content', maxWidth: 'none', flexShrink: 0 };
  return <div style={layer} data-inbetween-frame={entry.name}>
    {/* Framework dev badges (Next.js) would float over the component inside the frame; the viewer page still shows them. */}
    <style>{'nextjs-portal{display:none!important}'}</style>
    <div ref={box} style={frame}>{entry.render(context)}</div>
  </div>;
}
