// Sample content from the Figma page "hi-fi iteration 3 - renter only".
// Screens read everything from here so the data can be swapped without touching UI code.
import { FRAMES, LEGACY_MOMENTS, MOMENTS, PHOTOS, TOUR_A_VIDEO } from './media';
import { planPoint } from './floorPlan';
import type { ChatMessage, DemoState, Evidence, Observation, Question, Tour } from '../state/types';

// The renter's name is only ever read from here (never saved into browser data), so renaming
// updates every screen, including sessions that were saved under the old name.
export const RENTER = { name: 'Justin', initial: 'J' };

export const GUIDE = {
  id: 'aisha',
  name: 'Aisha R.',
  firstName: 'Aisha',
  initials: 'AR',
  bio: 'Penn grad student · lives in Spruce Hill',
  rating: '4.9',
  tours: 31,
  replies: 'replies in ~1 hr',
  chatSubtitle: 'Local guide · Spruce Hill · usually replies in ~1 hr',
  review: { quote: '“Filmed exactly what I asked and answered fast.”', by: 'Wei · incoming Penn student' },
};

export type ListingRow = { label: string; value: string | null; source: 'listing' | 'unchecked'; checkKey?: string };

export const APARTMENTS = {
  baltimore: {
    id: 'baltimore',
    hasListing: true,
    title: '1BR · Baltimore Ave & 42nd St, Apt 3R',
    shortTitle: '1BR Baltimore Ave & 42nd St',
    compareTitle: '1BR · Baltimore Ave & 42nd St, Apt 3R',
    rent: '$1,450/month',
    rentShort: '$1,450/mo',
    walk: '~14 min walk to Penn',
    walkShort: '~14 min walk',
    area: 'Spruce Hill, Philadelphia',
    areaShort: 'Spruce Hill',
    layout: '1 bed · 1 bath',
    /** frames from the walkthrough video — there is no exterior shot of this building */
    hero: FRAMES.livingWide,
    thumbs: [FRAMES.bedroom, FRAMES.microwave],
    heroAlt: 'Living room with large windows (frame from the walkthrough video)',
    thumbAlts: ['Bedroom (frame from the walkthrough video)', 'Kitchen with the microwave above the stove (frame from the walkthrough video)'],
    sections: [
      {
        title: 'Apartment',
        icon: 'home',
        rows: [
          { label: 'Rent', value: '$1,450/month', source: 'listing' },
          { label: 'Layout', value: '1 bed, 1 bath', source: 'listing' },
          { label: 'Living-room windows', value: null, source: 'unchecked', checkKey: 'windows' },
          { label: 'Microwave', value: null, source: 'unchecked', checkKey: 'microwave' },
        ],
      },
      {
        title: 'Building',
        icon: 'layers',
        rows: [
          { label: 'Laundry', value: 'In-unit washer and dryer', source: 'listing' },
          { label: 'Roof deck', value: 'Mentioned in the listing', source: 'listing' },
          { label: 'Roof deck access', value: null, source: 'unchecked' },
        ],
      },
      {
        title: 'Neighborhood',
        icon: 'pin',
        rows: [
          { label: 'Groceries', value: '2 blocks away on Baltimore Ave', source: 'listing' },
          { label: 'Walk to Penn', value: '~14 min (sample estimate)', source: 'listing' },
          { label: 'Noise at night', value: null, source: 'unchecked' },
        ],
      },
    ] as { title: string; icon: 'home' | 'layers' | 'pin'; rows: ListingRow[] }[],
  },
  chestnut: {
    id: 'chestnut',
    hasListing: false,
    title: '1BR · 4205 Chestnut St, Apt 2',
    shortTitle: '1BR 4205 Chestnut St',
    compareTitle: '1BR · 4205 Chestnut St, Apt 2',
    rent: '$1,375/month',
    rentShort: '$1,375/mo',
    walk: '~18 min walk to Penn',
    walkShort: '~18 min walk',
    area: 'Spruce Hill, Philadelphia',
    areaShort: 'Spruce Hill',
    layout: '1 bed · 1 bath',
    hero: PHOTOS.bChestnut,
    thumbs: [],
    heroAlt: '',
    thumbAlts: [],
    sections: [],
  },
  pine: {
    id: 'pine',
    hasListing: false,
    title: 'Studio · 3900 Pine St',
    shortTitle: 'Studio 3900 Pine St',
    compareTitle: 'Studio · 3900 Pine St',
    rent: '',
    rentShort: '',
    walk: '',
    walkShort: '',
    area: '',
    areaShort: '',
    layout: '',
    hero: PHOTOS.cPine,
    thumbs: [],
    heroAlt: '',
    thumbAlts: [],
    sections: [],
  },
} as const;
export type ApartmentId = keyof typeof APARTMENTS;

