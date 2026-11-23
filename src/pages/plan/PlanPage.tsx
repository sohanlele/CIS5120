import { useState } from 'react';
import { tourLayoutId } from '../../state/recording';
import { useNavigate, useParams } from 'react-router-dom';
import { APARTMENTS, GUIDE, TOUR_PRICE, slotById, type ApartmentId } from '../../data/sampleData';
import { locateOnPlan, locationLabel } from '../../data/floorPlan';
import { useStore } from '../../state/useStore';
import { questionsForTour } from '../../state/selectors';
import type { Point, Question } from '../../state/types';
import { DemoBar, DemoChip } from '../../components/DemoControls';
import { FloorPlan, type PlanAnchor, type PlanPin } from '../../components/FloorPlan';
import { Icon } from '../../components/Icon';
import { PinBadge } from '../../components/PinBadge';
import { Redirect } from '../../components/Redirect';
import { StatusChip } from '../../components/StatusChip';
import { StickyComposer } from '../../components/StickyComposer';
import { BackLink, TopNav } from '../../components/TopNav';
import { NotFound } from '../NotFound';
import { EditRequestPanel } from './EditRequestPanel';

type Draft = { plan: Point; roomId: string; spotLabel: string | null };

const plural = (n: number) => `${n} ${n === 1 ? 'request' : 'requests'}`;

