import { GUIDE } from '../../data/sampleData';
import { nextTimeInRoom, type TourVideo } from '../../data/media';
import type { RoomSummary } from '../../state/selectors';
import type { Question } from '../../state/types';
import type { RoomHighlight } from '../../components/FloorPlan';
import { Icon } from '../../components/Icon';

export function roomStatusText(r: RoomSummary) {
  const parts: string[] = [];
  if (r.counts.answered) parts.push(`${r.counts.answered} answered`);
  if (r.counts.couldntVerify) parts.push(`${r.counts.couldntVerify} couldn’t verify`);
  if (r.counts.notAnswered) parts.push(`${r.counts.notAnswered} not answered`);
  if (r.observations.length) parts.push(`${r.observations.length} note${r.observations.length > 1 ? 's' : ''} from ${GUIDE.firstName}`);
  return parts;
}

/** Short label for the room tag on the plan (Aisha's notes have their own markers). */
function planTagText(r: RoomSummary) {
  const counts = roomStatusText({ ...r, observations: [] });
  return counts.length ? counts.join(' · ') : `Note from ${GUIDE.firstName}`;
}

/** Room fills on the review plan: rose if something is unresolved, teal if all answered. */
export function roomHighlights(rooms: RoomSummary[]): RoomHighlight[] {
  return rooms.map((r) => {
    const unresolved = r.counts.couldntVerify + r.counts.notAnswered > 0;
    const tone = unresolved ? 'rose' : r.counts.answered ? 'selected' : 'muted';
    const chipClass = unresolved ? 'couldnt_verify' : r.counts.answered ? 'answered' : 'listing';
    return {
      roomId: r.roomId,
      tone,
      tag: (
        <span className={`chip outlined ${chipClass}`}>
          <Icon name={unresolved ? 'alert' : r.counts.answered ? 'check-circle' : 'info'} size={12} /> {planTagText(r)}
        </span>
      ),
    };
  });
}

/**
 * Where a question shows up in the recording: the guide's answer / couldn't-verify moment,
 * the moment it was asked live, or else when the camera first enters its room.
 */
export function questionMoment(q: Question, media: TourVideo): { time: number; exact: boolean } | null {
  const exact = q.answer?.moment ?? q.guideMoment ?? q.video;
  if (exact) return { time: exact.time, exact: true };
  const roomTime = nextTimeInRoom(media, q.roomId, 0);
  return roomTime == null ? null : { time: roomTime, exact: false };
}
