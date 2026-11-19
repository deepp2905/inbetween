import { motion, useTransform, type MotionValue } from 'framer-motion';
import { IconHeartFilled, IconPlayerPlayFilled, IconPlayerTrackNextFilled, IconPlayerTrackPrevFilled, IconUpload } from '@tabler/icons-react';
import type { RevisionRenderContext } from '@inbetween/react';
import { mix, useField, type NumericKey } from '../interpolate';
import type { PlayerDesign } from './history';
import artwork from '../assets/player-artwork.webp';
import avatar from '../assets/player-avatar.webp';
import styles from './player.css?inline';

function Controls({ background, playShadow, tone }: { background: MotionValue<string>; playShadow?: MotionValue<string>; tone: 'light' | 'dark' }) {
  return <div className={`pl-controls pl-${tone}`}>
    <motion.span style={{ background }}><IconPlayerTrackPrevFilled size={16} /></motion.span>
    <motion.span style={{ background, boxShadow: playShadow }}><IconPlayerPlayFilled size={18} /></motion.span>
    <motion.span style={{ background }}><IconPlayerTrackNextFilled size={16} /></motion.span>
  </div>;
}

export function Player({ context: { position, revisions } }: { context: RevisionRenderContext<PlayerDesign> }) {
  // Called unconditionally and in a fixed order, so the hook rules hold.
  const f = (key: NumericKey<PlayerDesign>) => useField(position, revisions, key);
  const radius = f('radius'), circles = f('circles'), times = f('times'), overlay = f('overlay'), scrim = f('scrim');
  const creator = f('creator'), actions = f('actions'), tint = f('tint'), bezel = f('bezel'), backdrop = f('backdrop'), stage = f('stage');

  const bezelPad = useTransform(bezel, v => v * 14);
  const outerRadius = useTransform(() => radius.get() + bezelPad.get());
  const bezelBg = useTransform(bezel, v => `rgba(46,40,37,${0.94 * v})`);
  const bezelShadow = useTransform(bezel, v => `0 ${20 * v}px ${50 * v}px rgba(30,16,10,${0.35 * v})`);
  const cardBg = useTransform(overlay, v => `rgba(255,255,255,${1 - v})`);
  const belowHeight = useTransform(overlay, v => (1 - v) * 152);
  const below = useTransform(overlay, v => 1 - v);
  // The stage fades in and pads out with `stage`; the width stays 440px, so the card never rescales.
  const stageBg = useTransform(() => mix('#ececec', '#4a3a33', backdrop.get(), stage.get(), 1));
  const stagePad = useTransform(stage, v => v * 48);
  const lightCircle = useTransform(() => mix('#5a5a5a', '#e8702c', tint.get(), 0.45 * circles.get(), 0.92));
  const darkCircle = useTransform(circles, v => mix('#f1f1f1', '#f1f1f1', v, 0, 1));
  const glow = useTransform(tint, v => `0 0 ${26 * v}px rgba(255,124,48,${0.75 * v})`);

  return <><style>{styles}</style><motion.div className="pl-stage" style={{ background: stageBg, padding: stagePad }}>
    <motion.img className="pl-backdrop" src={artwork} alt="" style={{ opacity: backdrop }} />
    <motion.div className="pl-bezel" style={{ padding: bezelPad, borderRadius: outerRadius, background: bezelBg, boxShadow: bezelShadow }}>
      <motion.article className="pl-card" aria-label="Now playing: Terence Howard" style={{ borderRadius: radius, background: cardBg }}>
        <div className="pl-art">
          <img className="pl-photo" src={artwork} alt="Portrait of Terence Howard in profile" />
          <motion.div className="pl-scrim" style={{ opacity: scrim }} />
          <motion.div className="pl-overlay" style={{ opacity: overlay }}>
            <div className="pl-top">
              <motion.div className="pl-creator" style={{ opacity: creator }}><img src={avatar} alt="" /><div><b>Terence Howard</b><span>@terenceh</span></div></motion.div>
              <motion.div className="pl-actions" style={{ opacity: actions }}><span><IconUpload size={17} /></span><span><IconHeartFilled size={17} /></span></motion.div>
            </div>
            <div className="pl-bottom">
              <motion.div className="pl-times" style={{ opacity: times }}><span>0:52</span><span>-1:21</span></motion.div>
              <div className="pl-progress"><span /></div>
              <Controls tone="light" background={lightCircle} playShadow={glow} />
            </div>
          </motion.div>
        </div>
        <motion.div className="pl-below" style={{ height: belowHeight, opacity: below }}>
          <div className="pl-below-inner">
            <div className="pl-name"><b>Terence Howard</b><span>@terenceh</span></div>
            <motion.div className="pl-times" style={{ opacity: times }}><span>0:52</span><span>-1:21</span></motion.div>
            <div className="pl-progress"><span /></div>
            <Controls tone="dark" background={darkCircle} />
          </div>
        </motion.div>
      </motion.article>
    </motion.div>
  </motion.div></>;
}
