import { APARTMENTS, GUIDE, type ApartmentId } from '../../data/sampleData';
import type { TourVideo } from '../../data/media';
import { formatClock, formatTime } from '../../lib/time';
import { tourSlot } from '../../state/selectors';
import type { Tour } from '../../state/types';
import { Icon } from '../../components/Icon';
import { Wordmark } from '../../components/TopNav';

export function LiveHeader({ tour, media, time, onLeave }: { tour: Tour; media: TourVideo; time: number; onLeave: () => void }) {
  const apt = APARTMENTS[tour.apartmentId as ApartmentId];
  const slot = tourSlot(tour);
  return (
    <header className="topnav live">
      <Wordmark />
      <span className="chip live">LIVE</span>
      <div className="grow">
        <div className="t-body-strong wrap">Live tour · {apt.title.replace('1BR · ', '1BR ')}</div>
        <div className="t-caption muted">
          with {GUIDE.name} · {slot.date} · started {formatClock(slot.startMinutes)}
        </div>
      </div>
      <span className="chip sample" title={media.standIn ? media.standInNote : media.sourceNote} data-testid="sim-label">
        <Icon name="info" size={13} /> Demo simulation · {media.standIn ? 'stand-in clip' : 'prerecorded walkthrough'}
      </span>
      <span className="t-caption muted row" data-testid="live-time">
        <span className="recording-dot" /> Recording for your review · {formatTime(time)}
      </span>
      <button type="button" className="btn secondary" onClick={onLeave}>
        <Icon name="x" /> Leave tour
      </button>
    </header>
  );
}
