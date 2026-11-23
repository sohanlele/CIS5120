import type { QuestionStatus, TourStage } from '../state/types';
import type { IconName } from './iconPaths';

export const STATUS: Record<QuestionStatus, { label: string; icon: IconName }> = {
  to_check: { label: 'To check', icon: 'help' },
  checking: { label: 'Checking', icon: 'clock' },
  answered: { label: 'Answered', icon: 'check-circle' },
  couldnt_verify: { label: 'Couldn’t verify', icon: 'alert' },
  not_answered: { label: 'Not answered', icon: 'help' },
};

/** How a tour's stage is labelled on My tours, chat and the shortlist. */
export const TOUR_STAGE: Record<TourStage, { className: string; icon: IconName; label: string }> = {
  planning: { className: 'not_asked', icon: 'note', label: 'Draft · not requested yet' },
  requested: { className: 'checking', icon: 'clock', label: 'Requested · awaiting confirmation' },
  live: { className: 'couldnt_verify', icon: 'play', label: 'Live tour in progress' },
  ended_early: { className: 'not_answered', icon: 'alert', label: 'Tour ended early' },
  completed: { className: 'checked', icon: 'check-circle', label: 'Tour completed' },
};
