import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { GUIDE } from '../../data/sampleData';
import { locationLabel, roomName } from '../../data/floorPlan';
import { formatTime } from '../../lib/time';
import { useStore } from '../../state/useStore';
import { observationsForTour, questionsForTour, tourPath } from '../../state/selectors';
import { isReviewable, observationMoment, questionMoment, recordingEnd, tourMedia, tourLayoutId } from '../../state/recording';
import type { Evidence, Observation, Question } from '../../state/types';
import { DemoBar } from '../../components/DemoControls';
import { FloorPlan } from '../../components/FloorPlan';
import { Lightbox } from '../../components/Lightbox';
import { ObservationMarker } from '../../components/ObservationMarker';
import { PinBadge } from '../../components/PinBadge';
import { RecordedPlayer, type VideoMarker } from '../../components/RecordedPlayer';
import { Redirect } from '../../components/Redirect';
import { STATUS } from '../../components/status';
import { SourceChip } from '../../components/StatusChip';
import { BackLink, TopNav } from '../../components/TopNav';
import { NotFound } from '../NotFound';
import { ReviewHeader, ReviewObservationCard, ReviewQuestionCard } from './shared';

/** Figma R3 — a saved question or note opened at its moment in the recording. */
export function MomentPage() {
  const { tourId = '', kind = 'q', itemId = '' } = useParams();
  const [params] = useSearchParams();
  const fromCompare = params.get('from') === 'compare';
  const { state } = useStore();
  const navigate = useNavigate();
  const [openEvidence, setOpenEvidence] = useState<Evidence | null>(null);
  const [manualSeek, setManualSeek] = useState<{ time: number; key: number } | null>(null);

  const tour = state.tours[tourId];
  const media = tour && tourMedia(tour);
  if (!tour || !media) return <NotFound />;
  if (!isReviewable(tour)) return <Redirect to={tourPath(tour)} />;

  const question: Question | undefined = kind === 'q' ? state.questions[itemId] : undefined;
  const observation: Observation | undefined = kind === 'o' ? state.observations[itemId] : undefined;
  const item = question ?? observation;
  if (!item || item.tourId !== tour.id) return <NotFound message="That question or note no longer exists in this tour." />;

  const roomId = item.roomId;
  const end = recordingEnd(tour, media);
  const endedEarly = tour.stage === 'ended_early';
  const moment = question ? questionMoment(question, end) : observationMoment(observation!, end);
  const overview = endedEarly ? `/tours/${tour.id}/ended` : `/tours/${tour.id}/review`;
  const query = fromCompare ? '?from=compare' : '';
  const questions = questionsForTour(state, tour.id);
  const observations = observationsForTour(state, tour.id);

  const markers: VideoMarker[] = [];
  for (const q of questions) {
    const spot = questionMoment(q, end);
    if (!spot) continue;
    markers.push({
      key: q.id,
      time: spot.time,
      at: spot.video,
      sticky: q.status !== 'answered',
      onClick: () => navigate(`/tours/${tour.id}/moment/q/${q.id}${query}`),
      node: (
        <>
          <PinBadge n={q.pinNumber} status={q.status} inline />
          <span className="col">
            <span className="t-caption-strong">{STATUS[q.status].label}</span>
            <span className="wrap">{q.text}</span>
          </span>
        </>
      ),
    });
  }
  for (const o of observations) {
    if (!observationMoment(o, end)) continue;
    markers.push({
      key: o.id,
      time: o.video.time,
      at: o.video.point,
      onClick: () => navigate(`/tours/${tour.id}/moment/o/${o.id}${query}`),
      node: (
        <>
          <ObservationMarker />
          <SourceChip kind="guide" />
          <span className="wrap">{o.title}</span>
        </>
      ),
    });
  }

  const otherPins = questions
    .filter((q) => q.id !== question?.id)
    .map((q) => ({ q, m: questionMoment(q, end) }))
    .filter(({ m }) => m)
    .map(({ q, m }) => `${formatTime(m!.time)} ${q.spotLabel ?? roomName(q.roomId).toLowerCase()}`);

  const caption = moment
    ? `Jumped to ${formatTime(moment.time)} in the ${roomName(roomId)} segment${otherPins.length ? ` · other pins: ${otherPins.join(', ')}` : ''}`
    : endedEarly
      ? `No recorded moment for this question — ${GUIDE.firstName} didn’t film it before you ended the tour.`
      : 'No recorded moment was saved for this question.';

  let back = { to: `/tours/${tour.id}/room/${roomId}`, label: `Back to ${roomName(roomId)}` };
  if (fromCompare) back = { to: '/compare/view', label: 'Back to comparison' };
  else if (endedEarly) back = { to: overview, label: 'Back to progress' };

  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <ReviewHeader tour={tour} back={<BackLink to={back.to}>{back.label}</BackLink>} />

        <div className="two-col media">
          <RecordedPlayer media={media} end={end} seekTo={manualSeek?.time ?? moment?.time ?? null} seekKey={manualSeek?.key ?? 0} markers={markers} caption={caption} />

          <section className="card accent pad col gap12" data-testid="moment-panel">
            {question && (
              <ReviewQuestionCard question={question} tour={tour} detailed onOpenEvidence={setOpenEvidence} onSeek={(time) => setManualSeek({ time, key: Date.now() })} />
            )}
            {observation && <ReviewObservationCard observation={observation} detailed onOpenEvidence={setOpenEvidence} />}

            <div className="row gap12 muted-box">
              <div className="plan-thumb md">
                <FloorPlan
                  layoutId={tourLayoutId(tour)}
                  showFooter={false}
                  pins={question ? [{ id: question.id, n: question.pinNumber, plan: question.plan, status: question.status, label: `Pin ${question.pinNumber}` }] : []}
                  observations={observation ? [{ id: observation.id, plan: observation.plan, label: observation.title }] : []}
                  highlights={[{ roomId, tone: 'selected' }]}
                />
              </div>
              <div className="col gap4">
                <div className="t-body-strong">
                  {question
                    ? `Pin ${question.pinNumber} · ${locationLabel(question.roomId, question.spotLabel)}`
                    : `${GUIDE.firstName}’s note · ${locationLabel(observation!.roomId, observation!.spotLabel)}`}
                </div>
                <BackLink to={fromCompare ? '/compare/view' : overview}>{fromCompare ? 'Back to comparison' : 'Back to plan'}</BackLink>
              </div>
            </div>
          </section>
        </div>
      </main>
      <DemoBar />
      {openEvidence && <Lightbox evidence={openEvidence} onClose={() => setOpenEvidence(null)} />}
    </>
  );
}
