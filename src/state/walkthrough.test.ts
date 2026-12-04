// Regression tests for the real walkthrough video: the recording, plan,
// sample answers and timestamps must agree with each other; saves made with the removed stand-in clip load cleanly.
import { describe, expect, it } from 'vitest';
import { createInitialState, reducer, type Action } from './reducer';
import { questionsForTour } from './selectors';
import { loadState, STORAGE_KEY } from './persistence';
import { recordingEnd, tourMedia } from './recording';
import { FRAMES, MOMENTS, VIDEOS, WALKTHROUGH_VIDEO, roomSegments, shotAt } from '../data/media';
import { APARTMENTS, SAMPLE_GUIDE_EVENTS, SAMPLE_OBSERVATIONS, SEED_QUESTIONS, TOUR_A_ID, TOUR_B_ID } from '../data/sampleData';
import { LAYOUTS, locateOnPlan, planPoint } from '../data/floorPlan';
import type { DemoState } from './types';

const A = TOUR_A_ID;
const V = WALKTHROUGH_VIDEO;
const run = (s: DemoState, ...actions: Action[]) => actions.reduce(reducer, s);

describe('walkthrough recording', () => {
  it('uses the real file’s length, no stand-in label and no audio', () => {
    expect(V.duration).toBe(34.52); // ffprobe of public/media/video/tour-a-walkthrough.mp4
    expect(Object.keys(VIDEOS)).toEqual([V.id]); // the old stand-in clip is gone
    expect(V.hasAudio).toBe(false);
    expect(V.src).toMatch(/tour-a-walkthrough\.mp4$/);
  });

  it('has contiguous shots from 0 to the end, and room segments that return to rooms', () => {
    expect(V.shots[0].start).toBe(0);
    expect(V.shots.at(-1)!.end).toBe(V.duration);
    V.shots.slice(1).forEach((s, i) => expect(s.start).toBe(V.shots[i].end));
    const rooms = roomSegments(V).map((s) => s.roomId);
    expect(rooms).toEqual(['hallway', 'kitchen', 'dining', 'living', 'laundry', 'living', 'kitchen', 'living', 'bedroom']);
    expect(rooms).not.toContain('bath');
  });

  it('every moment exists in the video and is in the room it claims', () => {
    expect(shotAt(V, MOMENTS.windows.time).roomId).toBe('living');
    expect(shotAt(V, MOMENTS.microwave.time).roomId).toBe('kitchen');
    expect(shotAt(V, MOMENTS.tap.time).roomId).toBe('kitchen');
    expect(shotAt(V, MOMENTS.laundry.time).roomId).toBe('laundry');
    for (const key of ['windows', 'microwave', 'water']) {
      const ev = SAMPLE_GUIDE_EVENTS[key];
      expect(ev.moment.time).toBeLessThan(V.duration);
      expect(ev.checkFrom).toBeLessThanOrEqual(ev.moment.time);
      for (const p of [ev.moment.video]) expect(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1).toBe(true);
      if (ev.kind === 'answer') for (const e of ev.evidence) expect(e.time!).toBeLessThan(V.duration);
    }
    expect(SAMPLE_OBSERVATIONS.walkthrough.video.time).toBeLessThan(V.duration);
  });

  it('sample replies make no measured or old-apartment claims', () => {
    const text = JSON.stringify([SAMPLE_GUIDE_EVENTS.windows, SAMPLE_GUIDE_EVENTS.microwave, SAMPLE_GUIDE_EVENTS.water, SAMPLE_OBSERVATIONS.walkthrough]);
    expect(text).not.toMatch(/northeast|outlet|crack|maintenance|\d+\s?(ft|feet|in|inches|″|′)/i);
    expect(SAMPLE_GUIDE_EVENTS.water).toMatchObject({ kind: 'couldnt_verify', reason: 'The clip doesn’t show the tap running.' });
  });

  it('the listing and evidence only use frames from the walkthrough', () => {
    const apt = APARTMENTS.baltimore;
    const frames = Object.values(FRAMES) as string[];
    expect([apt.hero, ...apt.thumbs].every((src) => frames.includes(src))).toBe(true);
    for (const key of ['windows', 'microwave']) {
      const ev = SAMPLE_GUIDE_EVENTS[key];
      if (ev.kind === 'answer') expect(ev.evidence.every((e) => frames.includes(e.image))).toBe(true);
    }
    expect(frames).toContain(SAMPLE_OBSERVATIONS.walkthrough.photo);
  });
});

