import { currentTourFor, tourPath } from '../../state/selectors';
import type { DemoState } from '../../state/types';

/** Compare is opened from the recorded tour, so that's where "back" goes once it exists. */
export function compareBackLink(state: DemoState) {
  const tour = currentTourFor(state, 'baltimore');
  return tour?.stage === 'completed' ? { to: tourPath(tour), label: 'Back to recorded tour' } : { to: '/', label: 'Back to apartment' };
}
