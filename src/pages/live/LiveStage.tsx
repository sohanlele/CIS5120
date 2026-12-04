import type { ReactNode, RefObject } from 'react';
import { GUIDE } from '../../data/sampleData';
import { locationLabel, roomName } from '../../data/floorPlan';
import { shotIndexAt, type TourVideo } from '../../data/media';
import { useVideoBox } from '../../hooks/useVideo';
import { formatTime } from '../../lib/time';
import type { Observation, Point, Question } from '../../state/types';
import { Icon } from '../../components/Icon';
import { MediaError } from '../../components/MediaError';
import { ObservationMarker } from '../../components/ObservationMarker';
import { PinBadge } from '../../components/PinBadge';
import { SourceChip } from '../../components/StatusChip';
import { StickyComposer } from '../../components/StickyComposer';

export type Pointer = { point: Point; time: number };

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>;
  media: TourVideo;
  time: number;
  playback: { error: boolean; ended: boolean; showJoin: boolean; onJoin: () => void };
  currentRoom: string;
  questions: Question[];
  observations: Observation[];
  focus?: Question;
  pointer: Pointer | null;
  composer: { open: boolean; location: { roomId: string; spotLabel: string | null } | null; exact: boolean; nextPin: number };
  onVideoClick: (e: React.MouseEvent) => void;
  onDismissPointer: () => void;
  onStartCompose: () => void;
  onSaveQuestion: (text: string) => void;
  onCancelCompose: () => void;
  onOpenQuestion: (q: Question) => void;
  onOpenObservation: (o: Observation) => void;
};

type Note = { key: string; at: Point; sticky?: boolean; onClick: () => void; content: ReactNode };

const COMPOSER_W = 300;
const COMPOSER_H = 230;

