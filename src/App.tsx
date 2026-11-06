import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { IconArrowDown, IconArrowUpRight, IconCheck, IconCode, IconCopy, IconStack2, IconX } from '@tabler/icons-react';
import { Journey } from '@inbetween/react';
import { history } from './demo/history';
import { ProjectCard } from './demo/ProjectCard';

const usage = `import { Journey } from '@inbetween/react';
import '@inbetween/react/styles.css';

<Journey
  title="Your component"
  revisions={revisions}
  renderRevision={(revision) => (
    <YourComponent {...revision.data} />
  )}
/>`;

export function App() {
  const [usageOpen,setUsageOpen]=useState(false);
  const [copied,setCopied]=useState(false);
  const [index,setIndex]=useState(()=>{
    const value=Number(new URLSearchParams(window.location.search).get('v')??'24');
    return Math.max(0,Math.min(history.length-1,Number.isFinite(value)?value-1:23));
  });
  const dialog=useRef<HTMLDialogElement>(null);
  const reduced=useReducedMotion();
  useEffect(()=>{ if(usageOpen)dialog.current?.showModal();else dialog.current?.close(); },[usageOpen]);
  useEffect(()=>{ const url=new URL(window.location.href);url.searchParams.set('v',String(index+1));window.history.replaceState(null,'',url); },[index]);
  async function copy() {try {await navigator.clipboard.writeText(usage);setCopied(true);setTimeout(()=>setCopied(false),1800);}catch{setCopied(false);}}

  return <div className="app-shell">
    <nav className="app-nav" aria-label="Main"><a className="brand" href="/" aria-label="inbetween home"><span className="brand-mark" aria-hidden="true"><i/><i/><i/><i/><i/></span>inbetween<span className="prototype-pill">Prototype</span></a><button className="usage-button" type="button" onClick={()=>setUsageOpen(true)}><IconCode size={15}/>Build with it<IconArrowUpRight size={13}/></button></nav>
    <main className="app-main">
      <header className="intro"><div><div className="intro-label"><span/>A little space for the messy middle</div><h1>The journey is the work<span>.</span></h1><p>The decisions, detours, and tiny details that make something yours.</p></div><div className="intro-aside"><IconStack2 size={17} strokeWidth={1.3}/><span>One component.<br/>Twenty-four ways forward.</span></div></header>
      <div className="journey-caption"><span><span className="caption-line"/>An exploration in 24 iterations</span><button type="button" onClick={()=>setIndex(0)}>Back to the beginning<IconArrowDown size={12}/></button></div>
      <Journey title="Project card" description="From a first pass to something considered." revisions={history} index={index} onIndexChange={setIndex} renderRevision={revision=><ProjectCard design={revision.data}/>}/>
      <footer className="app-footer"><span className="footer-message">Made of small decisions.</span><span>Illustrative history<span className="footer-dot">·</span>Neutral by design<span className="footer-dot">·</span>The Journey Matters</span><button type="button" onClick={()=>setUsageOpen(true)}>Your component goes here<IconArrowUpRight size={12}/></button></footer>
    </main>
    <dialog ref={dialog} className="usage-dialog" onCancel={()=>setUsageOpen(false)} onClick={e=>{if(e.target===e.currentTarget)setUsageOpen(false);}} onClose={()=>setUsageOpen(false)}>
      <AnimatePresence initial={false}>{usageOpen&&<motion.div className="usage-content" initial={{opacity:0,transform:reduced?'none':'translateY(8px)'}} animate={{opacity:1,transform:'translateY(0px)'}} exit={{opacity:0}} transition={{duration:.18,ease:[.25,1,.5,1]}}>
        <div className="usage-heading"><span className="intro-label">Built to hold your work</span><button type="button" onClick={()=>setUsageOpen(false)} aria-label="Close usage"><IconX size={18}/></button></div>
        <h2>Your component. Its own journey.</h2><p>The viewer takes your revision data and a renderer. Each preview lives in an isolated style boundary, separate from the timeline.</p>
        <div className="usage-code-header"><code>@inbetween/react</code><button type="button" onClick={copy}>{copied?<IconCheck size={14}/>:<IconCopy size={14}/>}<span aria-live="polite">{copied?'Copied':'Copy example'}</span></button></div><pre><code>{usage}</code></pre>
        <div className="usage-note"><span>Local workspace package</span><p>This prototype is ready to build and package locally. The npm name is provisional; it has not been published. Supply saved React versions, screenshot renderers, or embedded previews. Git history capture is a separate integration.</p></div>
      </motion.div>}</AnimatePresence>
    </dialog>
  </div>;
}
