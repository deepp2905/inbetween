import { buildHistory, type Step } from '../interpolate';

export interface PlayerDesign {
  radius: number;
  circles: boolean; times: boolean; overlay: boolean; scrim: boolean;
  creator: boolean; actions: boolean; tint: boolean; bezel: boolean; backdrop: boolean;
  /** The grey padded stage behind the card; absent in the first four iterations. */
  stage: boolean;
}

const initial: PlayerDesign = {
  radius: 12,
  circles: false, times: false, overlay: false, scrim: false,
  creator: false, actions: false, tint: false, bezel: false, backdrop: false, stage: false,
};

const steps: Step<PlayerDesign>[] = [
  { label: 'Artwork over a panel', patch: {}, milestone: { label: 'First pass', kind: 'start' }, title: 'The default media card.', body: 'Square artwork on top, a white panel underneath with the name and a row of controls. It worked, and looked like every other player.', changes: ['Artwork, artist, progress, and controls'] },
  { label: 'Touchable controls', patch: { circles: true }, title: 'Bare icons are hard to hit.', body: 'Soft circles gave each control a clear target and made play, previous, and next read as a group.', changes: ['Circular control backgrounds'] },
  { label: 'Where am I in the track?', patch: { times: true }, title: 'Elapsed and remaining.', body: 'A progress bar alone hinted at position. Times on either side made it exact.', changes: ['Elapsed and remaining time'] },
  { label: 'Softer corners', patch: { radius: 20 }, title: 'Closer to a widget.', body: 'Rounder corners moved it from a web card toward a home-screen widget.', changes: ['Increased the corner radius'] },
  { label: 'Let the artwork lead', patch: { overlay: true, stage: true }, milestone: { label: 'Full bleed', kind: 'turning-point' }, title: 'The photo is the interface.', body: 'The white panel was spending half the space on chrome. Moving the controls onto the artwork let the photograph fill the card.', changes: ['Removed the white panel', 'Controls float over the artwork'], lesson: 'Sometimes the content is the best background.' },
  { label: 'Legible over any photo', patch: { scrim: true }, title: 'White text needs a floor.', body: 'Over the lighter parts of the image the times disappeared. A soft bottom gradient made them readable without a visible box.', changes: ['Bottom gradient scrim'] },
  { label: 'Who is this?', patch: { creator: true }, title: 'A face for the name.', body: 'A compact creator pill with an avatar gave the artist back the space the panel used to hold.', changes: ['Creator pill with avatar and handle'] },
  { label: 'Share and like', patch: { actions: true }, title: 'Two quick actions, top right.', body: 'Share and like moved into small translucent circles that match the transport controls.', changes: ['Share and like buttons'] },
  { label: 'An orange accent', patch: { tint: true }, milestone: { label: 'Off-palette', kind: 'experiment' }, title: 'Matching the jacket, too literally.', body: 'Orange glowing controls echoed the photo but fought it for attention. Every new track would need a new accent.', changes: ['Orange, glowing transport controls'], lesson: 'Borrowing a color from content ties the UI to that content.' },
  { label: 'Back to neutral glass', patch: { tint: false }, title: 'Let the photo bring the color.', body: 'Neutral translucent controls work on every cover and leave the artwork as the only color on the card.', changes: ['Reverted to translucent gray controls'] },
  { label: 'A widget frame', patch: { bezel: true, radius: 30 }, title: 'An object you could place.', body: 'A dark bezel with concentric corners framed the artwork like a home-screen widget.', changes: ['Dark outer frame', 'Concentric inner radius'] },
  { label: 'Color from the cover', patch: { backdrop: true }, milestone: { label: 'For now', kind: 'refinement' }, title: 'The room takes the color of the record.', body: 'A blurred copy of the artwork behind the widget carried its warmth outward without adding a single accent.', changes: ['Blurred artwork backdrop'] },
];

export const playerHistory = buildHistory('player', initial, steps);
