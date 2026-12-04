import { layoutById, roomName } from '../data/floorPlan';
import { APARTMENTS, slotById, type ApartmentId } from '../data/sampleData';
import { formatTime } from '../lib/time';
import { questionMoment, recordingEnd, tourLayoutId, tourMedia } from './recording';
import type { DemoState, Evidence, Observation, Question, Tour } from './types';

export const questionsForTour = (s: DemoState, tourId: string): Question[] =>
  Object.values(s.questions)
    .filter((q) => q.tourId === tourId)
    .sort((a, b) => a.pinNumber - b.pinNumber);

export const observationsForTour = (s: DemoState, tourId: string): Observation[] =>
  Object.values(s.observations).filter((o) => o.tourId === tourId);

export type Counts = { total: number; answered: number; couldntVerify: number; notAnswered: number; open: number };

/** All counts are derived – answered + couldn't verify + not answered + open === total. */
export function countQuestions(qs: Question[]): Counts {
  const c = { total: qs.length, answered: 0, couldntVerify: 0, notAnswered: 0, open: 0 };
  for (const q of qs) {
    if (q.status === 'answered') c.answered++;
    else if (q.status === 'couldnt_verify') c.couldntVerify++;
    else if (q.status === 'not_answered') c.notAnswered++;
    else c.open++;
  }
  return c;
}

export const needsAttention = (qs: Question[]) => qs.filter((q) => q.status === 'couldnt_verify' || q.status === 'not_answered');

export const hasRequestedFollowUp = (q: Question) => q.followUps.some((f) => f.kind === 'request');
export const hasAnyFollowUp = (q: { followUps: { kind: string }[] }) => q.followUps.length > 0;

/** The tour the apartment page / "My tours" should continue with (most recent for that apartment). */
export function currentTourFor(s: DemoState, apartmentId: string): Tour | undefined {
  return s.tourOrder.map((id) => s.tours[id]).find((t) => t && t.apartmentId === apartmentId && !t.isSample);
}

export function tourPath(t: Tour): string {
  switch (t.stage) {
    case 'planning':
      return `/tours/${t.id}/plan`;
    case 'requested':
      return t.noPlan || !t.planSentAt ? `/tours/${t.id}/requested` : `/tours/${t.id}/plan`;
    case 'live':
      return `/tours/${t.id}/live`;
    case 'ended_early':
      return `/tours/${t.id}/ended`;
    case 'completed':
      return `/tours/${t.id}/review`;
  }
}

export type RoomSummary = {
  roomId: string;
  name: string;
  questions: Question[];
  observations: Observation[];
  counts: Counts;
  clipCount: number;
};

export function roomSummaries(s: DemoState, tourId: string): RoomSummary[] {
  const qs = questionsForTour(s, tourId);
  const obs = observationsForTour(s, tourId);
  const tour = s.tours[tourId];
  const layout = layoutById(tour ? tourLayoutId(tour) : undefined);
  return [...layout.rooms, ...(layout.outside ?? [])].map((r) => {
    const rq = qs.filter((q) => q.roomId === r.id);
    const ro = obs.filter((o) => o.roomId === r.id);
    const clipCount = rq.filter((q) => q.answer?.moment || q.guideMoment || q.video).length + ro.length;
    return { roomId: r.id, name: r.name, questions: rq, observations: ro, counts: countQuestions(rq), clipCount };
  }).filter((r) => r.questions.length || r.observations.length);
}

export const evidenceFor = (s: DemoState, ids: string[]): Evidence[] => ids.map((id) => s.evidence[id]).filter(Boolean);

export type CompareCell = {
  text: string;
  source: 'listing' | 'checked' | 'not_asked' | 'not_answered' | 'couldnt_verify' | 'observation' | 'none' | 'open';
  reason?: string | null;
  evidence?: { label: string; to: string; kind: 'photo' | 'moment' } | null;
  followUpSent?: boolean;
  question?: Question;
};

export type CompareRow = { key: string; label: string; cells: CompareCell[][] };

function topicCell(s: DemoState, tour: Tour, topic: Question['topic']): CompareCell {
  const q = questionsForTour(s, tour.id).find((x) => x.topic === topic);
  if (!q) return { text: 'Not asked on this tour', source: 'not_asked' };
  return questionCell(s, tour, q, true);
}

