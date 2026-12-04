import {
  CHAT_AFTER_REQUEST,
  CHAT_SEED,
  GUIDE,
  LEGACY_OPTIONAL_SAMPLE_QUESTIONS,
  LEGACY_SEED_QUESTIONS,
  OPTIONAL_SAMPLE_QUESTIONS,
  SAMPLE_GUIDE_EVENTS,
  SAMPLE_OBSERVATIONS,
  SEED_QUESTIONS,
  TOUR_A_ID,
  buildSampleTourB,
  buildSampleTourC,
  buildTourA,
  slotById,
  TOUR_PRICE,
} from '../data/sampleData';
import { roomAnchor, locateOnPlan, planPoint } from '../data/floorPlan';
import { clockAt, formatTime, nowClock } from '../lib/time';
import { tourLayoutId } from './recording';

/** Start of a tour in minutes after midnight, from that tour's own schedule. */
const tourStart = (s: DemoState, tourId: string) => slotById(s.tours[tourId]?.slotId ?? '').startMinutes;
import type { ChatMessage, DemoState, Evidence, FollowUp, Point, Question, Tour } from './types';

/**
 * 2 = the real walkthrough replaced the stand-in clip for new tours. Version-1 saves load unchanged:
 * their tours keep mediaId 'tour-a-recording', so they keep the stand-in clip, its plan and timestamps.
 */
export const STATE_VERSION = 2;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

/** Exact-text match against configured sample questions (never keyword matching). */
export function matchSampleKey(roomId: string, text: string, layoutId = 'walkthrough'): { sampleKey: string; topic: Question['topic'] } | null {
  const n = norm(text);
  const legacy = layoutId === 'standin';
  for (const seed of legacy ? LEGACY_SEED_QUESTIONS : SEED_QUESTIONS) {
    if (seed.roomId === roomId && norm(seed.text) === n) return { sampleKey: seed.sampleKey, topic: seed.topic };
  }
  for (const opt of legacy ? LEGACY_OPTIONAL_SAMPLE_QUESTIONS : OPTIONAL_SAMPLE_QUESTIONS) {
    if (opt.roomId === roomId && opt.matchTexts.some((t) => norm(t) === n)) return { sampleKey: opt.sampleKey, topic: opt.topic };
  }
  return null;
}

export const isBlank = (s: string) => s.trim().length === 0;

export function createInitialState(nowIso = new Date().toISOString()): DemoState {
  const tourA = buildTourA(TOUR_A_ID);
  const questions: Record<string, Question> = {};
  for (const seed of SEED_QUESTIONS) {
    const id = `q-seed-${seed.sampleKey}`;
    questions[id] = {
      id,
      tourId: tourA.id,
      apartmentId: tourA.apartmentId,
      pinNumber: tourA.nextPinNumber++,
      text: seed.text,
      roomId: seed.roomId,
      spotLabel: seed.spotLabel,
      plan: planPoint(seed.px, seed.py),
      source: 'plan',
      video: null,
      createdAt: nowIso,
      status: 'to_check',
      sampleKey: seed.sampleKey,
      topic: seed.topic,
      focus: null,
      checkingAt: null,
      answer: null,
      guideMoment: null,
      reason: null,
      followUps: [],
    };
  }
  const b = buildSampleTourB(nowIso);
  const tourC = buildSampleTourC(nowIso);
  for (const q of b.questions) questions[q.id] = q;
  const evidence: Record<string, Evidence> = {};
  for (const e of b.evidence) evidence[e.id] = e;
  const chat: ChatMessage[] = CHAT_SEED.map((m, i) => ({ ...m, id: `chat-seed-${i}` }));
  return {
    version: STATE_VERSION,
    seededAt: nowIso,
    tours: { [tourA.id]: tourA, [b.tour.id]: b.tour, [tourC.id]: tourC },
    tourOrder: [tourA.id, b.tour.id, tourC.id],
    questions,
    observations: Object.fromEntries(b.observations.map((o) => [o.id, o])),
    evidence,
    chat,
    shortlist: [],
    compareSelection: [],
    selectedSlotId: 'sat14',
    idCounter: 1,
  };
}