describe('approximate layout', () => {
  it('seeded pins and the observation land in the rooms and spots they describe', () => {
    for (const q of SEED_QUESTIONS) expect(locateOnPlan(planPoint(q.px, q.py))).toEqual({ roomId: q.roomId, spotLabel: q.spotLabel });
    expect(locateOnPlan(SAMPLE_OBSERVATIONS.walkthrough.plan)).toMatchObject({ roomId: 'laundry' });
  });

  it('draws no bathroom, hallway or other unseen room', () => {
    const ids = LAYOUTS.walkthrough.rooms.map((r) => r.id).sort();
    expect(ids).toEqual(['bedroom', 'dining', 'kitchen', 'laundry', 'living']);
  });

  it('a full tour answers both seeded questions and can’t verify the water pressure', () => {
    const s = run(
      createInitialState(),
      { type: 'ADD_QUESTION', tourId: A, text: 'Can you check the water pressure?', plan: planPoint(599, 366), source: 'plan' },
      { type: 'ADD_QUESTION', tourId: A, text: 'Are the windows big?', plan: planPoint(400, 30), source: 'plan' },
      { type: 'SEND_PLAN', tourId: A },
      { type: 'START_LIVE', tourId: A },
      { type: 'FINISH_TOUR', tourId: A, duration: V.duration },
    );
    const byText = Object.fromEntries(questionsForTour(s, A).map((q) => [q.text, q]));
    expect(byText['How big are the windows in the living room?'].answer?.moment?.time).toBe(MOMENTS.windows.time);
    expect(byText['Is there a microwave above the stove?'].answer?.shortText).toBe('Yes, mounted above the stove');
    expect(byText['Can you check the water pressure?']).toMatchObject({ status: 'couldnt_verify', guideMoment: { time: MOMENTS.tap.time } });
    // similar wording to a seeded question never borrows its answer
    expect(byText['Are the windows big?']).toMatchObject({ status: 'not_answered', sampleKey: null, answer: null });
    expect(recordingEnd(s.tours[A], tourMedia(s.tours[A])!)).toBe(V.duration);
  });
});

