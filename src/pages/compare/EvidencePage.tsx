import { useParams, useSearchParams } from 'react-router-dom';
import { APARTMENTS, GUIDE, type ApartmentId } from '../../data/sampleData';
import { formatTime } from '../../lib/time';
import { useStore } from '../../state/useStore';
import { DemoBar } from '../../components/DemoControls';
import { Icon } from '../../components/Icon';
import { SourceChip } from '../../components/StatusChip';
import { BackLink, TopNav } from '../../components/TopNav';
import { NotFound } from '../NotFound';

/** Figma EA / EB1 / EB2 — a photo or still opened from the comparison. */
export function EvidencePage() {
  const { evidenceId = '' } = useParams();
  const [params] = useSearchParams();
  const { state } = useStore();
  const evidence = state.evidence[evidenceId];
  if (!evidence) return <NotFound message="That photo or moment isn’t available anymore." />;

  const question = Object.values(state.questions).find((q) => q.answer?.evidenceIds.includes(evidence.id));
  const observation = Object.values(state.observations).find((o) => o.evidenceIds.includes(evidence.id));
  const tour = state.tours[question?.tourId ?? observation?.tourId ?? ''];
  const apt = tour && APARTMENTS[tour.apartmentId as ApartmentId];
  const fromCompare = params.get('from') === 'compare';
  const title = observation?.title ?? evidence.caption;
  const detail = observation?.detail ?? question?.answer?.text ?? '';
  const when = evidence.timeLabel ?? (evidence.time != null ? `recorded moment ${formatTime(evidence.time)}` : '');
  const followUpSent = (observation?.followUps.length ?? 0) + (question?.followUps.length ?? 0) > 0;

  return (
    <>
      <TopNav active="tours" />
      <main className="page">
        <div className="page-head">
          <BackLink to={fromCompare ? '/compare/view' : undefined}>{fromCompare ? 'Back to comparison' : 'Back'}</BackLink>
        </div>
        <div className="two-col media">
          <div className="col gap8">
            <img className="evidence-image" src={evidence.image} alt={title} data-testid="evidence-image" />
            {evidence.kind === 'moment' && !tour?.mediaId && (
              <p className="t-caption muted row gap4">
                <Icon name="info" size={13} /> Still from the recorded moment — this sample tour has no video file in the prototype.
              </p>
            )}
          </div>
          <section className="card pad col gap12">
            <h1 className="t-h2">{title}</h1>
            {apt && (
              <p className="t-caption muted">
                {apt.compareTitle.replace(/, Apt .*$/, '')} · {when}
              </p>
            )}
            {observation ? <SourceChip kind="guide" /> : <SourceChip kind="checked" label={`Checked by ${GUIDE.firstName}`} />}
            <p className="t-body">{detail}</p>
            {followUpSent && (
              <span className="chip followup self-start">
                <Icon name="clock" size={13} /> Follow-up sent · waiting for {GUIDE.firstName}
              </span>
            )}
          </section>
        </div>
      </main>
      <DemoBar />
    </>
  );
}