/** Link to the question's saved moment in the recording, if one exists. Never invented. */
function momentLink(tour: Tour, q: Question): CompareCell['evidence'] {
  const media = tourMedia(tour);
  const moment = media && questionMoment(q, recordingEnd(tour, media));
  if (!moment) return null;
  return { label: `View moment ${formatTime(moment.time)}`, to: `/tours/${tour.id}/moment/q/${q.id}?from=compare`, kind: 'moment' };
}

function questionCell(s: DemoState, tour: Tour, q: Question, useShort: boolean): CompareCell {
  const followUpSent = hasAnyFollowUp(q);
  const base = { followUpSent, question: q };
  if (q.status === 'answered' && q.answer) {
    const photo = evidenceFor(s, q.answer.evidenceIds)[0];
    // a sample tour without video only has stills, so never call those a "moment"
    const stillLink: CompareCell['evidence'] = photo
      ? { label: photo.kind === 'photo' ? 'View photo' : 'View still', to: `/evidence/${photo.id}?from=compare`, kind: 'photo' }
      : null;
    return { ...base, text: useShort ? q.answer.shortText : q.text, source: 'checked', evidence: momentLink(tour, q) ?? stillLink };
  }
  if (q.status === 'couldnt_verify' || q.status === 'not_answered') {
    return { ...base, text: q.text, source: q.status, reason: q.reason, evidence: momentLink(tour, q) };
  }
  return { ...base, text: q.text, source: 'open' };
}

export function compareRows(s: DemoState, tourIds: string[]): CompareRow[] {
  const tours = tourIds.map((id) => s.tours[id]).filter(Boolean);
  const apt = (t: Tour) => APARTMENTS[t.apartmentId as ApartmentId];
  const row = (key: string, label: string, f: (t: Tour) => CompareCell[]): CompareRow => ({ key, label, cells: tours.map(f) });
  const asked = (topic: Question['topic']) => tours.some((t) => questionsForTour(s, t.id).some((q) => q.topic === topic));
  // a topic row only appears if one of the two tours actually asked about it
  const topicRow = (topic: NonNullable<Question['topic']>, label: string) => (asked(topic) ? [row(topic, label, (t) => [topicCell(s, t, topic)])] : []);
  return [
    row('rent', 'Rent & distance to Penn (sample listings)', (t) => [{ text: `${apt(t).rentShort} · ${apt(t).walkShort}`, source: 'listing' }]),
    ...topicRow('light', 'Windows & natural light'),
    ...topicRow('microwave', 'Microwave'),
    ...topicRow('outlets', 'Outlets near the desk'),
    ...topicRow('water', 'Water pressure'),
    row('obs', 'Guide observations', (t) => {
      const obs = observationsForTour(s, t.id);
      if (!obs.length) return [{ text: 'None added on this tour', source: 'none' }];
      return obs.map((o) => ({
        text: o.title,
        source: 'observation' as const,
        evidence: o.evidenceIds[0] ? { label: 'View photo', to: `/evidence/${o.evidenceIds[0]}?from=compare`, kind: 'photo' as const } : null,
        followUpSent: o.followUps.length > 0,
      }));
    }),
    row('unanswered', 'Unanswered questions', (t) => {
      const un = needsAttention(questionsForTour(s, t.id));
      if (!un.length) {
        const total = questionsForTour(s, t.id).length;
        return [{ text: total ? 'None — every question was answered' : 'None — no questions were asked on this tour', source: total ? 'checked' : 'none' }];
      }
      return un.map((q) => {
        const c = questionCell(s, t, q, false);
        return { ...c, text: `${roomName(q.roomId)} — ${q.text}` };
      });
    }),
  ];
}

/** e.g. "3 pinned requests: window, wall by desk, sink" */
export function requestSummary(state: DemoState, tourId: string) {
  const questions = questionsForTour(state, tourId);
  if (!questions.length) return 'None yet — add them on the floor plan';
  const spots = questions.map((q) => q.spotLabel ?? roomName(q.roomId).toLowerCase());
  return `${questions.length} pinned ${questions.length === 1 ? 'request' : 'requests'}: ${spots.join(', ')}`;
}

/** The tour's own schedule — the single source for every date and clock time shown for it. */
export const tourSlot = (t: Tour) => slotById(t.slotId);
/** "Recorded …" only for tours that have a recording; the photo-only sample tour was just toured. */
export const recordedLabel = (t: Tour) => `${t.mediaId ? 'Recorded' : 'Toured'} ${tourSlot(t).date}`;
export const toursFor = (s: DemoState, apartmentId: string) =>
  s.tourOrder.map((id) => s.tours[id]).filter((t) => t && t.apartmentId === apartmentId);
