import { useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { IconVolume, IconVolumeOff } from '@tabler/icons-react';
import { play, soundSettings } from '../sound';

/** Round icon button that mutes or unmutes the site's sound set; the choice persists via the sound engine.
 *  Hidden entirely when site audio is switched off in Audio Settings. */
export function SoundToggle() {
  const enabled = useSyncExternalStore(soundSettings.subscribe, soundSettings.isEnabled, () => true);
  const available = useSyncExternalStore(soundSettings.subscribe, soundSettings.isAvailable, () => true);

  function toggle() {
    // Turning off plays its cue before muting; turning on plays after unmuting, so both are heard.
    if (enabled) { play('toggleOff'); soundSettings.setEnabled(false); }
    else { soundSettings.setEnabled(true); play('toggleOn'); }
  }

  if (!available) return null;
  return <button type="button" className="sound-toggle" onClick={toggle} aria-pressed={enabled} aria-label="Sound" title={enabled ? 'Mute sounds' : 'Turn sounds on'}>
    <AnimatePresence initial={false}>
      <motion.span key={String(enabled)} className="sound-toggle-icon" aria-hidden="true" initial={{ opacity: 0, filter: 'blur(4px)', scale: 0.8 }} animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }} exit={{ opacity: 0, filter: 'blur(4px)', scale: 0.8 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}>
        {enabled ? <IconVolume size={18} /> : <IconVolumeOff size={18} />}
      </motion.span>
    </AnimatePresence>
  </button>;
}
