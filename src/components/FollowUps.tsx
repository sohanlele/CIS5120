import { useState } from 'react';
import { GUIDE } from '../data/sampleData';
import { clockAt } from '../lib/time';
import { isBlank } from '../state/reducer';
import type { FollowUp } from '../state/types';
import { Icon } from './Icon';

function sentAt(f: FollowUp) {
  // live-tour follow-ups use the tour clock; later ones use the real time they were sent
  if (f.tourTime != null) return clockAt(f.tourTime, false);
  return new Date(f.sentAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function FollowUpList({ followUps }: { followUps: FollowUp[] }) {
  return (
    <>
      {followUps.map((f) => (
        <div key={f.id} className="bubble followup col gap4" data-testid="followup">
          <span className="t-caption-strong row gap4 amber">
            <Icon name="clock" size={13} />
            {f.kind === 'request'
              ? `Follow-up sent · waiting for ${GUIDE.firstName}`
              : `Your follow-up · sent ${sentAt(f)} · waiting for ${GUIDE.firstName}`}
          </span>
          {f.text && <span className="t-body wrap">{f.text}</span>}
        </div>
      ))}
    </>
  );
}

type FormProps = {
  placeholder: string;
  onSend: (text: string) => void;
  compact?: boolean;
  testId?: string;
};

export function FollowUpForm({ placeholder, onSend, compact, testId }: FormProps) {
  const [text, setText] = useState('');
  const [showError, setShowError] = useState(false);

  const send = () => {
    if (isBlank(text)) {
      setShowError(true);
      return;
    }
    onSend(text);
    setText('');
  };

  return (
    <div className="col gap4">
      <div className="row gap8">
        <input
          className="field"
          placeholder={placeholder}
          aria-label={placeholder}
          value={text}
          maxLength={500}
          data-testid={testId}
          onChange={(e) => {
            setText(e.target.value);
            setShowError(false);
          }}
          onKeyDown={(e) => e.key === 'Enter' && send()}
        />
        <button type="button" className={`btn primary ${compact ? 'sm' : ''}`} onClick={send}>
          <Icon name="send" size={compact ? 14 : 16} /> {compact ? 'Send' : 'Send follow-up'}
        </button>
      </div>
      {showError && <div className="field-error">Type a follow-up first.</div>}
    </div>
  );
}
