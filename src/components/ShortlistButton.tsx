import { Icon } from './Icon';

export function ShortlistButton({ saved, onToggle }: { saved: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={`btn secondary ${saved ? 'toggled' : ''}`} aria-pressed={saved} onClick={onToggle} data-testid="shortlist">
      <Icon name={saved ? 'check' : 'bookmark'} size={16} />
      {saved ? 'Saved to shortlist' : 'Save to shortlist'}
    </button>
  );
}
