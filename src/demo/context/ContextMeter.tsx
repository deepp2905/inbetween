import { motion, useTransform, type MotionValue } from 'framer-motion';
import type { RevisionRenderContext } from '@inbetween/react';
import { mix, useField, type NumericKey } from '../interpolate';
import type { ContextDesign } from './history';
import styles from './context.css?inline';

/** Token usage in thousands; together they make 175.6K of a 200K window. */
const SOURCES = [
  { name: 'Chat', tokens: 104, color: '#22b5cc' },
  { name: 'Files', tokens: 44.4, color: '#3b82f6' },
  { name: 'Tools', tokens: 12.8, color: '#a855f7' },
  { name: 'System', tokens: 6.8, color: '#ec4899' },
  { name: 'Memory', tokens: 7.6, color: '#22c55e' },
];
const LIMIT = 200;
const USED = SOURCES.reduce((sum, s) => sum + s.tokens, 0);

function Segment({ grow, color, segmented, dark, free }: { grow: number; color: string; segmented: MotionValue<number>; dark: MotionValue<number>; free?: boolean }) {
  const background = useTransform(() => free ? mix('#e8e8e8', '#3a3a3a', dark.get()) : mix('#3b82f6', color, segmented.get()));
  const radius = useTransform(segmented, v => v * 3);
  const gap = useTransform(segmented, v => free ? 0 : v * 3);
  return <motion.span style={{ flexGrow: grow, background, borderRadius: radius, marginRight: gap }} />;
}

export function ContextMeter({ context: { position, revisions } }: { context: RevisionRenderContext<ContextDesign> }) {
  // Called unconditionally and in a fixed order, so the hook rules hold.
  const f = (key: NumericKey<ContextDesign>) => useField(position, revisions, key);
  const radius = f('radius'), barHeight = f('barHeight'), barRadius = f('barRadius');
  const bigNumber = f('bigNumber'), segmented = f('segmented'), legend = f('legend'), chips = f('chips');
  const dark = f('dark'), glow = f('glow'), compact = f('compact');

  const stage = useTransform(dark, v => mix('#f1f1f1', '#161616', v));
  const card = useTransform(dark, v => mix('#ffffff', '#262626', v));
  const border = useTransform(dark, v => mix('#e5e5e5', '#262626', v));
  const ink = useTransform(dark, v => mix('#222222', '#ffffff', v));
  const raw = useTransform(bigNumber, v => 1 - v);
  const numberHeight = useTransform(bigNumber, v => 22 + 20 * v);
  const barShadow = useTransform(glow, v => `0 0 ${28 * v}px rgba(34,181,204,${0.55 * v})`);
  const legendHeight = useTransform(() => legend.get() * (20 + 46 * chips.get()));
  const legendGap = useTransform(legend, v => v * 12);
  const chipBg = useTransform(() => mix('#f0f0f0', '#363636', dark.get(), 0, chips.get()));
  const chipPad = useTransform(chips, v => v * 12);
  const chipGap = useTransform(chips, v => 14 - 8 * v);
  const chipHeight = useTransform(chips, v => 20 + 10 * v);
  const compactScale = useTransform(compact, v => 0.9 + 0.1 * v);

  return <><style>{styles}</style><motion.div className="cx-stage" style={{ background: stage }}>
    <motion.article className="cx-card" aria-label={`Context: ${USED.toFixed(1)}K of ${LIMIT}K tokens used`} style={{ background: card, borderColor: border, borderRadius: radius, color: ink }}>
      <header className="cx-head"><span>Context</span><motion.span className="cx-compact" style={{ opacity: compact, scale: compactScale }}>Compact</motion.span></header>
      <motion.div className="cx-number" style={{ height: numberHeight }}>
        <motion.p className="cx-raw" style={{ opacity: raw }}>{(USED * 1000).toLocaleString('en-US')} / {(LIMIT * 1000).toLocaleString('en-US')} tokens</motion.p>
        <motion.p className="cx-big" style={{ opacity: bigNumber }}>{USED.toFixed(1)}K <small>of {LIMIT}K</small></motion.p>
      </motion.div>
      <motion.div className="cx-bar" style={{ height: barHeight, borderRadius: barRadius, boxShadow: barShadow }}>
        {SOURCES.map(s => <Segment key={s.name} grow={s.tokens} color={s.color} segmented={segmented} dark={dark} />)}
        <Segment grow={LIMIT - USED} color="" segmented={segmented} dark={dark} free />
        <motion.i className="cx-gloss" style={{ opacity: glow }} />
      </motion.div>
      <motion.ul className="cx-legend" style={{ height: legendHeight, marginTop: legendGap, opacity: legend, columnGap: chipGap }}>
        {SOURCES.map(s => <motion.li key={s.name} style={{ height: chipHeight, background: chipBg, paddingLeft: chipPad, paddingRight: chipPad }}><i style={{ background: s.color }} />{s.name}</motion.li>)}
      </motion.ul>
    </motion.article>
  </motion.div></>;
}
