import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Scales a fixed-width component down to the space it is given, never up.
 * Renders inside a preview's Shadow DOM, so it only uses inline styles.
 * With `fill`, the preview host's height is a limit too (gallery tiles).
 */
export function FitPreview({ width, fill = false, children }: { width: number; fill?: boolean; children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ scale: 1, height: 0 });

  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const root = o.getRootNode();
    const host = root instanceof ShadowRoot ? root.host as HTMLElement : null;
    const update = () => {
      const availableWidth = o.clientWidth || width;
      const availableHeight = fill && host ? host.clientHeight : Infinity;
      const naturalHeight = i.offsetHeight;
      const scale = Math.min(1, availableWidth / width, naturalHeight ? availableHeight / naturalHeight : 1);
      setBox(previous => previous.scale === scale && previous.height === naturalHeight ? previous : { scale, height: naturalHeight });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(o); observer.observe(i);
    if (host) observer.observe(host);
    return () => observer.disconnect();
  }, [width, fill]);

  return <div ref={outer} style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', height: box.height ? box.height * box.scale : undefined }}>
    <div ref={inner} style={{ width, flexShrink: 0, transform: `scale(${box.scale})`, transformOrigin: 'top center' }}>{children}</div>
  </div>;
}
