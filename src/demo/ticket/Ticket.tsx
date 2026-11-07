import { motion, useTransform } from 'framer-motion';
import type { RevisionRenderContext } from '@inbetween/react';
import { mix, useField, type NumericKey } from '../interpolate';
import type { TicketDesign } from './history';
import styles from './ticket.css?inline';

const BLUE = '#0b3cf0';

function TrainGlyph() {
  return <svg width="18" height="20" viewBox="0 0 18 20" fill="none" aria-hidden="true">
    <rect x="2" y="1" width="14" height="15" rx="4" fill={BLUE} />
    <rect x="4.5" y="4" width="9" height="5" rx="1.5" fill="#fff" />
    <circle cx="6" cy="12.5" r="1.2" fill="#fff" /><circle cx="12" cy="12.5" r="1.2" fill="#fff" />
    <path d="M5 16.5 3.5 19M13 16.5l1.5 2.5" stroke={BLUE} strokeWidth="1.6" strokeLinecap="round" />
  </svg>;
}

export function Ticket({ context: { position, revisions } }: { context: RevisionRenderContext<TicketDesign> }) {
  // Called unconditionally and in a fixed order, so the hook rules hold.
  const f = (key: NumericKey<TicketDesign>) => useField(position, revisions, key);
  const radius = f('radius'), padding = f('padding'), gap = f('gap');
  const stations = f('stations'), connector = f('connector'), icon = f('icon');
  const perforation = f('perforation'), notch = f('notch'), blue = f('blue');
  const filled = f('filled'), badge = f('badge'), loud = f('loud'), priceBlue = f('priceBlue');

  const stage = useTransform(blue, v => mix('#e9e9ee', '#0a3cf5', v));
  const notchSize = useTransform(notch, v => v * 44);
  const notchOffset = useTransform(notch, v => v * -22);
  const solid = useTransform(perforation, v => 1 - v);
  const stationHeight = useTransform(stations, v => v * 20);
  const iconHeight = useTransform(icon, v => v * 22);
  const iconGap = useTransform(icon, v => v * 4);
  const shadow = useTransform(loud, v => `0 ${24 * v}px ${48 * v}px rgba(4,20,90,${0.45 * v})`);
  const badgeBg = useTransform(loud, v => mix('#fdeaec', '#e5262b', v));
  const badgeColor = useTransform(loud, v => mix('#e0262d', '#ffffff', v));
  const badgeScale = useTransform(badge, v => 0.9 + 0.1 * v);
  const ctaBg = useTransform(filled, v => mix('#ffffff', BLUE, v));
  const ctaColor = useTransform(filled, v => mix('#4a4a4a', '#ffffff', v));
  const ctaBorder = useTransform(filled, v => mix('#dcdcdc', BLUE, v));
  const price = useTransform(priceBlue, v => mix('#555555', BLUE, v));

  return <><style>{styles}</style><motion.div className="tk-stage" style={{ background: stage }}>
    <motion.article className="tk-card" aria-label="TransitZen ticket, London to Bristol" style={{ borderRadius: radius, boxShadow: shadow }}>
      <motion.div className="tk-top" style={{ padding }}>
        <motion.header className="tk-head" style={{ marginBottom: gap }}>
          <span className="tk-brand">TransitZen</span>
          <motion.span className="tk-badge" style={{ opacity: badge, scale: badgeScale, background: badgeBg, color: badgeColor }}>High Demand</motion.span>
        </motion.header>
        <div className="tk-route">
          <div className="tk-stop"><strong>London</strong><motion.span className="tk-station" style={{ height: stationHeight, opacity: stations }}>Penn station</motion.span><span className="tk-time">Wed Aug, 11:30</span></div>
          <div className="tk-mid">
            <motion.i className="tk-dash" style={{ opacity: connector }} />
            <div className="tk-center">
              <motion.span className="tk-icon" style={{ height: iconHeight, marginBottom: iconGap, opacity: icon }}><TrainGlyph /></motion.span>
              <motion.span style={{ opacity: connector }}>4h 30m</motion.span>
              <motion.span style={{ opacity: connector }}>Direct</motion.span>
            </div>
            <motion.i className="tk-dash" style={{ opacity: connector }} />
          </div>
          <div className="tk-stop tk-end"><strong>Bristol</strong><motion.span className="tk-station" style={{ height: stationHeight, opacity: stations }}>South station</motion.span><span className="tk-time">Wed Aug, 13:30</span></div>
        </div>
      </motion.div>
      <div className="tk-tear" aria-hidden="true">
        <motion.span className="tk-rule" style={{ opacity: solid }} />
        <motion.span className="tk-perf" style={{ opacity: perforation }} />
        <motion.span className="tk-notch" style={{ width: notchSize, height: notchSize, left: notchOffset, background: stage }} />
        <motion.span className="tk-notch" style={{ width: notchSize, height: notchSize, right: notchOffset, background: stage }} />
      </div>
      <motion.div className="tk-bottom" style={{ padding }}>
        <dl>
          <div><dt>Seats</dt><dd>42</dd></div>
          <div><dt>Platform</dt><dd>56</dd></div>
          <div><dt>Price</dt><motion.dd style={{ color: price }}>$32</motion.dd></div>
        </dl>
        <motion.span className="tk-cta" style={{ background: ctaBg, color: ctaColor, borderColor: ctaBorder }}>View Details</motion.span>
      </motion.div>
    </motion.article>
  </motion.div></>;
}