export function LiveStage(props: Props) {
  const { videoRef, media, time, playback, currentRoom, questions, observations, focus, pointer, composer } = props;
  const { place, box } = useVideoBox(videoRef);
  const shot = shotIndexAt(media, time);
  // Notes only show while the camera is on the shot they were made in — no object tracking.
  const inShot = (t: number) => shotIndexAt(media, t) === shot;

  const notes: Note[] = [];
  for (const q of questions) {
    if (q.answer?.moment && inShot(q.answer.moment.time)) {
      notes.push({
        key: `answer-${q.id}`,
        at: q.answer.moment.video,
        onClick: () => props.onOpenQuestion(q),
        content: (
          <>
            <PinBadge n={q.pinNumber} status="answered" inline />
            <span className="col">
              <span className="note-kicker">Answered</span>
              <span className="wrap">{q.text}</span>
            </span>
          </>
        ),
      });
    } else if (q.video && inShot(q.video.time)) {
      notes.push({
        key: `question-${q.id}`,
        at: q.video.point,
        sticky: true,
        onClick: () => props.onOpenQuestion(q),
        content: (
          <>
            <PinBadge n={q.pinNumber} status={q.status} inline />
            <span className="wrap">{q.text}</span>
          </>
        ),
      });
    }
  }
  for (const o of observations) {
    if (!inShot(o.video.time)) continue;
    notes.push({
      key: `obs-${o.id}`,
      at: o.video.point,
      onClick: () => props.onOpenObservation(o),
      content: (
        <>
          <ObservationMarker />
          <SourceChip kind="guide" />
          <span className="wrap">{o.title}</span>
        </>
      ),
    });
  }

  const pointerPos = pointer && place(pointer.point);
  // keep the pointer actions / composer inside the picture
  const floatPos = pointerPos && {
    left: Math.min(Math.max(pointerPos.left + 24, 8), Math.max(8, box.ew - COMPOSER_W)),
    top: Math.min(Math.max(pointerPos.top - 20, 8), Math.max(8, box.eh - COMPOSER_H)),
  };
  const focusOpen = focus && (focus.status === 'to_check' || focus.status === 'checking');

  return (
    <div className="stage" data-testid="live-stage">
      <video
        ref={videoRef}
        src={media.src}
        muted
        playsInline
        preload="auto"
        aria-label={`Simulated live camera feed, currently ${roomName(currentRoom)}`}
        data-testid="live-video"
      />
      {playback.error && <MediaError src={media.src} />}
      <div className="click-layer" onClick={props.onVideoClick} data-testid="video-click-layer" />

      <span className="chip dark with-avatar layer top-left">
        <span className="avatar xs">{GUIDE.initials}</span> {GUIDE.firstName}’s camera · {roomName(currentRoom)}
      </span>
      <span className="chip dark layer top-right">
        <Icon name="pin" size={13} /> Room set by {GUIDE.firstName}
      </span>

      {focus && focusOpen && (
        <div className="layer focus-callout">
          <div className="video-note static">
            <PinBadge n={focus.pinNumber} status={focus.status} inline />
            <span className="col">
              <span className="note-kicker">{focus.status === 'checking' ? `${GUIDE.firstName} is checking` : '↑ Focus request sent'}</span>
              <span className="wrap">{focus.text}</span>
            </span>
          </div>
          {focus.roomId !== currentRoom && (
            <span className="chip dark">
              <Icon name="info" size={13} /> Not in view yet — {GUIDE.firstName} is in the {roomName(currentRoom)}
              {focus.status === 'checking' && `, heading to the ${roomName(focus.roomId)}`}
            </span>
          )}
        </div>
      )}

      {notes.map((note) => (
        <button
          key={note.key}
          type="button"
          className={`video-note anchored ${note.sticky ? 'sticky' : ''}`}
          style={place(note.at)}
          onClick={(e) => {
            e.stopPropagation();
            note.onClick();
          }}
        >
          {note.content}
        </button>
      ))}

      {pointer && pointerPos && floatPos && (
        <>
          <button type="button" className="pointer-ring" style={pointerPos} aria-label="Dismiss pointer" onClick={props.onDismissPointer} data-testid="pointer" />
          {composer.open ? (
            <div className="layer composer-layer" style={floatPos}>
              <StickyComposer
                testId="live-composer"
                heading={composer.location ? `New question · ${locationLabel(composer.location.roomId, composer.location.spotLabel)}` : 'New question'}
                sub={
                  composer.location
                    ? `Request ${composer.nextPin} · at ${formatTime(pointer.time)}${composer.exact ? '' : ' · room from the video'}`
                    : 'Click the matching spot on the floor plan →'
                }
                saveLabel="Save question"
                blockedReason={composer.location ? null : 'To save, click where this is on the floor plan.'}
                onSave={props.onSaveQuestion}
                onCancel={props.onCancelCompose}
              />
            </div>
          ) : (
            <div className="layer col gap8" style={{ left: floatPos.left, top: floatPos.top + 20 }}>
              <span className="chip dark">
                <Icon name="arrow-up" size={13} /> Look here · {GUIDE.firstName} sees your pointer
              </span>
              <button type="button" className="btn primary sm self-start" onClick={props.onStartCompose} data-testid="save-as-question">
                <Icon name="note" size={14} /> Save as question
              </button>
            </div>
          )}
        </>
      )}

      {playback.showJoin && (
        <div className="stage-overlay">
          <button type="button" className="btn primary" onClick={playback.onJoin}>
            <Icon name="play" /> Join live tour
          </button>
        </div>
      )}
      {pointer && !playback.ended && (
        <div className="chip dark stage-banner" data-testid="compose-paused">
          <Icon name="pause" size={13} />
          {composer.open ? ` Feed paused while you write · question time ${formatTime(pointer.time)}` : ` Feed held on your pointer at ${formatTime(pointer.time)} · click it to dismiss and resume`}
        </div>
      )}
      {playback.ended && <div className="chip dark stage-banner">The sample feed has ended — use “Simulate · tour ends” or “Leave tour”.</div>}
    </div>
  );
}