describe('saves made with the removed stand-in clip', () => {
  /** A version-2 save whose Baltimore tour finished with the old stand-in clip (mediaId 'tour-a-recording'). */
  function standinSave() {
    const s = run(createInitialState(), { type: 'TOGGLE_SHORTLIST', apartmentId: 'baltimore' }, { type: 'TOGGLE_COMPARE', tourId: TOUR_B_ID });
    s.version = 2;
    s.tours[A] = { ...s.tours[A], mediaId: 'tour-a-recording', stage: 'completed', endedAt: 150, liveTime: 150, slotId: 'thu12' };
    for (const id of Object.keys(s.questions)) if (s.questions[id].tourId === A) delete s.questions[id];
    s.questions['q-seed-window'] = {
      id: 'q-seed-window', tourId: A, apartmentId: 'baltimore', pinNumber: 1, text: 'Which direction does this face?', roomId: 'bedroom',
      spotLabel: 'window', plan: planPoint(245, 24), source: 'plan', video: null, createdAt: '', status: 'answered', sampleKey: 'window',
      topic: 'light', focus: null, checkingAt: null, guideMoment: null, reason: null, followUps: [],
      answer: { text: 'Faces northeast', shortText: 'Faces northeast', by: 'Aisha R.', at: '10:01 AM', tourTime: 65, moment: { time: 65, video: { x: 0.5, y: 0.4 } }, evidenceIds: ['ev-old'] },
    };
    s.evidence['ev-old'] = { id: 'ev-old', kind: 'moment', image: 'old.jpg', caption: 'old', time: 65 };
    s.observations['obs-old'] = { ...Object.values(s.observations)[0], id: 'obs-old', tourId: A };
    s.compareSelection = [A, TOUR_B_ID];
    return s;
  }
  const load = (state: unknown) => loadState({ getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(state) : null) });

  it('loads without crashing and gives the Baltimore tour a fresh start on the walkthrough', () => {
    const loaded = load(standinSave());
    expect(loaded.version).toBe(3);
    const tour = loaded.tours[A];
    expect(tour.mediaId).toBe(V.id);
    expect(tour.stage).toBe('planning');
    expect(tourMedia(tour)).toBe(V);
    expect(questionsForTour(loaded, A).map((q) => q.id).sort()).toEqual(['q-seed-microwave', 'q-seed-windows']);
    expect(loaded.questions['q-seed-window']).toBeUndefined();
    expect(loaded.evidence['ev-old']).toBeUndefined();
    expect(loaded.observations['obs-old']).toBeUndefined();
    expect(loaded.compareSelection).toEqual([TOUR_B_ID]);
    expect(loaded.tourOrder[0]).toBe(A);
  });

  it('keeps everything else: the sample tours, shortlist and other saved data', () => {
    const before = standinSave();
    const loaded = load(before);
    expect(loaded.tours[TOUR_B_ID]).toEqual(before.tours[TOUR_B_ID]);
    expect(loaded.shortlist).toEqual(['baltimore']);
    expect(questionsForTour(loaded, TOUR_B_ID)).toEqual(questionsForTour(before, TOUR_B_ID));
  });

  it('leaves saves without the stand-in clip exactly as they were', () => {
    const s = run(createInitialState(), { type: 'SEND_PLAN', tourId: A }, { type: 'START_LIVE', tourId: A }, { type: 'FINISH_TOUR', tourId: A, duration: V.duration });
    const loaded = load({ ...s, version: 2 });
    expect(loaded.tours[A]).toEqual(s.tours[A]);
    expect(questionsForTour(loaded, A)).toEqual(questionsForTour(s, A));
  });
});

describe('request without a plan', () => {
  it('numbers the first live question 1, not 3', () => {
    const s = run(createInitialState(), { type: 'REQUEST_NO_PLAN', tourId: A }, { type: 'START_LIVE', tourId: A });
    expect(questionsForTour(s, A)).toHaveLength(0);
    expect(s.tours[A].nextPinNumber).toBe(1);
    const next = run(s, { type: 'ADD_QUESTION', tourId: A, text: 'Is there a door code?', plan: planPoint(330, 120), source: 'live', video: { point: { x: 0.5, y: 0.5 }, time: 13 } });
    expect(questionsForTour(next, A).map((q) => q.pinNumber)).toEqual([1]);
    expect(next.tours[A].nextPinNumber).toBe(2);
  });

  it('a sent plan keeps counting after its pins', () => {
    const s = run(createInitialState(), { type: 'SEND_PLAN', tourId: A });
    expect(s.tours[A].nextPinNumber).toBe(3);
  });
});

describe('saved no-plan tours from before the fix', () => {
  it('load with the next question numbered 1', () => {
    const s = run(createInitialState(), { type: 'REQUEST_NO_PLAN', tourId: A });
    const old = { ...s, tours: { ...s.tours, [A]: { ...s.tours[A], nextPinNumber: 3 } } };
    const loaded = loadState({ getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(old) : null) });
    expect(loaded.tours[A].nextPinNumber).toBe(1);
  });
});
