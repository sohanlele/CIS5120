import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../state/useStore';
import { ConfirmDialog } from './ConfirmDialog';
import { Icon } from './Icon';

// Stand-ins for the guide's side and for time jumps (the dark "PROTOTYPE" chips in Figma).
// Kept in their own strip so they never read as part of the renter's interface.

export function DemoBar({ children }: { children?: ReactNode }) {
  return (
    <div className="demo-bar" role="region" aria-label="Demo controls (not part of the product)">
      {children}
      <ResetDemoButton />
    </div>
  );
}

export function DemoChip({ children, onClick, small }: { children: ReactNode; onClick: () => void; small?: boolean }) {
  return (
    <button type="button" className={`demo-chip ${small ? 'small' : ''}`} onClick={onClick}>
      <span className="tag">PROTOTYPE</span>
      <Icon name="fast-forward" size={14} />
      <span>{children}</span>
    </button>
  );
}

function ResetDemoButton() {
  const { dispatch } = useStore();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <DemoChip small onClick={() => setConfirming(true)}>
        Reset demo
      </DemoChip>
      {confirming && (
        <ConfirmDialog
          title="Reset the demo?"
          body="This clears every request, answer, follow-up, chat message, shortlist and comparison choice saved in this browser and restores the original sample data."
          confirmLabel="Reset demo"
          cancelLabel="Keep my progress"
          danger
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            dispatch({ type: 'RESET' });
            setConfirming(false);
            navigate('/');
          }}
        />
      )}
    </>
  );
}
