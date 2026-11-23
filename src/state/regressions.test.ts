// Regression tests for the issues found in user testing (docs/FIXES-PROMPT.md).
import { describe, expect, it } from 'vitest';
import { createInitialState, reducer, type Action } from './reducer';
import { compareRows, countQuestions, questionsForTour } from './selectors';
import { loadState, STORAGE_KEY } from './persistence';
import { questionMoment, recordedSegments, recordingEnd, tourMedia } from './recording';
import { RENTER, TOUR_A_ID, TOUR_B_ID } from '../data/sampleData';
import { planPoint } from '../data/floorPlan';
import type { DemoState } from './types';

const A = TOUR_A_ID;
const run = (s: DemoState, ...actions: Action[]) => actions.reduce(reducer, s);
const qs = (s: DemoState) => questionsForTour(s, A);
const kitchenSink = planPoint(597, 365);
const livingWindow = planPoint(105, 468);

/** Window answered, then the renter leaves at 1:10 — before outlets or kitchen were checked. */
function answeredThenEndedEarly() {
  let s = run(
    createInitialState(),
    { type: 'ADD_QUESTION', tourId: A, text: 'Can you check the water pressure?', plan: kitchenSink, source: 'plan' },
    { type: 'SEND_PLAN', tourId: A },
    { type: 'START_LIVE', tourId: A },
  );
  s = run(
    s,
    { type: 'FOCUS_QUESTION', id: 'q-seed-window', tourTime: 20 },
    { type: 'GUIDE_START_CHECKING', id: 'q-seed-window', tourTime: 62 },
    { type: 'GUIDE_SEND_SAMPLE', id: 'q-seed-window', tourTime: 65 },
    { type: 'END_TOUR_EARLY', tourId: A, tourTime: 70 },
  );
  return s;
}

/** Full tour with a custom live question, then finished. */
function finished() {
  let s = run(
    createInitialState(),
    { type: 'ADD_QUESTION', tourId: A, text: 'Can you check the water pressure?', plan: kitchenSink, source: 'plan' },
    { type: 'SEND_PLAN', tourId: A },
    { type: 'START_LIVE', tourId: A },
  );
  s = run(s, { type: 'ADD_QUESTION', tourId: A, text: 'Is this window drafty in winter?', plan: livingWindow, source: 'live', video: { point: { x: 0.2, y: 0.5 }, time: 30 } });
  return run(s, { type: 'FINISH_TOUR', tourId: A, duration: 150 });
}

describe('renter rename', () => {
  it('uses Justin', () => {
    expect(RENTER).toEqual({ name: 'Justin', initial: 'J' });
  });

  it('keeps notes, answers and follow-ups from a session saved before the rename', () => {
    let s = answeredThenEndedEarly();
    s = run(s, { type: 'ADD_FOLLOWUP', target: 'question', id: 'q-seed-window', text: 'Is it bright in the afternoon too?', kind: 'message', tourTime: null });
    // an older save: no guideMoment field yet
    const legacy = JSON.parse(JSON.stringify(s));
    for (const q of Object.values(legacy.questions) as Record<string, unknown>[]) delete q.guideMoment;
    const storage = { getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(legacy) : null) };
    const loaded = loadState(storage);
    expect(qs(loaded).map((q) => q.status)).toEqual(['answered', 'not_answered', 'not_answered']);
    expect(loaded.questions['q-seed-window'].answer?.text).toMatch(/northeast/);
    expect(loaded.questions['q-seed-window'].followUps).toHaveLength(1);
    expect(loaded.questions['q-seed-window'].guideMoment).toBeNull();
    expect(JSON.stringify(loaded)).not.toContain('Maya');
  });
});

