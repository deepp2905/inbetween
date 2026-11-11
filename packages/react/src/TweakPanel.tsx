import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { IconCheck, IconChevronDown, IconCopy, IconDeviceFloppy, IconRotate2, IconTrash, IconX } from '@tabler/icons-react';
import { defaultSettings, sanitizeSettings, settingBounds } from './settings';
import type { JourneySettings } from './types';

type SettingKey = keyof JourneySettings;
type NumericKey = keyof typeof settingBounds;
interface Preset { id: string; name: string; settings: JourneySettings }
export interface TweakPanelProps {
  settings: JourneySettings;
  onChange: (settings: JourneySettings) => void;
  onClose: () => void;
  storageKey?: string;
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
        <AnimatePresence initial={false} mode="popLayout"><motion.span key={String(copied)} className="ib-action-glyph" initial={{ opacity: 0, scale: animate ? 0.25 : 1 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: animate ? 0.25 : 1 }} transition={{ type: 'spring', duration: animate ? 0.3 : 0, bounce: 0 }}>{copied ? <IconCheck size={14} /> : <IconCopy size={14} />}</motion.span></AnimatePresence>}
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

function NumericControl({ name, label, value, change, unit = '', disabled = false }: { name: NumericKey; label: string; value: number; change: (value: number) => void; unit?: string; disabled?: boolean }) {
  const id = useId();
  const [min, max, step] = settingBounds[name];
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
      <input ref={input} id={`${id}-number`} aria-label={`${label} value`} aria-description={unit ? `Value in ${unit === '%' ? 'percent' : unit === 'px' ? 'pixels' : 'milliseconds'}` : undefined} type="number" min={min * multiplier} max={max * multiplier} step={step * multiplier} value={editing ? draft : formatted} disabled={disabled}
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

export function TweakPanel({ settings, onChange, onClose, storageKey = 'inbetween.presets.v1' }: TweakPanelProps) {
  const fieldId = useId();
  const [openSection, setOpenSection] = useState<string | null>('Bars');
  const section = (title: string) => ({ open: openSection === title, onToggle: () => setOpenSection(current => current === title ? null : title) });
  const [presets, setPresets] = useState<Preset[]>(() => readPresets(storageKey));
  const [name, setName] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');
  const [message, setMessage] = useState('');
  const messageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { clearTimeout(messageTimer.current); }, []);
  const announce = (text: string) => { setMessage(text); clearTimeout(messageTimer.current); messageTimer.current = setTimeout(() => setMessage(''), 2500); };
  function update(key: SettingKey, value: JourneySettings[SettingKey]) { onChange(sanitizeSettings({ ...settings, [key]: value, })); }
  function reset(keys: SettingKey[]) { onChange({ ...settings, ...Object.fromEntries(keys.map(key => [key, defaultSettings[key]])) }); announce('Values reset'); }
  async function copy(value: unknown) {
    const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    try { await navigator.clipboard.writeText(text); announce('Copied'); return true; }
    catch { announce('Clipboard unavailable in this browser'); return false; }
  }
  function copyGroup(keys: SettingKey[]) { return copy(Object.fromEntries(keys.map(key => [key, settings[key]]))); }
  function persist(next: Preset[]) {
    try { localStorage.setItem(storageKey, JSON.stringify(next)); setPresets(next); return true; }
    catch { announce('Browser storage unavailable. Preset not saved.'); return false; }
  }
  function savePreset() {
    const cleanName = name.trim().slice(0, 60);
    if (!cleanName) { announce('Give your preset a name'); return; }
    const existing = presets.find(p => p.name.toLowerCase() === cleanName.toLowerCase());
    if (!existing && presets.length >= 50) { announce('Delete a preset before saving another'); return; }
    const item = { id: existing?.id ?? crypto.randomUUID(), name: cleanName, settings: { ...settings } };
    const next = existing ? presets.map(p => p.id === existing.id ? item : p) : [...presets, item];
    if (persist(next)) { setSelectedPreset(item.id); setName(''); announce(existing ? 'Preset updated' : 'Preset saved'); }
  }
  const barKeys: SettingKey[] = ['barSpacing', 'barsPerRevision', 'barThickness', 'barRadius', 'maxBarHeight', 'restHeight'];
  const swellKeys: SettingKey[] = ['swellWidth', 'swellStrength'];
  const timelineKeys: SettingKey[] = ['timelineWidth', 'showLabels', 'barColor', 'playheadColor'];
  const layoutKeys: SettingKey[] = ['previewHeight', 'scale'];
  function control(key: NumericKey, label: string, unit = '') {
    return <NumericControl name={key} label={label} unit={unit} value={settings[key]} change={value => update(key, value)} />;
  }
  function color(key: 'barColor' | 'playheadColor', label: string) {
    return <div className="ib-color-row"><label htmlFor={`${fieldId}-${key}`}>{label}</label><div className="ib-color-field"><input id={`${fieldId}-${key}`} type="color" aria-label={label} value={settings[key]} onChange={event => update(key, event.currentTarget.value)} /><HexInput label={label} value={settings[key]} change={value => update(key, value)} /></div></div>;
  }

  return <aside className="ib-tweaks" aria-label="Tweak panel">
    <header className="ib-tweak-header"><div className="ib-tweak-title"><h2>Tweak</h2><p>Fine-tune the timeline</p></div><button type="button" className="ib-panel-close" aria-label="Collapse tweak panel" onClick={() => onClose()}><IconX size={16} /></button></header>
    <div className="ib-tweak-scroll">
    <Section title="Bars" {...section('Bars')} copy={() => copyGroup(barKeys)} reset={() => reset(barKeys)}>
      {control('barSpacing', 'Spacing', 'px')}{control('barsPerRevision', 'Bars per version')}{control('barThickness', 'Thickness', 'px')}{control('barRadius', 'Corner radius', 'px')}{control('maxBarHeight', 'Max height', 'px')}{control('restHeight', 'Resting height', '%')}
    </Section>
    <Section title="Swell" {...section('Swell')} copy={() => copyGroup(swellKeys)} reset={() => reset(swellKeys)}>
      {control('swellWidth', 'Width')}{control('swellStrength', 'Strength', '%')}
    </Section>
    <Section title="Timeline" {...section('Timeline')} copy={() => copyGroup(timelineKeys)} reset={() => reset(timelineKeys)}>
      {control('timelineWidth', 'Max width', 'px')}
      <label className="ib-toggle-row">Version labels<input type="checkbox" checked={settings.showLabels} onChange={event => update('showLabels', event.currentTarget.checked)} /></label>
      {color('barColor', 'Bar color')}{color('playheadColor', 'Playhead color')}
    </Section>
    <Section title="Layout" {...section('Layout')} copy={() => copyGroup(layoutKeys)} reset={() => reset(layoutKeys)}>{control('previewHeight', 'Preview height', 'px')}{control('scale', 'Component scale', '%')}</Section>
    <Section title="Presets" {...section('Presets')}><div className="ib-preset-fields">
      <form className="ib-save-preset" onSubmit={event => { event.preventDefault(); savePreset(); }}><input aria-label="Preset name" placeholder="Name this preset" maxLength={60} value={name} onChange={event => setName(event.target.value)} /><button type="submit" aria-label="Save preset" title="Save preset"><IconDeviceFloppy size={14} /></button></form>
      <label className="ib-sr-only" htmlFor={`${fieldId}-saved-preset`}>Saved presets</label><select id={`${fieldId}-saved-preset`} aria-label="Saved presets" value={selectedPreset} onChange={event => setSelectedPreset(event.target.value)}><option value="">{presets.length ? 'Choose a preset' : 'No saved presets'}</option>{presets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <div className="ib-preset-actions"><button type="button" disabled={!selectedPreset} onClick={() => { const preset = presets.find(p => p.id === selectedPreset); if (preset) { onChange({ ...preset.settings }); announce('Preset applied'); } }}>Apply preset</button><button type="button" className="ib-preset-delete" disabled={!selectedPreset} aria-label="Delete selected preset" title="Delete selected preset" onClick={() => { if (persist(presets.filter(p => p.id !== selectedPreset))) { setSelectedPreset(''); announce('Preset deleted'); } }}><IconTrash size={14} /></button></div>
    </div></Section>
    </div>
    <footer className="ib-tweak-footer"><div className="ib-sr-only" role="status" aria-live="polite">{message}</div><div className="ib-global-actions"><ActionButton kind="reset" label="Reset all" action={() => { onChange({ ...defaultSettings }); announce('All values reset'); }}>Reset all</ActionButton><ActionButton kind="copy" label="Copy values" action={() => copy(settings)}>Copy values</ActionButton></div></footer>
  </aside>;
}
