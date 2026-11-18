import type { QuestionStatus } from '../state/types';
import type { IconName } from './iconPaths';

export const STATUS: Record<QuestionStatus, { label: string; icon: IconName }> = {
  to_check: { label: 'To check', icon: 'help' },
  checking: { label: 'Checking', icon: 'clock' },
  answered: { label: 'Answered', icon: 'check-circle' },
  couldnt_verify: { label: 'Couldn’t verify', icon: 'alert' },
  not_answered: { label: 'Not answered', icon: 'help' },
};
