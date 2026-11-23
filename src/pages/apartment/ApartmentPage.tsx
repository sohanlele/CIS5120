import { useNavigate } from 'react-router-dom';
import { APARTMENTS, GUIDE, SLOTS, TOUR_PRICE } from '../../data/sampleData';
import { useStore } from '../../state/useStore';
import { currentTourFor, questionsForTour, tourPath } from '../../state/selectors';
import { DemoBar } from '../../components/DemoControls';
import { FloorPlanDrawing } from '../../components/FloorPlanDrawing';
import { Icon } from '../../components/Icon';
import { SourceChip } from '../../components/StatusChip';
import { ShortlistButton } from '../../components/ShortlistButton';
import { TopNav } from '../../components/TopNav';

export function ApartmentPage() {
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const apt = APARTMENTS.baltimore;
  const tour = currentTourFor(state, apt.id);
  const tourOver = !tour || tour.stage === 'ended_early' || tour.stage === 'completed';
  const inProgress = tour && !tourOver && tour.stage !== 'planning';

  // A listing row flips to "Checked by guide" only once Aisha has actually answered it.
  const guideAnswer = (sampleKey?: string) => {
    if (!tour || !sampleKey) return null;
    return questionsForTour(state, tour.id).find((q) => q.sampleKey === sampleKey && q.status === 'answered')?.answer ?? null;
  };

  const planTour = () => {
    if (tourOver) {
      dispatch({ type: 'NEW_TOUR', apartmentId: apt.id });
      navigate('/my-tour');
    } else {
      navigate(tour.stage === 'live' ? `/tours/${tour.id}/live` : `/tours/${tour.id}/plan`);
    }
  };

  const requestWithoutPlan = () => {
    if (!tour || tourOver) return;
    dispatch({ type: 'REQUEST_NO_PLAN', tourId: tour.id });
    navigate(`/tours/${tour.id}/requested`);
  };

  let planLabel = 'Plan your tour';
  if (tour?.stage === 'live') planLabel = 'Rejoin live tour';
  else if (tour?.stage === 'requested' && !tour.noPlan) planLabel = 'View your plan';

  return (
    <>
      <TopNav active="find" />
      <main className="page">
        {/* recommendations are out of scope for this prototype */}
        <span className="backlink inert" title="Not part of this prototype" style={{ marginBottom: 20 }}>
          <Icon name="chevron-left" /> Back to recommendations
        </span>

        <div className="two-col listing-layout">
          <div className="col gap20">
            <div className="gallery">
              <img src={apt.hero} alt="Building exterior on Baltimore Ave" />
              <div className="gallery-side">
                <img src={apt.thumbs[0]} alt="Bedroom with window" />
                <div className="gallery-more">
                  <img src={apt.thumbs[1]} alt="Kitchen" />
                  <span className="chip sample">
                    <Icon name="layers" size={13} /> All 8 photos
                  </span>
                </div>
              </div>
            </div>

            <div className="col gap8">
              <div className="row">
                <span className="chip solid">
                  <Icon name="star" size={13} /> Top pick for you
                </span>
                <span className="chip sample">
                  <Icon name="info" size={13} /> Sample listing
                </span>
              </div>
              <div className="row between wrap-items gap12">
                <h1 className="t-display">{apt.title}</h1>
                <ShortlistButton saved={state.shortlist.includes(apt.id)} onToggle={() => dispatch({ type: 'TOGGLE_SHORTLIST', apartmentId: apt.id })} />
              </div>
              <div className="row gap16 wrap-items muted">
                <span className="row t-body-strong listing-rent">
                  <Icon name="bookmark" />
                  {apt.rent}
                </span>
                <span className="row">
                  <Icon name="walk" />
                  {apt.walk}
                </span>
                <span className="row">
                  <Icon name="pin" />
                  {apt.area}
                </span>
                <span className="row">
                  <Icon name="home" />
                  {apt.layout}
                </span>
              </div>
            </div>

            <div className="row gap12 wrap-items muted-box">
              <span className="t-caption muted">Status key:</span>
              <SourceChip kind="listing" />
              <SourceChip kind="unchecked" />
              <SourceChip kind="checked" />
            </div>

            {apt.sections.map((section) => (
              <section key={section.title} className="card listing-section">
                <h2 className="t-h2 row">
                  <span className="teal">
                    <Icon name={section.icon} size={20} />
                  </span>
                  {section.title}
                </h2>
                {section.rows.map((row) => {
                  const answer = guideAnswer(row.checkKey);
                  return (
                    <div key={row.label} className="listing-row">
                      <span className="t-body-strong">{row.label}</span>
                      <span className="grow wrap">{answer ? answer.shortText : (row.value ?? '—')}</span>
                      <SourceChip kind={answer ? 'checked' : row.source} />
                    </div>
                  );
                })}
                {section.title === 'Neighborhood' && (
                  <p className="t-caption muted row listing-disclaimer">
                    <Icon name="info" size={13} /> Neighborhood notes are observations at one time — not a guarantee of safety.
                  </p>
                )}
              </section>
            ))}
          </div>

          <aside className="col gap16 sticky-aside">
            <div className="card pad col gap12">
              <div className="row gap12 top">
                <span className="avatar lg">{GUIDE.initials}</span>
                <div className="grow">
                  <div className="t-h2">{GUIDE.name}</div>
                  <div className="t-body muted">{GUIDE.bio}</div>
                  <div className="row gap4 t-caption muted">
                    <Icon name="star" size={13} />
                    <b>{GUIDE.rating}</b> · {GUIDE.tours} tours · {GUIDE.replies}
                  </div>
                </div>
              </div>
              <div className="muted-box">
                <div className="t-body">{GUIDE.review.quote}</div>
                <div className="t-caption muted">{GUIDE.review.by}</div>
              </div>
              <div className="row between">
                <span className="backlink inert" title="Not part of this prototype">
                  <Icon name="chevron-right" /> View all {GUIDE.tours} reviews
                </span>
                <button type="button" className="btn secondary" onClick={() => navigate('/messages')}>
                  <Icon name="message" /> Message {GUIDE.firstName}
                </button>
              </div>
            </div>

            <div className="card accent pad col gap12">
              <h2 className="t-h2">Request a live tour</h2>
              <div className="plan-cta row gap12 top">
                <div className="plan-thumb">
                  <FloorPlanDrawing showFooter={false} />
                </div>
                <div className="col gap8 grow">
                  <div className="t-body-strong">Plan your tour on the floor plan</div>
                  <div className="t-caption muted">Pin questions to rooms and spots. {GUIDE.firstName} sees them during the live tour.</div>
                  <button type="button" className="btn primary self-start" onClick={planTour}>
                    <Icon name="pin" /> {planLabel}
                  </button>
                </div>
              </div>

              <div className="t-body-strong">{GUIDE.firstName}’s available times · November</div>
              <div className="row wrap-items" role="radiogroup" aria-label="Tour time">
                {SLOTS.map((slot) => {
                  const selected = (tour && !tourOver ? tour.slotId : state.selectedSlotId) === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`btn sm pill slot ${selected ? 'toggled' : 'secondary'}`}
                      disabled={inProgress && !selected}
                      onClick={() => dispatch({ type: 'SELECT_SLOT', slotId: slot.id, tourId: tour?.stage === 'planning' ? tour.id : undefined })}
                    >
                      {slot.label} {selected && <Icon name="check" size={14} />}
                    </button>
                  );
                })}
              </div>

              <div className="row muted-box">
                <div className="grow">
                  <div className="t-body-strong">Total tour price</div>
                  <div className="t-caption muted">30-min video tour + sticky-note answers</div>
                </div>
                <span className="t-h2">{TOUR_PRICE}</span>
              </div>

              {inProgress ? (
                <button type="button" className="btn secondary block" onClick={() => navigate(tourPath(tour))}>
                  <Icon name="calendar" /> {tour.stage === 'live' ? 'Rejoin live tour' : 'View tour request'}
                </button>
              ) : (
                <button type="button" className="btn secondary block" onClick={requestWithoutPlan} disabled={tourOver}>
                  <Icon name="calendar" /> Request tour without a plan · {TOUR_PRICE}
                </button>
              )}
              <div className="t-caption muted row gap4">
                <Icon name="info" size={13} /> Nothing is booked until {GUIDE.firstName} confirms the time.
              </div>
            </div>
          </aside>
        </div>
      </main>
      <DemoBar />
    </>
  );
}
