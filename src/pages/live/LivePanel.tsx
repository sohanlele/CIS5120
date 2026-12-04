import { GUIDE } from '../../data/sampleData';
import { locationLabel, roomName } from '../../data/floorPlan';
import { formatTime } from '../../lib/time';
import { useStore } from '../../state/useStore';
import { evidenceFor } from '../../state/selectors';
import type { Evidence, Observation, Question } from '../../state/types';
import { FollowUpForm, FollowUpList } from '../../components/FollowUps';
import { Icon } from '../../components/Icon';
import { ObservationMarker } from '../../components/ObservationMarker';
import { PinBadge } from '../../components/PinBadge';
import { SourceChip, StatusChip } from '../../components/StatusChip';

export type Panel =
  | { kind: 'direct' }
  | { kind: 'pointer'; roomId: string }
  | { kind: 'compose' }
  | { kind: 'saved'; pinNumber: number }
  | { kind: 'question'; questionId: string }
  | { kind: 'observation'; observationId: string };

type Props = {
  panel: Panel;
  questions: Question[];
  time: number;
  noticeId: string | null;
  onOpenNotice: () => void;
  onDismissNotice: () => void;
  onClose: () => void;
  onFocus: (q: Question) => void;
  onCancelFocus: () => void;
  onOpenEvidence: (e: Evidence) => void;
};

/** The card under the video: what the renter can do next, or the selected request / note. */
export function LivePanel({ panel, questions, time, noticeId, onOpenNotice, onDismissNotice, onClose, onFocus, onCancelFocus, onOpenEvidence }: Props) {
  const { state } = useStore();
  const notice = noticeId ? state.questions[noticeId] : undefined;

  return (
    <div className="col gap12">
      {notice && <AnswerNotice question={notice} onOpen={onOpenNotice} onDismiss={onDismissNotice} />}
      {panel.kind === 'direct' && <DirectTheTour />}
      {panel.kind === 'pointer' && (
        <div className="card accent pad col gap8">
          <div className="row">
            <Icon name="check-circle" size={18} />
            <h2 className="t-h3 grow">Pointer sent · {roomName(panel.roomId)}</h2>
            <span className="chip checked">Seen by {GUIDE.firstName}</span>
          </div>
          <p className="t-body muted">
            Pointers are for quick “look here” moments and aren’t saved. Click the pointer again to dismiss it. To keep a question with an answer, select a pin on the plan
            or choose “Save as question”.
          </p>
        </div>
      )}
      {panel.kind === 'compose' && (
        <div className="card sticky-edge pad col gap8">
          <h2 className="t-h3">Turn this spot into a saved question</h2>
          <p className="t-body muted">
            It becomes a yellow sticky note at this spot, on the plan and in your requests. Pointers aren’t saved. Type your question and save — it’s placed in the room the
            video shows. Clicking the floor plan is optional, for an exact spot.
          </p>
        </div>
      )}
      {panel.kind === 'saved' && <SavedNotice question={questions.find((q) => q.pinNumber === panel.pinNumber)} />}
      {panel.kind === 'question' && (
        <QuestionThread
          question={questions.find((q) => q.id === panel.questionId)}
          time={time}
          onFocus={onFocus}
          onCancelFocus={onCancelFocus}
          onOpenEvidence={onOpenEvidence}
        />
      )}
      {panel.kind === 'observation' && (
        <ObservationThread observation={state.observations[panel.observationId]} time={time} onClose={onClose} onOpenEvidence={onOpenEvidence} />
      )}
    </div>
  );
}

