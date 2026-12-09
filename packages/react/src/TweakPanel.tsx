import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { IconCheck, IconChevronDown, IconCopy, IconRotate2, IconTrash, IconX } from './icons';
import { defaultSettings, sanitizeSettings, settingBounds } from './settings';
import type { TimelineSettings } from './types';

type SettingKey = keyof TimelineSettings;
type NumericKey = keyof typeof settingBounds;
interface Preset { id: string; name: string; settings: TimelineSettings }
export interface TweakPanelProps {
  settings: TimelineSettings;
  onChange: (settings: TimelineSettings) => void;
  onClose: () => void;
  storageKey?: string;
  /** What Reset and Reset all return to. Defaults to the library defaults; pass a host's own starting values to reset to those. */
  defaults?: TimelineSettings;
  /** Where the copy/reset toast renders. Defaults to document.body; pass an element inside a shadow root to keep its styles. */
  portalContainer?: Element | DocumentFragment | null;
}

function readPresets(key: string): Preset[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 50).flatMap((item: unknown) => {
      if (!item || typeof item !== 'object') return [];
      const p = item as Record<string, unknown>;
      if (typeof p.id !== 'string' || typeof p.name !== 'string' || !p.name.trim() || !p.settings || typeof p.settings !== 'object') return [];
      return [{ id: p.id.slice(0, 100), name: p.name.slice(0, 60), settings: sanitizeSettings(p.settings) }];
    });
  } catch { return []; }
}

function ActionButton({ kind, label, children, action, className }: { kind: 'copy' | 'reset'; label: string; children?: ReactNode; action: () => void | Promise<boolean>; className?: string }) {
  const reduced = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [turns, setTurns] = useState(0);
  const [animate, setAnimate] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; clearTimeout(timer.current); }; }, []);
  async function run(pointer: boolean) {
    const success = await action();
    if (!mounted.current || success === false) return;
    setAnimate(pointer && !reduced);
    if (kind === 'reset') setTurns(value => value + 1);
    else { setCopied(true); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 1500); }
  }
  return <button type="button" className={className} aria-label={label} title={label} onClick={event => { void run(event.detail > 0); }}>
    {children}<span className="ib-action-icon" aria-hidden="true">
      {kind === 'reset' ? <motion.span className="ib-action-glyph" animate={{ rotate: turns * 360 }} transition={{ duration: animate ? 0.3 : 0, ease: [0.645, 0.045, 0.355, 1] }}><IconRotate2 size={14} /></motion.span> :
        <AnimatePresence initial={false}><motion.span key={String(copied)} className="ib-action-glyph" initial={{ opacity: 0, scale: animate ? 0.25 : 1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: animate ? 0.25 : 1 }} transition={{ type: 'spring', duration: animate ? 0.3 : 0, bounce: 0 }}>{copied ? <IconCheck size={14} /> : <IconCopy size={14} />}</motion.span></AnimatePresence>}
    </span>
  </button>;
}

function Section({ title, children, copy, reset, open, onToggle }: { title: string; children: ReactNode; copy?: () => Promise<boolean>; reset?: () => void; open: boolean; onToggle: () => void }) {
  const [pointerToggle, setPointerToggle] = useState(false);
  const reduced = useReducedMotion();
  const id = useId();
  return <section className="ib-tweak-section" data-open={open}>
    <div className="ib-section-heading"><button type="button" className="ib-section-toggle" data-motion={pointerToggle && !reduced} aria-expanded={open} aria-controls={id} onClick={event => { setPointerToggle(event.detail > 0); onToggle(); }}><IconChevronDown size={12} style={{ transform: open ? 'none' : 'rotate(-90deg)' }} />{title}</button><div className="ib-section-actions">{copy && <ActionButton kind="copy" className="ib-small-icon" label={`Copy ${title.toLowerCase()} values`} action={copy} />}{reset && <ActionButton kind="reset" className="ib-small-icon" label={`Reset ${title.toLowerCase()}`} action={reset} />}</div></div>
    <div id={id} className="ib-section-fold" hidden={!open} inert={!open} aria-hidden={!open}><div className="ib-section-fields">{children}</div></div>
  </section>;
}

