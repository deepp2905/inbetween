import { Component, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

class PreviewBoundary extends Component<{ children: ReactNode; resetKey: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(previous: { resetKey: string }) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }
  render() {
    return this.state.failed ? <p role="alert">This iteration could not be rendered.</p> : this.props.children;
  }
}

function Content({ render }: { render: () => ReactNode }) { return render(); }

/** The preview's CSS cannot style the viewer, and the viewer's CSS cannot style the preview. */
export function IsolatedPreview({ render, iterationId }: { render: () => ReactNode; iterationId: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [shadow, setShadow] = useState<ShadowRoot | null>(null);
  useLayoutEffect(() => {
    if (host.current) setShadow(host.current.shadowRoot ?? host.current.attachShadow({ mode: 'open' }));
  }, []);
  return <div className="ib-preview-host" ref={host} data-iteration={iterationId}>
    {shadow && createPortal(<>
      <style>{`:host{display:flex;align-items:center;justify-content:center;width:100%;min-width:0;color:#202020;font-family:Inter,ui-sans-serif,system-ui,sans-serif;font-size:14px;line-height:1.5}*,*::before,*::after{box-sizing:border-box}img{max-width:100%;height:auto}iframe{width:100%;border:0}button,input,select,textarea{font:inherit}`}</style>
      <PreviewBoundary resetKey={iterationId}><Content render={render} /></PreviewBoundary>
    </>, shadow)}
  </div>;
}
