import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { roomName } from '../../data/floorPlan';
import { shotAt } from '../../data/media';
import { formatTime } from '../../lib/time';
import { useStore } from '../../state/useStore';
import { observationsForTour, questionsForTour, tourPath } from '../../state/selectors';
import { isReviewable, observationMoment, questionMoment, recordedSegments, recordingEnd, tourMedia, tourLayoutId } from '../../state/recording';
import type { Evidence } from '../../state/types';
import { DemoBar } from '../../components/DemoControls';
import { FloorPlan } from '../../components/FloorPlan';
import { Icon } from '../../components/Icon';
import { Lightbox } from '../../components/Lightbox';
import { Redirect } from '../../components/Redirect';
import { BackLink, TopNav } from '../../components/TopNav';
import { NotFound } from '../NotFound';
import { ReviewHeader, ReviewObservationCard, ReviewQuestionCard } from './shared';

type Clip = { key: string; label: string; time: number; to: string };

/** Figma R2 / R4 / R5 — one room's questions, Aisha's notes and clips. */
export function RoomPage() {
  const { tourId = '', roomId = '' } = useParams();
  const { state } = useStore();
  const navigate = useNavigate();
  const [openEvidence, setOpenEvidence] = useState<Evidence | null>(null);
  const tour = state.tours[tourId];
  if (!tour) return <NotFound />;
  const media = tourMedia(tour);
  if (!isReviewable(tour) || !media) return <Redirect to={tourPath(tour)} />;

  const end = recordingEnd(tour, media);
  const overview = tour.stage === 'ended_early' ? `/tours/${tour.id}/ended` : `/tours/${tour.id}/review`;
  const allQuestions = questionsForTour(state, tour.id);
  const allObservations = observationsForTour(state, tour.id);
  const questions = allQuestions.filter((q) => q.roomId === roomId);
  const observations = allObservations.filter((o) => o.roomId === roomId);
  const filmed = recordedSegments(media, end).filter((s) => s.roomId === roomId);
  const questionLink = (id: string) => `/tours/${tour.id}/moment/q/${id}`;
  const observationLink = (id: string) => `/tours/${tour.id}/moment/o/${id}`;

  const clips: Clip[] = [];
  for (const q of questions) {
    const m = questionMoment(q, end);
    if (m) clips.push({ key: q.id, label: `${q.spotLabel ?? roomName(q.roomId)} · ${formatTime(m.time)}`, time: m.time, to: questionLink(q.id) });
  }
  for (const o of observations) {
    if (!observationMoment(o, end)) continue;
    clips.push({ key: o.id, label: `${o.spotLabel} · ${formatTime(o.video.time)}`, time: o.video.time, to: observationLink(o.id) });
  }
  clips.sort((a, b) => a.time - b.time);

  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <ReviewHeader tour={tour} back={<BackLink to={overview}>{tour.stage === 'ended_early' ? 'Back to progress' : 'All rooms'}</BackLink>} />

        <div className="two-col review">
          <section className="card pad">
            <div className="row section-title">
              <h2 className="t-h3">{roomName(roomId)}</h2>
              <span className="t-body muted">selected</span>
            </div>
            <FloorPlan
              layoutId={tourLayoutId(tour)}
              onRoomClick={(id) => navigate(`/tours/${tour.id}/room/${id}`)}
              highlights={[{ roomId, tone: 'selected' }]}
              pins={allQuestions.map((q) => ({ id: q.id, n: q.pinNumber, plan: q.plan, status: q.status, label: `Request ${q.pinNumber}`, onClick: () => navigate(questionLink(q.id)) }))}
              observations={allObservations.map((o) => ({ id: o.id, plan: o.plan, label: o.title, onClick: () => navigate(observationLink(o.id)) }))}
            />
          </section>

          <section className="card pad col gap16" data-testid="room-panel">
            <div className="col gap8">
              <div className="t-caption-strong muted">{clips.length ? 'Clips in this room' : 'Recording'}</div>
              {clips.length > 0 ? (
                <div className="thumb-grid">
                  {clips.map((c) => (
                    <button key={c.key} type="button" className="thumb wide" onClick={() => navigate(c.to)}>
                      <img src={shotAt(media, c.time).poster} alt="" />
                      <span className="cap">
                        <Icon name="play" size={10} /> {c.label}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="t-caption muted">
                  {filmed.length
                    ? `The recording shows the ${roomName(roomId)} at ${filmed.map((s) => `${formatTime(s.start)}–${formatTime(s.end)}`).join(', ')}.`
                    : `The recording never shows the ${roomName(roomId)}${tour.stage === 'ended_early' ? ' before you ended the tour' : ''}.`}
                </p>
              )}
              {questions.length === 0 && observations.length === 0 && <p className="t-caption muted">No saved questions or notes in this room.</p>}
            </div>
            {questions.map((q) => (
              <ReviewQuestionCard key={q.id} question={q} tour={tour} onOpenEvidence={setOpenEvidence} onJump={() => navigate(questionLink(q.id))} />
            ))}
            {observations.map((o) => (
              <ReviewObservationCard key={o.id} observation={o} onOpenEvidence={setOpenEvidence} onJump={() => navigate(observationLink(o.id))} />
            ))}
          </section>
        </div>
      </main>
      <DemoBar />
      {openEvidence && <Lightbox evidence={openEvidence} onClose={() => setOpenEvidence(null)} />}
    </>
  );
}
