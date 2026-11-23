import { PHOTOS, VIDEOS, roomSegments, type TourVideo } from '../data/media';
import { APARTMENTS, type ApartmentId } from '../data/sampleData';
import type { Observation, Point, Question, Tour } from './types';

export type Moment = { time: number; video: Point };

/** The tour's recording, or undefined for sample tours that have no video file. */
export const tourMedia = (tour: Tour): TourVideo | undefined => (tour.mediaId ? VIDEOS[tour.mediaId] : undefined);

/**
 * How much of the recording belongs to this tour. A tour ended early only recorded
 * up to the moment the renter left, so nothing after that may be shown as part of it.
 */
export function recordingEnd(tour: Tour, media: TourVideo): number {
  if (tour.stage === 'ended_early') return Math.min(tour.endedAt ?? 0, media.duration);
  return media.duration;
}

export const isReviewable = (tour: Tour) => tour.stage === 'completed' || tour.stage === 'ended_early';

/**
 * The saved moment for a question: Aisha's answer, where she couldn't verify it, or where it was
 * asked live. Null when nothing was recorded for it (or it falls after the recording ended) —
 * we never substitute unrelated footage.
 */
export function questionMoment(q: Question, end: number): Moment | null {
  const m = q.answer?.moment ?? q.guideMoment ?? (q.video ? { time: q.video.time, video: q.video.point } : null);
  return m && m.time <= end ? m : null;
}

export function observationMoment(o: Observation, end: number): Moment | null {
  return o.video.time <= end ? { time: o.video.time, video: o.video.point } : null;
}

/** Room segments cut off at the end of the recording. */
export function recordedSegments(media: TourVideo, end: number) {
  return roomSegments(media)
    .filter((s) => s.start < end)
    .map((s) => ({ ...s, end: Math.min(s.end, end) }));
}

/** The floor plan a tour's pins belong to: its recording's layout (old stand-in tours keep the old plan). */
export const tourLayoutId = (tour: Tour): string => (tour.mediaId ? VIDEOS[tour.mediaId]?.layoutId : undefined) ?? 'walkthrough';
/** true for tours saved with the old stand-in clip */
export const isLegacyTour = (tour: Tour) => tour.mediaId === 'tour-a-recording';

/** Card image for a tour: older stand-in tours show the stand-in apartment, not the walkthrough frames. */
export function tourThumb(tour: Tour): string {
  if (isLegacyTour(tour)) return PHOTOS.aBedroom;
  const apt = APARTMENTS[tour.apartmentId as ApartmentId];
  return apt.thumbs[0] ?? apt.hero;
}
