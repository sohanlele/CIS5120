import { Link } from 'react-router-dom';
import { APARTMENTS, type ApartmentId } from '../../data/sampleData';
import { useStore } from '../../state/useStore';
import { toursFor } from '../../state/selectors';
import { DemoBar } from '../../components/DemoControls';
import { Icon } from '../../components/Icon';
import { TopNav } from '../../components/TopNav';
import { TourCard } from './TourCard';

/** Apartments saved with "Save to shortlist", each with its tours. One card per apartment. */
export function ShortlistPage() {
  const { state, dispatch } = useStore();
  const saved = [...new Set(state.shortlist)].filter((id) => id in APARTMENTS) as ApartmentId[];
  return (
    <>
      <TopNav active="shortlist" />
      <main className="page">
        <div className="page-head">
          <div className="grow">
            <h1 className="t-h1">Shortlist</h1>
            <p className="t-body muted">Apartments you saved, with the tours you took of them.</p>
          </div>
        </div>
        {saved.length === 0 ? (
          <div className="card pad col gap12 narrow-card" data-testid="shortlist-empty">
            <h2 className="t-h3">Nothing saved yet</h2>
            <p className="t-body muted">Use “Save to shortlist” on the listing or on a tour review to keep an apartment here.</p>
            <Link className="btn primary self-start" to="/">
              Go to the apartment
            </Link>
          </div>
        ) : (
          <ul className="col gap16" data-testid="shortlist-list">
            {saved.map((id) => {
              const apt = APARTMENTS[id];
              const tours = toursFor(state, id);
              return (
                <li key={id} className="card shortlist-card" data-testid={`shortlist-${id}`}>
                  <img src={apt.hero} alt="" />
                  <div className="col gap12 grow">
                    <div className="col gap4">
                      <h2 className="t-h2">{apt.title}</h2>
                      <div className="row gap16 wrap-items muted">
                        <span className="row t-body-strong listing-rent">
                          <Icon name="bookmark" /> {apt.rent}
                        </span>
                        <span className="row">
                          <Icon name="walk" /> {apt.walk}
                        </span>
                        <span className="row">
                          <Icon name="pin" /> {apt.area}
                        </span>
                      </div>
                    </div>
                    <div className="col gap8">
                      <div className="t-caption-strong muted">Your tours of this apartment</div>
                      {tours.length === 0 && <p className="t-caption muted">No tours yet.</p>}
                      {tours.map((tour) => (
                        <TourCard key={tour.id} tour={tour} compact />
                      ))}
                    </div>
                    <div className="row">
                      {apt.hasListing && (
                        <Link className="btn primary" to="/" data-testid="open-listing">
                          Open listing
                        </Link>
                      )}
                      <button type="button" className="btn secondary" onClick={() => dispatch({ type: 'TOGGLE_SHORTLIST', apartmentId: id })} data-testid="remove-shortlist">
                        <Icon name="x" /> Remove from shortlist
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      <DemoBar />
    </>
  );
}