const UNIT_NAMES: Record<string, string> = { '%': 'percent', px: 'pixels', ms: 'milliseconds', '×': 'times' };

/** Labelled slider with an editable value pill. Pass a setting `name` for its bounds, or explicit `bounds` ([min, max, step]). */
export function NumericControl({ name, bounds, label, value, change, unit = '', disabled = false }: { name?: NumericKey; bounds?: readonly [number, number, number]; label: string; value: number; change: (value: number) => void; unit?: string; disabled?: boolean }) {
  const id = useId();
  const [min, max, step] = bounds ?? (name ? settingBounds[name] : [0, 1, 0.01]);
  const multiplier = unit === '%' ? 100 : 1;
  const formatted = String(Number((value * multiplier).toFixed(3)));
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(formatted);
  const progress = max > min ? (value - min) / (max - min) : 0;
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // Width at the start of an edit; the pill never shrinks below it while typing.
  const [editWidth, setEditWidth] = useState<number>();
  const original = useRef(value);
  const cancelled = useRef(false);
  return <div className="ib-control" data-disabled={disabled}>
    <div className="ib-control-heading"><label htmlFor={`${id}-range`}>{label}</label><div ref={field} className="ib-value-input" data-has-unit={!!unit} data-editing={editing}
      style={{ ['--ib-chars' as string]: Math.max(1, (editing ? draft : formatted).length), minWidth: editing ? editWidth : undefined }}
      // Any click on the pill (number, unit or padding) enters edit mode with the whole number selected.
      onPointerDown={event => { if (disabled || document.activeElement === input.current || event.button !== 0) return; event.preventDefault(); input.current?.focus(); }}>
      <input ref={input} id={`${id}-number`} aria-label={`${label} value`} aria-description={unit ? `Value in ${UNIT_NAMES[unit] ?? unit}` : undefined} type="number" min={min * multiplier} max={max * multiplier} step={step * multiplier} value={editing ? draft : formatted} disabled={disabled}
        onFocus={event => { original.current = value; cancelled.current = false; setEditWidth(field.current?.offsetWidth); setDraft(formatted); setEditing(true); event.currentTarget.select(); }}
        onChange={event => { const text = event.currentTarget.value; setDraft(text); const next = Number(text) / multiplier; if (text !== '' && Number.isFinite(next) && next >= min && next <= max) change(next); }}
        onBlur={() => { if (!cancelled.current && draft.trim() !== '' && Number.isFinite(Number(draft))) change(Math.min(max, Math.max(min, Number(draft) / multiplier))); setEditing(false); }}
        onKeyDown={event => {
          if (event.key === 'Enter') event.currentTarget.blur();
          else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancelled.current = true; change(original.current); event.currentTarget.blur(); }
        }} />
      {unit && <span aria-hidden="true">{unit}</span>}
    </div></div>
    <div className="ib-slider" style={{ ['--ib-progress' as string]: Math.min(1, Math.max(0, progress)) }}>
      <span className="ib-slider-fill" aria-hidden="true" /><span className="ib-slider-thumb" aria-hidden="true" />
      <input id={`${id}-range`} type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label} onChange={event => change(Number(event.currentTarget.value))} />
    </div>
  </div>;
}

/** Expands #abc / abc / #aabbcc to a lowercase #aabbcc, or returns null. */
function parseHex(text: string) {
  const raw = text.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(raw)) return `#${raw.split('').map(c => c + c).join('')}`.toLowerCase();
  if (/^[0-9a-f]{6}$/i.test(raw)) return `#${raw}`.toLowerCase();
  return null;
}

/** The swatch and hex field edit #rrggbb. Settings can hold any CSS colour, so expand short hex and fall back for the rest. */
function asHex(value: string) {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value);
  return short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : '#858585';
}