describe('early-ended tours', () => {
  it('keep only real progress: no simulated answers for the rest', () => {
    const s = answeredThenEndedEarly();
    expect(s.tours[A].stage).toBe('ended_early');
    expect(qs(s).map((q) => q.status)).toEqual(['answered', 'not_answered', 'not_answered']);
    expect(Object.values(s.observations).filter((o) => o.tourId === A)).toHaveLength(0);
  });

  it('clamp the recording to the end time', () => {
    const s = answeredThenEndedEarly();
    const tour = s.tours[A];
    const end = recordingEnd(tour, tourMedia(tour)!);
    expect(end).toBe(70);
    const segments = recordedSegments(tourMedia(tour)!, end);
    expect(segments.at(-1)).toMatchObject({ roomId: 'bedroom', end: 70 });
    expect(segments.some((seg) => seg.roomId === 'kitchen')).toBe(false);
  });

  it('only report moments that were actually recorded', () => {
    const s = answeredThenEndedEarly();
    expect(questionMoment(s.questions['q-seed-window'], 70)?.time).toBe(65);
    expect(questionMoment(s.questions['q-seed-outlets'], 70)).toBeNull();
    // a live question saved at 1:30 is not part of a recording that stopped at 1:10
    const late = { ...s.questions['q-seed-outlets'], video: { point: { x: 0.5, y: 0.5 }, time: 90 } };
    expect(questionMoment(late, 70)).toBeNull();
  });

  it('accept follow-up requests on unanswered questions', () => {
    let s = answeredThenEndedEarly();
    s = run(s, { type: 'ADD_FOLLOWUP', target: 'question', id: 'q-seed-outlets', text: '', kind: 'request', tourTime: null });
    expect(s.questions['q-seed-outlets']).toMatchObject({ status: 'not_answered' });
    expect(s.questions['q-seed-outlets'].followUps).toHaveLength(1);
  });
});

describe('comparison evidence', () => {
  it('links unresolved questions to their saved moments and keeps their status and reason', () => {
    const s = finished();
    const rows = compareRows(s, [A, TOUR_B_ID]);
    const water = rows.find((r) => r.key === 'water')!.cells[0][0];
    expect(water).toMatchObject({ source: 'couldnt_verify', reason: expect.stringMatching(/water was off/) });
    expect(water.evidence).toMatchObject({ label: 'View moment 02:00', kind: 'moment' });
    expect(water.evidence?.to).toMatch(/\?from=compare$/);
    const unanswered = rows.find((r) => r.key === 'unanswered')!.cells[0];
    const live = unanswered.find((c) => c.text.includes('drafty'))!;
    expect(live).toMatchObject({ source: 'not_answered' });
    expect(live.evidence).toMatchObject({ label: 'View moment 00:30' });
  });

  it('does not invent a moment when none was recorded', () => {
    const s = answeredThenEndedEarly();
    // compare only accepts completed tours, so check the cell builder through a finished tour without moments
    const f = run(s, { type: 'RESET' });
    const done = run(f, { type: 'SEND_PLAN', tourId: A }, { type: 'START_LIVE', tourId: A });
    const custom = run(done, { type: 'ADD_QUESTION', tourId: A, text: 'Is the hallway quiet?', plan: planPoint(480, 230), source: 'plan' });
    const fin = run(custom, { type: 'FINISH_TOUR', tourId: A, duration: 150 });
    const row = compareRows(fin, [A, TOUR_B_ID]).find((r) => r.key === 'unanswered')!.cells[0];
    expect(row).toHaveLength(1);
    expect(row[0].evidence ?? null).toBeNull();
  });

  it('labels stills from the video-less sample tour as stills, not moments', () => {
    const rows = compareRows(finished(), [A, TOUR_B_ID]);
    expect(rows.find((r) => r.key === 'water')!.cells[1][0].evidence?.label).toBe('View still');
    expect(rows.find((r) => r.key === 'light')!.cells[1][0].evidence?.label).toBe('View photo');
  });

  it('shows a follow-up label only on the question that got one', () => {
    let s = finished();
    const kitchen = qs(s).find((q) => q.sampleKey === 'kitchen')!;
    s = run(s, { type: 'ADD_FOLLOWUP', target: 'question', id: kitchen.id, text: '', kind: 'request', tourTime: null });
    const rows = compareRows(s, [A, TOUR_B_ID]);
    const labelled = rows.flatMap((r) => r.cells[0]).filter((c) => c.followUpSent).map((c) => c.question?.id);
    expect(new Set(labelled)).toEqual(new Set([kitchen.id]));
  });
});

describe('derived counts', () => {
  it('ignore follow-ups and guide observations', () => {
    let s = finished();
    const before = countQuestions(qs(s));
    s = run(s, { type: 'ADD_FOLLOWUP', target: 'question', id: 'q-seed-window', text: 'More?', kind: 'message', tourTime: null });
    const obs = Object.values(s.observations).find((o) => o.tourId === A)!;
    s = run(s, { type: 'ADD_FOLLOWUP', target: 'observation', id: obs.id, text: 'Cold air?', kind: 'message', tourTime: null });
    expect(countQuestions(qs(s))).toEqual(before);
    expect(before.total).toBe(4);
  });
});
