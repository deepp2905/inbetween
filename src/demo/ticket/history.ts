import { buildHistory, type Step } from '../interpolate';

export interface TicketDesign {
  radius: number; padding: number; gap: number;
  stations: boolean; connector: boolean; icon: boolean;
  perforation: boolean; notch: boolean; blue: boolean;
  filled: boolean; badge: boolean; loud: boolean; priceBlue: boolean;
}

const initial: TicketDesign = {
  radius: 6, padding: 20, gap: 16,
  stations: false, connector: false, icon: false,
  perforation: false, notch: false, blue: false,
  filled: false, badge: false, loud: false, priceBlue: false,
};

const steps: Step<TicketDesign>[] = [
  { label: 'A plain listing', patch: {}, milestone: { label: 'First pass', kind: 'start' }, title: 'Every fact, no shape.', body: 'The first pass listed the trip like a table row. Accurate, but nothing about it said “ticket”.', changes: ['Route, times, seats, platform, and price', 'An outlined details button'] },
  { label: 'Room to read', patch: { radius: 16, padding: 28, gap: 24 }, title: 'Space before style.', body: 'More padding and softer corners made the two ends of the trip easier to compare.', changes: ['Increased padding', 'Softened the corners'] },
  { label: 'Naming the stations', patch: { stations: true }, title: 'A city is not a platform.', body: 'London is a destination; Penn station is where you actually have to be. The station name earned a line.', changes: ['Added departure and arrival stations'] },
  { label: 'Drawing the journey', patch: { connector: true }, title: 'The trip sits between the ends.', body: 'A dashed line with the duration turned two columns into a route you can read left to right.', changes: ['Added a dashed connector', 'Showed duration and “Direct”'] },
  { label: 'A small vehicle mark', patch: { icon: true }, title: 'Mode, at a glance.', body: 'A tiny train front confirmed the mode without another label.', changes: ['Added a train glyph above the duration'] },
  { label: 'The tear line', patch: { perforation: true }, title: 'Two halves of one thing.', body: 'Swapping the hairline for a perforation split the trip from the booking details.', changes: ['Dashed perforation between sections'] },
  { label: 'Cutting the notches', patch: { notch: true }, milestone: { label: 'It became a ticket', kind: 'turning-point' }, title: 'Now it reads as a ticket.', body: 'Two semicircle cut-outs did more than any label could. The card finally had a recognizable silhouette.', changes: ['Side notches at the tear line'], lesson: 'A familiar silhouette can replace a paragraph of explanation.' },
  { label: 'Brand blue backdrop', patch: { blue: true }, title: 'The notches needed contrast.', body: 'On gray, the cut-outs were faint. The brand blue made the white ticket and its notches pop.', changes: ['Backdrop moved to brand blue'] },
  { label: 'A clear next step', patch: { filled: true }, title: 'One obvious action.', body: 'The outlined button blended into the data row. Filling it in blue made the next step unmistakable.', changes: ['Filled blue “View Details” button'] },
  { label: 'Shouting about demand', patch: { badge: true, loud: true, radius: 24 }, milestone: { label: 'Too loud', kind: 'experiment' }, title: 'Urgency took over.', body: 'A solid red badge and a heavy shadow made the ticket feel like an alarm. The route was no longer the first thing you saw.', changes: ['Solid red “High Demand” badge', 'Deep drop shadow'], lesson: 'Urgency is a seasoning, not the meal.' },
  { label: 'A quieter warning', patch: { loud: false, radius: 20 }, title: 'Still noticed, no longer shouting.', body: 'A pink tint with red text kept the signal. Dropping the shadow let the blue backdrop do the lifting.', changes: ['Tinted badge', 'Removed the shadow'] },
  { label: 'Price in brand', patch: { priceBlue: true }, milestone: { label: 'For now', kind: 'refinement' }, title: 'The number people look for.', body: 'Tinting the price tied it to the button and finished the hierarchy: route, then price, then action.', changes: ['Blue price', 'Final corner radius'] },
];

export const ticketHistory = buildHistory('ticket', initial, steps);
