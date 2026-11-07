import { motion, useTransform, type MotionValue } from 'framer-motion';
import { IconArrowUpRight, IconDots, IconLayoutGrid } from '@tabler/icons-react';
import { shadows, sizes, spacing, type RevisionRenderContext } from '@inbetween/react';
import { clamp01, mix, useField as useSharedField, usePreviewValue, type NumericKey } from './interpolate';
import type { CardDesign } from './history';
import styles from './project-card.css?inline';
import tokenStyles from '../../packages/react/src/tokens.css?inline';

const tap = { scale: 0.97 };
const GREEN = '#1f7a52';

/** Neutral → green accent → saturated "rainbow" experiment, per avatar and file. */
const people = [
  { initials: 'MK', calm: '#d9ece1', calmInk: '#1f6b48', loud: '#ff5c8a' },
  { initials: 'JL', calm: '#e6efe9', calmInk: '#3d6150', loud: '#ffb020' },
  { initials: 'AS', calm: '#eef3ef', calmInk: '#56705f', loud: '#3d7bff' },
];
const files = [
  { name: 'Moodboard', loud: '#ffe1ea' },
  { name: 'Notes', loud: '#fff1cc' },
  { name: 'Flows', loud: '#dbe6ff' },
];

function FileArt({ index }: { index: number }) {
  if (index === 0) return <svg viewBox="0 0 80 44" aria-hidden="true"><rect x="6" y="6" width="30" height="32" rx="4" fill="currentColor" opacity=".55" /><rect x="40" y="6" width="34" height="14" rx="4" fill="currentColor" opacity=".35" /><rect x="40" y="24" width="15" height="14" rx="4" fill="currentColor" opacity=".25" /><rect x="59" y="24" width="15" height="14" rx="4" fill="currentColor" opacity=".45" /></svg>;
  if (index === 1) return <svg viewBox="0 0 80 44" aria-hidden="true"><rect x="8" y="8" width="40" height="4" rx="2" fill="currentColor" opacity=".55" />{[17, 24, 31].map((y, i) => <rect key={y} x="8" y={y} width={[62, 54, 36][i]} height="3" rx="1.5" fill="currentColor" opacity=".3" />)}</svg>;
  return <svg viewBox="0 0 80 44" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="6" y="14" width="18" height="14" rx="3" opacity=".55" /><rect x="56" y="6" width="18" height="12" rx="3" opacity=".4" /><rect x="56" y="26" width="18" height="12" rx="3" opacity=".4" /><path d="M24 21h14m0 0v-9h18M38 21v11h18" opacity=".45" /></svg>;
}

function Avatar({ person, index, accent, rainbow }: { person: typeof people[number]; index: number; accent: MotionValue<number>; rainbow: MotionValue<number> }) {
  const background = useTransform(() => rainbow.get() > 0 ? mix(person.calm, person.loud, rainbow.get()) : mix('#ededed', person.calm, accent.get()));
  const color = useTransform(() => rainbow.get() > 0 ? mix(person.calmInk, '#ffffff', rainbow.get()) : mix('#6b6b6b', person.calmInk, accent.get()));
  return <motion.span style={{ background, color, zIndex: 3 - index }}>{person.initials}</motion.span>;
}

function FileThumb({ file, index, accent, rainbow }: { file: typeof files[number]; index: number; accent: MotionValue<number>; rainbow: MotionValue<number> }) {
  const background = useTransform(() => rainbow.get() > 0 ? mix('#f3f7f4', file.loud, rainbow.get()) : mix('#f4f4f4', '#f3f7f4', accent.get()));
  const color = useTransform(() => rainbow.get() > 0 ? mix(GREEN, ['#e0245e', '#d18a00', '#2f5fe0'][index], rainbow.get()) : mix('#8a8a8a', GREEN, accent.get()));
  return <div className="demo-file"><motion.div className="demo-file-art" style={{ background, color }}><FileArt index={index} /></motion.div><span>{file.name}</span></div>;
}

