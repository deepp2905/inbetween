import { useEffect, useSyncExternalStore } from 'react';
import { IconArrowLeft, IconRotate2, IconVolume, IconVolumeOff } from '@tabler/icons-react';
import { NumericControl } from '../../packages/react/src/TweakPanel';
import '../../packages/react/src/styles.css';
import { defaultCharacter, play, soundNames, sounds, soundSettings, type Character } from '../sound';
import './playground.css';

const CHARACTER: { key: keyof Character; label: string; hint: string; unit: string; bounds: readonly [number, number, number] }[] = [
  { key: 'softness', label: 'Softness', hint: 'Crisp click → cushioned press', unit: '×', bounds: [0.2, 5, 0.05] },
  { key: 'brightness', label: 'Brightness', hint: 'Muffled → airy', unit: '×', bounds: [0.3, 3, 0.05] },
  { key: 'bubble', label: 'Bubble', hint: 'Body only → all bubble', unit: '%', bounds: [0, 2.5, 0.05] },
  { key: 'texture', label: 'Texture', hint: 'Smooth → gritty contact', unit: '%', bounds: [0, 4, 0.05] },
  { key: 'length', label: 'Length', hint: 'Short and tight → long and relaxed', unit: '×', bounds: [0.4, 2.5, 0.05] },
];

const useSetting = <T,>(read: () => T) => useSyncExternalStore(soundSettings.subscribe, read, read);

/** Hidden page at /playground for auditioning the sound set. */
export function Playground() {
  const enabled = useSetting(soundSettings.isEnabled);
  const volume = useSetting(soundSettings.getVolume);
  const pitch = useSetting(soundSettings.getPitch);
  const character = useSetting(soundSettings.getCharacter);
  const edited = CHARACTER.some(({ key }) => character[key] !== defaultCharacter[key]);

  useEffect(() => {
    const previous = document.title;
    document.title = 'Sound playground · inbetween';
    const robots = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' });
    document.head.append(robots);
    return () => { document.title = previous; robots.remove(); };
  }, []);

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

    <div className="pg-controls">
      <NumericControl label="Volume" unit="%" bounds={[0, 2, 0.05]} value={volume} change={soundSettings.setVolume} />
      <NumericControl label="Pitch" unit="×" bounds={[0.25, 1.5, 0.01]} value={pitch} change={soundSettings.setPitch} />
    </div>

    <section className="pg-controls pg-character" aria-labelledby="pg-character-title">
      <header className="pg-card-header">
        <div><h2 id="pg-character-title">Character</h2><p>Shapes every sound at once</p></div>
        <button type="button" className="pg-reset" disabled={!edited} onClick={soundSettings.resetCharacter}><IconRotate2 size={14} stroke={1.75} aria-hidden="true" />Reset</button>
      </header>
      {CHARACTER.map(({ key, label, hint, unit, bounds }) => <div key={key} className="pg-character-control">
        <NumericControl label={label} unit={unit} bounds={bounds} value={character[key]} change={value => soundSettings.setCharacter({ [key]: value })} />
        <p>{hint}</p>
      </div>)}
    </section>

    <section className="pg-grid" aria-label="Sounds">
      {soundNames.map(name => <button key={name} type="button" className="pg-sound" onClick={() => play(name)}>
        <span className="pg-sound-name">{sounds[name].label}</span>
        <span className="pg-sound-use">{sounds[name].use}</span>
      </button>)}
    </section>
  </main>;
}
