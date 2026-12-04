import type { ReactNode } from 'react';
import { SampleTourChip, StandInTourChip } from '../../components/StatusChip';
import { isLegacyTour } from '../../state/recording';
import { useNavigate } from 'react-router-dom';
import { APARTMENTS, GUIDE, type ApartmentId } from '../../data/sampleData';
import { locationLabel } from '../../data/floorPlan';
import { formatTime } from '../../lib/time';
import { useStore } from '../../state/useStore';
import { evidenceFor, hasRequestedFollowUp, recordedLabel, tourSlot } from '../../state/selectors';
import type { Evidence, Observation, Question, Tour } from '../../state/types';
import { FollowUpForm, FollowUpList } from '../../components/FollowUps';
import { Icon } from '../../components/Icon';
import { ObservationMarker } from '../../components/ObservationMarker';
import { PinBadge } from '../../components/PinBadge';
import { ShortlistButton } from '../../components/ShortlistButton';
import { SourceChip, StatusChip } from '../../components/StatusChip';
import { questionMoment, recordingEnd, tourMedia } from '../../state/recording';

export function ReviewHeader({ tour, back }: { tour: Tour; back: ReactNode }) {
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const apt = APARTMENTS[tour.apartmentId as ApartmentId];
  const media = tourMedia(tour);
  const endedEarly = tour.stage === 'ended_early';
  return (
    <div className="page-head">
      {back}
      <div className="grow">
        <h1 className="t-h1 wrap row">
          {media && (
            <span className="chip recorded">
              <Icon name="play" size={11} /> Recorded
            </span>
          )}
          {endedEarly && (
            <span className="chip checking" data-testid="ended-early-chip">
              <Icon name="alert" size={13} /> Tour ended early
            </span>
          )}
          {media ? 'Recorded tour' : 'Tour summary'} · {apt.shortTitle}
          {tour.isSample && <SampleTourChip />}
          {isLegacyTour(tour) && <StandInTourChip />}
        </h1>
        <p className="t-body muted">
          {recordedLabel(tour)} at {tourSlot(tour).time}
          {media && ` · ${formatTime(recordingEnd(tour, media))}`}
          {endedEarly ? ' recorded before you left' : ''} · with {GUIDE.name} · reviewed by room
        </p>
      </div>
      <button type="button" className="btn secondary" onClick={() => navigate('/compare')} data-testid="compare-tours">
        <Icon name="layers" /> Compare tours
      </button>
      {apt.hasListing && <ShortlistButton saved={state.shortlist.includes(apt.id)} onToggle={() => dispatch({ type: 'TOGGLE_SHORTLIST', apartmentId: apt.id })} />}
    </div>
  );
}

export function RequestFollowUpButton({ question: q }: { question: Question }) {
  const { dispatch } = useStore();
  if (q.status !== 'not_answered' && q.status !== 'couldnt_verify') return null;
  if (hasRequestedFollowUp(q)) {
    return (
      <span className="chip followup" data-testid="followup-sent">
        <Icon name="clock" size={13} /> Follow-up sent · waiting for {GUIDE.firstName}
      </span>
    );
  }
  return (
    <button
      type="button"
      className="btn secondary sm"
      data-testid={`request-followup-${q.pinNumber}`}
      onClick={() => dispatch({ type: 'ADD_FOLLOWUP', target: 'question', id: q.id, text: '', kind: 'request', tourTime: null })}
    >
      <Icon name="send" size={14} /> Request follow-up
    </button>
  );
}

type QuestionCardProps = {
  question: Question;
  tour: Tour;
  /** detail view (moment page): bigger evidence and a follow-up box */
  detailed?: boolean;
  onOpenEvidence: (e: Evidence) => void;
  onJump?: () => void;
  onSeek?: (t: number) => void;
};