export type Action =
  | { type: 'SELECT_SLOT'; slotId: string; tourId?: string }
  | {
      type: 'ADD_QUESTION';
      tourId: string;
      text: string;
      plan: Point;
      source: 'plan' | 'live';
      video?: { point: Point; time: number } | null;
      at?: string;
      /** live only: the room the video showed, when no exact plan spot was clicked */
      room?: string;
    }
  | { type: 'EDIT_QUESTION'; id: string; text: string }
  | { type: 'REMOVE_QUESTION'; id: string }
  | { type: 'RESTORE_QUESTION'; question: Question }
  | { type: 'SEND_PLAN'; tourId: string; at?: string }
  | { type: 'REQUEST_NO_PLAN'; tourId: string; at?: string }
  | { type: 'START_LIVE'; tourId: string }
  | { type: 'SET_LIVE_TIME'; tourId: string; time: number }
  | { type: 'FOCUS_QUESTION'; id: string; tourTime: number }
  | { type: 'CANCEL_FOCUS'; tourId: string }
  | { type: 'GUIDE_START_CHECKING'; id: string; tourTime: number }
  | { type: 'GUIDE_SEND_SAMPLE'; id: string; tourTime: number }
  | { type: 'GUIDE_ADD_OBSERVATION'; tourId: string; tourTime: number }
  | { type: 'ADD_FOLLOWUP'; target: 'question' | 'observation'; id: string; text: string; kind: 'message' | 'request'; tourTime: number | null; at?: string }
  | { type: 'END_TOUR_EARLY'; tourId: string; tourTime: number }
  | { type: 'FINISH_TOUR'; tourId: string; duration: number }
  | { type: 'NEW_TOUR'; apartmentId: string }
  | { type: 'TOGGLE_SHORTLIST'; apartmentId: string }
  | { type: 'TOGGLE_COMPARE'; tourId: string }
  | { type: 'SEND_CHAT'; text: string; at?: string }
  | { type: 'RESET'; at?: string };

const editable = (t: Tour | undefined) => !!t && (t.stage === 'planning' || t.stage === 'requested');

function nextId(s: DemoState, prefix: string): [string, number] {
  return [`${prefix}-${s.idCounter}`, s.idCounter + 1];
}

function setQ(s: DemoState, q: Question): DemoState {
  return { ...s, questions: { ...s.questions, [q.id]: q } };
}

function applySampleEvent(s: DemoState, q: Question, tourTime: number): DemoState {
  const ev = q.sampleKey ? SAMPLE_GUIDE_EVENTS[q.sampleKey] : undefined;
  if (!ev) return s;
  if (ev.kind === 'answer') {
    const evidence = { ...s.evidence };
    const ids: string[] = [];
    ev.evidence.forEach((e, i) => {
      const id = `ev-${q.id}-${i}`;
      evidence[id] = { ...e, id };
      ids.push(id);
    });
    const answered: Question = {
      ...q,
      status: 'answered',
      reason: null,
      answer: { text: ev.text, shortText: ev.shortText, by: GUIDE.name, at: clockAt(tourStart(s, q.tourId), tourTime), tourTime, moment: ev.moment, evidenceIds: ids },
    };
    return setQ({ ...s, evidence }, answered);
  }
  return setQ(s, { ...q, status: 'couldnt_verify', reason: ev.reason, answer: null, guideMoment: ev.moment });
}

