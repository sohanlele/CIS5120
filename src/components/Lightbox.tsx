import type { Evidence } from '../state/types';
import { useEscape } from '../hooks/useEscape';
import { Icon } from './Icon';

export function Lightbox({ evidence, onClose }: { evidence: Evidence; onClose: () => void }) {
  useEscape(onClose);
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog wide" role="dialog" aria-modal="true" aria-label={evidence.caption} onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ marginBottom: 12 }}>
          <h2 className="t-h3 grow">{evidence.caption}</h2>
          <button type="button" className="iconbtn" aria-label="Close" onClick={onClose} autoFocus>
            <Icon name="x" size={18} />
          </button>
        </div>
        <img src={evidence.image} alt={evidence.caption} />
      </div>
    </div>
  );
}
