import { useEffect, useSyncExternalStore } from 'react';
import { IconArrowLeft, IconVolume, IconVolumeOff } from '@tabler/icons-react';
import { NumericControl } from '../../packages/react/src/TweakPanel';
import '../../packages/react/src/styles.css';
import { play, soundNames, sounds, soundSettings } from '../sound';
import './playground.css';

/** Playground starts every sound an octave down; the slider can still move it. */
const DEFAULT_PITCH = 0.5;

const useSetting = <T,>(read: () => T) => useSyncExternalStore(soundSettings.subscribe, read, read);

/** Hidden page at /playground for auditioning the sound set. */
export function Playground() {
  const enabled = useSetting(soundSettings.isEnabled);
  const volume = useSetting(soundSettings.getVolume);
  const pitch = useSetting(soundSettings.getPitch);

  useEffect(() => {
    soundSettings.setPitch(DEFAULT_PITCH);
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

    <section className="pg-grid" aria-label="Sounds">
      {soundNames.map(name => <button key={name} type="button" className="pg-sound" onClick={() => play(name)}>
        <span className="pg-sound-name">{sounds[name].label}</span>
        <span className="pg-sound-use">{sounds[name].use}</span>
      </button>)}
    </section>
  </main>;
}
