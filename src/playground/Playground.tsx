import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { IconArrowLeft, IconCheck, IconCopy, IconRotate2, IconVolume, IconVolumeOff } from '@tabler/icons-react';
import { NumericControl } from '../../packages/react/src/TweakPanel';
import '../../packages/react/src/styles.css';
import { defaultCharacter, defaultPitch, play, soundNames, sounds, soundSettings, type Character } from '../sound';
import './playground.css';

type Bounds = readonly [number, number, number];
const CHARACTER: { key: keyof Character; label: string; ends: readonly [string, string]; unit: string; bounds: Bounds }[] = [
  { key: 'softness', label: 'Softness', ends: ['Crisp', 'Cushioned'], unit: '×', bounds: [0.2, 5, 0.05] },
  { key: 'brightness', label: 'Brightness', ends: ['Muffled', 'Airy'], unit: '×', bounds: [0.3, 3, 0.05] },
  { key: 'bubble', label: 'Bubble', ends: ['Body', 'Bubbly'], unit: '%', bounds: [0, 2.5, 0.05] },
  { key: 'texture', label: 'Texture', ends: ['Smooth', 'Gritty'], unit: '%', bounds: [0, 4, 0.05] },
  { key: 'length', label: 'Length', ends: ['Tight', 'Relaxed'], unit: '×', bounds: [0.4, 2.5, 0.05] },
];
const PITCH_BOUNDS: Bounds = [0.25, 1.5, 0.01];

const useSetting = <T,>(read: () => T) => useSyncExternalStore(soundSettings.subscribe, read, read);

/** A slider with a one-word description pinned under each end. */
function EndsControl({ label, unit, bounds, value, change, ends }: { label: string; unit: string; bounds: Bounds; value: number; change: (value: number) => void; ends: readonly [string, string] }) {
  return <div className="pg-character-control">
    <NumericControl label={label} unit={unit} bounds={bounds} value={value} change={change} />
    <p className="pg-ends" aria-hidden="true"><span>{ends[0]}</span><span>{ends[1]}</span></p>
  </div>;
}

/** Hidden page at /playground for auditioning the sound set. */
export function Playground() {
  const enabled = useSetting(soundSettings.isEnabled);
  const pitch = useSetting(soundSettings.getPitch);
  const character = useSetting(soundSettings.getCharacter);
  const edited = pitch !== defaultPitch || CHARACTER.some(({ key }) => character[key] !== defaultCharacter[key]);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const copyTimer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  useEffect(() => {
    const previous = document.title;
    document.title = 'Sound playground · inbetween';
    const robots = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' });
    document.head.append(robots);
    return () => { document.title = previous; robots.remove(); };
  }, []);

  function reset() { soundSettings.resetCharacter(); soundSettings.setPitch(defaultPitch); }
  async function copyValues() {
    let next: 'copied' | 'failed' = 'copied';
    try { await navigator.clipboard.writeText(JSON.stringify({ ...character, pitch }, null, 2)); play('copy'); } catch { next = 'failed'; }
    setCopyState(next);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopyState('idle'), 1800);
  }

  return <main className="pg">
    <header className="pg-header">
      <a className="pg-back" href="/"><IconArrowLeft size={16} stroke={1.75} aria-hidden="true" />Back to home</a>
      <button type="button" className="pg-mute" aria-pressed={!enabled} onClick={() => soundSettings.setEnabled(!enabled)}>
        {enabled ? <IconVolume size={16} stroke={1.75} aria-hidden="true" /> : <IconVolumeOff size={16} stroke={1.75} aria-hidden="true" />}
        {enabled ? 'Sound on' : 'Sound off'}
      </button>
    </header>

    <div className="pg-intro">
      <h1>Sound playground</h1>
      <p>Soft, tactile presses with a bubbly lift. Tap to listen.</p>
    </div>

    <section className="pg-controls pg-character" aria-labelledby="pg-character-title">
      <header className="pg-card-header">
        <div><h2 id="pg-character-title">Character</h2><p>Shapes every sound at once</p></div>
        <div className="pg-card-actions">
          <button type="button" className="pg-reset" onClick={copyValues}>
            {copyState === 'copied' ? <IconCheck size={14} stroke={1.75} aria-hidden="true" /> : <IconCopy size={14} stroke={1.75} aria-hidden="true" />}
            <span aria-live="polite">{copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy values'}</span>
          </button>
          <button type="button" className="pg-reset" disabled={!edited} onClick={reset}><IconRotate2 size={14} stroke={1.75} aria-hidden="true" />Reset</button>
        </div>
      </header>
      {CHARACTER.map(({ key, label, ends, unit, bounds }) => <EndsControl key={key} label={label} unit={unit} bounds={bounds} ends={ends} value={character[key]} change={value => soundSettings.setCharacter({ [key]: value })} />)}
      <EndsControl label="Pitch" unit="×" bounds={PITCH_BOUNDS} ends={['Low', 'High']} value={pitch} change={soundSettings.setPitch} />
    </section>

    <section className="pg-grid" aria-label="Sounds">
      {soundNames.map(name => <button key={name} type="button" className="pg-sound" onClick={() => play(name)}>
        <span className="pg-sound-name">{sounds[name].label}</span>
        <span className="pg-sound-use">{sounds[name].use}</span>
      </button>)}
    </section>
  </main>;
}
