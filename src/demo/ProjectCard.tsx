import { useMemo } from 'react';
import { motion, useTransform, type MotionValue } from 'framer-motion';
import { IconArrowUpRight, IconDots, IconLayoutGrid } from '@tabler/icons-react';
import { shadows, sizes, spacing, type Revision, type RevisionRenderContext } from '@inbetween/react';
import type { CardDesign } from './history';
import styles from './project-card.css?inline';
import tokenStyles from '../../packages/react/src/tokens.css?inline';

type NumericField = { [K in keyof CardDesign]: CardDesign[K] extends string ? never : K }[keyof CardDesign];
function useField(position: MotionValue<number>, revisions: readonly Revision<CardDesign>[], key: NumericField) {
  const range = useMemo(() => revisions.map((_, i) => i), [revisions]);
  const values = useMemo(() => revisions.map(r => Number(r.data[key])), [revisions, key]);
  return useTransform(position, range, values);
}
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** One persistent component: every compatible property is driven by the viewer's continuous position. */
export function ProjectCard({ context: { position, revisions } }: { context: RevisionRenderContext<CardDesign> }) {
  const radius = useField(position, revisions, 'radius');
  const padding = useField(position, revisions, 'padding');
  const titleSize = useField(position, revisions, 'titleSize');
  const footerGap = useField(position, revisions, 'footerGap');
  const icon = useField(position, revisions, 'icon');
  const tags = useField(position, revisions, 'tags');
  const progress = useField(position, revisions, 'progress');
  const cover = useField(position, revisions, 'cover');
  const loud = useField(position, revisions, 'loud');
  const shadow = useField(position, revisions, 'shadow');
  const filled = useField(position, revisions, 'filledAction');
  const label = useField(position, revisions, 'label');
  const usefulMeta = useField(position, revisions, 'usefulMeta');
  const compactStatus = useField(position, revisions, 'compactStatus');
  const background = useTransform(loud, [0, 1], ['#ffffff', '#e2e2e2']);
  const boxShadow = useTransform(shadow, [0, 1, 2], [shadows.rest, shadows.raised, shadows.floating].map(s => `0 ${s.y}px ${s.blur}px rgba(0,0,0,${s.opacity})`));
  const iconWidth = useTransform(icon, v => v * sizes.mark);
  const iconGap = useTransform(icon, v => v * spacing[2]);
  const labelWidth = useTransform(label, v => v * spacing[19]);
  const coverHeight = useTransform(cover, v => v * sizes.cover);
  const coverMargin = useTransform(cover, v => v * spacing[5]);
  const tagHeight = useTransform(tags, v => v * sizes.tagRow);
  const tagMargin = useTransform(tags, v => v * spacing[4]);
  const progressHeight = useTransform(progress, v => v * sizes.progressRow);
  const progressMargin = useTransform(progress, v => v * spacing[5]);
  const actionBackground = useTransform(filled, [0, 1], ['#ffffff00', '#363636']);
  const actionColor = useTransform(filled, [0, 1], ['#525252', '#ffffff']);
  const actionPaddingX = useTransform(filled, v => v * spacing[2]);
  const actionPaddingY = useTransform(filled, v => v * spacing[2]);
  const statusBackground = useTransform(compactStatus, [0, 1], ['#f5f5f500', '#f5f5f5']);
  const statusBorder = useTransform(compactStatus, [0, 1], ['#ececec00', '#ececec']);
  const statusPaddingX = useTransform(compactStatus, v => v * spacing[2]);
  const statusPaddingY = useTransform(compactStatus, v => v * spacing[1]);
  const dotsOpacity = useTransform(label, v => 1 - v);
  const dotsWidth = useTransform(label, v => (1 - v) * spacing[4]);
  const oldMetaOpacity = useTransform(usefulMeta, v => 1 - v);
  const firstDescription = useTransform(position, p => 1 - clamp01(p - 10));
  const secondDescription = useTransform(position, p => clamp01(p - 10) * (1 - clamp01(p - 21)));
  const finalDescription = useTransform(position, p => clamp01(p - 21));

  return <><style>{tokenStyles + styles}</style><motion.article className="demo-project" aria-label="Fieldnotes project card" style={{ padding, borderRadius: radius, background, boxShadow }}>
    <motion.div className="demo-cover" style={{ height: coverHeight, marginBottom: coverMargin, opacity: cover }} aria-hidden="true"><span /><span /><span /></motion.div>
    <div className="demo-top"><div className="demo-identity"><motion.div className="demo-mark-wrap" style={{ width: iconWidth, marginRight: iconGap, opacity: icon }}><span className="demo-project-mark"><IconLayoutGrid size={20} strokeWidth={1.4} /></span></motion.div><motion.span className="demo-label" style={{ width: labelWidth, opacity: label }}>Personal project</motion.span></div><motion.span className="demo-status" style={{ background: statusBackground, borderColor: statusBorder, paddingLeft: statusPaddingX, paddingRight: statusPaddingX, paddingTop: statusPaddingY, paddingBottom: statusPaddingY }}><i />In progress</motion.span><motion.span className="demo-dots" style={{ width: dotsWidth, opacity: dotsOpacity }}><IconDots size={16} /></motion.span></div>
    <motion.h2 style={{ fontSize: titleSize }}>Fieldnotes</motion.h2>
    <div className="demo-description" aria-label="A quiet home for ideas in the making."><motion.p style={{ opacity: firstDescription }}>A place to collect your ideas.</motion.p><motion.p style={{ opacity: secondDescription }}>A home for ideas in the making.</motion.p><motion.p style={{ opacity: finalDescription }}>A quiet home for ideas in the making.</motion.p></div>
    <motion.div className="demo-tags" style={{ height: tagHeight, marginTop: tagMargin, opacity: tags }}><span>Research</span><span>Design</span><span>Prototype</span></motion.div>
    <motion.div className="demo-progress-wrap" style={{ height: progressHeight, marginTop: progressMargin, opacity: progress }}><div className="demo-progress-label"><span>Project progress</span><span>65%</span></div><div className="demo-progress"><span /></div></motion.div>
    <motion.div className="demo-footer" style={{ marginTop: footerGap }}><div className="demo-meta"><motion.span style={{ opacity: oldMetaOpacity }}>3 members · 8 tasks</motion.span><motion.span style={{ opacity: usefulMeta }}>Edited 2 hours ago</motion.span></div><motion.span className="demo-action" style={{ background: actionBackground, color: actionColor, paddingLeft: actionPaddingX, paddingRight: actionPaddingX, paddingTop: actionPaddingY, paddingBottom: actionPaddingY }}>Open project<IconArrowUpRight size={14} /></motion.span></motion.div>
  </motion.article></>;
}
