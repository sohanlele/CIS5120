import type { CSSProperties } from 'react';
import type { QuestionStatus } from '../state/types';
import { Icon } from './Icon';
import type { IconName } from './iconPaths';

const BADGE: Partial<Record<QuestionStatus, IconName>> = {
  answered: 'check',
  checking: 'clock',
  couldnt_verify: 'alert',
  not_answered: 'help',
};

type Props = {
  n: number | string;
  status?: QuestionStatus;
  focused?: boolean;
  selected?: boolean;
  draft?: boolean;
  /** render in the text flow instead of absolutely positioned on a plan/video */
  inline?: boolean;
  mini?: boolean;
  label?: string;
  style?: CSSProperties;
  onClick?: () => void;
};

export function PinBadge({ n, status = 'to_check', focused, selected, draft, inline, mini, label, style, onClick }: Props) {
  const className = ['pin', status, focused && 'focused', selected && 'selected', draft && 'draft', inline && 'inline', mini && 'mini']
    .filter(Boolean)
    .join(' ');
  const badge = BADGE[status];
  // every saved pin carries a status dot (sky = pending, ketchup = urgent, olive = answered);
  // the icon inside keeps the status readable without colour
  const content = (
    <>
      {n}
      {!draft && (
        <span className="badge" aria-hidden="true">
          {badge && <Icon name={badge} size={9} strokeWidth={3} />}
        </span>
      )}
    </>
  );

  if (!onClick) {
    return (
      <span className={className} style={style} aria-label={label}>
        {content}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={className}
      style={style}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {content}
    </button>
  );
}