/**
 * Tour schedules. Each tour stores its own slotId; every date and clock time shown for a tour
 * (plan, confirmation, chat, live tour, answers, review, My tours) is derived from its slot.
 * `startMinutes` is minutes after midnight; clock times during the tour are start + elapsed video time.
 */
export type Slot = { id: string; label: string; date: string; time: string; long: string; planLabel: string; startMinutes: number; bookable: boolean };

const slot = (id: string, label: string, date: string, time: string, startMinutes: number, bookable = true): Slot => ({
  id, label, date, time, long: `${date} · ${time}`, planLabel: `${date}, ${time}`, startMinutes, bookable,
});

export const ALL_SLOTS: Slot[] = [
  slot('thu12', 'Thu 12 · 4 PM', 'Thu, Nov 12', '4:00 PM', 16 * 60),
  slot('sat14', 'Sat 14 · 10 AM', 'Sat, Nov 14', '10:00 AM', 10 * 60),
  slot('sun15', 'Sun 15 · 1 PM', 'Sun, Nov 15', '1:00 PM', 13 * 60),
  // when the finished sample tour of 4205 Chestnut St took place (not bookable)
  slot('chestnut-thu12', 'Thu 12 · 2 PM', 'Thu, Nov 12', '2:00 PM', 14 * 60, false),
];
/** Aisha's open times for the Baltimore Ave tour (Figma apartment page). */
export const SLOTS = ALL_SLOTS.filter((s) => s.bookable);
export const DEFAULT_SLOT_ID = 'sat14';
export const slotById = (id: string) => ALL_SLOTS.find((s) => s.id === id) ?? ALL_SLOTS[1];
export const TOUR_PRICE = '$30';

/**
 * Seeded questions for the walkthrough apartment. Pin coordinates are plan pixels of the approximate
 * layout (floorPlan.ts). `sampleKey` links a question to the simulated guide events below.
 */
export const SEED_QUESTIONS = [
  { sampleKey: 'windows', text: 'How big are the windows in the living room?', roomId: 'living', spotLabel: 'window', px: 435, py: 26, topic: 'light' as const },
  { sampleKey: 'microwave', text: 'Is there a microwave above the stove?', roomId: 'kitchen', spotLabel: 'stove', px: 599, py: 306, topic: 'microwave' as const },
];

/**
 * Optional sample question that is NOT seeded (Figma P2 adds it in the kitchen).
 * A renter question gets this sample response only if it is in the Kitchen and its text is
 * exactly one of `matchTexts` (case/punctuation-insensitive) — no keyword matching.
 */
export const OPTIONAL_SAMPLE_QUESTIONS = [
  {
    sampleKey: 'water',
    roomId: 'kitchen',
    topic: 'water' as const,
    matchTexts: ['Can you check the water pressure?', 'can u check the water pressure?'],
  },
];

/** Questions seeded for the old stand-in apartment — only matched for tours saved with that recording. */
export const LEGACY_SEED_QUESTIONS = [
  { sampleKey: 'window', text: 'Which direction does this face?', roomId: 'bedroom', topic: 'light' as const },
  { sampleKey: 'outlets', text: 'Are there outlets here for my desk?', roomId: 'bedroom', topic: 'outlets' as const },
];
export const LEGACY_OPTIONAL_SAMPLE_QUESTIONS = [
  { sampleKey: 'kitchen', roomId: 'kitchen', topic: 'water' as const, matchTexts: OPTIONAL_SAMPLE_QUESTIONS[0].matchTexts },
];

/** `checkFrom` is where the camera reaches that spot, so "starts checking" can move the feed there. */
export type SampleGuideEvent =
  | {
      kind: 'answer';
      checkFrom: number;
      text: string;
      shortText: string;
      moment: { time: number; video: { x: number; y: number } };
      evidence: Omit<Evidence, 'id'>[];
    }
  | { kind: 'couldnt_verify'; checkFrom: number; reason: string; moment: { time: number; video: { x: number; y: number } } };

/**
 * What simulated Aisha does for each sample question. Nothing else ever gets an answer.
 * Every reply is something the walkthrough frames actually show; nothing was measured.
 */