/** Persistent renderer: clicks blend endpoints; dragging explores adjacent saved designs. */
export function ProjectCard({ context: { position, revisions, previewWeights } }: { context: RevisionRenderContext<CardDesign> }) {
  // Called unconditionally and in a fixed order, so the hook rules hold.
  const f = (key: NumericKey<CardDesign>) => useSharedField(position, revisions, key, previewWeights);
  const radius = f('radius'), padding = f('padding'), titleSize = f('titleSize'), footerGap = f('footerGap');
  const icon = f('icon'), tags = f('tags'), progress = f('progress'), cover = f('cover'), loud = f('loud');
  const shadow = f('shadow'), filled = f('filledAction'), label = f('label'), usefulMeta = f('usefulMeta'), compactStatus = f('compactStatus');
  const readable = f('readable'), accent = f('accent'), crew = f('people'), recent = f('files'), rainbow = f('rainbow'), stage = f('stage');

  const stageBackground = useTransform(stage, v => mix('#ffffff', '#1d5a42', v, 0, 1));
  const stageGlow = stage;
  const background = useTransform(loud, [0, 1], ['#ffffff', '#e2e2e2']);
  const borderColor = useTransform(stage, v => mix('#e3e3e3', '#ffffff', v, 1, 0.4));
  const boxShadow = useTransform(() => {
    const s = shadow.get(), g = stage.get();
    const rest = [shadows.rest, shadows.raised, shadows.floating];
    const lower = rest[Math.floor(s)], upper = rest[Math.ceil(s)] ?? lower, t = s - Math.floor(s);
    const y = lower.y + (upper.y - lower.y) * t, blur = lower.blur + (upper.blur - lower.blur) * t, opacity = lower.opacity + (upper.opacity - lower.opacity) * t;
    return `0 ${y}px ${blur}px rgba(0,0,0,${opacity}), 0 ${20 * g}px ${44 * g}px rgba(4,32,22,${0.4 * g})`;
  });

  // Identity and accent
  const iconWidth = useTransform(icon, v => v * sizes.mark);
  const iconGap = useTransform(icon, v => v * spacing[2]);
  const markBackground = useTransform(accent, v => mix('#f2f2f2', '#e2f2e8', v));
  const markBorder = useTransform(accent, v => mix('#e8e8e8', '#c9e5d4', v));
  const markColor = useTransform(accent, v => mix('#5d5d5d', GREEN, v));
  const labelWidth = useTransform(label, v => v * spacing[19]);

  // Early experiments
  const coverHeight = useTransform(cover, v => v * sizes.cover);
  const coverMargin = useTransform(cover, v => v * spacing[5]);
  const tagHeight = useTransform(tags, v => v * sizes.tagRow);
  const tagMargin = useTransform(tags, v => v * spacing[4]);
  const progressHeight = useTransform(progress, v => v * sizes.progressRow);
  const progressMargin = useTransform(progress, v => v * spacing[5]);

  // Action and status
  const actionBackground = useTransform(filled, [0, 1], ['#ffffff00', '#363636']);
  const actionColor = useTransform(() => filled.get() > 0 ? mix('#525252', '#ffffff', filled.get()) : mix('#525252', GREEN, accent.get()));
  // Text actions keep the same inset as filled buttons so feedback never hugs the label.
  const actionPaddingX = spacing[2];
  const actionPaddingY = spacing[2];
  const actionMarginRight = useTransform(filled, v => -(1 - v) * spacing[2]);
  const statusBackground = useTransform(() => mix('#f5f5f5', '#e8f5ee', accent.get(), compactStatus.get(), compactStatus.get()));
  const statusBorder = useTransform(() => mix('#ececec', '#cde8d8', accent.get(), compactStatus.get(), compactStatus.get()));
  const statusColor = useTransform(accent, v => mix('#666666', '#1f6b48', v));
  const statusDot = useTransform(accent, v => mix('#737373', '#2f9e6b', v));
  const statusPaddingX = useTransform(() => compactStatus.get() * spacing[2] + readable.get() * 2);
  const statusPaddingY = useTransform(compactStatus, v => v * spacing[1]);
  const dotsOpacity = useTransform(label, v => 1 - v);
  const dotsWidth = useTransform(label, v => (1 - v) * spacing[11]);

  // Type scale: supporting text grows from 9–12px to 12–14px.
  const statusSize = useTransform(readable, v => 10 + 2 * v);
  const metaSize = useTransform(readable, v => 9 + 3 * v);
  const actionSize = useTransform(readable, v => 10 + 3 * v);
  const descriptionSize = useTransform(readable, v => 12 + 2 * v);
  const descriptionHeight = useTransform(readable, v => 42 - 16 * v);

  // Real content
  const crewWidth = useTransform(crew, v => v * 62);
  const filesHeight = useTransform(recent, v => v * 76);
  const filesMargin = useTransform(recent, v => v * spacing[5]);

  const oldMetaOpacity = useTransform(usefulMeta, v => 1 - v);
  const firstDescription = usePreviewValue(position, previewWeights, p => 1 - clamp01(p - 10));
  const secondDescription = usePreviewValue(position, previewWeights, p => clamp01(p - 10) * (1 - clamp01(p - 21)));
  const finalDescription = usePreviewValue(position, previewWeights, p => clamp01(p - 21));

  return <><style>{tokenStyles + styles}</style><motion.div className="demo-stage" style={{ background: stageBackground }}>
    <motion.div className="demo-stage-glow" style={{ opacity: stageGlow }} aria-hidden="true" />
    <motion.article className="demo-project" aria-label="Fieldnotes project card" style={{ padding, borderRadius: radius, background, boxShadow, borderColor }}>
      <motion.div className="demo-cover" style={{ height: coverHeight, marginBottom: coverMargin, opacity: cover }} aria-hidden="true"><span /><span /><span /></motion.div>
      <div className="demo-top">
        <div className="demo-identity">
          <motion.div className="demo-mark-wrap" style={{ width: iconWidth, marginRight: iconGap, opacity: icon }}><motion.span className="demo-project-mark" style={{ background: markBackground, borderColor: markBorder, color: markColor }}><IconLayoutGrid size={20} strokeWidth={1.4} /></motion.span></motion.div>
          <motion.span className="demo-label" style={{ width: labelWidth, opacity: label }}>Personal project</motion.span>
        </div>
        <motion.span className="demo-status" style={{ background: statusBackground, borderColor: statusBorder, color: statusColor, fontSize: statusSize, paddingLeft: statusPaddingX, paddingRight: statusPaddingX, paddingTop: statusPaddingY, paddingBottom: statusPaddingY }}><motion.i style={{ background: statusDot }} />In progress</motion.span>
        <motion.button type="button" className="demo-dots" aria-label="More options" whileTap={tap} style={{ width: dotsWidth, opacity: dotsOpacity }}><IconDots size={16} /></motion.button>
      </div>
      <motion.h2 style={{ fontSize: titleSize }}>Fieldnotes</motion.h2>
      <motion.div className="demo-description" aria-label="A quiet home for ideas in the making." style={{ fontSize: descriptionSize, height: descriptionHeight }}><motion.p style={{ opacity: firstDescription }}>A place to collect your ideas.</motion.p><motion.p style={{ opacity: secondDescription }}>A home for ideas in the making.</motion.p><motion.p style={{ opacity: finalDescription }}>A quiet home for ideas in the making.</motion.p></motion.div>
      <motion.div className="demo-tags" style={{ height: tagHeight, marginTop: tagMargin, opacity: tags }}>{['Research', 'Design', 'Prototype'].map(tag => <motion.button key={tag} type="button" whileTap={tap}>{tag}</motion.button>)}</motion.div>
      <motion.div className="demo-progress-wrap" style={{ height: progressHeight, marginTop: progressMargin, opacity: progress }}><div className="demo-progress-label"><span>Project progress</span><span>65%</span></div><div className="demo-progress"><span /></div></motion.div>
      <motion.div className="demo-files" aria-label="Recent files" style={{ height: filesHeight, marginTop: filesMargin, opacity: recent }}>{files.map((file, i) => <FileThumb key={file.name} file={file} index={i} accent={accent} rainbow={rainbow} />)}</motion.div>
      <motion.div className="demo-footer" style={{ marginTop: footerGap }}>
        <motion.div className="demo-crew" aria-label="3 collaborators" style={{ width: crewWidth, opacity: crew }}>{people.map((person, i) => <Avatar key={person.initials} person={person} index={i} accent={accent} rainbow={rainbow} />)}</motion.div>
        <motion.div className="demo-meta" style={{ fontSize: metaSize }}><motion.span style={{ opacity: oldMetaOpacity }}>3 members · 8 tasks</motion.span><motion.span style={{ opacity: usefulMeta }}>Edited 2 hours ago</motion.span></motion.div>
        <motion.button type="button" className="demo-action" whileTap={tap} style={{ background: actionBackground, color: actionColor, fontSize: actionSize, paddingLeft: actionPaddingX, paddingRight: actionPaddingX, paddingTop: actionPaddingY, paddingBottom: actionPaddingY, marginRight: actionMarginRight }}>Open project<IconArrowUpRight size={14} /></motion.button>
      </motion.div>
    </motion.article>
  </motion.div></>;
}
