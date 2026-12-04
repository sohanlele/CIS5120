import { useNavigate, useParams } from 'react-router-dom';
import { tourLayoutId } from '../../state/recording';
import { APARTMENTS, GUIDE, type ApartmentId } from '../../data/sampleData';
import { locationLabel, roomName } from '../../data/floorPlan';
import { formatTime } from '../../lib/time';
import { useStore } from '../../state/useStore';
import { countQuestions, evidenceFor, needsAttention, observationsForTour, questionsForTour, roomSummaries, tourPath, type Counts, type RoomSummary } from '../../state/selectors';
import type { Question } from '../../state/types';
import { DemoBar } from '../../components/DemoControls';
import { FloorPlan } from '../../components/FloorPlan';
import { Icon } from '../../components/Icon';
import type { IconName } from '../../components/iconPaths';
import { ObservationMarker } from '../../components/ObservationMarker';
import { PinBadge } from '../../components/PinBadge';
import { Redirect } from '../../components/Redirect';
import { StatusChip } from '../../components/StatusChip';
import { BackLink, TopNav } from '../../components/TopNav';
import { NotFound } from '../NotFound';
import { roomHighlights, roomStatusText } from './helpers';
import { RequestFollowUpButton, ReviewHeader } from './shared';

function coverageSentence(c: Counts) {
  if (c.total === 0) return 'No requests were pinned for this tour.';
  const parts = [
    c.answered && `${c.answered} answered`,
    c.couldntVerify && `${c.couldntVerify} couldn’t verify`,
    c.notAnswered && `${c.notAnswered} not answered`,
  ].filter(Boolean);
  return `${c.total} ${c.total === 1 ? 'request' : 'requests'} · ${parts.join(' · ')}`;
}

function roomRowText(r: RoomSummary) {
  return [...roomStatusText(r), `${r.clipCount} ${r.clipCount === 1 ? 'clip' : 'clips'}`].join(' · ');
}

