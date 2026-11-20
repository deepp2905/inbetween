import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { IconArrowLeft, IconCheck, IconCopy, IconRotate2, IconWorldUpload } from '@tabler/icons-react';
import { NumericControl, PresetMenu } from '../../packages/react/src/TweakPanel';
import '../../packages/react/src/styles.css';
import { defaultCharacter, defaultPitch, play, sameValues, soundNames, sounds, soundSettings, valueBounds, type Character, type SoundValues } from '../sound';
import { soundPresets } from '../sound/presets';
import './playground.css';

type Bounds = readonly [number, number, number];
const CHARACTER: { key: keyof Character; label: string; ends: readonly [string, string]; unit: string; bounds: Bounds }[] = [
  { key: 'softness', label: 'Softness', ends: ['Crisp', 'Cushioned'], unit: '×', bounds: valueBounds.softness },
  { key: 'brightness', label: 'Brightness', ends: ['Muffled', 'Airy'], unit: '×', bounds: valueBounds.brightness },
  { key: 'bubble', label: 'Bubble', ends: ['Body', 'Bubbly'], unit: '%', bounds: valueBounds.bubble },
  { key: 'texture', label: 'Texture', ends: ['Smooth', 'Gritty'], unit: '%', bounds: valueBounds.texture },
  { key: 'length', label: 'Length', ends: ['Tight', 'Relaxed'], unit: '×', bounds: valueBounds.length },
];
const PITCH_BOUNDS: Bounds = valueBounds.pitch;

const useSetting = <T,>(read: () => T) => useSyncExternalStore(soundSettings.subscribe, read, read);

/** A slider with a one-word description pinned under each end. */
function EndsControl({ label, unit, bounds, value, change, ends }: { label: string; unit: string; bounds: Bounds; value: number; change: (value: number) => void; ends: readonly [string, string] }) {
  return <div className="pg-character-control">
    <NumericControl label={label} unit={unit} bounds={bounds} value={value} change={change} />
    <p className="pg-ends" aria-hidden="true"><span>{ends[0]}</span><span>{ends[1]}</span></p>
  </div>;
}

function loadValues(values: SoundValues) {
  const { pitch, ...character } = values;
  soundSettings.setCharacter(character);
  soundSettings.setPitch(pitch);
}

/** Save the current character as a named preset, load one back, and apply what you hear to the whole site. */
function PresetsCard({ values }: { values: SoundValues }) {
  const presets = useSyncExternalStore(soundPresets.subscribe, soundPresets.list, soundPresets.list);
  const site = useSetting(soundSettings.getSite);
  const [selectedId, setSelectedId] = useState(() => soundPresets.list().find(p => sameValues(p.settings, soundSettings.getSite()))?.id ?? '');
  const [name, setName] = useState('');
  const [nameInvalid, setNameInvalid] = useState(false);
  const [message, setMessage] = useState('');
  const nameInput = useRef<HTMLInputElement>(null);
  const messageTimer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(messageTimer.current), []);
  const announce = (text: string) => { setMessage(text); window.clearTimeout(messageTimer.current); messageTimer.current = window.setTimeout(() => setMessage(''), 2500); };

  const applied = sameValues(values, site);
  const livePreset = presets.find(p => sameValues(p.settings, site));

  function save() {
    const result = soundPresets.save(name, values);
    if (!result.ok) { announce(result.reason); setNameInvalid(true); nameInput.current?.focus(); return; }
    play('save');
    setSelectedId(result.preset.id);
    setName('');
    announce(result.updated ? `Updated ${result.preset.name}` : `Saved ${result.preset.name}`);
  }
  function applyToSite() {
    if (applied) return;
    if (!soundSettings.applyToSite(values)) { announce('Browser storage unavailable. Not applied.'); return; }
    play('save');
    const match = presets.find(p => sameValues(p.settings, values));
    announce(`${match ? match.name : 'Custom sound'} is now live on the site`);
  }

  return <section className="pg-controls pg-presets" aria-labelledby="pg-presets-title">
    <header className="pg-card-header">
      <div><h2 id="pg-presets-title">Presets</h2><p>Save a sound, load it back, apply it to the site</p></div>
    </header>
    <form className="ib-save-preset" onSubmit={event => { event.preventDefault(); save(); }}>
      <input ref={nameInput} aria-label="Preset name" aria-invalid={nameInvalid || undefined} data-invalid={nameInvalid || undefined} placeholder="Name this preset" maxLength={60} value={name}
        onChange={event => { setName(event.target.value); setNameInvalid(false); }} onBlur={() => setNameInvalid(false)} />
      <button type="submit">Save</button>
    </form>
    <PresetMenu presets={presets} selectedId={selectedId} settings={values} same={sameValues}
      onApply={preset => { loadValues(preset.settings); setSelectedId(preset.id); }}
      onDelete={id => { const gone = presets.find(p => p.id === id); if (soundPresets.remove(id)) { play('delete'); if (id === selectedId) setSelectedId(''); announce(`Deleted ${gone?.name ?? 'preset'}`); } }} />
    <footer className="pg-presets-footer">
      <p className="pg-live"><span className="pg-live-dot" data-pending={!applied} aria-hidden="true" />{applied ? 'Live on site:' : 'On site now:'}<span className="pg-live-name">{livePreset ? livePreset.name : 'Custom'}</span></p>
      <button type="button" className="pg-reset pg-apply" disabled={applied} onClick={applyToSite}>
        {applied ? <IconCheck size={14} stroke={1.75} aria-hidden="true" /> : <IconWorldUpload size={14} stroke={1.75} aria-hidden="true" />}
        {applied ? 'Applied' : 'Apply to site'}
      </button>
    </footer>
    <p className="pg-presets-message" role="status" aria-live="polite">{message}</p>
  </section>;
}

