import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useStore } from '../state/useStore';
import { ConfirmDialog } from './ConfirmDialog';
import { Icon } from './Icon';

// Stand-ins for the guide's side and for time jumps (the dark "PROTOTYPE" chips in Figma).
// Kept in their own strip so they never read as part of the renter's interface.

export function DemoBar({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  // The strip is fixed to the bottom and can wrap onto two lines, so publish its real height:
  // pages pad their bottom by it, and nothing in the product ends up underneath.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty('--demo-bar-h', `${el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--demo-bar-h');
    };
  }, []);

  return (
    <div ref={ref} className="demo-bar" role="region" aria-label="Demo controls (not part of the product)" data-testid="demo-bar">
      {children}
      <nav className="demo-links" aria-label="Assignment checks">
        <NavLink to="/hello-world" className="demo-link">
          Hello world
        </NavLink>
        <NavLink to="/hello-styles" className="demo-link">
          Hello styles
        </NavLink>
      </nav>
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
