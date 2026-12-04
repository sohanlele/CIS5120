import { CHAT_SEED, TOUR_A_ID, TOUR_B_ID, buildSampleTourB } from '../data/sampleData';
import { createInitialState, STATE_VERSION } from './reducer';
import type { DemoState } from './types';

export const STORAGE_KEY = 'nearby-visual-refresh-state';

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
      if (parsed?.version >= 1 && parsed.version <= STATE_VERSION && parsed.tours && parsed.questions) return migrate(dropRemovedRecording(parsed));
    }
  } catch {
    // unreadable JSON falls through to a fresh seed
  }
  return createInitialState();
}

/** mediaId of the old stand-in clip, which was removed from the app. */
const REMOVED_MEDIA_ID = 'tour-a-recording';

/**
 * Tours saved with the removed stand-in clip can't play any more, so they are taken out with their
 * questions, notes, evidence and request messages. If that was the Baltimore tour, it comes back as
 * a fresh planning tour (the same starting point as a first visit). Every other tour is untouched.
 */
export function dropRemovedRecording(state: DemoState): DemoState {
  const gone = new Set(Object.values(state.tours).filter((t) => t.mediaId === REMOVED_MEDIA_ID).map((t) => t.id));
  if (gone.size === 0) return state;
  const fresh = createInitialState();
  const tours = { ...state.tours };
  const evidenceGone = new Set<string>();
  const questions = Object.fromEntries(
    Object.entries(state.questions).filter(([, q]) => {
      if (!gone.has(q.tourId)) return true;
      for (const id of q.answer?.evidenceIds ?? []) evidenceGone.add(id);
      return false;
    }),
  );
  for (const id of gone) delete tours[id];
  let tourOrder = state.tourOrder.filter((id) => !gone.has(id));
  if (gone.has(TOUR_A_ID)) {
    tours[TOUR_A_ID] = fresh.tours[TOUR_A_ID];
    for (const q of Object.values(fresh.questions)) if (q.tourId === TOUR_A_ID) questions[q.id] = q;
    tourOrder = [TOUR_A_ID, ...tourOrder];
  }
  return {
    ...state,
    tours,
    tourOrder,
    questions,
    observations: Object.fromEntries(Object.entries(state.observations).filter(([, o]) => !gone.has(o.tourId))),
    evidence: Object.fromEntries(Object.entries(state.evidence).filter(([id]) => !evidenceGone.has(id))),
    chat: state.chat.filter((m) => ![...gone].some((id) => m.id === `chat-req-${id}` || m.id === `chat-reply-${id}`)),
    compareSelection: state.compareSelection.filter((id) => !gone.has(id)),
  };
}

/** Brings older saved sessions up to the current shape. */
function migrate(state: DemoState): DemoState {
  const questions = Object.fromEntries(
    Object.entries(state.questions).map(([id, q]) => [id, { ...q, guideMoment: q.guideMoment ?? null, followUps: q.followUps ?? [] }]),
  );
  const tours = Object.fromEntries(
    Object.entries(state.tours).map(([id, t]) => {
      let slotId = t.slotId;
      if (t.stage === 'planning') slotId = state.selectedSlotId ?? slotId; // drafts used to read the shared picker
      if (id === TOUR_B_ID && slotId === 'thu12') slotId = 'chestnut-thu12';
      // a tour requested without a plan used to keep counting from the discarded sample pins (first live question was "3")
      const hasQuestions = Object.values(state.questions).some((q) => q.tourId === id);
      const nextPinNumber = t.noPlan && !hasQuestions ? 1 : t.nextPinNumber;
      return [id, { ...t, slotId, nextPinNumber }];
    }),
  );
  // seeded chat history used to promise Saturday; keep it neutral so it never contradicts the chosen time
  const chat = state.chat.map((m) => {
    const seed = m.id.startsWith('chat-seed-') ? CHAT_SEED[Number(m.id.slice(10))] : undefined;
    return seed ? { ...m, text: seed.text } : m;
  });
  // the Chestnut sample stills used to be labelled as "recorded moments" of a video that doesn't exist
  const evidence = { ...state.evidence };
  for (const e of buildSampleTourB('').evidence) if (evidence[e.id]) evidence[e.id] = { ...evidence[e.id], timeLabel: e.timeLabel };
  return { ...state, version: STATE_VERSION, questions, tours, chat, evidence };
}

export function saveState(state: DemoState, storage: Writer | null = browserStorage()) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // quota or privacy errors: keep working in memory
  }
}
