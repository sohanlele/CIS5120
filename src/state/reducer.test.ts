import { describe, expect, it } from 'vitest';
import { createInitialState, reducer, type Action } from './reducer';
import { compareRows, countQuestions, questionsForTour, observationsForTour } from './selectors';
import { loadState, saveState, STORAGE_KEY } from './persistence';
import { TOUR_A_ID, TOUR_B_ID } from '../data/sampleData';
import { planPoint } from '../data/floorPlan';
import type { DemoState } from './types';

const run = (s: DemoState, ...actions: Action[]) => actions.reduce(reducer, s);
const A = TOUR_A_ID;
const qs = (s: DemoState) => questionsForTour(s, A);
const kitchenSink = planPoint(599, 366);
const livingWindow = planPoint(330, 30);

describe('plan editing', () => {
  it('seeds exactly the living-room window and kitchen microwave questions, pins 1 and 2', () => {
    const s = createInitialState();
    expect(qs(s).map((q) => [q.pinNumber, q.roomId, q.spotLabel, q.text])).toEqual([
      [1, 'living', 'window', 'How big are the windows in the living room?'],
      [2, 'kitchen', 'stove', 'Is there a microwave above the stove?'],
    ]);
  });

  it('derives room from plan coordinates and rejects clicks outside the apartment / blank text', () => {
    let s = createInitialState();
    s = run(s, { type: 'ADD_QUESTION', tourId: A, text: 'Is the stove gas?', plan: planPoint(599, 300), source: 'plan' });
    expect(qs(s).at(-1)).toMatchObject({ roomId: 'kitchen', spotLabel: 'stove', pinNumber: 3 });
    s = run(s, { type: 'ADD_QUESTION', tourId: A, text: 'Does it fit two loads?', plan: planPoint(210, 310), source: 'plan' });
    expect(qs(s).at(-1)).toMatchObject({ roomId: 'laundry', spotLabel: 'washer & dryer' });
    const before = s;
    s = run(s, { type: 'ADD_QUESTION', tourId: A, text: 'outside', plan: planPoint(5, 5), source: 'plan' });
    // the unseen corner below the bedroom is not part of the drawn layout
    s = run(s, { type: 'ADD_QUESTION', tourId: A, text: 'unseen', plan: planPoint(90, 420), source: 'plan' });
    s = run(s, { type: 'ADD_QUESTION', tourId: A, text: '   ', plan: kitchenSink, source: 'plan' });
    expect(s).toBe(before);
  });

  it('never reuses pin numbers after deletion; undo restores the same identity', () => {
    let s = createInitialState();
    const pin2 = qs(s)[1];
    s = run(s, { type: 'REMOVE_QUESTION', id: pin2.id });
    expect(qs(s)).toHaveLength(1);
    s = run(s, { type: 'ADD_QUESTION', tourId: A, text: 'Mine', plan: kitchenSink, source: 'plan' });
    expect(qs(s).map((q) => q.pinNumber)).toEqual([1, 3]);
    s = run(s, { type: 'RESTORE_QUESTION', question: pin2 });
    expect(qs(s).map((q) => q.pinNumber)).toEqual([1, 2, 3]);
  });

  it('editing a seeded question to new text detaches its sample answer', () => {
    let s = createInitialState();
    const w = qs(s)[0];
    s = run(s, { type: 'EDIT_QUESTION', id: w.id, text: 'Is it noisy by this window?' });
    expect(s.questions[w.id]).toMatchObject({ text: 'Is it noisy by this window?', sampleKey: null, topic: null });
  });

  it('kitchen sample answer attaches only to the exact configured text, not keywords', () => {
    let s = createInitialState();
    s = run(
      s,
      { type: 'ADD_QUESTION', tourId: A, text: 'How is the water pressure in the shower?', plan: kitchenSink, source: 'plan' },
      { type: 'ADD_QUESTION', tourId: A, text: 'Can you check the water pressure?', plan: kitchenSink, source: 'plan' },
      { type: 'ADD_QUESTION', tourId: A, text: 'Is there a microwave?', plan: kitchenSink, source: 'plan' },
    );
    const [, , custom, exact, similar] = qs(s);
    expect(custom.sampleKey).toBeNull();
    expect(exact.sampleKey).toBe('water');
    expect(similar.sampleKey).toBeNull(); // similar words to a seeded question don't borrow its answer
  });

  it('no-plan request carries zero requests', () => {
    const s = run(createInitialState(), { type: 'REQUEST_NO_PLAN', tourId: A });
    expect(qs(s)).toHaveLength(0);
    expect(s.tours[A]).toMatchObject({ stage: 'requested', noPlan: true, planSentAt: null });
  });
});

