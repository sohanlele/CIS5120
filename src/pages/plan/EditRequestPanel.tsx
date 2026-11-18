import { useState } from 'react';
import { locationLabel } from '../../data/floorPlan';
import { isBlank } from '../../state/reducer';
import type { Question } from '../../state/types';
import { Icon } from '../../components/Icon';
import { PinBadge } from '../../components/PinBadge';

type Props = {
  question: Question;
  onSave: (text: string) => void;
  onRemove: () => void;
  onClose: () => void;
};

/** Yellow "Editing request N" card from Figma P3. Remount it (key) per question. */
export function EditRequestPanel({ question, onSave, onRemove, onClose }: Props) {
  const [text, setText] = useState(question.text);
  const [showError, setShowError] = useState(false);

  const save = () => {
    if (isBlank(text)) setShowError(true);
    else onSave(text);
  };

  return (
    <div className="sticky-box col gap8" data-testid="edit-panel">
      <div className="row gap12">
        <PinBadge n={question.pinNumber} inline />
        <div className="grow">
          <div className="t-body-strong">Editing request {question.pinNumber}</div>
          <div className="t-caption sticky-ink">{locationLabel(question.roomId, question.spotLabel)}</div>
        </div>
        <button type="button" className="iconbtn" aria-label="Close editor" onClick={onClose}>
          <Icon name="x" />
        </button>
      </div>
      <textarea
        className="field"
        rows={2}
        value={text}
        maxLength={500}
        aria-label={`Request ${question.pinNumber} text`}
        onChange={(e) => {
          setText(e.target.value);
          setShowError(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            save();
          }
        }}
      />
      {showError && <div className="field-error">A request can’t be empty — type a question or remove it.</div>}
      <div className="row between">
        <button type="button" className="btn danger-ghost" onClick={onRemove}>
          <Icon name="x" /> Remove
        </button>
        <div className="row">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn secondary" onClick={save}>
            Save changes
          </button>
        </div>
      </div>
    </div>
  );
}
