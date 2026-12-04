import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isBlank } from '../state/reducer';

type Props = {
  heading: ReactNode;
  sub?: ReactNode;
  saveLabel: string;
  onSave: (text: string) => void;
  onCancel: () => void;
  /** when set, Save stays disabled and this is shown as its tooltip */
  blockedReason?: string | null;
  testId?: string;
};

/** The yellow sticky note used to write a question (Figma P2 / L1c). */
export function StickyComposer({ heading, sub, saveLabel, onSave, onCancel, blockedReason, testId }: Props) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const blank = isBlank(text);
  const submit = () => {
    if (!blank && !blockedReason) onSave(text);
  };

  return (
    <div className="sticky-composer" data-testid={testId} role="group" aria-label="Sticky note">
      <div className="t-caption-strong">{heading}</div>
      {sub && <div className="t-caption">{sub}</div>}
      <textarea
        ref={inputRef}
        rows={2}
        value={text}
        maxLength={500}
        placeholder="Type what Aisha should check…"
        aria-label="Question text"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
          if (e.key === 'Escape') onCancel();
        }}
      />
      {blockedReason && !blank && (
        <div className="t-caption composer-blocked" role="status" data-testid="composer-blocked">
          {blockedReason}
        </div>
      )}
      <div className="row end" style={{ marginTop: 10 }}>
        <button type="button" className="btn ghost sm" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn primary sm" onClick={submit} disabled={blank || !!blockedReason} title={blockedReason ?? undefined}>
          {saveLabel}
        </button>
      </div>
    </div>
  );
}
