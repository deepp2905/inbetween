import type { ReactNode } from 'react';
import { defaultSettingsFor, isPhone, phoneSettingsFor, PHONE_QUERY, type TimelineSettings, type Iteration, type TimelineContext } from '@inbetween-kit/react';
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
  iterations: readonly Iteration<T>[];
  render: (context: TimelineContext<T>) => ReactNode;
  /** Timeline settings that differ from the library defaults for this many iterations. */
  timeline?: Partial<TimelineSettings>;
  /** Where the original design this component recreates came from. */
  credit?: { author: string; label: string; url: string };
}

function example<T>(value: Example<T>): Example { return value as Example; }

/** Phone layout, matching the 760px breakpoint in app.css (the library's own phone query). */
export const MOBILE_QUERY = PHONE_QUERY;

/** The settings an example's timeline opens with: the library's defaults for its length, its own overrides, then the phone ruler. */
export function settingsFor(example: Example | null | undefined): TimelineSettings {
  const count = example?.iterations.length ?? 0;
  const settings = { ...defaultSettingsFor(count, false), ...example?.timeline };
  return isPhone() ? { ...settings, ...phoneSettingsFor(count) } : settings;
}

export const examples: Example[] = [
  example({ id: 'ticket', title: 'Train ticket', width: 560, credit: { author: 'Oria Studio', label: 'Instagram', url: 'https://www.instagram.com/p/DF8HR9boBzl/' }, iterations: ticketHistory, render: context => <Ticket context={context} /> }),
  example({ id: 'context', title: 'Context meter', width: 400, credit: { author: 'bencho.dev', label: 'bencho.dev', url: 'https://bencho.dev/?c=context-meter&theme=dark' }, iterations: contextHistory, render: context => <ContextMeter context={context} /> }),
  example({ id: 'player', title: 'Music player', width: 440, credit: { author: 'Aloma Ika', label: 'Pinterest', url: 'https://in.pinterest.com/pin/578853358388833778/' }, iterations: playerHistory, render: context => <Player context={context} /> }),
  example({ id: 'project-card', title: 'Project card', width: 420, iterations: projectHistory, render: context => <ProjectCard context={context} /> }),
];
