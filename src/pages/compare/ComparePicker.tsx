import { useNavigate } from 'react-router-dom';
import { tourThumb } from '../../state/recording';
import { SampleTourChip } from '../../components/StatusChip';
import { APARTMENTS, GUIDE, type ApartmentId } from '../../data/sampleData';
import { useStore } from '../../state/useStore';
import { tourSlot } from '../../state/selectors';
import type { Tour } from '../../state/types';
import { DemoBar } from '../../components/DemoControls';
import { Icon } from '../../components/Icon';
import { BackLink, TopNav } from '../../components/TopNav';
import { compareBackLink } from './backLink';

function describe(tour: Tour) {
  const apt = APARTMENTS[tour.apartmentId as ApartmentId];
  if (tour.stage === 'completed') return `${tour.mediaId ? 'Recorded tour' : 'Sample tour · photos only'} · ${tourSlot(tour).date} · with ${GUIDE.name} · ${apt.rentShort}`;
  if (tour.stage === 'ended_early') return 'Tour ended early · can’t be compared';
  return 'Tour not done yet · can’t be compared';
}

/** Figma C1 — pick exactly two finished tours. */
export function ComparePicker() {
  const { state, dispatch } = useStore();
  const navigate = useNavigate();
  const back = compareBackLink(state);
  const tours = state.tourOrder
    .map((id) => state.tours[id])
    .filter((t) => t && (t.stage === 'completed' || t.stage === 'ended_early' || t.isSample))
    .sort((a, b) => Number(b.stage === 'completed') - Number(a.stage === 'completed'));
  const selected = state.compareSelection.filter((id) => state.tours[id]?.stage === 'completed');

  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <div className="page-head">
          <BackLink to={back.to}>{back.label}</BackLink>
          <div className="grow">
            <h1 className="t-h1">Compare saved tours</h1>
            <p className="t-body muted">Pick two tours you’ve finished. Nothing is ranked — the comparison only lines up what each tour found.</p>
          </div>
        </div>

        <ul className="col gap12">
          {tours.map((tour) => {
            const apt = APARTMENTS[tour.apartmentId as ApartmentId];
            const checked = selected.includes(tour.id);
            const comparable = tour.stage === 'completed';
            return (
              <li key={tour.id}>
                <label className={`card row gap16 pick ${checked ? 'checked' : ''} ${comparable ? '' : 'unavailable'}`} data-testid={`pick-${tour.id}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!comparable || (!checked && selected.length >= 2)}
                    onChange={() => dispatch({ type: 'TOGGLE_COMPARE', tourId: tour.id })}
                    aria-label={`Compare ${apt.title}`}
                  />
                  <img src={tourThumb(tour)} alt="" />
                  <div className="grow">
                    <div className="t-h3">{apt.title}</div>
                    <div className="t-body muted">{describe(tour)}</div>
                  </div>
                  {tour.isSample && <SampleTourChip />}
                </label>
              </li>
            );
          })}
        </ul>

        <div className="row" style={{ marginTop: 16 }}>
          <span className="t-body muted grow" data-testid="pick-count">
            {selected.length} of 2 selected
          </span>
          <button type="button" className="btn primary" disabled={selected.length !== 2} onClick={() => navigate('/compare/view')} data-testid="compare-go">
            <Icon name="layers" /> Compare 2 tours
          </button>
        </div>
      </main>
      <DemoBar />
    </>
  );
}
