// One data model shared by planning, the live tour, the review and the comparison.
// Counts are never stored — selectors.ts derives them from these records.

export type Point = { x: number; y: number }; // normalized 0..1

export type QuestionStatus =
  | 'to_check'
  | 'checking'
  | 'answered'
  | 'couldnt_verify'
  | 'not_answered';

export type TourStage =
  | 'planning' // building the marked plan, nothing requested yet
  | 'requested' // tour requested (with or without a plan), waiting for the live tour
  | 'live' // simulated live tour in progress
  | 'ended_early' // renter ended the live tour before it finished
  | 'completed'; // tour finished, recorded review available

export type FollowUp = {
  id: string;
  /** 'message' = typed follow-up; 'request' = "Request follow-up" action on an unresolved item */
  kind: 'message' | 'request';
  text: string; // empty for kind 'request'
  sentAt: string;
  /** video time (s) when sent during a live tour, else null */
  tourTime: number | null;
  /** tour clock time when sent during a live tour ("4:03"), derived from that tour's schedule */
  clock?: string;
};

export type Evidence = {
  id: string;
  kind: 'photo' | 'moment';
  /** photo src for photos, poster/thumbnail for moments */
  image: string;
  caption: string;
  /** recorded-video time in seconds for 'moment' (and for photos taken at a known moment) */
  time: number | null;
  /** label shown instead of mm:ss for sample tours without a video file */
  timeLabel?: string;
};

export type Answer = {
  text: string;
  shortText: string;
  by: string;
  at: string; // display clock time, e.g. "10:24 AM"
  tourTime: number; // video time (s) when the answer arrived
  /** where the item is visible in the recording */
  moment: { time: number; video: Point } | null;
  evidenceIds: string[];
};

export type Question = {
  id: string;
  tourId: string;
  apartmentId: string;
  pinNumber: number;
  text: string;
  roomId: string;
  spotLabel: string | null; // e.g. "window", "wall by desk", derived from plan landmarks
  plan: Point;
  source: 'plan' | 'live';
  /** set for questions saved from the live video */
  video: { point: Point; time: number } | null;
  createdAt: string;
  status: QuestionStatus;
  /** key into SAMPLE_GUIDE_EVENTS – only set for seeded/matching sample questions */
  sampleKey: string | null;
  /** comparison topic, only for sample questions (never inferred from text) */
  topic: 'light' | 'microwave' | 'outlets' | 'water' | 'laundry' | null;
  focus: { sentAt: string; tourTime: number } | null; // sentAt = tour clock, e.g. "10:21"
  checkingAt: string | null;
  answer: Answer | null;
  /** where the guide looked at this in the recording when she couldn't verify it */
  guideMoment: { time: number; video: Point } | null;
  reason: string | null; // couldn't verify / not answered reason
  followUps: FollowUp[];
};

export type Observation = {
  id: string;
  tourId: string;
  title: string;
  detail: string;
  roomId: string;
  spotLabel: string;
  plan: Point;
  video: { point: Point; time: number };
  by: string;
  at: string;
  evidenceIds: string[];
  followUps: FollowUp[];
};

export type ChatMessage = {
  id: string;
  from: 'renter' | 'guide' | 'system';
  text: string;
  at: string;
  day: string;
};

export type Tour = {
  id: string;
  apartmentId: string;
  guideId: string;
  stage: TourStage;
  slotId: string;
  /** true once the renter used "Request tour without a plan" */
  noPlan: boolean;
  planSentAt: string | null;
  requestedAt: string | null;
  nextPinNumber: number;
  focusQuestionId: string | null;
  liveTime: number; // last known live video time (s)
  endedAt: number | null; // video time when the tour ended
  /** recording: which media entry plays in the recorded review (null = no video for this sample tour) */
  mediaId: string | null;
  /** completed sample tours shipped with the demo (e.g. Chestnut St) */
  isSample: boolean;
};

export type DemoState = {
  version: number;
  seededAt: string;
  tours: Record<string, Tour>;
  tourOrder: string[];
  questions: Record<string, Question>;
  observations: Record<string, Observation>;
  evidence: Record<string, Evidence>;
  chat: ChatMessage[];
  shortlist: string[];
  compareSelection: string[]; // tour ids (max 2)
  selectedSlotId: string;
  idCounter: number;
};
