import { Link } from 'react-router-dom';
import { tourThumb } from '../../state/recording';
import { APARTMENTS, type ApartmentId } from '../../data/sampleData';
import { useStore } from '../../state/useStore';
import { countQuestions, observationsForTour, questionsForTour, tourPath, tourSlot } from '../../state/selectors';
import type { Tour } from '../../state/types';
import { Icon } from '../../components/Icon';
import { SampleTourChip, StandInTourChip, TourStageChip } from '../../components/StatusChip';
import { isLegacyTour } from '../../state/recording';

function progress(total: number, answered: number, unresolved: number, notes: number) {
  if (total === 0) return notes ? `No requests · ${notes} note${notes > 1 ? 's' : ''} from Aisha` : 'No requests';
  const parts = [`${total} ${total === 1 ? 'request' : 'requests'}`];
  if (answered) parts.push(`${answered} answered`);
  if (unresolved) parts.push(`${unresolved} need attention`);
  if (notes) parts.push(`${notes} note${notes > 1 ? 's' : ''} from Aisha`);
  return parts.join(' · ');
}

/** One saved tour; opens wherever that tour is (plan, request, live, summary or review). */
export function TourCard({ tour, compact }: { tour: Tour; compact?: boolean }) {
  const { state } = useStore();
  const apt = APARTMENTS[tour.apartmentId as ApartmentId];
  const counts = countQuestions(questionsForTour(state, tour.id));
  const notes = observationsForTour(state, tour.id).length;
  return (
    <Link to={tourPath(tour)} className={`card row gap16 tour-card ${compact ? 'compact' : ''}`} data-testid={`tour-card-${tour.id}`}>
      {!compact && <img src={tourThumb(tour)} alt="" />}
      <div className="grow col gap4">
        <div className={compact ? 't-body-strong' : 't-h3'}>{apt.title}</div>
        <div className="t-body muted row gap8 wrap-items">
          <span className="row gap4">
            <Icon name="calendar" size={14} /> {tourSlot(tour).long}
          </span>
          <span>· {progress(counts.total, counts.answered, counts.couldntVerify + counts.notAnswered, notes)}</span>
        </div>
      </div>
      {tour.isSample && <SampleTourChip />}
      {isLegacyTour(tour) && <StandInTourChip />}
      <TourStageChip stage={tour.stage} />
      <Icon name="chevron-right" />
    </Link>
  );
}