/** Audio Settings (hidden page at /playground): switch site audio on or off, and audition and tune the sound set. */
export function Playground() {
  const pitch = useSetting(soundSettings.getPitch);
  const character = useSetting(soundSettings.getCharacter);
  const values = useMemo<SoundValues>(() => ({ ...character, pitch }), [character, pitch]);
  const available = useSetting(soundSettings.isAvailable);
  const edited = pitch !== defaultPitch || CHARACTER.some(({ key }) => character[key] !== defaultCharacter[key]);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copyTimer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  useEffect(() => {
    const previous = document.title;
    document.title = 'Audio settings · inbetween';
    const robots = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' });
    document.head.append(robots);
    // The playground is for auditioning, so it stays audible even when the site's sound is off.
    soundSettings.setIgnoreMute(true);
    return () => { document.title = previous; robots.remove(); soundSettings.setIgnoreMute(false); };
  }, []);

  function reset() { soundSettings.resetCharacter(); soundSettings.setPitch(defaultPitch); }
  // Only a click in the default state copies and plays the sound; repeat clicks are ignored until the button is back to idle.
  const copyBusy = useRef(false);
  async function copyValues() {
    if (copyBusy.current) return;
    copyBusy.current = true;
    let next: 'copied' | 'failed' = 'copied';
    try { await navigator.clipboard.writeText(JSON.stringify({ ...character, pitch }, null, 2)); play('copy'); } catch { next = 'failed'; }
    setCopyState(next);
    copyTimer.current = window.setTimeout(() => { copyBusy.current = false; setCopyState('idle'); }, 1800);
  }

  return <main className="pg" data-preset-bounds>
    <header className="pg-header">
      <a className="pg-back" href="/"><IconArrowLeft size={16} stroke={1.75} aria-hidden="true" />Back to home</a>
    </header>

    <div className="pg-intro">
      <h1>Audio Settings</h1>
      <p>Soft, tactile presses with a bubbly lift. Tap to listen.</p>
    </div>

    <section className="pg-controls pg-audio" aria-labelledby="pg-audio-title">
      <div><h2 id="pg-audio-title">Audio on the website</h2><p>Off hides the sound button on the homepage and turns its sounds off. Previews here still play.</p></div>
      <button type="button" role="switch" className="pg-switch" aria-checked={available} aria-labelledby="pg-audio-title" onClick={() => soundSettings.setAvailable(!available)}><span aria-hidden="true" /></button>
    </section>

    <section className="pg-controls pg-character" aria-labelledby="pg-character-title">
      <header className="pg-card-header">
        <div><h2 id="pg-character-title">Character</h2><p>Shapes every sound at once</p></div>
        <div className="pg-card-actions">
          <button type="button" className="pg-reset" disabled={!edited} onClick={reset}><IconRotate2 size={14} stroke={1.75} aria-hidden="true" />Reset</button>
          <button type="button" className="pg-reset" onClick={copyValues}>
            {copyState === 'copied' ? <IconCheck size={14} stroke={1.75} aria-hidden="true" /> : <IconCopy size={14} stroke={1.75} aria-hidden="true" />}
            <span aria-live="polite">{copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy values'}</span>
          </button>
        </div>
      </header>
      {CHARACTER.map(({ key, label, ends, unit, bounds }) => <EndsControl key={key} label={label} unit={unit} bounds={bounds} ends={ends} value={character[key]} change={value => soundSettings.setCharacter({ [key]: value })} />)}
      <EndsControl label="Pitch" unit="×" bounds={PITCH_BOUNDS} ends={['Low', 'High']} value={pitch} change={soundSettings.setPitch} />
    </section>

    <PresetsCard values={values} />

    <section className="pg-grid" aria-label="Sounds">
      {soundNames.map(name => <button key={name} type="button" className="pg-sound" onClick={() => play(name)}>
        <span className="pg-sound-name">{sounds[name].label}</span>
        <span className="pg-sound-use">{sounds[name].use}</span>
      </button>)}
    </section>
  </main>;
}