export function ReviewQuestionCard({ question: q, tour, detailed, onOpenEvidence, onJump, onSeek }: QuestionCardProps) {
  const { state, dispatch } = useStore();
  const media = tourMedia(tour);
  const evidence = q.answer ? evidenceFor(state, q.answer.evidenceIds) : [];
  const moment = media ? questionMoment(q, recordingEnd(tour, media)) : null;

  const openEvidence = (e: Evidence) => {
    if (e.kind === 'moment' && e.time != null && onSeek) onSeek(e.time);
    else onOpenEvidence(e);
  };

  return (
    <div className={`col gap8 ${detailed ? '' : 'review-item'}`} data-testid={`review-q-${q.pinNumber}`}>
      <div className="row top">
        <PinBadge n={q.pinNumber} status={q.status} inline />
        <div className="grow">
          <div className="t-caption muted">
            {locationLabel(q.roomId, q.spotLabel)}
            {q.source === 'live' && ' · asked live'}
          </div>
          <div className="t-body-strong wrap">{q.text}</div>
        </div>
        <StatusChip status={q.status} />
      </div>

      {q.answer && (
        <div className="bubble guide">
          <div className="t-caption-strong guide-ink">
            {GUIDE.firstName} · {q.answer.at}
          </div>
          <div className="t-body">{q.answer.text}</div>
        </div>
      )}
      {q.reason && <p className="t-body muted wrap">{q.reason}</p>}

      {evidence.length > 0 && (
        <div className="col gap4">
          <div className="t-caption-strong muted">Evidence</div>
          <div className="row">
            {evidence.map((e) => (
              <button
                key={e.id}
                type="button"
                className={detailed ? 'thumb wide' : 'thumb evidence fixed'}
                onClick={() => openEvidence(e)}
                aria-label={`${e.kind === 'moment' ? 'Play moment' : 'Open photo'}: ${e.caption}`}
                data-testid={`evidence-${e.kind}`}
              >
                <img src={e.image} alt={e.caption} />
                <span className="cap">
                  <Icon name={e.kind === 'moment' ? 'play' : 'file'} size={10} /> {e.kind === 'moment' && e.time != null ? formatTime(e.time) : 'Photo'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <FollowUpList followUps={q.followUps.filter((f) => f.kind === 'message')} />
      <div className="row wrap-items">
        {moment && onJump && (
          <button type="button" className="btn ghost sm" onClick={onJump}>
            <Icon name="play" size={12} /> Jump to {formatTime(moment.time)}
          </button>
        )}
        {!moment && media && (
          <span className="t-caption muted" data-testid="no-moment">
            No recorded moment for this question
          </span>
        )}
        <RequestFollowUpButton question={q} />
      </div>
      {detailed && q.status === 'answered' && (
        <FollowUpForm compact placeholder="Ask a follow-up…" onSend={(text) => dispatch({ type: 'ADD_FOLLOWUP', target: 'question', id: q.id, text, kind: 'message', tourTime: null })} />
      )}
    </div>
  );
}

type ObservationCardProps = { observation: Observation; detailed?: boolean; onOpenEvidence: (e: Evidence) => void; onJump?: () => void };

export function ReviewObservationCard({ observation: o, detailed, onOpenEvidence, onJump }: ObservationCardProps) {
  const { state, dispatch } = useStore();
  const photo = evidenceFor(state, o.evidenceIds)[0];
  return (
    <div className={`col gap8 ${detailed ? '' : 'review-item'}`} data-testid="review-observation">
      <div className="row">
        <ObservationMarker />
        <span className="t-caption muted grow">
          {locationLabel(o.roomId, o.spotLabel)} · added by {GUIDE.firstName}
        </span>
        <SourceChip kind="guide" />
      </div>
      <div className="t-body-strong">{o.title}</div>
      <div className="row top gap12">
        {photo && (
          <button type="button" className="thumb photo sm" onClick={() => onOpenEvidence(photo)} aria-label="Open photo">
            <img src={photo.image} alt={photo.caption} />
          </button>
        )}
        <div className="col gap4 grow">
          <div className="t-caption-strong guide-ink">
            {GUIDE.firstName} · {formatTime(o.video.time)}
          </div>
          <p className="t-body">{o.detail}</p>
        </div>
      </div>
      <FollowUpList followUps={o.followUps} />
      {onJump && (
        <button type="button" className="btn ghost sm self-start" onClick={onJump}>
          <Icon name="play" size={12} /> Jump to {formatTime(o.video.time)}
        </button>
      )}
      {detailed && (
        <FollowUpForm compact placeholder="Ask a follow-up…" onSend={(text) => dispatch({ type: 'ADD_FOLLOWUP', target: 'observation', id: o.id, text, kind: 'message', tourTime: null })} />
      )}
    </div>
  );
}
