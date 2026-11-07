import { memo } from 'react';
import { useMotionValue } from 'framer-motion';
import { IsolatedPreview } from '@inbetween/react';
import { FitPreview } from './FitPreview';
import type { Example } from './examples';

/** Gallery tile: the latest revision, rendered once and scaled to fit, with a full-tile open button.
 *  Memoized so scrubbing an open example doesn't re-render every preview behind the drawer. */
export const ExampleTile = memo(function ExampleTile({ example, onOpen }: { example: Example; onOpen: (example: Example, trigger: HTMLButtonElement) => void }) {
  const last = example.revisions.length - 1;
  const position = useMotionValue(last);
  const context = { position, revisions: example.revisions, reducedMotion: true };
  return <article className="tile">
    <div className="tile-preview" aria-hidden="true">
      <IsolatedPreview revisionId={example.revisions[last]?.id ?? example.id} render={() => <FitPreview width={example.width} fill>{example.render(context)}</FitPreview>} />
    </div>
    <button type="button" className="tile-open" onClick={event => onOpen(example, event.currentTarget)}>
      <span className="tile-title">{example.title}</span>
      <span className="tile-count">{example.revisions.length} iterations</span>
    </button>
  </article>;
});
