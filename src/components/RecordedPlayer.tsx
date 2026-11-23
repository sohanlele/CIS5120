import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { roomName } from '../data/floorPlan';
import { shotAt, shotIndexAt, type TourVideo } from '../data/media';
import { recordedSegments } from '../state/recording';
import { useMediaState, useVideoBox } from '../hooks/useVideo';
import { formatTime } from '../lib/time';
import type { Point } from '../state/types';
import { Icon } from './Icon';
import { MediaError } from './MediaError';

export type VideoMarker = { key: string; time: number; at: Point; node: ReactNode; sticky?: boolean; onClick?: () => void };

type Props = {
  media: TourVideo;
  /** End of this tour's recording; playback, seeking and the room timeline stop here. */
  end: number;
  /** Seek target (null = stay at the start). Change `seekKey` to jump again to the same time. */
  seekTo: number | null;
  seekKey: number;
  markers: VideoMarker[];
  caption?: ReactNode;
};

const SPEEDS = [1, 1.5, 2];

export function RecordedPlayer({ media, end, seekTo, seekKey, markers, caption }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const { time, paused, duration, error } = useMediaState(ref);
  const { place } = useVideoBox(ref);
  const [speed, setSpeed] = useState(1);
  const total = Math.min(duration ?? media.duration, end);
  const lengthMismatch = duration != null && Math.abs(duration - media.duration) > 1;

  const seek = useCallback(
    (t: number) => {
      const v = ref.current;
      if (!v) return;
      const fileEnd = Number.isFinite(v.duration) ? v.duration : media.duration;
      const limit = Math.min(fileEnd, end);
      v.currentTime = Math.min(Math.max(0, t), Math.max(0, limit - 0.05)); // never past the end of this tour
    },
    [media.duration, end],
  );

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (seekTo == null) return;
    const jump = () => seek(seekTo);
    if (v.readyState >= 1) jump();
    else v.addEventListener('loadedmetadata', jump, { once: true });
    return () => v.removeEventListener('loadedmetadata', jump);
  }, [seek, seekTo, seekKey]);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed;
  }, [speed]);

  // Footage after the tour ended isn't part of this tour: stop there.
  useEffect(() => {
    const v = ref.current;
    if (v && time >= end) {
      v.pause();
      if (v.currentTime > end) v.currentTime = end;
    }
  }, [time, end]);

  const togglePlay = () => {
    const v = ref.current;
    if (!v) return;
    if (!v.paused) v.pause();
    else {
      if (v.currentTime >= end - 0.1) v.currentTime = 0; // replay from the start
      void v.play();
    }
  };

  const shotIndex = shotIndexAt(media, time);
  const visible = markers.filter((m) => m.time <= end && shotIndexAt(media, m.time) === shotIndex);
  const shown = Math.min(time, total);

  return (
    <div className="col gap12">
      <div className="stage" data-testid="recorded-stage">
        <video ref={ref} src={media.src} playsInline preload="auto" muted onClick={togglePlay} aria-label="Recorded tour video" data-testid="recorded-video" />
        {error && <MediaError src={media.src} />}
        <span className="chip dark layer top-left" data-testid="recorded-chip">
          <Icon name={paused ? 'play' : 'pause'} size={12} /> Recorded · {roomName(shotAt(media, shown).roomId)} · {formatTime(shown)} of {formatTime(total)}
        </span>
        {visible.map((m) => {
          const pos = place(m.at);
          return (
            <button
              key={m.key}
              type="button"
              className={`video-note anchored ${m.sticky ? 'sticky' : ''}`}
              style={pos}
              onClick={(e) => {
                e.stopPropagation();
                m.onClick?.();
              }}
            >
              {m.node}
            </button>
          );
        })}
      </div>

      <div className="card" style={{ padding: '12px 14px' }}>
        <div className="row gap12">
          <button type="button" className="btn primary round" onClick={togglePlay} aria-label={paused ? 'Play' : 'Pause'} data-testid="play-toggle">
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
          <span className="t-body-strong" data-testid="recorded-time">
            {formatTime(shown)} / {formatTime(total)}
          </span>
          <span className="t-caption muted grow">{paused ? 'Paused' : 'Playing'}</span>
          <button
            type="button"
            className="btn secondary sm"
            aria-label={`Playback speed ${speed}×`}
            onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
          >
            {speed}×
          </button>
        </div>
        <input type="range" className="scrub" min={0} max={total} step={0.1} value={shown} onChange={(e) => seek(Number(e.target.value))} aria-label="Seek" />
        <div className="timeline" aria-label="Rooms in the recording">
          {recordedSegments(media, total).map((s) => {
            const current = time >= s.start && time < s.end;
            const progress = current ? ((time - s.start) / (s.end - s.start)) * 100 : time >= s.end ? 100 : 0;
            return (
              <button
                key={`${s.roomId}-${s.start}`}
                type="button"
                className={`seg ${current ? 'current' : ''}`}
                style={{ width: `calc(${((s.end - s.start) / total) * 100}% - 4px)` }}
                title={`${roomName(s.roomId)} · ${formatTime(s.start)}–${formatTime(s.end)}`}
                onClick={() => seek(s.start)}
              >
                <span className="bar">
                  <span className="fill" style={{ width: `${progress}%` }} />
                </span>
                <span className="t-caption">{roomName(s.roomId)}</span>
              </button>
            );
          })}
        </div>
        {caption && <p className="t-caption muted" style={{ marginTop: 8 }}>{caption}</p>}
        <p className="t-caption faint" data-testid="recording-source">
          {media.standIn ? `Stand-in recording (${formatTime(total)}) built from the design stills — not real tour footage.` : media.sourceNote}
        </p>
        {lengthMismatch && <p className="field-error">Media length {formatTime(duration!)} doesn’t match the configured {formatTime(media.duration)} — check src/data/media.ts.</p>}
      </div>
    </div>
  );
}
