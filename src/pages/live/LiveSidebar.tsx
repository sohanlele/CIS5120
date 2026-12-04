import { GUIDE } from '../../data/sampleData';
import { tourLayoutId } from '../../state/recording';
import { locationLabel, roomName } from '../../data/floorPlan';
import type { Observation, Point, Question, Tour } from '../../state/types';
import { FloorPlan, type PlanPin } from '../../components/FloorPlan';
import { Icon } from '../../components/Icon';
import { PinBadge } from '../../components/PinBadge';
import { STATUS } from '../../components/status';
import { StatusChip } from '../../components/StatusChip';

type Props = {
  tour: Tour;
  questions: Question[];
  observations: Observation[];
  currentRoom: string;
  activeQuestionId: string | null;
  picking: { active: boolean; spot: Point | null; exact: boolean; roomId: string | null };
  hint: string | null;
  onPlanClick: (p: Point) => void;
  onSelect: (q: Question) => void;
  onOpenObservation: (o: Observation) => void;
};

export function LiveSidebar({ tour, questions, observations, currentRoom, activeQuestionId, picking, hint, onPlanClick, onSelect, onOpenObservation }: Props) {
  const pins: PlanPin[] = questions.map((q) => ({
    id: q.id,
    n: q.pinNumber,
    plan: q.plan,
    status: q.status,
    focused: q.id === tour.focusQuestionId && q.status !== 'answered',
    selected: q.id === activeQuestionId,
    label: `Request ${q.pinNumber}: ${locationLabel(q.roomId, q.spotLabel)} — ${STATUS[q.status].label.toLowerCase()}`,
    onClick: () => onSelect(q),
  }));
  if (picking.active && picking.spot) {
    pins.push({ id: 'draft', n: tour.nextPinNumber, plan: picking.spot, draft: true, label: 'New question spot' });
  }

  return (
    <div className="col gap12 min0">
      <section className="card pad">
        <div className="row section-title">
          <h2 className="t-h3 grow">Floor plan</h2>
          <span className="chip checked" data-testid="current-room">
            <span className="avatar xs">{GUIDE.initials}</span> {GUIDE.firstName} is in: {roomName(currentRoom)}
          </span>
        </div>
        {picking.active && (
          <div className="t-caption-strong row plan-mode-hint">
            <Icon name="pin" size={14} /> {picking.exact
              ? 'Exact spot chosen — click again to move it'
              : picking.spot && picking.roomId
                ? `Pinned in the ${roomName(picking.roomId)} from the video · click the plan for an exact spot (optional)`
                : 'Click where this is on the plan'}
          </div>
        )}
        <FloorPlan
          layoutId={tourLayoutId(tour)}
          testId="live-plan"
          pins={pins}
          onPlanClick={onPlanClick}
          observations={observations.map((o) => ({
            id: o.id,
            plan: o.plan,
            label: `Added by ${GUIDE.firstName}: ${o.title}`,
            onClick: () => onOpenObservation(o),
          }))}
          highlights={[
            {
              roomId: currentRoom,
              tone: 'current',
              tag: (
                <span className="chip solid">
                  <Icon name="user" size={12} /> Room set by {GUIDE.firstName}
                </span>
              ),
            },
          ]}
        />
        {hint && (
          <p className="t-caption muted" role="status" data-testid="live-plan-hint">
            {hint}
          </p>
        )}
        <div className="legend">
          <span>
            <PinBadge n="•" inline mini /> To check
          </span>
          <span>
            <PinBadge n="•" status="checking" inline mini /> Checking
          </span>
          <span>
            <PinBadge n="•" status="answered" inline mini /> Answered
          </span>
          <span>
            <span className="legend-room" /> Room set by {GUIDE.firstName}
          </span>
          {observations.length > 0 && (
            <span>
              <Icon name="info" size={13} /> Added by {GUIDE.firstName}
            </span>
          )}
        </div>
      </section>

      <section className="card pad col gap8">
        <h2 className="t-h3" data-testid="live-request-count">
          Your requests · {questions.length}
        </h2>
        {questions.length === 0 && <p className="t-body muted">No requests yet. Click the video and choose “Save as question” to add one.</p>}
        {questions.map((q) => {
          const focusOpen = q.id === tour.focusQuestionId && (q.status === 'to_check' || q.status === 'checking');
          return (
            <button key={q.id} type="button" className={`req ${q.id === activeQuestionId ? 'active' : ''}`} onClick={() => onSelect(q)} data-testid={`live-req-${q.pinNumber}`}>
              <PinBadge n={q.pinNumber} status={q.status} inline />
              <span className="grow">
                <span className="t-caption muted block">
                  {locationLabel(q.roomId, q.spotLabel)}
                  {q.source === 'live' && ' · asked live'}
                </span>
                <span className="t-body wrap block">{q.text}</span>
              </span>
              {focusOpen ? (
                <span className="chip solid">
                  <Icon name="arrow-up" size={12} /> {q.status === 'checking' ? 'Checking' : 'Focus sent'}
                </span>
              ) : (
                <StatusChip status={q.status} />
              )}
            </button>
          );
        })}
      </section>
    </div>
  );
}
