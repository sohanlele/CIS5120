import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Action } from '../../state/reducer';
import type { Question, Tour } from '../../state/types';

/**
 * Plays the prerecorded clip as the "live" feed: resumes where the renter left off,
 * saves the position about once a second, and falls back to a Join button if autoplay is blocked.
 */
export function useLiveFeed(videoRef: RefObject<HTMLVideoElement | null>, tour: Tour | undefined, time: number, dispatch: (a: Action) => void) {
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const resumeAt = useRef(tour?.liveTime ?? 0);
  const tourId = tour?.id;
  const isLive = tour?.stage === 'live';

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !tourId) return;
    const start = () => {
      if (resumeAt.current > 0 && Math.abs(v.currentTime - resumeAt.current) > 1) v.currentTime = resumeAt.current;
      v.play().catch(() => setAutoplayBlocked(true));
    };
    if (v.readyState >= 1) start();
    else v.addEventListener('loadedmetadata', start, { once: true });
    return () => v.removeEventListener('loadedmetadata', start);
  }, [videoRef, tourId]);

  const second = Math.floor(time);
  useEffect(() => {
    if (tourId && isLive) dispatch({ type: 'SET_LIVE_TIME', tourId, time: second });
  }, [second, tourId, isLive, dispatch]);

  const join = () => {
    void videoRef.current?.play();
    setAutoplayBlocked(false);
  };

  /** The guide can walk ahead, but a live feed never jumps back in time. */
  const seekForward = (t: number) => {
    const v = videoRef.current;
    if (v && t > v.currentTime) v.currentTime = t;
  };

  return { autoplayBlocked, join, seekForward };
}

/** Returns the id of a question that was just answered (or couldn't be verified), for the L3 notification. */
export function useAnswerNotice(questions: Question[]) {
  const [noticeId, setNoticeId] = useState<string | null>(null);
  const seen = useRef<Set<string> | null>(null);
  const resolved = questions
    .filter((q) => q.status === 'answered' || q.status === 'couldnt_verify')
    .map((q) => q.id)
    .join(',');

  useEffect(() => {
    const ids = new Set(resolved ? resolved.split(',') : []);
    if (seen.current) {
      const fresh = [...ids].find((id) => !seen.current!.has(id));
      if (fresh) setNoticeId(fresh);
    }
    seen.current = ids;
  }, [resolved]);

  return { noticeId, clearNotice: () => setNoticeId(null) };
}
