// Every media source, room segment and evidence timestamp lives here.
import type { Point } from '../state/types';

const base = import.meta.env.BASE_URL;
export const photo = (name: string) => `${base}media/photos/${name}`;

/**
 * Frames taken from the walkthrough video (public/media/video/tour-a-walkthrough.mp4).
 * File name = what is in the frame; the comment is the video time it was taken at.
 */
export const FRAMES = {
  hallway: photo('wt-hallway.jpg'), // 0:02
  entering: photo('wt-entering.jpg'), // 0:06.5
  sink: photo('wt-sink.jpg'), // 0:09.5
  dining: photo('wt-dining.jpg'), // 0:11.5
  livingWide: photo('wt-living-wide.jpg'), // 0:13
  laundry: photo('wt-laundry.jpg'), // 0:15
  living: photo('wt-living.jpg'), // 0:16.5
  microwave: photo('wt-microwave.jpg'), // 0:18.25
  windows: photo('wt-windows.jpg'), // 0:20.5
  toBedroom: photo('wt-to-bedroom.jpg'), // 0:22.5
  bedroom: photo('wt-bedroom.jpg'), // 0:27.5
  bedroomDesk: photo('wt-bedroom-desk.jpg'), // 0:29
} as const;

/** Photos exported from the Figma "Image assets (generated, sample)" frame (239:11) for the two sample tours. */
export const PHOTOS = {
  bChestnut: photo('b-chestnut-studio.jpg'),
  cPine: photo('c-pine-studio.jpg'),
  /** the Chestnut sample tour's kitchen-tap still */
  evFaucet: photo('ev-faucet.jpg'),
} as const;

export type Shot = { start: number; end: number; roomId: string; label: string; poster: string };

export type TourVideo = {
  id: string;
  src: string;
  /** Duration in seconds, read from the file with ffprobe. The player warns if the file disagrees. */
  duration: number;
  /** which floor plan this recording belongs to (see floorPlan.ts LAYOUTS) */
  layoutId: string;
  /** false for silent footage: the Audio control says so instead of implying there is sound */
  hasAudio: boolean;
  /** one line describing where the footage came from, shown with the recording */
  sourceNote: string;
  shots: Shot[];
};

/**
 * The real walkthrough: "My Movie 10.mp4" from the team, 34.52 s, 25 fps, no audio track.
 * The original is 1280×720 with the portrait picture in a 607 px strip (x 340–946) between black
 * bars; the bars were cropped off (crop=608:720:340:0, nothing inside the picture removed) and the
 * file re-encoded to H.264. The playback bar visible inside the picture is part of the footage.
 * Shots follow the camera: building hallway → kitchen → dining → living → laundry closet → living →
 * kitchen → living windows → bedroom. The bathroom is never entered (only glimpsed through a
 * bedroom doorway), so it has no segment.
 */
export const WALKTHROUGH_VIDEO: TourVideo = {
  id: 'tour-a-walkthrough-v2',
  src: `${base}media/video/tour-a-walkthrough.mp4`,
  duration: 34.52,
  layoutId: 'walkthrough',
  hasAudio: false,
  sourceNote: 'Prerecorded walkthrough (34 s, no sound). The playback bar inside the picture is part of the footage.',
  shots: [
    { start: 0, end: 5, roomId: 'hallway', label: 'Building hallway', poster: FRAMES.hallway },
    { start: 5, end: 8, roomId: 'kitchen', label: 'Entering · kitchen', poster: FRAMES.entering },
    { start: 8, end: 11, roomId: 'kitchen', label: 'Kitchen · sink and stove', poster: FRAMES.sink },
    { start: 11, end: 12.5, roomId: 'dining', label: 'Dining area', poster: FRAMES.dining },
    { start: 12.5, end: 14, roomId: 'living', label: 'Living room', poster: FRAMES.livingWide },
    { start: 14, end: 16, roomId: 'laundry', label: 'Laundry closet', poster: FRAMES.laundry },
    { start: 16, end: 17, roomId: 'living', label: 'Living room', poster: FRAMES.living },
    { start: 17, end: 20, roomId: 'kitchen', label: 'Kitchen · stove and microwave', poster: FRAMES.microwave },
    { start: 20, end: 22.25, roomId: 'living', label: 'Living-room windows', poster: FRAMES.windows },
    { start: 22.25, end: 23, roomId: 'living', label: 'Living room · bedroom door', poster: FRAMES.toBedroom },
    { start: 23, end: 34.52, roomId: 'bedroom', label: 'Bedroom', poster: FRAMES.bedroom },
  ],
};

/** The recording new tours use. */
export const TOUR_A_VIDEO = WALKTHROUGH_VIDEO;

export const VIDEOS: Record<string, TourVideo> = { [WALKTHROUGH_VIDEO.id]: WALKTHROUGH_VIDEO };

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
 * Moments in the walkthrough. `video` is x/y (0–1) on the cropped picture; `checkFrom` is where
 * the camera reaches that spot, so "starts checking" can move the feed there.
 */
export const MOMENTS = {
  windows: { time: 20.5, video: { x: 0.2, y: 0.3 } as Point, checkFrom: 20 },
  microwave: { time: 18.25, video: { x: 0.25, y: 0.42 } as Point, checkFrom: 17 },
  /** the kitchen tap, off — the clip never shows water running */
  tap: { time: 9.5, video: { x: 0.86, y: 0.52 } as Point, checkFrom: 8 },
  laundry: { time: 15, video: { x: 0.56, y: 0.55 } as Point },
};