/** The hex beside a swatch, edited in place: select-all on focus, live while valid, Escape reverts. */
function HexInput({ label, value, change }: { label: string; value: string; change: (value: string) => void }) {
  const shown = value.slice(1).toUpperCase();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(shown);
  const original = useRef(value);
  const cancelled = useRef(false);
  return <input className="ib-hex-input" type="text" aria-label={`${label} hex value`} spellCheck={false} autoComplete="off" maxLength={7} value={editing ? draft : shown}
    onFocus={event => { original.current = value; cancelled.current = false; setDraft(shown); setEditing(true); event.currentTarget.select(); }}
    onChange={event => { const text = event.currentTarget.value; setDraft(text); const next = parseHex(text); if (next && text.replace(/^#/, '').length === 6) change(next); }}
    onBlur={() => { const next = parseHex(draft); if (!cancelled.current && next) change(next); setEditing(false); }}
    onKeyDown={event => {
      if (event.key === 'Enter') event.currentTarget.blur();
      else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancelled.current = true; change(original.current); event.currentTarget.blur(); }
    }} />;
}

function samePreset(a: TimelineSettings, b: TimelineSettings) {
  return (Object.keys(defaultSettings) as SettingKey[]).every(key => a[key] === b[key]);
}

interface MenuPlacement { top?: number; bottom?: number; left: number; width: number; maxHeight: number }

/**
 * Saved presets as a themed listbox. Picking a row applies it; each row's trash
 * asks "Delete?" before removing. Positioned against the panel, so the section's
 * scroll container never clips it.
 */
/** Green dot + "Active", beside the name of the preset in use. */
const ActiveMark = () => <span className="ib-preset-active"><span aria-hidden="true" />Active</span>;

export interface PresetMenuItem<S> { id: string; name: string; settings: S; builtIn?: boolean }
export interface PresetMenuProps<S> {
  presets: readonly PresetMenuItem<S>[];
  selectedId: string;
  /** The live values; the trigger shows "Edited" when they drift from the selected preset. */
  settings: S;
  onApply: (preset: PresetMenuItem<S>) => void;
  onDelete: (id: string) => void;
  /** Compares two settings objects. Defaults to the timeline settings comparison. */
  same?: (a: S, b: S) => boolean;
  emptyLabel?: string;
  /** The preset that is currently in use (e.g. live on the site): marked with a green dot and "Active" beside its name. */
  activeId?: string;
}

/**
 * Also used outside the panel (the sound playground): the list positions itself against the
 * closest `.ib-tweaks` or `[data-preset-bounds]` ancestor, which must be `position: relative`.
 * Built-in presets (`builtIn: true`) have no delete button.
 */
export function PresetMenu<S>({ presets, selectedId, settings, onApply, onDelete, same = samePreset as unknown as (a: S, b: S) => boolean, emptyLabel = 'No saved presets', activeId }: PresetMenuProps<S>) {
  const reduced = useReducedMotion();
  const listId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [place, setPlace] = useState<MenuPlacement>();
  const selected = presets.find(p => p.id === selectedId);
  // The list only opens after the trigger has mounted, so its root node is known by then.
  const rootNode = trigger.current?.getRootNode();
  const shadowRoot = typeof ShadowRoot !== 'undefined' && rootNode instanceof ShadowRoot ? rootNode : undefined;
  const edited = !!selected && !same(selected.settings, settings);
  const activePreset = presets[Math.min(active, presets.length - 1)];

  function measure() {
    const button = trigger.current, panel = button?.closest('.ib-tweaks, [data-preset-bounds]');
    if (!button || !panel) return;
    const a = button.getBoundingClientRect(), b = panel.getBoundingClientRect();
    const gap = 4, edge = 8;
    const below = b.bottom - a.bottom - gap - edge, above = a.top - b.top - gap - edge;
    const left = a.left - b.left, width = a.width;
    setPlace(below >= 160 || below >= above ? { top: a.bottom - b.top + gap, left, width, maxHeight: below } : { bottom: b.bottom - a.top + gap, left, width, maxHeight: above });
  }
  function show() {
    if (!presets.length) return;
    measure();
    setActive(Math.max(0, presets.findIndex(p => p.id === selectedId)));
    setConfirmId(null);
    setOpen(true);
  }
  function close(refocus = true) {
    setOpen(false);
    setConfirmId(null);
    if (refocus) trigger.current?.focus();
  }
  function choose(preset: PresetMenuItem<S>) { onApply(preset); close(); }
  function remove(preset: PresetMenuItem<S>) {
    if (preset.builtIn) return;
    if (confirmId !== preset.id) { setConfirmId(preset.id); return; }
    const index = presets.findIndex(p => p.id === preset.id);
    onDelete(preset.id);
    setConfirmId(null);
    if (presets.length <= 1) close();
    else setActive(Math.min(index, presets.length - 2));
  }

  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!list.current?.contains(target) && !trigger.current?.contains(target)) close(false);
    };
    // The trigger can scroll away or the panel can resize; close rather than float detached.
    const dismiss = (event: Event) => { if (!list.current?.contains(event.target as Node)) close(false); };
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('resize', dismiss);
    return () => { document.removeEventListener('pointerdown', outside, true); window.removeEventListener('scroll', dismiss, true); window.removeEventListener('resize', dismiss); };
  }, [open]);
  useEffect(() => {
    // Scroll only the list: scrollIntoView would also scroll the panel and trip the close-on-scroll guard.
    const box = list.current, row = open && activePreset ? document.getElementById(`${listId}-${activePreset.id}`) : null;
    if (!box || !row) return;
    const pad = 4;
    if (row.offsetTop - pad < box.scrollTop) box.scrollTop = row.offsetTop - pad;
    else if (row.offsetTop + row.offsetHeight + pad > box.scrollTop + box.clientHeight) box.scrollTop = row.offsetTop + row.offsetHeight + pad - box.clientHeight;
  }, [open, activePreset, listId]);

  return <div className="ib-preset-menu">
    <button ref={trigger} type="button" className="ib-preset-trigger" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-label={`Saved presets${selected ? `: ${selected.name}${edited ? ', edited' : ''}` : ''}`} data-placeholder={!selected} disabled={!presets.length}
      onClick={() => open ? close() : show()}
      onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); show(); } }}>
      <span>{selected ? <>{selected.name}{selected.id === activeId && <ActiveMark />}{edited && <span className="ib-preset-edited"> · Edited</span>}</> : presets.length ? 'Choose preset' : emptyLabel}</span>
      <IconChevronDown size={14} />
    </button>
    <AnimatePresence>
      {open && place && <motion.div ref={list} id={listId} role="listbox" tabIndex={-1} className="ib-preset-list" aria-label="Saved presets" aria-activedescendant={activePreset ? `${listId}-${activePreset.id}` : undefined} aria-description="Press Delete twice to remove a preset"
        style={{ top: place.top, bottom: place.bottom, left: place.left, width: place.width, maxHeight: place.maxHeight, transformOrigin: place.top !== undefined ? 'top' : 'bottom' }}
        initial={{ opacity: 0, scale: reduced ? 1 : 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
        onKeyDown={event => {
          const last = presets.length - 1;
          if (event.key === 'ArrowDown') { event.preventDefault(); setActive(i => Math.min(last, i + 1)); setConfirmId(null); }
          else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(i => Math.max(0, i - 1)); setConfirmId(null); }
          else if (event.key === 'Home') { event.preventDefault(); setActive(0); setConfirmId(null); }
          else if (event.key === 'End') { event.preventDefault(); setActive(last); setConfirmId(null); }
          else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (activePreset) { if (confirmId === activePreset.id) remove(activePreset); else choose(activePreset); } }
          else if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); if (activePreset) remove(activePreset); }
          else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); if (confirmId) setConfirmId(null); else close(); }
          else if (event.key === 'Tab') close(false);
        }}>
        {presets.map((preset, index) => {
          const confirming = confirmId === preset.id;
          return <div key={preset.id} id={`${listId}-${preset.id}`} role="option" aria-selected={preset.id === selectedId} className="ib-preset-option" data-active={index === active}
            onPointerDown={event => event.preventDefault()}
            onPointerMove={() => { if (index !== active) { setActive(index); if (confirmId && !confirming) setConfirmId(null); } }}
            onClick={() => choose(preset)}>
            <span className="ib-preset-name">{preset.name}</span>
            {preset.id === activeId && <ActiveMark />}
            {preset.id === selectedId && <IconCheck size={14} className="ib-preset-check" aria-hidden="true" />}
            {!preset.builtIn && <button type="button" tabIndex={-1} className="ib-preset-remove" data-confirm={confirming} aria-label={confirming ? `Confirm deleting ${preset.name}` : `Delete ${preset.name}`}
              onClick={event => { event.stopPropagation(); remove(preset); }}>
              {/* popLayout lifts the outgoing glyph out of flow, so the button takes the new width at once while the two cross-fade.
                  Its positioning styles go into document.head unless `root` names the shadow root the panel lives in. */}
              <AnimatePresence initial={false} mode="popLayout" root={shadowRoot}>
                <motion.span key={String(confirming)} className="ib-preset-remove-glyph"
                  initial={{ opacity: 0, scale: reduced ? 1 : 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: reduced ? 1 : 0.9 }}
                  transition={{ type: 'spring', duration: 0.2, bounce: 0 }}>
                  {confirming ? 'Delete?' : <IconTrash size={14} aria-hidden="true" />}
                </motion.span>
              </AnimatePresence>
            </button>}
          </div>;
        })}
      </motion.div>}
    </AnimatePresence>
  </div>;
}

