import { useCallback, useEffect, useState, type RefObject } from 'react';
import type { Point } from '../state/types';

/** Where the picture actually sits inside a <video> with object-fit: contain (i.e. minus letterboxing). */
export function contentRect(v: HTMLVideoElement) {
  const ew = v.clientWidth;
  const eh = v.clientHeight;
  const vw = v.videoWidth || 16;
  const vh = v.videoHeight || 9;
  const scale = Math.min(ew / vw, eh / vh);
  const w = vw * scale;
  const h = vh * scale;
  return { x: (ew - w) / 2, y: (eh - h) / 2, w, h, ew, eh };
}

/** Click position → normalized point on the picture, or null if the click landed on a black bar. */
export function clickToVideoPoint(v: HTMLVideoElement, clientX: number, clientY: number): Point | null {
  const bounds = v.getBoundingClientRect();
  const r = contentRect(v);
  const x = (clientX - bounds.left - r.x) / r.w;
  const y = (clientY - bounds.top - r.y) / r.h;
  return x < 0 || x > 1 || y < 0 || y > 1 ? null : { x, y };
}

/** Keeps overlay positions in sync with the picture as the player resizes. */
export function useVideoBox(ref: RefObject<HTMLVideoElement | null>) {
  const [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0, ew: 0, eh: 0 });
  const update = useCallback(() => {
    if (ref.current) setBox(contentRect(ref.current));
  }, [ref]);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(v);
    v.addEventListener('loadedmetadata', update);
    return () => {
      observer.disconnect();
      v.removeEventListener('loadedmetadata', update);
    };
  }, [ref, update]);

  const place = (p: Point) => ({ left: box.x + p.x * box.w, top: box.y + p.y * box.h });
  return { box, place };
}

export function useMediaState(ref: RefObject<HTMLVideoElement | null>) {
  const [time, setTime] = useState(0);
  const [paused, setPaused] = useState(true);
  const [duration, setDuration] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const handlers: [string, () => void][] = [
      ['timeupdate', () => setTime(v.currentTime)],
      ['seeked', () => setTime(v.currentTime)],
      ['play', () => { setPaused(false); setEnded(false); }],
      ['pause', () => setPaused(true)],
      ['loadedmetadata', () => setDuration(Number.isFinite(v.duration) ? v.duration : null)],
      ['durationchange', () => setDuration(Number.isFinite(v.duration) ? v.duration : null)],
      ['error', () => setError(true)],
      ['ended', () => setEnded(true)],
    ];
    handlers.forEach(([event, fn]) => v.addEventListener(event, fn));
    if (v.readyState >= 1) setDuration(Number.isFinite(v.duration) ? v.duration : null);
    if (v.error) setError(true);
    return () => handlers.forEach(([event, fn]) => v.removeEventListener(event, fn));
  }, [ref]);

  return { time, paused, duration, error, ended };
}
