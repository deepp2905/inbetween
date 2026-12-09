import { memo } from 'react';
import { useMotionValue } from 'framer-motion';
import { IconArrowUpRight, IconMaximize } from '@tabler/icons-react';
import { IsolatedPreview } from '@inbetween-kit/react';
import { FitPreview } from './FitPreview';
import type { Example } from './examples';

/** Gallery tile: the latest iteration, rendered once and scaled to fit, with a full-tile open button.
 *  Openable cues: a dark "Preview" scrim on hover devices, an arrow after the title on touch devices.
 *  Memoized so scrubbing an open example doesn't re-render every preview behind the drawer. */
export const ExampleTile = memo(function ExampleTile({ example, onOpen }: { example: Example; onOpen: (example: Example, trigger: HTMLButtonElement) => void }) {
  const last = example.iterations.length - 1;
  const position = useMotionValue(last);
  const context = { position, iterations: example.iterations, reducedMotion: true };
  return <article className="tile">
    <div className="tile-preview" aria-hidden="true">
      <IsolatedPreview iterationId={example.iterations[last]?.id ?? example.id} render={() => <FitPreview width={example.width} fill>{example.render(context)}</FitPreview>} />
    </div>
    <button type="button" className="tile-open" onClick={event => onOpen(example, event.currentTarget)}>
      <span className="tile-title">{example.title}<IconArrowUpRight className="tile-arrow" size={16} stroke={1.75} aria-hidden="true" /></span>
      <span className="tile-count">{example.iterations.length} iterations</span>
    </button>
    <span className="tile-scrim" aria-hidden="true"><span className="tile-scrim-label"><IconMaximize size={22} stroke={1.75} />Preview</span></span>
  </article>;
});