function addObservation(s: DemoState, tourId: string, tourTime: number): DemoState {
  if (Object.values(s.observations).some((o) => o.tourId === tourId)) return s;
  const tour = s.tours[tourId];
  const SAMPLE_OBSERVATION = SAMPLE_OBSERVATIONS[tour ? tourLayoutId(tour) : 'walkthrough'] ?? SAMPLE_OBSERVATIONS.walkthrough;
  const id = `obs-${tourId}`;
  const evId = `ev-${id}`;
  return {
    ...s,
    evidence: {
      ...s.evidence,
      [evId]: { id: evId, kind: 'photo', image: SAMPLE_OBSERVATION.photo, caption: SAMPLE_OBSERVATION.title, time: SAMPLE_OBSERVATION.video.time },
    },
    observations: {
      ...s.observations,
      [id]: {
        id,
        tourId,
        title: SAMPLE_OBSERVATION.title,
        detail: SAMPLE_OBSERVATION.detail,
        roomId: SAMPLE_OBSERVATION.roomId,
        spotLabel: SAMPLE_OBSERVATION.spotLabel,
        plan: SAMPLE_OBSERVATION.plan,
        video: SAMPLE_OBSERVATION.video,
        by: GUIDE.name,
        at: clockAt(tourStart(s, tourId), Math.max(tourTime, SAMPLE_OBSERVATION.video.time)),
        evidenceIds: [evId],
        followUps: [],
      },
    },
  };
}

function notAnsweredReason(q: Question, early: boolean) {
  if (early) return 'You ended the tour before Aisha checked this.';
  const base = 'Aisha didn’t get to it before the tour moved on.';
  return q.source === 'live' && q.video ? `${base} You pointed at this spot at ${formatTime(q.video.time)} and saved it as a question.` : base;
}

