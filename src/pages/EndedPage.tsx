import { useNavigate, useParams } from 'react-router-dom';
import { APARTMENTS, GUIDE, type ApartmentId } from '../data/sampleData';
import { locationLabel } from '../data/floorPlan';
import { formatTime } from '../lib/time';
import { useStore } from '../state/useStore';
import { countQuestions, observationsForTour, questionsForTour } from '../state/selectors';
import { DemoBar } from '../components/DemoControls';
import { FloorPlan } from '../components/FloorPlan';
import { Icon } from '../components/Icon';
import { ObservationMarker } from '../components/ObservationMarker';
import { PinBadge } from '../components/PinBadge';
import { Redirect } from '../components/Redirect';
import { ShortlistButton } from '../components/ShortlistButton';
import { SourceChip, StatusChip } from '../components/StatusChip';
import { TopNav } from '../components/TopNav';
import { NotFound } from './NotFound';

/** Figma E1 — summary after the renter leaves the live tour early. */
export function EndedPage() {
  const { tourId = '' } = useParams();
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const tour = state.tours[tourId];
  if (!tour) return <NotFound />;
  if (tour.stage !== 'ended_early') return <Redirect to="/my-tour" />;

  const apt = APARTMENTS[tour.apartmentId as ApartmentId];
  const questions = questionsForTour(state, tour.id);
  const observations = observationsForTour(state, tour.id);
  const counts = countQuestions(questions);

  const planAnother = () => {
    dispatch({ type: 'NEW_TOUR', apartmentId: apt.id });
    navigate('/my-tour');
  };

  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <div className="page-head">
          <div className="grow col gap4">
            <span className="chip checking self-start">
              <Icon name="alert" size={13} /> Tour ended early
            </span>
            <h1 className="t-h1">{apt.title}</h1>
            <p className="t-body muted">
              You ended the live tour at {formatTime(tour.endedAt ?? 0)}, before every request was checked. Only what {GUIDE.firstName} actually checked is marked.
            </p>
          </div>
          <ShortlistButton saved={state.shortlist.includes(apt.id)} onToggle={() => dispatch({ type: 'TOGGLE_SHORTLIST', apartmentId: apt.id })} />
        </div>

        <div className="two-col ended-layout">
          <section className="card pad">
            <h2 className="t-h3 section-title">Your plan when the tour ended</h2>
            <FloorPlan
              pins={questions.map((q) => ({ id: q.id, n: q.pinNumber, plan: q.plan, status: q.status, label: `Request ${q.pinNumber}` }))}
              observations={observations.map((o) => ({ id: o.id, plan: o.plan, label: `Added by ${GUIDE.firstName}: ${o.title}` }))}
            />
          </section>

          <section className="card pad col gap12">
            <h2 className="t-h2">Progress so far</h2>
            <div className="t-body-strong" data-testid="ended-count">
              Your requests · {counts.total}
            </div>
            <p className="t-body muted">
              {counts.total === 0
                ? 'You didn’t pin any requests for this tour.'
                : `${counts.answered} answered · ${counts.couldntVerify} couldn’t verify · ${counts.notAnswered} not answered. Requests stay on your plan. Book another tour to check the rest.`}
            </p>
            {questions.map((q) => (
              <div key={q.id} className="req">
                <PinBadge n={q.pinNumber} status={q.status} inline />
                <div className="grow">
                  <div className="t-caption muted">
                    {locationLabel(q.roomId, q.spotLabel)}
                    {q.source === 'live' && ' · asked live'}
                  </div>
                  <div className="t-body wrap">{q.text}</div>
                  {q.answer && <div className="t-caption teal">{q.answer.shortText}</div>}
                  {q.status === 'couldnt_verify' && <div className="t-caption rose">{q.reason}</div>}
                </div>
                <StatusChip status={q.status} />
              </div>
            ))}
            {observations.map((o) => (
              <div key={o.id} className="req">
                <ObservationMarker />
                <div className="grow">
                  <div className="t-caption muted">{locationLabel(o.roomId, o.spotLabel)}</div>
                  <div className="t-body">{o.title}</div>
                </div>
                <SourceChip kind="guide" />
              </div>
            ))}
            <div className="row" style={{ marginTop: 8 }}>
              <button type="button" className="btn primary" onClick={planAnother}>
                <Icon name="calendar" /> Plan another tour
              </button>
              <button type="button" className="btn secondary" onClick={() => navigate('/')}>
                Back to apartment
              </button>
            </div>
          </section>
        </div>
      </main>
      <DemoBar />
    </>
  );
}