export function TweakPanel({ settings, onChange, onClose, storageKey = 'inbetween.presets.v1', defaults = defaultSettings, portalContainer }: TweakPanelProps) {
  const fieldId = useId();
  const reduced = useReducedMotion();
  const [openSection, setOpenSection] = useState<string | null>('Timeline');
  const section = (title: string) => ({ open: openSection === title, onToggle: () => setOpenSection(current => current === title ? null : title) });
  const [presets, setPresets] = useState<Preset[]>(() => readPresets(storageKey));
  const [name, setName] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');
  const [message, setMessage] = useState('');
  const [nameInvalid, setNameInvalid] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const messageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { clearTimeout(messageTimer.current); }, []);
  const announce = (text: string) => { setMessage(text); clearTimeout(messageTimer.current); messageTimer.current = setTimeout(() => setMessage(''), 2500); };
  // Only the footer's Reset all / Copy values show a toast; section icons and everything else stay screen-reader only.
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { clearTimeout(toastTimer.current); }, []);
  const notify = (text: string) => { announce(text); setToast(current => ({ id: (current?.id ?? 0) + 1, text })); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), 2000); };
  function update(key: SettingKey, value: TimelineSettings[SettingKey]) { onChange(sanitizeSettings({ ...settings, [key]: value, })); }
  function reset(keys: SettingKey[]) { onChange({ ...settings, ...Object.fromEntries(keys.map(key => [key, defaults[key]])) }); announce('Values reset'); }
  async function copy(value: unknown, say: (text: string) => void = notify) {
    const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    try { await navigator.clipboard.writeText(text); say('Copied to clipboard'); return true; }
    catch { say('Clipboard unavailable in this browser'); return false; }
  }
  function copyGroup(keys: SettingKey[]) { return copy(Object.fromEntries(keys.map(key => [key, settings[key]])), announce); }
  function persist(next: Preset[]) {
    try { localStorage.setItem(storageKey, JSON.stringify(next)); setPresets(next); return true; }
    catch { announce('Browser storage unavailable. Preset not saved.'); return false; }
  }
  function savePreset() {
    const cleanName = name.trim().slice(0, 60);
    if (!cleanName) { announce('Give your preset a name'); setNameInvalid(true); nameInput.current?.focus(); return; }
    const existing = presets.find(p => p.name.toLowerCase() === cleanName.toLowerCase());
    if (!existing && presets.length >= 50) { announce('Delete a preset before saving another'); return; }
    const item = { id: existing?.id ?? crypto.randomUUID(), name: cleanName, settings: { ...settings } };
    const next = existing ? presets.map(p => p.id === existing.id ? item : p) : [...presets, item];
    if (persist(next)) { setSelectedPreset(item.id); setName(''); announce(existing ? 'Preset updated' : 'Preset saved'); }
  }
  const barKeys: SettingKey[] = ['barSpacing', 'barsPerIteration', 'barThickness', 'barRadius', 'maxBarHeight', 'restHeight', 'swellWidth'];
  const timelineKeys: SettingKey[] = ['timelineWidth', 'showLabels', 'barColor', 'playheadColor'];
  const stretchKeys: SettingKey[] = ['stretchMax', 'stretchResistance', 'stretchReach', 'stretchFalloff', 'stretchRelease', 'stretchBounce', 'stretchThinning'];
  function control(key: NumericKey, label: string, unit = '') {
    return <NumericControl name={key} label={label} unit={unit} value={settings[key]} change={value => update(key, value)} />;
  }
  function color(key: 'barColor' | 'playheadColor', label: string) {
    return <div className="ib-color-row"><label htmlFor={`${fieldId}-${key}`}>{label}</label><div className="ib-color-field"><input id={`${fieldId}-${key}`} type="color" aria-label={label} value={asHex(settings[key])} onChange={event => update(key, event.currentTarget.value)} /><HexInput label={label} value={asHex(settings[key])} change={value => update(key, value)} /></div></div>;
  }

  return <aside className="ib-tweaks" aria-label="Tweak panel">
    <header className="ib-tweak-header"><div className="ib-tweak-title"><h2>Tweak</h2><p>Fine-tune the timeline</p></div><button type="button" className="ib-panel-close" aria-label="Collapse tweak panel" onClick={() => onClose()}><IconX size={16} /></button></header>
    <div className="ib-tweak-scroll">
    <Section title="Timeline" {...section('Timeline')} copy={() => copyGroup(timelineKeys)} reset={() => reset(timelineKeys)}>
      {control('timelineWidth', 'Max width', 'px')}
      <label className="ib-toggle-row">Iteration labels<input type="checkbox" checked={settings.showLabels} onChange={event => update('showLabels', event.currentTarget.checked)} /></label>
      {color('barColor', 'Bar color')}{color('playheadColor', 'Playhead color')}
    </Section>
    <Section title="Bars" {...section('Bars')} copy={() => copyGroup(barKeys)} reset={() => reset(barKeys)}>
      {control('barSpacing', 'Spacing', 'px')}{control('barsPerIteration', 'Bars per version')}{control('barThickness', 'Thickness', 'px')}{control('barRadius', 'Corner radius', 'px')}{control('maxBarHeight', 'Max height', 'px')}{control('restHeight', 'Resting height', '%')}{control('swellWidth', 'Swell width')}
    </Section>
    <Section title="Rubber band" {...section('Rubber band')} copy={() => copyGroup(stretchKeys)} reset={() => reset(stretchKeys)}>
      {control('stretchMax', 'Max stretch', 'px')}{control('stretchResistance', 'Resistance')}{control('stretchReach', 'Reach', '%')}{control('stretchFalloff', 'Edge bias')}{control('stretchThinning', 'Thinning', '%')}{control('stretchRelease', 'Release', 'ms')}{control('stretchBounce', 'Release bounce', '%')}
    </Section>
    <Section title="Presets" {...section('Presets')}><div className="ib-preset-fields">
      <form className="ib-save-preset" onSubmit={event => { event.preventDefault(); savePreset(); }}><input ref={nameInput} aria-label="Preset name" aria-invalid={nameInvalid || undefined} data-invalid={nameInvalid || undefined} placeholder="Name this preset" maxLength={60} value={name} onChange={event => { setName(event.target.value); setNameInvalid(false); }} onBlur={() => setNameInvalid(false)} /><button type="submit">Save</button></form>
      <PresetMenu presets={presets} selectedId={selectedPreset} settings={settings}
        onApply={preset => { onChange({ ...preset.settings }); setSelectedPreset(preset.id); announce(`Applied ${preset.name}`); }}
        onDelete={id => { if (persist(presets.filter(p => p.id !== id))) { if (id === selectedPreset) setSelectedPreset(''); announce('Preset deleted'); } }} />
    </div></Section>
    </div>
    {createPortal(<AnimatePresence>{toast && <motion.div key={toast.id} className="ib-toast" role="presentation"
      style={{ x: '-50%' }} initial={{ opacity: 0, y: reduced ? 0 : -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -6, transition: { duration: 0.15 } }} transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}>{toast.text}</motion.div>}</AnimatePresence>, portalContainer ?? document.body)}
    <footer className="ib-tweak-footer"><div className="ib-sr-only" role="status" aria-live="polite">{message}</div><div className="ib-global-actions"><ActionButton kind="reset" label="Reset all" action={() => { onChange({ ...defaults }); notify('All values reset'); }}>Reset all</ActionButton><ActionButton kind="copy" label="Copy values" action={() => copy(settings)}>Copy values</ActionButton></div></footer>
  </aside>;
}
