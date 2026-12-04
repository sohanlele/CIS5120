import { GUIDE } from '../../data/sampleData';
import type { RoomSummary } from '../../state/selectors';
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

/** Room fills on the review plan: amber if something is unresolved, outlined if all answered. */
export function roomHighlights(rooms: RoomSummary[]): RoomHighlight[] {
  return rooms.map((r) => {
    const unresolved = r.counts.couldntVerify + r.counts.notAnswered > 0;
    const tone = unresolved ? 'attention' : r.counts.answered ? 'selected' : 'muted';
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
