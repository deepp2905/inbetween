import { IconArrowUpRight, IconDots, IconLayoutGrid } from '@tabler/icons-react';
import type { CardDesign } from './history';
import styles from './project-card.css?inline';

export function ProjectCard({ design: d }: { design: CardDesign }) {
  return <><style>{styles}</style><article className="demo-project" style={{padding:d.padding,borderRadius:d.radius,background:d.loud?'#e2e2e2':'#fff',boxShadow:d.shadow?`0 ${d.shadow*7}px ${d.shadow*17}px #00000016`:'0 2px 4px #00000003'}} aria-label="Fieldnotes project card">
    {d.cover && <div className="demo-cover" aria-hidden="true"><span/><span/><span/></div>}
    <div className="demo-top"><div className="demo-identity">{d.icon && <span className="demo-project-mark"><IconLayoutGrid size={20} strokeWidth={1.4}/></span>}{d.label && <span className="demo-label">Personal project</span>}</div><span className={d.compactStatus?'demo-status demo-status-quiet':'demo-status'}><i/>In progress</span>{!d.label && <IconDots size={16} className="demo-dots"/>}</div>
    <h3 style={{fontSize:d.titleSize}}>Fieldnotes</h3><p className="demo-description">{d.description}</p>
    {d.tags && <div className="demo-tags"><span>Research</span><span>Design</span><span>Prototype</span></div>}
    {d.progress && <div className="demo-progress-label"><span>Project progress</span><span>65%</span><div className="demo-progress"><span/></div></div>}
    <div className="demo-footer" style={{marginTop:d.footerGap}}><span className="demo-meta">{d.usefulMeta?'Edited 2 hours ago':'3 members · 8 tasks'}</span><span className={d.filledAction?'demo-action demo-action-filled':'demo-action'}>{d.filledAction?'Open project':'Open project'}<IconArrowUpRight size={14}/></span></div>
  </article></>;
}