export const SAMPLE_GUIDE_EVENTS: Record<string, SampleGuideEvent> = {
  windows: {
    checkFrom: MOMENTS.windows.checkFrom,
    kind: 'answer',
    text: 'They’re large — tall panes that run nearly floor to ceiling along the living-room wall, with an open city view. I didn’t measure them.',
    shortText: 'Large, nearly floor to ceiling (not measured)',
    moment: { time: MOMENTS.windows.time, video: MOMENTS.windows.video },
    evidence: [
      { kind: 'photo', image: FRAMES.windows, caption: 'Living-room windows · frame at 0:20', time: MOMENTS.windows.time },
      { kind: 'moment', image: FRAMES.livingWide, caption: 'Living room and windows from the dining area', time: 13 },
    ],
  },
  microwave: {
    checkFrom: MOMENTS.microwave.checkFrom,
    kind: 'answer',
    text: 'Yes — a stainless microwave is mounted right above the stove.',
    shortText: 'Yes, mounted above the stove',
    moment: { time: MOMENTS.microwave.time, video: MOMENTS.microwave.video },
    evidence: [
      { kind: 'photo', image: FRAMES.microwave, caption: 'Microwave above the stove · frame at 0:18', time: MOMENTS.microwave.time },
      { kind: 'moment', image: FRAMES.microwave, caption: 'Kitchen · stove and microwave', time: MOMENTS.microwave.time },
    ],
  },
  water: {
    checkFrom: MOMENTS.tap.checkFrom,
    kind: 'couldnt_verify',
    reason: 'The clip doesn’t show the tap running.',
    moment: { time: MOMENTS.tap.time, video: MOMENTS.tap.video },
  },

  // ── legacy stand-in apartment (tours saved before the walkthrough was added) ──
  window: {
    checkFrom: LEGACY_MOMENTS.window.checkFrom,
    kind: 'answer',
    text: 'Faces northeast — direct morning sun, quiet side street. Checked with my phone compass.',
    shortText: 'Faces northeast — morning sun.',
    moment: { time: LEGACY_MOMENTS.window.time, video: LEGACY_MOMENTS.window.video },
    evidence: [
      { kind: 'photo', image: PHOTOS.evWindowView, caption: 'View from the bedroom window', time: LEGACY_MOMENTS.window.time },
      { kind: 'moment', image: PHOTOS.aBedroom, caption: 'Bedroom window', time: LEGACY_MOMENTS.window.time },
    ],
  },
  outlets: {
    checkFrom: LEGACY_MOMENTS.outlets.checkFrom,
    kind: 'answer',
    text: 'Yes — two outlets about 3 ft apart, both working (tested with a charger).',
    shortText: 'Two outlets about 3 ft apart, both working',
    moment: { time: LEGACY_MOMENTS.outlets.time, video: LEGACY_MOMENTS.outlets.video },
    evidence: [
      { kind: 'photo', image: PHOTOS.evOutlets, caption: 'Outlets on the bedroom wall by the desk', time: LEGACY_MOMENTS.outlets.time },
      { kind: 'moment', image: PHOTOS.evOutlets, caption: 'Bedroom wall by desk', time: LEGACY_MOMENTS.outlets.time },
    ],
  },
  kitchen: {
    checkFrom: LEGACY_MOMENTS.kitchen.checkFrom,
    kind: 'couldnt_verify',
    reason: 'Building water was off for maintenance during the tour. Aisha offered to send a clip later.',
    moment: { time: LEGACY_MOMENTS.kitchen.time, video: LEGACY_MOMENTS.kitchen.video },
  },
};

export type SampleObservation = {
  title: string;
  detail: string;
  roomId: string;
  spotLabel: string;
  plan: { x: number; y: number };
  video: { point: { x: number; y: number }; time: number };
  photo: string;
};

/** Aisha's unprompted observation (Figma L1e/L1f), per floor plan. Only appears after the simulated action. */
export const SAMPLE_OBSERVATIONS: Record<string, SampleObservation> = {
  walkthrough: {
    title: 'Stacked washer and dryer in the closet',
    detail: 'The closet off the dining area holds a stacked washer and dryer.',
    roomId: 'laundry',
    spotLabel: 'washer & dryer',
    plan: planPoint(210, 312),
    video: { point: MOMENTS.laundry.video, time: MOMENTS.laundry.time },
    photo: FRAMES.laundry,
  },
  standin: {
    title: 'Small crack in the window frame',
    detail: 'Hairline crack along the lower left corner of the frame.',
    roomId: 'living',
    spotLabel: 'window frame',
    plan: planPoint(148, 466),
    video: { point: LEGACY_MOMENTS.windowCrack.video, time: LEGACY_MOMENTS.windowCrack.time },
    photo: PHOTOS.evWindowCrack,
  },
};
export const SAMPLE_OBSERVATION = SAMPLE_OBSERVATIONS.walkthrough;