/** Figma R1 — the recorded tour, explored through the floor plan. */
export function ReviewOverview() {
  const { tourId = '' } = useParams();
  const { state } = useStore();
  const navigate = useNavigate();
  const tour = state.tours[tourId];
  if (!tour) return <NotFound />;
  if (tour.stage !== 'completed') return <Redirect to={tourPath(tour)} />;

  const questions = questionsForTour(state, tour.id);
  const observations = observationsForTour(state, tour.id);
  const counts = countQuestions(questions);
  const attention = needsAttention(questions);
  const answered = questions.filter((q) => q.status === 'answered');
  const rooms = roomSummaries(state, tour.id);
  const apt = APARTMENTS[tour.apartmentId as ApartmentId];
  // The Chestnut St sample tour has no recording or floor plan, only photos/stills.
  const hasRecording = !!tour.mediaId;
  const questionLink = (q: Question) => {
    if (hasRecording) return `/tours/${tour.id}/moment/q/${q.id}`;
    const evidenceId = q.answer?.evidenceIds[0];
    return evidenceId ? `/evidence/${evidenceId}` : null;
  };
  const openQuestion = (q: Question) => {
    const link = questionLink(q);
    if (link) navigate(link);
  };

  const allTiles: { n: number; label: string; status: string; icon: IconName }[] = [
    { n: counts.answered, label: 'Answered', status: 'answered', icon: 'check-circle' },
    { n: counts.couldntVerify, label: 'Couldn’t verify', status: 'couldnt_verify', icon: 'alert' },
    { n: counts.notAnswered, label: 'Not answered', status: 'not_answered', icon: 'help' },
  ];
  const tiles = allTiles.filter((t) => t.n > 0);

  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <ReviewHeader tour={tour} back={<BackLink to="/tours">Back to My tours</BackLink>} />

        <div className="two-col review">
          {!hasRecording && (
            <section className="card pad col gap12" data-testid="no-recording">
              <img className="evidence-image" src={apt.hero} alt={apt.title} />
              <p className="t-body muted">
                Sample tour: no floor plan or recording was provided for this apartment, so it can’t be explored by room. The photos and stills {GUIDE.firstName} took are
                linked from each answer.
              </p>
            </section>
          )}
          {hasRecording && (
          <section className="card pad">
            <div className="row section-title">
              <h2 className="t-h3">Explore by room</h2>
              <span className="t-body muted">Click a room or a pin</span>
            </div>
            <FloorPlan
              layoutId={tourLayoutId(tour)}
              testId="review-plan"
              onRoomClick={(roomId) => navigate(`/tours/${tour.id}/room/${roomId}`)}
              highlights={roomHighlights(rooms)}
              pins={questions.map((q) => ({
                id: q.id,
                n: q.pinNumber,
                plan: q.plan,
                status: q.status,
                label: `Request ${q.pinNumber}: ${q.text}`,
                onClick: () => openQuestion(q),
              }))}
              observations={observations.map((o) => ({
                id: o.id,
                plan: o.plan,
                label: `Added by ${GUIDE.firstName}: ${o.title}`,
                onClick: () => navigate(`/tours/${tour.id}/moment/o/${o.id}`),
              }))}
            />
          </section>
          )}

          <section className="card pad col gap16">
            <div className="col gap4">
              <h2 className="t-h2">What the tour covered</h2>
              <p className="t-body muted" data-testid="review-summary">
                {coverageSentence(counts)}
              </p>
            </div>

            {tiles.length > 0 && (
              <div className="stat-tiles" style={{ gridTemplateColumns: `repeat(${tiles.length}, 1fr)` }}>
                {tiles.map((t) => (
                  <div key={t.status} className={`stat-tile ${t.status}`} data-testid={`tile-${t.status}`}>
                    <span className="row gap4 t-h2">
                      <Icon name={t.icon} size={18} /> {t.n}
                    </span>
                    <span className="t-caption-strong">{t.label}</span>
                  </div>
                ))}
              </div>
            )}

            <div className={`col gap8 attention ${attention.length ? 'has-items' : ''}`} data-testid="needs-attention">
              <div className="t-h3 row">
                <Icon name="alert" size={18} /> Needs attention{attention.length > 0 && ` · ${attention.length}`}
              </div>
              {attention.length === 0 && (
                <p className="t-caption muted">{counts.total ? 'Nothing needs attention — every question was answered.' : 'Nothing to follow up on.'}</p>
              )}
              {attention.map((q) => (
                <div key={q.id} className="attention-item col gap4">
                  <div className="row top">
                    <PinBadge n={q.pinNumber} status={q.status} inline />
                    <button type="button" className="plain-btn grow" onClick={() => openQuestion(q)} disabled={!questionLink(q)}>
                      <span className="t-caption muted block">
                        {locationLabel(q.roomId, q.spotLabel)}
                        {q.source === 'live' && ' · asked live'}
                      </span>
                      <span className="t-body-strong wrap block">{q.text}</span>
                    </button>
                    <StatusChip status={q.status} />
                  </div>
                  <div className="col gap4 attention-detail">
                    {q.reason && <p className="t-caption muted wrap">{q.reason}</p>}
                    <div>
                      <RequestFollowUpButton question={q} />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {answered.length > 0 && (
              <div className="col gap8">
                {answered.map((q) => {
                  const hasPhoto = q.answer && evidenceFor(state, q.answer.evidenceIds).some((e) => e.kind === 'photo');
                  const hasStill = q.answer && evidenceFor(state, q.answer.evidenceIds).some((e) => e.kind === 'moment' && e.time == null);
                  const sources = [hasPhoto && 'photo', hasStill && 'still', q.answer?.moment && `moment ${formatTime(q.answer.moment.time)}`].filter(Boolean).join(' + ');
                  return (
                    <button key={q.id} type="button" className="plain-btn row top" onClick={() => openQuestion(q)}>
                      <span className="ok">
                        <Icon name="check-circle" />
                      </span>
                      <span>
                        <span className="t-body-strong wrap block">
                          {q.text} · {roomName(q.roomId)}
                        </span>
                        <span className="t-caption muted">
                          {q.answer?.shortText} ({sources})
                        </span>
                        {q.followUps.length > 0 && <span className="t-caption warn block">Follow-up sent · waiting for {GUIDE.firstName}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {observations.length > 0 && (
              <div className="col gap8">
                <div className="t-caption-strong muted">Added by {GUIDE.firstName} · not one of your questions</div>
                {observations.map((o) => (
                  <button key={o.id} type="button" className="req guide-row" disabled={!hasRecording} onClick={() => navigate(`/tours/${tour.id}/moment/o/${o.id}`)}>
                    <ObservationMarker />
                    <span className="grow">
                      <span className="t-caption muted block">
                        {locationLabel(o.roomId, o.spotLabel)}
                        {hasRecording && ` · ${formatTime(o.video.time)}`}
                      </span>
                      <span className="t-body">{o.title}</span>
                    </span>
                    {o.followUps.length > 0 && <span className="chip followup">Follow-up sent</span>}
                  </button>
                ))}
              </div>
            )}

            {hasRecording && (
            <div className="col gap8">
              <div className="t-caption-strong muted">Rooms</div>
              {rooms.map((r) => (
                <button key={r.roomId} type="button" className="req" onClick={() => navigate(`/tours/${tour.id}/room/${r.roomId}`)} data-testid={`room-row-${r.roomId}`}>
                  <span className="t-body-strong">{r.name}</span>
                  <span className="t-caption muted grow">{roomRowText(r)}</span>
                  <Icon name="chevron-right" />
                </button>
              ))}
            </div>
            )}
          </section>
        </div>
      </main>
      <DemoBar />
    </>
  );
}
