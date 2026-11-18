import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { roomName } from '../data/floorPlan';
import { roomSegments, shotAt, shotIndexAt, type TourVideo } from '../data/media';
import { useMediaState, useVideoBox } from '../hooks/useVideo';
import { formatTime } from '../lib/time';
import type { Point } from '../state/types';
import { Icon } from './Icon';
import { MediaError } from './MediaError';

export type VideoMarker = { key: string; time: number; at: Point; node: ReactNode; sticky?: boolean; onClick?: () => void };

type Props = {
  media: TourVideo;
  /** Seek target. Change `seekKey` to jump again to the same time. */
  seekTo: number;
  seekKey: number;
  markers: VideoMarker[];
  caption?: ReactNode;
};

const SPEEDS = [1, 1.5, 2];

export function RecordedPlayer({ media, seekTo, seekKey, markers, caption }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const { time, paused, duration, error } = useMediaState(ref);
  const { place } = useVideoBox(ref);
  const [speed, setSpeed] = useState(1);
  const total = duration ?? media.duration;
  const lengthMismatch = duration != null && Math.abs(duration - media.duration) > 1;

  const seek = useCallback(
    (t: number) => {
      const v = ref.current;
      if (!v) return;
      const end = Number.isFinite(v.duration) ? v.duration : media.duration;
      v.currentTime = Math.min(Math.max(0, t), Math.max(0, end - 0.05)); // never past the end
    },
    [media.duration],
  );

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const jump = () => seek(seekTo);
    if (v.readyState >= 1) jump();
    else v.addEventListener('loadedmetadata', jump, { once: true });
    return () => v.removeEventListener('loadedmetadata', jump);
  }, [seek, seekTo, seekKey]);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed;
  }, [speed]);

  const togglePlay = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };

  const shotIndex = shotIndexAt(media, time);
  const visible = markers.filter((m) => shotIndexAt(media, m.time) === shotIndex);

  return (
    <div className="col gap12">
      <div className="stage" data-testid="recorded-stage">
        <video ref={ref} src={media.src} playsInline preload="auto" muted onClick={togglePlay} aria-label="Recorded tour video" data-testid="recorded-video" />
        {error && <MediaError src={media.src} />}
        <span className="chip dark layer top-left" data-testid="recorded-chip">
          <Icon name={paused ? 'play' : 'pause'} size={12} /> Recorded · {roomName(shotAt(media, time).roomId)} · {formatTime(time)} of {formatTime(total)}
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
            {formatTime(time)} / {formatTime(total)}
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
        <input type="range" className="scrub" min={0} max={total} step={0.1} value={Math.min(time, total)} onChange={(e) => seek(Number(e.target.value))} aria-label="Seek" />
        <div className="timeline" aria-label="Rooms in the recording">
          {roomSegments(media).map((s) => {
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
        {media.standIn && <p className="t-caption faint">Stand-in recording ({formatTime(total)}) built from the design stills — not real tour footage.</p>}
        {lengthMismatch && <p className="field-error">Media length {formatTime(duration!)} doesn’t match the configured {formatTime(media.duration)} — check src/data/media.ts.</p>}
      </div>
    </div>
  );
}