describe('live tour + guide simulation', () => {
  const live = () => run(createInitialState(), { type: 'SEND_PLAN', tourId: A }, { type: 'START_LIVE', tourId: A });

  it('focus is not checking; answer requires checking and the configured question', () => {
    let s = live();
    const [w, o] = qs(s);
    s = run(s, { type: 'GUIDE_SEND_SAMPLE', id: w.id, tourTime: 10 });
    expect(s.questions[w.id].status).toBe('to_check');
    s = run(s, { type: 'FOCUS_QUESTION', id: w.id, tourTime: 20 });
    expect(s.questions[w.id].status).toBe('to_check');
    s = run(s, { type: 'GUIDE_START_CHECKING', id: o.id, tourTime: 21 }); // not focused → ignored
    expect(s.questions[o.id].status).toBe('to_check');
    s = run(s, { type: 'GUIDE_START_CHECKING', id: w.id, tourTime: 20 }, { type: 'GUIDE_SEND_SAMPLE', id: w.id, tourTime: 20.5 });
    expect(s.questions[w.id].status).toBe('answered');
    expect(s.questions[w.id].answer?.evidenceIds).toHaveLength(2);
    expect(s.questions[o.id].status).toBe('to_check');
  });

  it('custom live question stays unanswered; observation does not change counts', () => {
    let s = live();
    s = run(s, { type: 'ADD_QUESTION', tourId: A, text: 'Is this window drafty in winter?', plan: livingWindow, source: 'live', video: { point: { x: 0.2, y: 0.5 }, time: 21 } });
    const custom = qs(s).at(-1)!;
    expect(custom).toMatchObject({ pinNumber: 3, roomId: 'living', source: 'live', status: 'to_check' });
    s = run(s, { type: 'FOCUS_QUESTION', id: custom.id, tourTime: 31 }, { type: 'GUIDE_START_CHECKING', id: custom.id, tourTime: 32 }, { type: 'GUIDE_SEND_SAMPLE', id: custom.id, tourTime: 33 });
    expect(s.questions[custom.id].status).toBe('checking');
    const before = countQuestions(qs(s)).total;
    s = run(s, { type: 'GUIDE_ADD_OBSERVATION', tourId: A, tourTime: 15 });
    expect(observationsForTour(s, A)).toHaveLength(1);
    expect(observationsForTour(s, A)[0]).toMatchObject({ roomId: 'laundry', title: 'Stacked washer and dryer in the closet', video: { time: 15 } });
    expect(countQuestions(qs(s)).total).toBe(before);
  });

  it('ending early marks only unresolved questions not answered', () => {
    let s = live();
    const [w, o] = qs(s);
    s = run(s, { type: 'FOCUS_QUESTION', id: w.id, tourTime: 1 }, { type: 'GUIDE_START_CHECKING', id: w.id, tourTime: 2 }, { type: 'GUIDE_SEND_SAMPLE', id: w.id, tourTime: 3 }, { type: 'END_TOUR_EARLY', tourId: A, tourTime: 25 });
    expect(s.questions[w.id].status).toBe('answered');
    expect(s.questions[o.id].status).toBe('not_answered');
    expect(s.tours[A].stage).toBe('ended_early');
  });

  it('finishing applies remaining configured events without recreating deleted questions', () => {
    let s = createInitialState();
    const o = qs(s)[1];
    s = run(
      s,
      { type: 'REMOVE_QUESTION', id: o.id },
      { type: 'ADD_QUESTION', tourId: A, text: 'Can you check the water pressure?', plan: kitchenSink, source: 'plan' },
      { type: 'SEND_PLAN', tourId: A },
      { type: 'START_LIVE', tourId: A },
      { type: 'ADD_QUESTION', tourId: A, text: 'Is this window drafty in winter?', plan: livingWindow, source: 'live', video: { point: { x: 0.2, y: 0.5 }, time: 21 } },
      { type: 'FINISH_TOUR', tourId: A, duration: 34.52 },
    );
    const list = qs(s);
    expect(list.map((q) => [q.pinNumber, q.status])).toEqual([
      [1, 'answered'],
      [3, 'couldnt_verify'],
      [4, 'not_answered'],
    ]);
    const c = countQuestions(list);
    expect(c.answered + c.couldntVerify + c.notAnswered + c.open).toBe(c.total);
    expect(c).toMatchObject({ total: 3, answered: 1, couldntVerify: 1, notAnswered: 1, open: 0 });
  });
});