export function reducer(s: DemoState, a: Action): DemoState {
  switch (a.type) {
    case 'SELECT_SLOT':
      // the slot belongs to the tour being planned; tours already requested keep theirs
      const draft = a.tourId ? s.tours[a.tourId] : undefined;
      if (draft && draft.stage !== 'planning') return s;
      return {
        ...s,
        selectedSlotId: a.slotId,
        tours: draft ? { ...s.tours, [draft.id]: { ...draft, slotId: a.slotId } } : s.tours,
      };

    case 'ADD_QUESTION': {
      const tour = s.tours[a.tourId];
      if (!tour || isBlank(a.text)) return s;
      if (a.source === 'plan' && !editable(tour)) return s;
      if (a.source === 'live' && tour.stage !== 'live') return s;
      const layoutId = tourLayoutId(tour);
      const loc = a.room && roomAnchor(a.room, layoutId) ? { roomId: a.room, spotLabel: null } : locateOnPlan(a.plan, layoutId);
      if (!loc) return s; // outside the apartment
      const [id, idCounter] = nextId(s, 'q');
      const text = a.text.trim();
      const match = matchSampleKey(loc.roomId, text, layoutId);
      const taken = match && Object.values(s.questions).some((q) => q.tourId === tour.id && q.sampleKey === match.sampleKey);
      const q: Question = {
        id,
        tourId: tour.id,
        apartmentId: tour.apartmentId,
        pinNumber: tour.nextPinNumber,
        text,
        roomId: loc.roomId,
        spotLabel: loc.spotLabel,
        plan: a.plan,
        source: a.source,
        video: a.video ?? null,
        createdAt: a.at ?? new Date().toISOString(),
        status: 'to_check',
        sampleKey: match && !taken ? match.sampleKey : null,
        topic: match && !taken ? match.topic : null,
        focus: null,
        checkingAt: null,
        answer: null,
        guideMoment: null,
        reason: null,
        followUps: [],
      };
      return {
        ...s,
        idCounter,
        tours: { ...s.tours, [tour.id]: { ...tour, nextPinNumber: tour.nextPinNumber + 1 } },
        questions: { ...s.questions, [id]: q },
      };
    }

    case 'EDIT_QUESTION': {
      const q = s.questions[a.id];
      if (!q || isBlank(a.text) || !editable(s.tours[q.tourId])) return s;
      const text = a.text.trim();
      const match = matchSampleKey(q.roomId, text, tourLayoutId(s.tours[q.tourId]));
      const taken = match && Object.values(s.questions).some((o) => o.id !== q.id && o.tourId === q.tourId && o.sampleKey === match.sampleKey);
      return setQ(s, { ...q, text, sampleKey: match && !taken ? match.sampleKey : null, topic: match && !taken ? match.topic : null });
    }

    case 'REMOVE_QUESTION': {
      const q = s.questions[a.id];
      if (!q || !editable(s.tours[q.tourId])) return s;
      const questions = { ...s.questions };
      delete questions[a.id];
      return { ...s, questions };
    }

    case 'RESTORE_QUESTION': {
      const t = s.tours[a.question.tourId];
      if (!editable(t) || s.questions[a.question.id]) return s;
      return setQ(s, a.question);
    }

    case 'SEND_PLAN':
    case 'REQUEST_NO_PLAN': {
      const tour = s.tours[a.tourId];
      if (!editable(tour)) return s;
      const at = a.at ?? new Date().toISOString();
      let questions = s.questions;
      if (a.type === 'REQUEST_NO_PLAN') {
        // A tour requested without a plan carries zero requests – unsent drafts are discarded.
        questions = Object.fromEntries(Object.entries(s.questions).filter(([, q]) => q.tourId !== tour.id));
      }
      const firstRequest = tour.stage === 'planning';
      const slot = slotById(tour.slotId);
      const chat = firstRequest
        ? [
            ...s.chat,
            { id: `chat-req-${tour.id}`, from: 'system' as const, text: `Tour requested · ${slot.long} · ${TOUR_PRICE}`, at: '', day: '' },
            { id: `chat-reply-${tour.id}`, ...CHAT_AFTER_REQUEST, day: '' },
          ]
        : s.chat;
      return {
        ...s,
        questions,
        chat,
        tours: {
          ...s.tours,
          [tour.id]: {
            ...tour,
            stage: 'requested',
            noPlan: a.type === 'REQUEST_NO_PLAN',
            planSentAt: a.type === 'SEND_PLAN' ? at : null,
            requestedAt: tour.requestedAt ?? at,
          },
        },
      };
    }

    case 'START_LIVE': {
      const tour = s.tours[a.tourId];
      if (!tour || tour.stage !== 'requested') return s;
      return { ...s, tours: { ...s.tours, [tour.id]: { ...tour, stage: 'live', liveTime: 0 } } };
    }

    case 'SET_LIVE_TIME': {
      const tour = s.tours[a.tourId];
      if (!tour || tour.stage !== 'live' || Math.abs(tour.liveTime - a.time) < 0.5) return s;
      return { ...s, tours: { ...s.tours, [tour.id]: { ...tour, liveTime: a.time } } };
    }

    case 'FOCUS_QUESTION': {
      const q = s.questions[a.id];
      const tour = q && s.tours[q.tourId];
      if (!q || !tour || tour.stage !== 'live') return s;
      return {
        ...setQ(s, { ...q, focus: { sentAt: clockAt(tourStart(s, q.tourId), a.tourTime, false), tourTime: a.tourTime } }),
        tours: { ...s.tours, [tour.id]: { ...tour, focusQuestionId: q.id } },
      };
    }

    case 'CANCEL_FOCUS': {
      const tour = s.tours[a.tourId];
      if (!tour || !tour.focusQuestionId) return s;
      return { ...s, tours: { ...s.tours, [tour.id]: { ...tour, focusQuestionId: null } } };
    }

    case 'GUIDE_START_CHECKING': {
      const q = s.questions[a.id];
      const tour = q && s.tours[q.tourId];
      if (!q || !tour || tour.stage !== 'live' || tour.focusQuestionId !== q.id || q.status !== 'to_check') return s;
      return setQ(s, { ...q, status: 'checking', checkingAt: clockAt(tourStart(s, q.tourId), a.tourTime, false) });
    }

    case 'GUIDE_SEND_SAMPLE': {
      const q = s.questions[a.id];
      const tour = q && s.tours[q.tourId];
      if (!q || !tour || tour.stage !== 'live' || q.status !== 'checking' || !q.sampleKey) return s;
      return applySampleEvent(s, q, a.tourTime);
    }

    case 'GUIDE_ADD_OBSERVATION': {
      const tour = s.tours[a.tourId];
      if (!tour || tour.stage !== 'live') return s;
      return addObservation(s, tour.id, a.tourTime);
    }

    case 'ADD_FOLLOWUP': {
      if (a.kind === 'message' && isBlank(a.text)) return s;
      const at = a.at ?? new Date().toISOString();
      const [id, idCounter] = nextId(s, 'fu');
      const ownerTour = a.target === 'question' ? s.questions[a.id]?.tourId : s.observations[a.id]?.tourId;
      const fu: FollowUp = { id, kind: a.kind, text: a.kind === 'message' ? a.text.trim() : '', sentAt: at, tourTime: a.tourTime };
      if (a.tourTime != null && ownerTour) fu.clock = clockAt(tourStart(s, ownerTour), a.tourTime, false);
      if (a.target === 'question') {
        const q = s.questions[a.id];
        if (!q) return s;
        if (a.kind === 'request' && (q.followUps.some((f) => f.kind === 'request') || (q.status !== 'not_answered' && q.status !== 'couldnt_verify'))) return s;
        return { ...setQ(s, { ...q, followUps: [...q.followUps, fu] }), idCounter };
      }
      const o = s.observations[a.id];
      if (!o) return s;
      if (a.kind === 'request') return s;
      return { ...s, idCounter, observations: { ...s.observations, [o.id]: { ...o, followUps: [...o.followUps, fu] } } };
    }

    case 'END_TOUR_EARLY': {
      const tour = s.tours[a.tourId];
      if (!tour || tour.stage !== 'live') return s;
      const questions = { ...s.questions };
      for (const q of Object.values(questions)) {
        if (q.tourId === tour.id && (q.status === 'to_check' || q.status === 'checking')) {
          questions[q.id] = { ...q, status: 'not_answered', reason: notAnsweredReason(q, true) };
        }
      }
      return { ...s, questions, tours: { ...s.tours, [tour.id]: { ...tour, stage: 'ended_early', focusQuestionId: null, endedAt: a.tourTime, liveTime: a.tourTime } } };
    }

    case 'FINISH_TOUR': {
      const tour = s.tours[a.tourId];
      if (!tour || tour.stage !== 'live') return s;
      let next = s;
      const mine = Object.values(s.questions)
        .filter((q) => q.tourId === tour.id)
        .sort((x, y) => x.pinNumber - y.pinNumber);
      for (const q of mine) {
        const cur = next.questions[q.id];
        if (cur.status !== 'to_check' && cur.status !== 'checking') continue;
        const ev = cur.sampleKey ? SAMPLE_GUIDE_EVENTS[cur.sampleKey] : undefined;
        if (ev) next = applySampleEvent(next, cur, Math.max(tour.liveTime, ev.moment.time));
        else next = setQ(next, { ...cur, status: 'not_answered', reason: notAnsweredReason(cur, false) });
      }
      next = addObservation(next, tour.id, tour.liveTime);
      return { ...next, tours: { ...next.tours, [tour.id]: { ...tour, stage: 'completed', focusQuestionId: null, endedAt: a.duration, liveTime: a.duration } } };
    }

    case 'NEW_TOUR': {
      const [n, idCounter] = nextId(s, 'tour');
      const id = `tour-${a.apartmentId}-${n}`;
      const t = buildTourA(id, s.selectedSlotId);
      return { ...s, idCounter, tours: { ...s.tours, [id]: t }, tourOrder: [id, ...s.tourOrder] };
    }

    case 'TOGGLE_SHORTLIST': {
      const has = s.shortlist.includes(a.apartmentId);
      return { ...s, shortlist: has ? s.shortlist.filter((x) => x !== a.apartmentId) : [...s.shortlist, a.apartmentId] };
    }

    case 'TOGGLE_COMPARE': {
      const t = s.tours[a.tourId];
      if (!t) return s;
      if (s.compareSelection.includes(a.tourId)) return { ...s, compareSelection: s.compareSelection.filter((x) => x !== a.tourId) };
      if (t.stage !== 'completed' || s.compareSelection.length >= 2) return s;
      return { ...s, compareSelection: [...s.compareSelection, a.tourId] };
    }

    case 'SEND_CHAT': {
      if (isBlank(a.text)) return s;
      const [id, idCounter] = nextId(s, 'chat');
      return { ...s, idCounter, chat: [...s.chat, { id, from: 'renter', text: a.text.trim(), at: a.at ?? nowClock(), day: '' }] };
    }

    case 'RESET':
      return createInitialState(a.at);
  }
}
