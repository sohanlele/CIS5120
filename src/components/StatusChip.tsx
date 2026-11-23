import { GUIDE } from '../data/sampleData';
import type { QuestionStatus, TourStage } from '../state/types';
import { STATUS, TOUR_STAGE } from './status';
import { Icon } from './Icon';
import type { IconName } from './iconPaths';

export function StatusChip({ status }: { status: QuestionStatus }) {
  const { label, icon } = STATUS[status];
  return (
    <span className={`chip ${status}`} data-status={status}>
      <Icon name={icon} size={13} />
      {label}
    </span>
  );
}

export type Source = 'listing' | 'unchecked' | 'checked' | 'guide' | 'not_asked' | 'followup';

const SOURCES: Record<Source, { label: string; icon: IconName }> = {
  listing: { label: 'Listing says', icon: 'file' },
  unchecked: { label: 'Not checked yet', icon: 'help' },
  checked: { label: 'Checked by guide', icon: 'check-circle' },
  guide: { label: `Added by ${GUIDE.firstName}`, icon: 'user' },
  not_asked: { label: 'Not asked', icon: 'help' },
  followup: { label: `Follow-up sent · waiting for ${GUIDE.firstName}`, icon: 'clock' },
};

export function SourceChip({ kind, label }: { kind: Source; label?: string }) {
  const s = SOURCES[kind];
  return (
    <span className={`chip ${kind}`}>
      <Icon name={s.icon} size={13} />
      {label ?? s.label}
    </span>
  );
}

export const FollowUpSentChip = () => <SourceChip kind="followup" />;

export function TourStageChip({ stage }: { stage: TourStage }) {
  const { className, icon, label } = TOUR_STAGE[stage];
  return (
    <span className={`chip ${className}`} data-stage={stage}>
      <Icon name={icon} size={13} /> {label}
    </span>
  );
}

/** Marks the prebuilt sample tours (Chestnut St, Pine St): no listing, recording or booking flow. */
export const SampleTourChip = () => (
  <span className="chip sample" data-testid="sample-tour-chip" title="Prebuilt sample tour: there is no listing page, video or booking for this apartment">
    <Icon name="info" size={13} /> Sample tour
  </span>
);

/** Marks tours saved before the real walkthrough was added; they keep the old stand-in clip. */
export const StandInTourChip = () => (
  <span className="chip sample" data-testid="standin-tour-chip" title="Saved before the real walkthrough was added — this tour keeps the earlier stand-in clip and sample floor plan">
    <Icon name="info" size={13} /> Earlier stand-in recording
  </span>
);