export const CHAT_SEED: Omit<ChatMessage, 'id'>[] = [
  { from: 'renter', text: 'Hi Aisha! The listing mentions a roof deck. Could you check whether tenants can actually use it?', at: '3:10 PM', day: 'Monday, Nov 9' },
  { from: 'guide', text: 'Sure — I’ll ask the building manager and film the roof door while I’m there.', at: '3:24 PM', day: 'Monday, Nov 9' },
  { from: 'renter', text: 'Thanks! When could you do the tour?', at: '3:25 PM', day: 'Monday, Nov 9' },
  { from: 'guide', text: 'Any of my open times this week work. Pick one in the request and I’ll confirm.', at: '3:31 PM', day: 'Monday, Nov 9' },
];
/** Sample guide reply shown after the tour request (Figma 4b). */
export const CHAT_AFTER_REQUEST = { from: 'guide' as const, text: 'Got it — I’ll confirm shortly.', at: '3:42 PM' };

// The second, already-finished tour used in the comparison (Figma C2 / EB1 / EB2).
export const TOUR_B_ID = 'tour-chestnut';
export const TOUR_C_ID = 'tour-pine';

export function buildSampleTourB(now: string) {
  const tour: Tour = {
    id: TOUR_B_ID,
    apartmentId: 'chestnut',
    guideId: GUIDE.id,
    stage: 'completed',
    slotId: 'chestnut-thu12',
    noPlan: false,
    planSentAt: now,
    requestedAt: now,
    nextPinNumber: 4,
    focusQuestionId: null,
    liveTime: 0,
    endedAt: null,
    mediaId: null, // no video file supplied for this sample tour
    isSample: true,
  };
  const evidence: Evidence[] = [
    { id: 'ev-b-light', kind: 'photo', image: PHOTOS.bChestnut, caption: 'Natural light · main room', time: null, timeLabel: 'sample tour photo · Thu, Nov 12' },
    { id: 'ev-b-water', kind: 'moment', image: PHOTOS.evFaucet, caption: 'Water pressure · kitchen sink', time: null, timeLabel: 'sample tour still · no video for this tour' },
  ];
  const q = (id: string, pin: number, text: string, roomId: string, topic: Question['topic']): Question => ({
    id, tourId: TOUR_B_ID, apartmentId: 'chestnut', pinNumber: pin, text, roomId, spotLabel: null,
    plan: { x: 0.5, y: 0.5 }, source: 'plan', video: null, createdAt: now, status: 'answered',
    sampleKey: null, topic, focus: null, checkingAt: null, answer: null, guideMoment: null, reason: null, followUps: [],
  });
  const qLight = q('q-b-light', 1, 'How much natural light does the main room get?', 'living', 'light');
  qLight.answer = { text: 'West-facing windows. Bright in the afternoon, dim before noon.', shortText: 'Faces west — afternoon sun, dim before noon', by: GUIDE.name, at: '2:20 PM', tourTime: 0, moment: null, evidenceIds: ['ev-b-light'] };
  const qWater = q('q-b-water', 2, 'Can you check the water pressure?', 'kitchen', 'water');
  qWater.answer = { text: 'Strong flow at the kitchen sink and in the shower.', shortText: 'Strong in the shower and kitchen sink', by: GUIDE.name, at: '2:31 PM', tourTime: 0, moment: null, evidenceIds: ['ev-b-water'] };
  const qLaundry = q('q-b-laundry', 3, 'Is there laundry in the building?', 'entry', 'laundry');
  qLaundry.status = 'couldnt_verify';
  qLaundry.reason = 'Laundry room was locked';
  const obs: Observation = {
    id: 'obs-b-radiator', tourId: TOUR_B_ID, title: 'Bedroom radiator knob is loose', detail: 'The knob turns freely — may need a repair before move-in.',
    roomId: 'bedroom', spotLabel: 'radiator', plan: { x: 0.2, y: 0.2 }, video: { point: { x: 0.5, y: 0.5 }, time: 0 },
    by: GUIDE.name, at: '2:26 PM', evidenceIds: [], followUps: [],
  };
  return { tour, evidence, questions: [qLight, qWater, qLaundry], observations: [obs] };
}

export function buildSampleTourC(now: string): Tour {
  return {
    id: TOUR_C_ID, apartmentId: 'pine', guideId: GUIDE.id, stage: 'requested', slotId: 'sun15', noPlan: true,
    planSentAt: null, requestedAt: now, nextPinNumber: 1, focusQuestionId: null, liveTime: 0, endedAt: null,
    mediaId: null, isSample: true,
  };
}

export const TOUR_A_ID = 'tour-baltimore-1';

export function buildTourA(id: string, slotId = DEFAULT_SLOT_ID): Tour {
  return {
    id, apartmentId: 'baltimore', guideId: GUIDE.id, stage: 'planning', slotId, noPlan: false,
    planSentAt: null, requestedAt: null, nextPinNumber: 1, focusQuestionId: null, liveTime: 0, endedAt: null,
    mediaId: TOUR_A_VIDEO.id, isSample: false,
  };
}

export type SeedResult = Pick<DemoState, 'tours' | 'tourOrder' | 'questions' | 'observations' | 'evidence' | 'chat'>;
