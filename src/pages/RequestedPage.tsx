import { useNavigate, useParams } from 'react-router-dom';
import { APARTMENTS, GUIDE, TOUR_PRICE, slotById, type ApartmentId } from '../data/sampleData';
import { useStore } from '../state/useStore';
import { questionsForTour, requestSummary } from '../state/selectors';
import { DemoBar, DemoChip } from '../components/DemoControls';
import { Icon } from '../components/Icon';
import { Redirect } from '../components/Redirect';
import { BackLink, TopNav } from '../components/TopNav';
import { NotFound } from './NotFound';

export function RequestedPage() {
  const { tourId = '' } = useParams();
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const tour = state.tours[tourId];
  if (!tour) return <NotFound />;
  if (tour.stage === 'planning') return <Redirect to={`/tours/${tour.id}/plan`} />;
  if (tour.stage === 'live') return <Redirect to={`/tours/${tour.id}/live`} />;

  const apt = APARTMENTS[tour.apartmentId as ApartmentId];
  const slot = slotById(tour.slotId);
  const hasQuestions = questionsForTour(state, tour.id).length > 0;
  const details: [string, string][] = [
    ['Guide', `${GUIDE.name} · ${GUIDE.rating} · Penn grad student`],
    ['Time', `${slot.long} (30 min)`],
    ['Requested checks', requestSummary(state, tour.id)],
    ['Tour price', `${TOUR_PRICE} total`],
  ];

  const startLive = () => {
    dispatch({ type: 'START_LIVE', tourId: tour.id });
    navigate(`/tours/${tour.id}/live`);
  };

  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <div className="page-head">
          {tour.isSample ? <BackLink to="/tours">Back to My tours</BackLink> : <BackLink to="/">Back to apartment</BackLink>}
        </div>
        <div className="card pad col gap20 confirmation">
          <div className="col gap8 center confirmation-head">
            <span className="confirmation-icon">
              <Icon name="check" size={24} />
            </span>
            <h1 className="t-h1">Tour request sent to {GUIDE.firstName}</h1>
            <p className="t-body muted">{GUIDE.firstName} usually confirms within an hour. We’ll notify you.</p>
            {tour.stage !== 'requested' && <span className="chip not_answered">This tour has already happened</span>}
          </div>

          <div className="row gap12 muted-box">
            <img className="confirmation-photo" src={apt.hero} alt="" />
            <div>
              <div className="t-body-strong">{apt.title}</div>
              <div className="t-caption muted">
                {apt.areaShort} · {apt.rent} · {apt.walk}
              </div>
            </div>
          </div>

          <dl className="col details">
            {details.map(([label, value]) => (
              <div key={label} className="row gap16">
                <dt className="t-body muted">{label}</dt>
                <dd className="t-body-strong grow wrap" data-testid={label === 'Requested checks' ? 'requested-checks' : undefined}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          {tour.isSample && (
            <p className="t-caption muted row gap4" data-testid="sample-request">
              <Icon name="info" size={13} /> Sample tour: a prebuilt request for another apartment. It has no listing page, floor plan, recording or booking in this
              prototype, so it can’t be planned or started.
            </p>
          )}
          {tour.stage === 'requested' && !tour.isSample && (
            <div className="row end">
              <button type="button" className="btn secondary" onClick={() => navigate('/messages')}>
                <Icon name="message" /> Message {GUIDE.firstName}
              </button>
              <button type="button" className="btn secondary" onClick={() => navigate(`/tours/${tour.id}/plan`)}>
                <Icon name="pin" /> {hasQuestions ? 'Edit plan' : 'Plan your tour on the floor plan'}
              </button>
            </div>
          )}
        </div>
      </main>
      <DemoBar>{tour.stage === 'requested' && !tour.isSample && <DemoChip onClick={startLive}>Simulate · {slot.long} — live tour starts →</DemoChip>}</DemoBar>
    </>
  );
}
