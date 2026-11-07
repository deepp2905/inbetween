import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { IconCheck, IconChevronDown, IconCopy, IconDeviceFloppy, IconRotate2, IconTrash, IconX } from '@tabler/icons-react';
import { defaultSettings, easingCurves, sanitizeSettings, settingBounds } from './settings';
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

function Section({ title, children, copy, reset, initiallyOpen = true }: { title: string; children: ReactNode; copy?: () => void; reset?: () => void; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const reduced = useReducedMotion();
  const id = useId();
  return <section className="ib-tweak-section">
    <div className="ib-section-heading"><button type="button" className="ib-section-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(v => !v)}><IconChevronDown size={13} style={{ transform: open ? 'none' : 'rotate(-90deg)' }} />{title}</button><div className="ib-section-actions">{copy && <button type="button" className="ib-small-icon" aria-label={`Copy ${title.toLowerCase()} values`} title={`Copy ${title.toLowerCase()} values`} onClick={copy}><IconCopy size={13} /></button>}{reset && <button type="button" className="ib-small-icon" aria-label={`Reset ${title.toLowerCase()}`} title={`Reset ${title.toLowerCase()}`} onClick={reset}><IconRotate2 size={13} /></button>}</div></div>
    <motion.div id={id} className="ib-section-fold" initial={false} animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }} transition={{ duration: reduced ? 0 : 0.18, ease: [0.25, 1, 0.5, 1] }} inert={!open} aria-hidden={!open}><div className="ib-section-fields">{children}</div></motion.div>
  </section>;
}

function NumericControl({ name, label, value, change, copy, reset, unit = '', disabled = false }: { name: NumericKey; label: string; value: number; change: (value: number) => void; copy: () => void; reset: () => void; unit?: string; disabled?: boolean }) {
  const id = useId();
  const [min, max, step] = settingBounds[name];
  const multiplier = name === 'scale' ? 100 : 1;
  return <div className="ib-control" data-disabled={disabled}>
    <div className="ib-control-heading"><label htmlFor={`${id}-range`}>{label}</label><div className="ib-control-tools"><button type="button" className="ib-small-icon" disabled={disabled} aria-label={`Copy ${label.toLowerCase()}`} title={`Copy ${label.toLowerCase()}`} onClick={copy}><IconCopy size={12} /></button><button type="button" className="ib-small-icon" disabled={disabled} aria-label={`Reset ${label.toLowerCase()}`} title={`Reset ${label.toLowerCase()}`} onClick={reset}><IconRotate2 size={12} /></button><div className="ib-value-input"><input id={`${id}-number`} aria-label={`${label} value`} type="number" min={min * multiplier} max={max * multiplier} step={step * multiplier} value={Number((value * multiplier).toFixed(3))} disabled={disabled} onChange={event => { if (event.currentTarget.value !== '') change(Math.min(max, Math.max(min, Number(event.currentTarget.value) / multiplier))); }} /><span>{unit}</span></div></div></div>
    <input id={`${id}-range`} type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label} onChange={event => change(Number(event.currentTarget.value))} />
  </div>;
}

