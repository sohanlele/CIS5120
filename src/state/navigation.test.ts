// Regression tests for docs/NAVIGATION-PROMPT.md: several saved tours, per-tour schedules, Shortlist.
import { describe, expect, it } from 'vitest';
import { createInitialState, reducer, type Action } from './reducer';
import { questionsForTour, recordedLabel, tourPath, toursFor, tourSlot } from './selectors';
import { loadState, saveState, STORAGE_KEY } from './persistence';
import { recordingEnd, tourMedia } from './recording';
import { SLOTS, TOUR_A_ID, TOUR_B_ID } from '../data/sampleData';
import { planPoint } from '../data/floorPlan';
import { clockAt } from '../lib/time';
import type { DemoState } from './types';

const A = TOUR_A_ID;
const run = (s: DemoState, ...actions: Action[]) => actions.reduce(reducer, s);
const kitchenSink = planPoint(599, 366);

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}
const roundTrip = (s: DemoState) => {
  const store = memoryStorage();
  saveState(s, store);
  return loadState(store);
};

/** Tour A on Thu 4 PM: windows answered at 0:20.5, then ended early at 0:22. */
function endedEarlyOnThursday() {
  return run(
    createInitialState(),
    { type: 'SELECT_SLOT', slotId: 'thu12', tourId: A },
    { type: 'SEND_PLAN', tourId: A },
    { type: 'START_LIVE', tourId: A },
    { type: 'FOCUS_QUESTION', id: 'q-seed-windows', tourTime: 18 },
    { type: 'GUIDE_START_CHECKING', id: 'q-seed-windows', tourTime: 20 },
    { type: 'GUIDE_SEND_SAMPLE', id: 'q-seed-windows', tourTime: 20.5 },
    { type: 'ADD_FOLLOWUP', target: 'question', id: 'q-seed-windows', text: 'Is it brighter in the morning?', kind: 'message', tourTime: 21 },
    { type: 'END_TOUR_EARLY', tourId: A, tourTime: 22 },
  );
}

const newTourId = (before: DemoState, after: DemoState) => after.tourOrder.find((id) => !before.tours[id])!;

describe('several saved tours', () => {
  it('starting another tour keeps the older one, its data and its cutoff', () => {
    const s1 = endedEarlyOnThursday();
    const s2 = run(s1, { type: 'NEW_TOUR', apartmentId: 'baltimore' });
    const b = newTourId(s1, s2);
    expect(s2.tours[A].stage).toBe('ended_early');
    expect(s2.tours[A].endedAt).toBe(22);
    expect(s2.tours[b].stage).toBe('planning');
    expect(questionsForTour(s2, b)).toHaveLength(0);
    expect(questionsForTour(s2, A)).toEqual(questionsForTour(s1, A));
    // the new tour's activity never touches the old tour
    const s3 = run(
      s2,
      { type: 'ADD_QUESTION', tourId: b, text: 'Can you check the water pressure?', plan: kitchenSink, source: 'plan' },
      { type: 'SEND_PLAN', tourId: b },
      { type: 'START_LIVE', tourId: b },
      { type: 'FINISH_TOUR', tourId: b, duration: 34.52 },
    );
    expect(questionsForTour(s3, A)).toEqual(questionsForTour(s1, A));
    expect(recordingEnd(s3.tours[A], tourMedia(s3.tours[A])!)).toBe(22);
    expect(recordingEnd(s3.tours[b], tourMedia(s3.tours[b])!)).toBe(34.52);
    expect(tourPath(s3.tours[A])).toBe(`/tours/${A}/ended`);
    expect(tourPath(s3.tours[b])).toBe(`/tours/${b}/review`);
    expect(toursFor(s3, 'baltimore').map((t) => t.id)).toEqual([b, A]);
  });

  it('both tours survive a save/load round trip with their own data', () => {
    const s1 = endedEarlyOnThursday();
    const s2 = run(s1, { type: 'NEW_TOUR', apartmentId: 'baltimore' });
    const b = newTourId(s1, s2);
    const loaded = roundTrip(s2);
    expect(loaded.tourOrder).toEqual(s2.tourOrder);
    expect(loaded.tours[A]).toEqual(s2.tours[A]);
    expect(loaded.tours[b]).toEqual(s2.tours[b]);
    const win = loaded.questions['q-seed-windows'];
    expect(win.answer?.text).toBeTruthy();
    expect(win.followUps).toHaveLength(1);
    expect(win.answer!.evidenceIds.every((id) => loaded.evidence[id])).toBe(true);
  });
});

