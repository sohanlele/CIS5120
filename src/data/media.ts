// Every media source, room segment and evidence timestamp lives here.
// To swap in the real walkthrough, replace TOUR_A_VIDEO (src, duration, shots) and MOMENTS.
import type { Point } from '../state/types';

const base = import.meta.env.BASE_URL;
export const photo = (name: string) => `${base}media/photos/${name}`;

/** Photos exported from the Figma "Image assets (generated, sample)" frame (239:11). */
export const PHOTOS = {
  aExterior: photo('a-exterior.jpg'),
  aBedroom: photo('a-bedroom.jpg'),
  aKitchen: photo('a-kitchen.jpg'),
  aLiving: photo('a-living-room.jpg'),
  bChestnut: photo('b-chestnut-studio.jpg'),
  cPine: photo('c-pine-studio.jpg'),
  evWindowView: photo('ev-window-view.jpg'),
  evOutlets: photo('ev-bedroom-outlets.jpg'),
  evFaucet: photo('ev-faucet.jpg'),
  evWindowCrack: photo('ev-window-crack.jpg'),
} as const;

export type Shot = { start: number; end: number; roomId: string; label: string; poster: string };

export type TourVideo = {
  id: string;
  src: string;
  /** Expected duration in seconds. The player trusts the media element and warns on mismatch. */
  duration: number;
  /** true while this is the stand-in clip built from stills (scripts/make-standin-video.sh) */
  standIn: boolean;
  standInNote: string;
  shots: Shot[];
};

/**
 * STAND-IN CLIP. 2:30 long, assembled from the Figma stills with a burned-in
 * "STAND-IN CLIP · not real tour footage" label and timecode. The Figma screens
 * show a 32:40 recording with moments at 08:41, 16:12, 18:40 and 24:05 — those
 * times do NOT exist in this clip, so they are remapped below (see MOMENTS).
 */
export const TOUR_A_VIDEO: TourVideo = {
  id: 'tour-a-recording',
  src: `${base}media/video/tour-a-standin.mp4`,
  duration: 150,
  standIn: true,
  standInNote:
    'Demo simulation: this “live” feed replays a 2:30 stand-in clip built from the design stills. It is not real tour footage.',
  shots: [
    { start: 0, end: 10, roomId: 'entry', label: 'Arriving · building entrance', poster: PHOTOS.aExterior },
    { start: 10, end: 55, roomId: 'living', label: 'Living room', poster: PHOTOS.aLiving },
    { start: 55, end: 62, roomId: 'bedroom', label: 'Bedroom', poster: PHOTOS.aBedroom },
    { start: 62, end: 82, roomId: 'bedroom', label: 'Bedroom window', poster: PHOTOS.aBedroom },
    { start: 82, end: 100, roomId: 'bedroom', label: 'Bedroom wall by desk', poster: PHOTOS.evOutlets },
    { start: 100, end: 105, roomId: 'bedroom', label: 'Bedroom', poster: PHOTOS.aBedroom },
    { start: 105, end: 140, roomId: 'kitchen', label: 'Kitchen', poster: PHOTOS.aKitchen },
    { start: 140, end: 150, roomId: 'living', label: 'Living room', poster: PHOTOS.aLiving },
  ],
};

export const VIDEOS: Record<string, TourVideo> = { [TOUR_A_VIDEO.id]: TOUR_A_VIDEO };

/** Room segments (consecutive shots in the same room merged) for the recorded timeline. */
export function roomSegments(v: TourVideo) {
  const segs: { start: number; end: number; roomId: string }[] = [];
  for (const s of v.shots) {
    const last = segs[segs.length - 1];
    if (last && last.roomId === s.roomId && last.end === s.start) last.end = s.end;
    else segs.push({ start: s.start, end: s.end, roomId: s.roomId });
  }
  return segs;
}

export function shotAt(v: TourVideo, t: number): Shot {
  return v.shots.find((s) => t >= s.start && t < s.end) ?? v.shots[v.shots.length - 1];
}
export const shotIndexAt = (v: TourVideo, t: number) => v.shots.indexOf(shotAt(v, t));

/** Next time ≥ t at which the camera is in roomId (or null if it never is again). */
export function nextTimeInRoom(v: TourVideo, roomId: string, t: number): number | null {
  const cur = shotAt(v, t);
  if (cur.roomId === roomId) return t;
  const s = v.shots.find((x) => x.roomId === roomId && x.start >= t);
  return s ? s.start : null;
}

/**
 * Key moments in the stand-in clip.
 * Figma time → clip time:  16:12 window → 1:05 · 18:40 outlets → 1:30 · 24:05 kitchen → 2:00
 *                          08:52 Aisha's window-frame note → 0:40
 */
export const MOMENTS = {
  window: { time: 65, video: { x: 0.516, y: 0.415 } as Point, checkFrom: 62 },
  outlets: { time: 90, video: { x: 0.18, y: 0.46 } as Point, checkFrom: 82 },
  kitchen: { time: 120, video: { x: 0.06, y: 0.55 } as Point, checkFrom: 105 },
  windowCrack: { time: 40, video: { x: 0.27, y: 0.36 } as Point },
};
