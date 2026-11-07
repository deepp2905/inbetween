import type { ReactNode } from 'react';
import type { Revision, RevisionRenderContext } from '@inbetween/react';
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
}

function example<T>(value: Example<T>): Example { return value as Example; }

export const examples: Example[] = [
  example({ id: 'project-card', title: 'Project card', width: 340, revisions: projectHistory, render: context => <ProjectCard context={context} /> }),
  example({ id: 'ticket', title: 'Train ticket', width: 560, revisions: ticketHistory, render: context => <Ticket context={context} /> }),
  example({ id: 'player', title: 'Music player', width: 440, revisions: playerHistory, render: context => <Player context={context} /> }),
  example({ id: 'context', title: 'Context meter', width: 400, revisions: contextHistory, render: context => <ContextMeter context={context} /> }),
];
