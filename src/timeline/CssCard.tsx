import { buildHistory } from '@inbetween-kit/react';

/** Dogfood for AGENTS.md approach A: a plain component whose CSS reads --inb-* variables with its shipped values as fallbacks. */
export interface CssCardDesign { radius: number; padding: number; badge: boolean; accent: string; cta: string }

export const cssCardHistory = buildHistory<CssCardDesign>('css-card', { radius: 2, padding: 12, badge: false, accent: '#6b7280', cta: 'Buy' }, [
  { label: 'First pass', patch: {}, source: 'reconstructed', reconstructed: true },
  { label: 'Softer and roomier', patch: { radius: 12, padding: 24 }, source: 'reconstructed', reconstructed: true },
  { label: 'Popular badge', patch: { badge: true }, source: 'reconstructed', reconstructed: true },
  { label: 'Brand accent', patch: { accent: '#0b3cf0', cta: 'Get started' }, source: 'reconstructed', reconstructed: true },
]);

const css = `
.css-card{width:280px;display:flex;flex-direction:column;gap:12px;border-radius:calc(var(--inb-radius, 12) * 1px);padding:calc(var(--inb-padding, 24) * 1px);background:#fff;box-shadow:0 0 0 1px #e5e5e5,0 8px 24px rgb(0 0 0 / .06);font:14px/1.4 system-ui,sans-serif;color:#222}
.css-card-badge{align-self:flex-start;padding:2px 8px;border-radius:999px;background:#eef2ff;color:var(--inb-accent, #0b3cf0);font-size:12px;opacity:var(--inb-badge, 1);max-height:calc(var(--inb-badge, 1) * 24px);overflow:hidden}
.css-card-cta{border:0;border-radius:calc(var(--inb-radius, 12) * 0.6px);padding:10px;background:var(--inb-accent, #0b3cf0);color:#fff;font:inherit}
`;

export function CssCard({ cta = 'Get started' }: { cta?: string }) {
  return <div className="css-card"><style>{css}</style>
    <span className="css-card-badge">Popular</span>
    <strong>Pro plan</strong><span>$12 / month</span>
    <button type="button" className="css-card-cta">{cta}</button>
  </div>;
}