export function PlanPage() {
  const { tourId = '' } = useParams();
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [removed, setRemoved] = useState<Question | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [reopened, setReopened] = useState(false);

  const tour = state.tours[tourId];
  if (!tour) return <NotFound />;
  if (tour.isSample) return <Redirect to={`/tours/${tour.id}/requested`} />; // sample tours have no floor plan
  if (tour.stage === 'live') return <Redirect to={`/tours/${tour.id}/live`} />;
  if (tour.stage === 'completed') return <Redirect to={`/tours/${tour.id}/review`} />;
  if (tour.stage === 'ended_early') return <Redirect to={`/tours/${tour.id}/ended`} />;

  const apt = APARTMENTS[tour.apartmentId as ApartmentId];
  const slot = slotById(tour.slotId);
  const questions = questionsForTour(state, tour.id);
  const selected = questions.find((q) => q.id === selectedId) ?? null;
  const sent = tour.stage === 'requested' && !!tour.planSentAt && !reopened;
  const count = questions.length;

  const placeDraft = (p: Point) => {
    if (sent) return;
    const location = locateOnPlan(p, tourLayoutId(tour));
    if (!location) {
      setHint('That spot is outside the apartment — click inside a room to pin a question.');
      return;
    }
    setSelectedId(null);
    setRemoved(null);
    setDraft({ plan: p, ...location });
    setHint(`New pin placed · ${locationLabel(location.roomId, location.spotLabel)}`);
  };

  const saveDraft = (text: string) => {
    if (!draft) return;
    dispatch({ type: 'ADD_QUESTION', tourId: tour.id, text, plan: draft.plan, source: 'plan' });
    setDraft(null);
    setHint(`Request added · ${locationLabel(draft.roomId, draft.spotLabel)} · select a pin to edit it`);
  };

  const select = (q: Question) => {
    if (sent) return;
    setDraft(null);
    setHint(null);
    setSelectedId(q.id);
  };

  const saveEdit = (q: Question, text: string) => {
    dispatch({ type: 'EDIT_QUESTION', id: q.id, text });
    setHint(`Saved changes to request ${q.pinNumber} · ${locationLabel(q.roomId, q.spotLabel)}`);
    setSelectedId(null);
  };

  const remove = (q: Question) => {
    dispatch({ type: 'REMOVE_QUESTION', id: q.id });
    setSelectedId(null);
    setRemoved(q);
    setHint(`${plural(count - 1)} on the plan`);
  };

  const undoRemove = () => {
    if (!removed) return;
    dispatch({ type: 'RESTORE_QUESTION', question: removed });
    setHint(`Restored request ${removed.pinNumber} · ${locationLabel(removed.roomId, removed.spotLabel)}`);
    setRemoved(null);
  };

  const send = () => {
    dispatch({ type: 'SEND_PLAN', tourId: tour.id });
    setReopened(false);
    setSelectedId(null);
    setDraft(null);
    setRemoved(null);
    setHint(null);
  };

  const startLive = () => {
    dispatch({ type: 'START_LIVE', tourId: tour.id });
    navigate(`/tours/${tour.id}/live`);
  };

  const pins: PlanPin[] = questions.map((q) => ({
    id: q.id,
    n: q.pinNumber,
    plan: q.plan,
    status: q.status,
    selected: q.id === selectedId,
    label: `Request ${q.pinNumber}: ${locationLabel(q.roomId, q.spotLabel)} — ${q.text}`,
    onClick: sent ? undefined : () => select(q),
  }));
  if (draft) pins.push({ id: 'draft', n: tour.nextPinNumber, plan: draft.plan, selected: true, label: 'New pin' });

  const anchors: PlanAnchor[] = [];
  if (draft) {
    anchors.push({
      key: 'composer',
      plan: draft.plan,
      node: (
        <StickyComposer
          key={`${draft.plan.x}-${draft.plan.y}`}
          testId="plan-composer"
          heading={`New · ${locationLabel(draft.roomId, draft.spotLabel)}`}
          sub={`Request ${tour.nextPinNumber}`}
          saveLabel="Add request"
          onSave={saveDraft}
          onCancel={() => {
            setDraft(null);
            setHint(null);
          }}
        />
      ),
    });
  } else if (selected) {
    anchors.push({
      key: 'note',
      plan: selected.plan,
      node: (
        <div className="plan-note wrap">
          <div className="t-caption-strong">
            {selected.pinNumber} · {locationLabel(selected.roomId, selected.spotLabel)}
          </div>
          {selected.text}
        </div>
      ),
    });
  }

  const defaultHint = count === 0 ? 'Click a room or a spot to pin a question' : 'Click a spot to add a request · select a pin to edit it';
  const highlightRoom = draft?.roomId ?? selected?.roomId;

  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <div className="page-head">
          <BackLink to="/">Back to apartment</BackLink>
          <div className="grow">
            <h1 className="t-h1 wrap">Plan your tour · {apt.shortTitle}</h1>
            <p className="t-body muted">
              Tour with {GUIDE.name} · {slot.planLabel} · {TOUR_PRICE}
            </p>
          </div>
        </div>

        <div className="two-col plan-wide">
          <section className="card pad">
            <div className="row gap12 plan-toolbar">
              <span className="chip sticky">
                <Icon name="note" size={14} /> Add request
              </span>
              <span className="t-body muted grow wrap" aria-live="polite" data-testid="plan-hint">
                {sent ? 'Plan sent · choose “Edit plan” to change it' : (hint ?? defaultHint)}
              </span>
              <span className="chip listing" data-testid="plan-kind">
                <Icon name="info" size={13} /> {tourLayoutId(tour) === 'standin' ? 'Earlier sample floor plan' : 'Approximate layout · not to scale'}
              </span>
            </div>
            <FloorPlan
              layoutId={tourLayoutId(tour)}
              testId="plan-editor"
              pins={pins}
              anchors={anchors}
              onPlanClick={sent ? undefined : placeDraft}
              highlights={highlightRoom ? [{ roomId: highlightRoom, tone: 'selected' }] : []}
            />
          </section>

          <aside className="card pad col gap16 plan-panel">
            {removed && !sent && (
              <div className="removed-bar" role="status" data-testid="removed-bar">
                <span className="grow wrap">Removed “{removed.text}”</span>
                <button type="button" onClick={undoRemove}>
                  Undo
                </button>
              </div>
            )}

            {sent && (
              <div className="col gap8">
                <span className="chip checked self-start">
                  <Icon name="check-circle" size={13} /> Shared with {GUIDE.firstName}
                </span>
                <h2 className="t-h2">Marked plan sent to {GUIDE.firstName}</h2>
                <p className="t-body muted" data-testid="sent-summary">
                  {GUIDE.firstName} received {count} pinned {count === 1 ? 'request' : 'requests'}. She’ll see them on the plan during the live tour.
                </p>
              </div>
            )}

            {!sent && selected && (
              <EditRequestPanel
                key={selected.id}
                question={selected}
                onSave={(text) => saveEdit(selected, text)}
                onRemove={() => remove(selected)}
                onClose={() => setSelectedId(null)}
              />
            )}

            <div className="col gap8">
              <h2 className="t-h3" data-testid="request-count">
                {sent ? 'Pinned requests' : `Your requests · ${count}`}
              </h2>
              {!sent && <p className="t-caption muted">Each pin belongs to a spot. {GUIDE.firstName} will see them during the tour.</p>}
              {count === 0 && <p className="t-body muted">No requests yet — click a spot on the plan to add one.</p>}
              <ul className="col gap8" data-testid="request-list">
                {questions.map((q) => (
                  <li key={q.id} className={`req white ${q.id === selectedId ? 'active' : ''}`}>
                    <PinBadge n={q.pinNumber} inline />
                    <button type="button" className="plain-btn grow" onClick={() => select(q)} disabled={sent} aria-label={`Edit request ${q.pinNumber}`}>
                      <span className="t-caption muted block">{locationLabel(q.roomId, q.spotLabel)}</span>
                      <span className="t-body wrap block">{q.text}</span>
                    </button>
                    {q.id === selectedId && !sent ? (
                      <button type="button" className="iconbtn" aria-label={`Remove request ${q.pinNumber}`} onClick={() => remove(q)}>
                        <Icon name="x" />
                      </button>
                    ) : (
                      <StatusChip status={q.status} />
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {!sent && count === 0 && (
              <div className="muted-box col gap4 t-body muted">
                <div className="t-body-strong">How it works</div>
                <div>1 · Click a room or a spot on the plan</div>
                <div>2 · Type what {GUIDE.firstName} should check</div>
                <div>3 · Send the marked plan before the tour</div>
              </div>
            )}

            <div className="col gap12 mt-auto">
              <div className="muted-box col gap4 t-caption muted">
                <span className="row">
                  <Icon name="calendar" size={13} /> Live tour · {slot.planLabel}
                </span>
                <span className="row">
                  <Icon name="user" size={13} /> Guide · {GUIDE.name}
                </span>
                <span className="row">
                  <Icon name="bookmark" size={13} /> Total · {TOUR_PRICE}
                </span>
              </div>
              {sent ? (
                <div className="row">
                  <button type="button" className="btn secondary" onClick={() => setReopened(true)}>
                    Edit plan
                  </button>
                  <button type="button" className="btn secondary" onClick={() => navigate('/messages')}>
                    <Icon name="message" /> Message {GUIDE.firstName}
                  </button>
                </div>
              ) : (
                <>
                  <button type="button" className="btn primary block" onClick={send} disabled={count === 0} data-testid="send-plan">
                    <Icon name="send" /> Send marked plan to {GUIDE.firstName}
                  </button>
                  {count === 0 && (
                    <p className="t-caption muted">
                      Add at least one pin to send a marked plan{tour.stage === 'planning' ? ', or go back and request the tour without a plan.' : '.'}
                    </p>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      </main>
      <DemoBar>{tour.stage === 'requested' && <DemoChip onClick={startLive}>Simulate · {slot.long} — live tour starts →</DemoChip>}</DemoBar>
    </>
  );
}
