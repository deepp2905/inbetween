import type { ReactNode } from 'react';
import { defaultSettings, type JourneySettings, type Revision, type RevisionRenderContext } from '@inbetween/react';
import { history as projectHistory } from '../demo/history';
import { ProjectCard } from '../demo/ProjectCard';
import { ticketHistory } from '../demo/ticket/history';
import { Ticket } from '../demo/ticket/Ticket';
import { playerHistory } from '../demo/player/history';
import { Player } from '../demo/player/Player';
import { contextHistory } from '../demo/context/history';
import { ContextMeter } from '../demo/context/ContextMeter';

export interface Example<T = any> {
  id: string;
  title: string;
  /** Natural width in px; previews scale down from this, never up. */
  width: number;
  revisions: readonly Revision<T>[];
  render: (context: RevisionRenderContext<T>) => ReactNode;
  /** Timeline settings that differ from the defaults (720px, 8 bars per version). */
  timeline?: Partial<JourneySettings>;
  /** Where the original design this component recreates came from. */
  credit?: { label: string; url: string };
}

function example<T>(value: Example<T>): Example { return value as Example; }

/** Phone layout, matching the 760px breakpoint in app.css. */
export const MOBILE_QUERY = '(max-width: 760px)';

/** The settings an example's timeline opens with; phones get a tighter, shorter ruler. */
export function settingsFor(example: Example | null | undefined): JourneySettings {
  // Long histories (12+ iterations): fewer bars per version and a wider swell by default; an example's own timeline still wins.
  const settings = { ...defaultSettings, ...(example && example.revisions.length >= 12 ? { swellWidth: 6.4, barsPerRevision: 4 } : {}), ...example?.timeline };
  if (typeof window === 'undefined' || !window.matchMedia(MOBILE_QUERY).matches) return settings;
  return {
    ...settings, barSpacing: 4, barThickness: 1, maxBarHeight: 84,
    ...(example && example.revisions.length < 12 ? { barsPerRevision: 3 } : {}),
  };
}

export const examples: Example[] = [
  example({ id: 'ticket', title: 'Train ticket', width: 560, credit: { label: 'Instagram', url: 'https://www.instagram.com/p/DF8HR9boBzl/' }, revisions: ticketHistory, render: context => <Ticket context={context} /> }),
  example({ id: 'context', title: 'Context meter', width: 400, credit: { label: 'bencho.dev', url: 'https://bencho.dev/?c=context-meter&theme=dark' }, revisions: contextHistory, render: context => <ContextMeter context={context} /> }),
  example({ id: 'player', title: 'Music player', width: 440, credit: { label: 'Pinterest', url: 'https://in.pinterest.com/pin/578853358388833778/' }, revisions: playerHistory, render: context => <Player context={context} /> }),
  example({ id: 'project-card', title: 'Project card', width: 420, revisions: projectHistory, render: context => <ProjectCard context={context} />, timeline: { timelineWidth: 960 } }),
];
