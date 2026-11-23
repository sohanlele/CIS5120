import { createInitialState, STATE_VERSION } from './reducer';
import type { DemoState } from './types';

export const STORAGE_KEY = 'nearby-demo-state';

type Reader = Pick<Storage, 'getItem'>;
type Writer = Pick<Storage, 'setItem'>;

function browserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null; // e.g. storage disabled in a private window
  }
}

/** Saved state if there is a valid copy, otherwise the seed (first visit or after Reset). */
export function loadState(storage: Reader | null = browserStorage()): DemoState {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed?.version === STATE_VERSION && parsed.tours && parsed.questions) return migrate(parsed);
    }
  } catch {
    // unreadable JSON falls through to a fresh seed
  }
  return createInitialState();
}

/** Brings older saved sessions up to the current shape without dropping anything. */
function migrate(state: DemoState): DemoState {
  const questions = Object.fromEntries(
    Object.entries(state.questions).map(([id, q]) => [id, { ...q, guideMoment: q.guideMoment ?? null, followUps: q.followUps ?? [] }]),
  );
  return { ...state, questions };
}

export function saveState(state: DemoState, storage: Writer | null = browserStorage()) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // quota or privacy errors: keep working in memory
  }
}
