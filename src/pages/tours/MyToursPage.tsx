import { Link } from 'react-router-dom';
import { useStore } from '../../state/useStore';
import { DemoBar } from '../../components/DemoControls';
import { TopNav } from '../../components/TopNav';
import { TourCard } from './TourCard';

/** Every saved tour, newest first: drafts, requests, live, ended early and completed. */
export function MyToursPage() {
  const { state } = useStore();
  const tours = state.tourOrder.map((id) => state.tours[id]).filter(Boolean);
  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <div className="page-head">
          <div className="grow">
            <h1 className="t-h1">My tours</h1>
            <p className="t-body muted">Every tour you’ve planned, requested or taken. Open one to pick up where you left off.</p>
          </div>
        </div>
        {tours.length === 0 ? (
          <div className="card pad col gap12 narrow-card" data-testid="tours-empty">
            <h2 className="t-h3">No tours yet</h2>
            <p className="t-body muted">Plan a tour from an apartment and it will show up here.</p>
            <Link className="btn primary self-start" to="/">
              Go to the apartment
            </Link>
          </div>
        ) : (
          <ul className="col gap12" data-testid="tour-list">
            {tours.map((tour) => (
              <li key={tour.id}>
                <TourCard tour={tour} />
              </li>
            ))}
          </ul>
        )}
      </main>
      <DemoBar />
    </>
  );
}