describe('follow-ups and comparison', () => {
  const done = () => {
    let s = run(createInitialState(), { type: 'ADD_QUESTION', tourId: A, text: 'Can you check the water pressure?', plan: kitchenSink, source: 'plan' }, { type: 'SEND_PLAN', tourId: A }, { type: 'START_LIVE', tourId: A });
    s = run(s, { type: 'ADD_QUESTION', tourId: A, text: 'Is this window drafty in winter?', plan: livingWindow, source: 'live', video: { point: { x: 0.2, y: 0.5 }, time: 21 } });
    return run(s, { type: 'FINISH_TOUR', tourId: A, duration: 34.52 });
  };

  it('request follow-up is sent once, keeps status, is not a new question', () => {
    let s = done();
    const k = qs(s).find((q) => q.sampleKey === 'water')!;
    const total = qs(s).length;
    s = run(s, { type: 'ADD_FOLLOWUP', target: 'question', id: k.id, text: '', kind: 'request', tourTime: null });
    s = run(s, { type: 'ADD_FOLLOWUP', target: 'question', id: k.id, text: '', kind: 'request', tourTime: null });
    expect(s.questions[k.id].followUps).toHaveLength(1);
    expect(s.questions[k.id].status).toBe('couldnt_verify');
    expect(qs(s)).toHaveLength(total);
  });

  it('blank typed follow-ups are rejected', () => {
    const s = done();
    const w = qs(s)[0];
    expect(run(s, { type: 'ADD_FOLLOWUP', target: 'question', id: w.id, text: '  ', kind: 'message', tourTime: null })).toBe(s);
  });

  it('comparison uses saved data and labels follow-ups only after sending', () => {
    let s = done();
    let rows = compareRows(s, [A, TOUR_B_ID]);
    const water = rows.find((r) => r.key === 'water')!;
    expect(water.cells[0][0]).toMatchObject({ source: 'couldnt_verify', followUpSent: false });
    expect(water.cells[1][0]).toMatchObject({ source: 'checked', text: 'Strong in the shower and kitchen sink' });
    expect(rows.find((r) => r.key === 'microwave')!.cells[1][0].source).toBe('not_asked');
    expect(rows.find((r) => r.key === 'microwave')!.cells[0][0]).toMatchObject({ source: 'checked', text: 'Yes, mounted above the stove' });
    expect(rows.find((r) => r.key === 'outlets')).toBeUndefined(); // neither tour asked
    const unanswered = rows.find((r) => r.key === 'unanswered')!.cells[0];
    expect(unanswered.map((c) => c.source)).toEqual(['couldnt_verify', 'not_answered']);
    const k = qs(s).find((q) => q.sampleKey === 'water')!;
    s = run(s, { type: 'ADD_FOLLOWUP', target: 'question', id: k.id, text: '', kind: 'request', tourTime: null });
    rows = compareRows(s, [A, TOUR_B_ID]);
    expect(rows.find((r) => r.key === 'water')!.cells[0][0].followUpSent).toBe(true);
  });

  it('compare selection only accepts two completed tours', () => {
    let s = done();
    s = run(s, { type: 'TOGGLE_COMPARE', tourId: 'tour-pine' });
    expect(s.compareSelection).toEqual([]);
    s = run(s, { type: 'TOGGLE_COMPARE', tourId: A }, { type: 'TOGGLE_COMPARE', tourId: TOUR_B_ID });
    expect(s.compareSelection).toEqual([A, TOUR_B_ID]);
    s = run(s, { type: 'TOGGLE_COMPARE', tourId: A });
    expect(s.compareSelection).toEqual([TOUR_B_ID]);
  });
});

describe('persistence', () => {
  it('round-trips through storage and does not re-seed deleted samples', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    let s = loadState(storage);
    s = run(s, { type: 'REMOVE_QUESTION', id: qs(s)[0].id });
    saveState(s, storage);
    const again = loadState(storage);
    expect(questionsForTour(again, A).map((q) => q.pinNumber)).toEqual([2]);
    mem.set(STORAGE_KEY, '{broken');
    expect(questionsForTour(loadState(storage), A)).toHaveLength(2);
  });

  it('reset restores the seed', () => {
    let s = run(createInitialState(), { type: 'REQUEST_NO_PLAN', tourId: A });
    s = run(s, { type: 'RESET' });
    expect(qs(s)).toHaveLength(2);
    expect(s.tours[A].stage).toBe('planning');
  });
});