function DirectTheTour() {
  return (
    <div className="card pad col gap12">
      <h2 className="t-h3">Direct the tour</h2>
      <div className="row top gap16">
        <div className="row top grow">
          <PinBadge n="1" inline />
          <div>
            <div className="t-body-strong">Select a pin on the plan</div>
            <div className="t-caption muted">Asks {GUIDE.firstName} to focus on that saved request. It stays on the plan.</div>
          </div>
        </div>
        <div className="row top grow">
          <span className="pointer-ring sample" />
          <div>
            <div className="t-body-strong">Click the video</div>
            <div className="t-caption muted">Sends a temporary “look here” pointer. Click the pointer again to dismiss it.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AnswerNotice({ question: q, onOpen, onDismiss }: { question: Question; onOpen: () => void; onDismiss: () => void }) {
  const answered = q.status === 'answered';
  return (
    <div className={`card row gap12 notice ${answered ? '' : 'rose'}`} role="status" data-testid="answer-notice">
      <Icon name={answered ? 'bell' : 'alert'} size={18} />
      <div className="grow">
        <div className="t-body-strong">
          {GUIDE.firstName} {answered ? 'answered' : 'couldn’t verify'} request {q.pinNumber} · {locationLabel(q.roomId, q.spotLabel)}
        </div>
        <div className="t-caption muted wrap">
          {q.answer ? `“${q.answer.shortText}”${q.answer.evidenceIds.length ? ' Photo attached.' : ''}` : q.reason}
        </div>
      </div>
      <button type="button" className="btn primary sm" onClick={onOpen}>
        Open answer
      </button>
      <button type="button" className="iconbtn" aria-label="Dismiss" onClick={onDismiss}>
        <Icon name="x" />
      </button>
    </div>
  );
}

function SavedNotice({ question: q }: { question?: Question }) {
  if (!q) return null;
  return (
    <div className="card accent pad col gap4" data-testid="saved-panel">
      <h2 className="t-h3 row">
        <Icon name="check-circle" size={18} /> Question saved to the plan · {locationLabel(q.roomId, q.spotLabel)}
      </h2>
      <p className="t-body muted">
        Saved as sticky note {q.pinNumber} at this spot ({formatTime(q.video?.time ?? 0)} in the recording). {GUIDE.firstName} can see it too.
      </p>
    </div>
  );
}

type ThreadProps = {
  question?: Question;
  time: number;
  onFocus: (q: Question) => void;
  onCancelFocus: () => void;
  onOpenEvidence: (e: Evidence) => void;
};

function QuestionThread({ question: q, time, onFocus, onCancelFocus, onOpenEvidence }: ThreadProps) {
  const { state, dispatch } = useStore();
  if (!q) return null;
  const focused = state.tours[q.tourId].focusQuestionId === q.id;
  const evidence = q.answer ? evidenceFor(state, q.answer.evidenceIds) : [];
  const resolved = q.status === 'answered' || q.status === 'couldnt_verify';
  const sendFollowUp = (text: string) => dispatch({ type: 'ADD_FOLLOWUP', target: 'question', id: q.id, text, kind: 'message', tourTime: time });

  const progress = [
    { label: q.focus ? `Sent ${q.focus.sentAt}` : 'Not sent yet', done: !!q.focus },
    { label: `Received by ${GUIDE.firstName}`, done: !!q.focus },
    { label: q.status === 'checking' ? 'Checking now' : 'Checking', done: q.status === 'checking' },
    { label: 'Answered', done: false },
  ];

  return (
    <div className="card accent pad col gap12" data-testid="question-panel">
      <div className="row top gap12">
        <PinBadge n={q.pinNumber} status={q.status} inline />
        <div className="grow">
          <div className="t-caption muted">
            {locationLabel(q.roomId, q.spotLabel)}
            {q.source === 'live' && ' · asked live'}
          </div>
          <div className="t-h3 wrap">{q.text}</div>
        </div>
        {resolved ? (
          <StatusChip status={q.status} />
        ) : focused ? (
          <button type="button" className="btn ghost" onClick={onCancelFocus}>
            Cancel focus
          </button>
        ) : (
          <button type="button" className="btn secondary sm" onClick={() => onFocus(q)}>
            <Icon name="arrow-up" size={14} /> Ask {GUIDE.firstName} to focus here
          </button>
        )}
      </div>

      {!resolved && (
        <div className="row wrap-items" data-testid="progress">
          {progress.map((step) => (
            <span key={step.label} className={`chip ${step.done ? 'checked' : 'unchecked'}`}>
              {step.done && <Icon name="check-circle" size={13} />} {step.label}
            </span>
          ))}
        </div>
      )}

      {q.status === 'couldnt_verify' && (
        <>
          <div className="bubble rose">
            <div className="t-caption-strong rose">{GUIDE.firstName} couldn’t verify this</div>
            <div className="t-body">{q.reason}</div>
          </div>
          <FollowUpList followUps={q.followUps} />
          <FollowUpForm placeholder="Ask a follow-up…" testId="q-followup" onSend={sendFollowUp} />
        </>
      )}

      {q.answer && (
        <div className="row top gap16">
          <div className="col gap8 grow">
            <div className="bubble guide">
              <div className="t-caption-strong teal">
                {GUIDE.firstName} · {q.answer.at}
              </div>
              <div className="t-body">{q.answer.text}</div>
            </div>
            <FollowUpList followUps={q.followUps} />
            <FollowUpForm placeholder="Ask another follow-up…" testId="q-followup" onSend={sendFollowUp} />
          </div>
          {evidence.length > 0 && (
            <div className="col gap8 evidence-column">
              <div className="t-caption-strong muted">Evidence</div>
              <div className="row">
                {evidence.map((e) => (
                  <button key={e.id} type="button" className="thumb evidence" onClick={() => onOpenEvidence(e)} aria-label={`Open ${e.kind}: ${e.caption}`}>
                    <img src={e.image} alt={e.caption} />
                    {e.kind === 'moment' && e.time != null && (
                      <span className="cap">
                        <Icon name="play" size={10} /> {formatTime(e.time)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type ObservationProps = { observation?: Observation; time: number; onClose: () => void; onOpenEvidence: (e: Evidence) => void };

function ObservationThread({ observation: o, time, onClose, onOpenEvidence }: ObservationProps) {
  const { state, dispatch } = useStore();
  if (!o) return null;
  const photo = evidenceFor(state, o.evidenceIds)[0];
  return (
    <div className="card accent pad col gap12" data-testid="observation-panel">
      <div className="row">
        <ObservationMarker />
        <SourceChip kind="guide" />
        <span className="t-caption muted grow">
          {locationLabel(o.roomId, o.spotLabel)} · {formatTime(o.video.time)}
        </span>
        <button type="button" className="btn ghost sm" onClick={onClose}>
          Close
        </button>
      </div>
      <h2 className="t-h3">{o.title}</h2>
      <div className="row top gap16">
        {photo && (
          <button type="button" className="thumb photo" onClick={() => onOpenEvidence(photo)} aria-label="Open photo">
            <img src={photo.image} alt={photo.caption} />
          </button>
        )}
        <div className="col gap8 grow">
          <p className="t-body">
            {o.detail} Photo from {GUIDE.firstName} · {formatTime(o.video.time)}.
          </p>
          <FollowUpList followUps={o.followUps} />
          <FollowUpForm
            placeholder="Ask a follow-up…"
            testId="obs-followup"
            onSend={(text) => dispatch({ type: 'ADD_FOLLOWUP', target: 'observation', id: o.id, text, kind: 'message', tourTime: time })}
          />
        </div>
      </div>
    </div>
  );
}