export function TweakPanel({ settings, onChange, onClose, storageKey = 'inbetween.presets.v1' }: TweakPanelProps) {
  const fieldId = useId();
  const [presets, setPresets] = useState<Preset[]>(() => readPresets(storageKey));
  const [name, setName] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const messageTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { clearTimeout(messageTimer.current); clearTimeout(copyTimer.current); }, []);
  const announce = (text: string) => { setMessage(text); clearTimeout(messageTimer.current); messageTimer.current = setTimeout(() => setMessage(''), 2500); };
  function update(key: SettingKey, value: JourneySettings[SettingKey]) { onChange(sanitizeSettings({ ...settings, [key]: value, ...(key === 'x1' || key === 'y1' || key === 'x2' || key === 'y2' ? { easing: 'custom' } : {}) })); }
  function reset(keys: SettingKey[]) { onChange({ ...settings, ...Object.fromEntries(keys.map(key => [key, defaultSettings[key]])) }); announce('Values reset'); }
  async function copy(value: unknown) {
    const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    try { await navigator.clipboard.writeText(text); announce('Copied'); setCopied(true); clearTimeout(copyTimer.current); copyTimer.current = setTimeout(() => setCopied(false), 1500); }
    catch { announce('Clipboard unavailable in this browser'); }
  }
  function copyGroup(keys: SettingKey[]) { void copy(Object.fromEntries(keys.map(key => [key, settings[key]]))); }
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
  const layoutKeys: SettingKey[] = ['previewHeight', 'scale'];
  const motionKeys: SettingKey[] = ['mode', 'duration', 'stiffness', 'damping', 'mass'];
  const easingKeys: SettingKey[] = ['easing', 'x1', 'y1', 'x2', 'y2'];
  function control(key: NumericKey, label: string, unit = '', disabled = false) {
    return <NumericControl name={key} label={label} unit={unit} value={settings[key]} disabled={disabled} change={value => update(key, value)} copy={() => { void copy(settings[key]); }} reset={() => reset([key])} />;
  }

  return <aside className="ib-tweaks" aria-label="Tweak panel">
    <header className="ib-tweak-header"><span>Tweak</span><button type="button" className="ib-panel-close" aria-label="Collapse tweak panel" onClick={onClose}><IconX size={17} /></button></header>
    <Section title="Layout" copy={() => copyGroup(layoutKeys)} reset={() => reset(layoutKeys)}>{control('previewHeight', 'Preview height', 'px')}{control('scale', 'Component scale', '%')}</Section>
    <Section title="Motion" copy={() => copyGroup(motionKeys)} reset={() => reset(motionKeys)}>
      <div className="ib-control"><div className="ib-control-heading"><span className="ib-field-label">Transition</span><div className="ib-control-tools"><button type="button" className="ib-small-icon" aria-label="Copy transition mode" onClick={() => { void copy(settings.mode); }}><IconCopy size={12} /></button><button type="button" className="ib-small-icon" aria-label="Reset transition mode" onClick={() => reset(['mode'])}><IconRotate2 size={12} /></button></div></div><div className="ib-segmented" role="group" aria-label="Motion mode"><button type="button" aria-pressed={settings.mode === 'easing'} onClick={() => update('mode', 'easing')}>Easing</button><button type="button" aria-pressed={settings.mode === 'spring'} onClick={() => update('mode', 'spring')}>Spring</button></div></div>
      {settings.mode === 'easing' ? control('duration', 'Duration', 'ms') : <>{control('stiffness', 'Stiffness')}{control('damping', 'Damping')}{control('mass', 'Mass')}</>}
    </Section>
    <Section title="Easing" copy={() => copyGroup(easingKeys)} reset={() => reset(easingKeys)} initiallyOpen={false}>
      <div className="ib-control"><div className="ib-control-heading"><label htmlFor={`${fieldId}-curve`}>Curve</label><div className="ib-control-tools"><button type="button" className="ib-small-icon" aria-label="Copy easing curve name" onClick={() => { void copy(settings.easing); }}><IconCopy size={12} /></button><button type="button" className="ib-small-icon" aria-label="Reset easing curve name" onClick={() => reset(easingKeys)}><IconRotate2 size={12} /></button></div></div><select id={`${fieldId}-curve`} aria-label="Easing curve" value={settings.easing} disabled={settings.mode === 'spring'} onChange={event => {
        const easing = event.target.value as JourneySettings['easing'];
        if (easing === 'custom') update('easing', easing);
        else { const [x1, y1, x2, y2] = easingCurves[easing]; onChange({ ...settings, easing, x1, y1, x2, y2 }); }
      }}><option value="ease-out">Ease out</option><option value="ease-in-out">Ease in out</option><option value="linear">Linear</option><option value="custom">Custom Bézier</option></select></div>
      {settings.mode === 'spring' && <p className="ib-control-note">Easing is inactive in spring mode.</p>}
      <div className="ib-bezier-values">{(['x1', 'y1', 'x2', 'y2'] as const).map(key => <label key={key}>{key}<input type="number" aria-label={`Bézier ${key}`} min={settingBounds[key][0]} max={settingBounds[key][1]} step="0.01" value={settings[key]} disabled={settings.mode === 'spring'} onChange={event => { if (event.currentTarget.value !== '') update(key, Number(event.currentTarget.value)); }} /><div className="ib-bezier-actions"><button type="button" className="ib-small-icon" aria-label={`Copy Bézier ${key}`} onClick={() => { void copy(settings[key]); }}><IconCopy size={11} /></button><button type="button" className="ib-small-icon" aria-label={`Reset Bézier ${key}`} onClick={() => reset([key])}><IconRotate2 size={11} /></button></div></label>)}</div>
      <button className="ib-curve-copy" type="button" onClick={() => { void copy(`cubic-bezier(${settings.x1}, ${settings.y1}, ${settings.x2}, ${settings.y2})`); }}><code>cubic-bezier({settings.x1}, {settings.y1}, {settings.x2}, {settings.y2})</code><IconCopy size={12} /></button>
    </Section>
    <Section title="Presets"><div className="ib-preset-fields">
      <form className="ib-save-preset" onSubmit={event => { event.preventDefault(); savePreset(); }}><input aria-label="Preset name" placeholder="Name this preset" maxLength={60} value={name} onChange={event => setName(event.target.value)} /><button type="submit" aria-label="Save preset" title="Save preset"><IconDeviceFloppy size={17} /></button></form>
      <label className="ib-sr-only" htmlFor={`${fieldId}-saved-preset`}>Saved presets</label><select id={`${fieldId}-saved-preset`} aria-label="Saved presets" value={selectedPreset} onChange={event => setSelectedPreset(event.target.value)}><option value="">{presets.length ? 'Choose a preset' : 'No saved presets'}</option>{presets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <div className="ib-preset-actions"><button type="button" disabled={!selectedPreset} onClick={() => { const preset = presets.find(p => p.id === selectedPreset); if (preset) { onChange({ ...preset.settings }); announce('Preset applied'); } }}>Apply preset</button><button type="button" className="ib-preset-delete" disabled={!selectedPreset} aria-label="Delete selected preset" title="Delete selected preset" onClick={() => { if (persist(presets.filter(p => p.id !== selectedPreset))) { setSelectedPreset(''); announce('Preset deleted'); } }}><IconTrash size={15} /></button></div>
    </div></Section>
    <footer className="ib-tweak-footer"><div className="ib-panel-status" role="status" aria-live="polite">{message}</div><div className="ib-global-actions"><button type="button" onClick={() => { void copy(settings); }}>{copied ? <IconCheck size={14} /> : <IconCopy size={14} />}Copy values</button><button type="button" onClick={() => { onChange({ ...defaultSettings }); announce('All values reset'); }}><IconRotate2 size={14} />Reset all</button></div></footer>
  </aside>;
}