describe('per-tour schedules', () => {
  it('clock times come from the tour schedule, not a fixed Saturday 10 AM', () => {
    const s = endedEarlyOnThursday();
    const win = s.questions['q-seed-windows'];
    expect(tourSlot(s.tours[A]).time).toBe('4:00 PM');
    expect(win.answer!.at).toBe(clockAt(960, 20.5));
    expect(win.answer!.at).toBe('4:00 PM');
    expect(win.focus!.sentAt).toMatch(/^4:00/);
    expect(win.followUps[0].clock).toMatch(/^4:00/);
    // recording timestamps stay elapsed seconds
    expect(win.answer!.tourTime).toBe(20.5);
    expect(recordedLabel(s.tours[A])).toBe('Recorded Thu, Nov 12');
  });

  it.each(SLOTS.map((x) => x.id))('slot %s is carried through request, chat and answers', (slotId) => {
    const slot = SLOTS.find((x) => x.id === slotId)!;
    const s = run(
      createInitialState(),
      { type: 'SELECT_SLOT', slotId, tourId: A },
      { type: 'SEND_PLAN', tourId: A },
      { type: 'START_LIVE', tourId: A },
      { type: 'FOCUS_QUESTION', id: 'q-seed-windows', tourTime: 18 },
      { type: 'GUIDE_START_CHECKING', id: 'q-seed-windows', tourTime: 20 },
      { type: 'GUIDE_SEND_SAMPLE', id: 'q-seed-windows', tourTime: 20.5 },
    );
    expect(s.tours[A].slotId).toBe(slotId);
    expect(s.chat.some((m) => m.text.includes(slot.long))).toBe(true);
    expect(s.questions['q-seed-windows'].answer!.at).toBe(clockAt(slot.startMinutes, 20.5));
  });

  it('picking a schedule for a new tour does not change an older tour', () => {
    const s1 = endedEarlyOnThursday();
    const s2 = run(s1, { type: 'NEW_TOUR', apartmentId: 'baltimore' });
    const b = newTourId(s1, s2);
    const s3 = run(s2, { type: 'SELECT_SLOT', slotId: 'sun15', tourId: b }, { type: 'SELECT_SLOT', slotId: 'sat14', tourId: b });
    expect(s3.tours[A].slotId).toBe('thu12');
    expect(s3.tours[b].slotId).toBe('sat14');
    // a request that is already sent cannot be rescheduled from the picker either
    const s4 = run(s3, { type: 'SELECT_SLOT', slotId: 'sun15', tourId: A });
    expect(s4.tours[A].slotId).toBe('thu12');
  });

  it('migrates the old Chestnut slot id and drafts to the shared picker', () => {
    const old = createInitialState();
    old.tours[TOUR_B_ID] = { ...old.tours[TOUR_B_ID], slotId: 'thu12' };
    old.tours[A] = { ...old.tours[A], slotId: 'sat14' };
    old.selectedSlotId = 'sun15';
    const store = memoryStorage();
    store.setItem(STORAGE_KEY, JSON.stringify(old));
    const loaded = loadState(store);
    expect(loaded.tours[TOUR_B_ID].slotId).toBe('chestnut-thu12');
    expect(loaded.tours[A].slotId).toBe('sun15');
  });
});

describe('shortlist', () => {
  it('toggles, never duplicates and survives reload', () => {
    let s = run(createInitialState(), { type: 'TOGGLE_SHORTLIST', apartmentId: 'baltimore' });
    s = run(s, { type: 'NEW_TOUR', apartmentId: 'baltimore' });
    expect(s.shortlist).toEqual(['baltimore']);
    s = roundTrip(s);
    expect(s.shortlist).toEqual(['baltimore']);
    s = run(s, { type: 'TOGGLE_SHORTLIST', apartmentId: 'baltimore' });
    expect(s.shortlist).toEqual([]);
  });
});
