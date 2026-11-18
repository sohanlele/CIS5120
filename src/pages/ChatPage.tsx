import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APARTMENTS, GUIDE, RENTER, TOUR_PRICE, slotById } from '../data/sampleData';
import { useStore } from '../state/useStore';
import { currentTourFor, requestSummary, tourPath } from '../state/selectors';
import { isBlank } from '../state/reducer';
import type { ChatMessage, TourStage } from '../state/types';
import { DemoBar } from '../components/DemoControls';
import { Icon } from '../components/Icon';
import type { IconName } from '../components/iconPaths';
import { BackLink, TopNav } from '../components/TopNav';

const STAGE_LABEL: Record<TourStage, { className: string; icon: IconName; label: string }> = {
  planning: { className: 'not_asked', icon: 'note', label: 'Not requested yet' },
  requested: { className: 'checking', icon: 'clock', label: 'Awaiting confirmation' },
  live: { className: 'couldnt_verify', icon: 'play', label: 'Live tour in progress' },
  ended_early: { className: 'not_answered', icon: 'alert', label: 'Tour ended early' },
  completed: { className: 'checked', icon: 'check-circle', label: 'Tour completed' },
};

const ACTION_LABEL: Record<TourStage, string> = {
  planning: 'Plan your tour',
  requested: 'View request',
  live: 'Rejoin live tour',
  ended_early: 'View tour',
  completed: 'View tour',
};

export function ChatPage() {
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const apt = APARTMENTS.baltimore;
  const tour = currentTourFor(state, apt.id);
  const [draft, setDraft] = useState('');
  const [showError, setShowError] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [state.chat.length]);

  const send = () => {
    if (isBlank(draft)) {
      setShowError(true);
      return;
    }
    dispatch({ type: 'SEND_CHAT', text: draft });
    setDraft('');
  };

  const tourLink = tour && (tour.stage === 'requested' ? `/tours/${tour.id}/requested` : tourPath(tour));
  const slot = slotById(!tour || tour.stage === 'planning' ? state.selectedSlotId : tour.slotId);
  const stage = tour && STAGE_LABEL[tour.stage];
  const firstOfDay = new Set(state.chat.filter((m, i) => m.day && state.chat.findIndex((x) => x.day === m.day) === i).map((m) => m.id));

  return (
    <>
      <TopNav active="messages" />
      <main className="page">
        <div className="page-head">
          <BackLink to={tourLink ?? '/'}>{tour?.stage === 'requested' ? 'Back to request' : 'Back'}</BackLink>
        </div>

        <div className="chat-layout">
          <div className="card conversations">
            <div className="t-caption-strong muted">Conversations</div>
            <div className="req active">
              <span className="avatar">{GUIDE.initials}</span>
              <div className="grow">
                <div className="t-body-strong">{GUIDE.name}</div>
                <div className="t-caption muted">1BR · Baltimore Ave & 42nd St</div>
              </div>
            </div>
          </div>

          <section className="card chat">
            <div className="row gap12 chat-header">
              <span className="avatar lg">{GUIDE.initials}</span>
              <div>
                <div className="t-h3">{GUIDE.name}</div>
                <div className="t-caption muted">{GUIDE.chatSubtitle}</div>
              </div>
            </div>
            <div className="row gap12 chat-about">
              <img src={apt.hero} alt="" />
              <div>
                <div className="t-body-strong">About: {apt.title}</div>
                <div className="t-caption muted">
                  {apt.rent} · {apt.areaShort}
                </div>
              </div>
            </div>

            <div className="col gap12 chat-log" data-testid="chat-log">
              {state.chat.map((m) => (
                <div key={m.id} className="col gap8">
                  {firstOfDay.has(m.id) && (
                    <span className="chip listing self-center">
                      <Icon name="calendar" size={13} /> {m.day}
                    </span>
                  )}
                  <Message message={m} />
                </div>
              ))}
              <div ref={endRef} />
            </div>

            <div className="chat-composer">
              <div className="row">
                <input
                  className="field round"
                  placeholder={`Write a message to ${GUIDE.firstName}…`}
                  aria-label={`Message ${GUIDE.firstName}`}
                  value={draft}
                  maxLength={1000}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setShowError(false);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                />
                <button type="button" className="btn primary" onClick={send}>
                  <Icon name="send" /> Send
                </button>
              </div>
              {showError && <div className="field-error">Type a message first.</div>}
              <p className="row top t-caption muted chat-tip">
                <Icon name="note" size={14} />
                Asking about something you see in the video? Pin a sticky note on that spot instead — chat is best for scheduling and general questions.
              </p>
              <p className="t-caption faint">Sample conversation · {GUIDE.firstName}’s replies are prewritten; new messages are saved but not answered.</p>
            </div>
          </section>

          <aside className="card pad col gap12">
            <h2 className="t-h3">Your tour request</h2>
            {stage && (
              <span className={`chip ${stage.className} self-start`}>
                <Icon name={stage.icon} size={13} /> {stage.label}
              </span>
            )}
            <div className="row t-body">
              <Icon name="calendar" /> {slot.long}
            </div>
            <div className="row top t-body" data-testid="chat-request-summary">
              <Icon name="check-circle" />
              <span className="wrap">{tour ? requestSummary(state, tour.id).replace('None yet', 'No requests added yet') : '—'}</span>
            </div>
            <div className="row t-body">
              <Icon name="bookmark" /> {TOUR_PRICE} total
            </div>
            {tour && tourLink && (
              <button type="button" className="btn secondary block" onClick={() => navigate(tourLink)}>
                {ACTION_LABEL[tour.stage]}
              </button>
            )}
          </aside>
        </div>
      </main>
      <DemoBar />
    </>
  );
}

function Message({ message }: { message: ChatMessage }) {
  if (message.from === 'system') {
    return (
      <span className="chip listing self-center">
        <Icon name="check-circle" size={13} /> {message.text}
      </span>
    );
  }
  if (message.from === 'renter') {
    return (
      <div className="col gap4 message mine">
        <span className="t-caption">
          <b>{RENTER.name}</b> <span className="muted">{message.at}</span>
        </span>
        <div className="bubble renter wrap">{message.text}</div>
      </div>
    );
  }
  return (
    <div className="row top message">
      <span className="avatar">{GUIDE.initials}</span>
      <div className="col gap4">
        <span className="t-caption">
          <b>{GUIDE.name}</b> <span className="muted">{message.at}</span>
        </span>
        <div className="bubble plain wrap">{message.text}</div>
      </div>
    </div>
  );
}
