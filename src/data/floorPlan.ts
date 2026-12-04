// Rooms and named spots of each floor plan, in the drawing's 640×530 units.
// Used to work out which room (and spot) a click lands in. The drawings are in FloorPlanDrawing.
//
// 'walkthrough' is an APPROXIMATE layout of the spaces visible in the walkthrough video (not to
// scale, no measurements). What the video shows: the hallway door opens into one open room with the
// kitchen along the right wall, a dining area, and a living area with large windows at the far end;
// a laundry closet and the bedroom door are off the left side; the bedroom has its own window.
// Placing the bedroom beside the living room on the window wall was confirmed by the team.
// The bathroom is never entered in the video, so it is not drawn.
//
// 'standin' is the old Figma sample plan, kept for tours saved with the stand-in clip.

export const PLAN_W = 640;
export const PLAN_H = 530;

type Rect = { x: number; y: number; w: number; h: number };
export type Room = { id: string; name: string; rect: Rect };
type Landmark = { room: string; label: string; rect: Rect };
/** `outside`: clickable areas beyond the apartment walls that the video shows (not drawn as rooms). */
export type Layout = { id: string; rooms: Room[]; landmarks: Landmark[]; outside?: Room[] };

export const LAYOUTS: Record<string, Layout> = {
  walkthrough: {
    id: 'walkthrough',
    rooms: [
      { id: 'bedroom', name: 'Bedroom', rect: { x: 20, y: 20, w: 230, h: 250 } },
      { id: 'living', name: 'Living room', rect: { x: 250, y: 20, w: 370, h: 240 } },
      { id: 'laundry', name: 'Laundry closet', rect: { x: 170, y: 270, w: 80, h: 80 } },
      { id: 'dining', name: 'Dining area', rect: { x: 250, y: 260, w: 220, h: 220 } },
      { id: 'kitchen', name: 'Kitchen', rect: { x: 470, y: 260, w: 150, h: 220 } },
    ],
    landmarks: [
      { room: 'bedroom', label: 'window', rect: { x: 70, y: 12, w: 130, h: 18 } },
      { room: 'bedroom', label: 'bed', rect: { x: 48, y: 120, w: 112, h: 128 } },
      { room: 'bedroom', label: 'desk', rect: { x: 176, y: 36, w: 62, h: 40 } },
      { room: 'living', label: 'window', rect: { x: 270, y: 12, w: 330, h: 18 } },
      { room: 'living', label: 'sofa', rect: { x: 580, y: 60, w: 34, h: 130 } },
      { room: 'living', label: 'TV wall', rect: { x: 254, y: 90, w: 22, h: 80 } },
      { room: 'laundry', label: 'washer & dryer', rect: { x: 180, y: 280, w: 60, h: 60 } },
      { room: 'dining', label: 'table', rect: { x: 256, y: 372, w: 56, h: 62 } },
      { room: 'dining', label: 'front door', rect: { x: 400, y: 462, w: 60, h: 22 } },
      { room: 'kitchen', label: 'stove', rect: { x: 582, y: 284, w: 34, h: 44 } },
      { room: 'kitchen', label: 'sink', rect: { x: 582, y: 344, w: 34, h: 44 } },
      { room: 'kitchen', label: 'fridge', rect: { x: 582, y: 408, w: 34, h: 64 } },
    ],
    // the walkthrough opens in the building hallway (0:00–0:05): just outside the front door on the plan
    outside: [{ id: 'hallway', name: 'Building hallway', rect: { x: 370, y: 484, w: 120, h: 24 } }],
  },
  standin: {
    id: 'standin',
    rooms: [
      { id: 'bedroom', name: 'Bedroom', rect: { x: 20, y: 20, w: 320, h: 200 } },
      { id: 'closet', name: 'Closet', rect: { x: 340, y: 20, w: 100, h: 140 } },
      { id: 'bath', name: 'Bath', rect: { x: 440, y: 20, w: 180, h: 140 } },
      { id: 'entry', name: 'Entry', rect: { x: 340, y: 160, w: 280, h: 120 } },
      { id: 'living', name: 'Living room', rect: { x: 20, y: 220, w: 320, h: 260 } },
      { id: 'kitchen', name: 'Kitchen', rect: { x: 340, y: 280, w: 280, h: 200 } },
    ],
    landmarks: [
      { room: 'bedroom', label: 'window', rect: { x: 200, y: 14, w: 90, h: 16 } },
      { room: 'bedroom', label: 'wall by desk', rect: { x: 300, y: 24, w: 40, h: 96 } },
      { room: 'bedroom', label: 'desk', rect: { x: 196, y: 30, w: 98, h: 50 } },
      { room: 'bedroom', label: 'bed', rect: { x: 36, y: 44, w: 124, h: 150 } },
      { room: 'closet', label: 'closet', rect: { x: 340, y: 20, w: 100, h: 140 } },
      { room: 'bath', label: 'tub', rect: { x: 560, y: 28, w: 54, h: 120 } },
      { room: 'bath', label: 'toilet', rect: { x: 448, y: 30, w: 28, h: 36 } },
      { room: 'bath', label: 'sink', rect: { x: 498, y: 28, w: 40, h: 28 } },
      { room: 'entry', label: 'front door', rect: { x: 575, y: 180, w: 45, h: 70 } },
      { room: 'living', label: 'window', rect: { x: 60, y: 462, w: 220, h: 20 } },
      { room: 'living', label: 'brick wall', rect: { x: 20, y: 225, w: 22, h: 240 } },
      { room: 'living', label: 'sofa', rect: { x: 58, y: 408, w: 176, h: 52 } },
      { room: 'living', label: 'armchair', rect: { x: 250, y: 300, w: 56, h: 56 } },
      { room: 'kitchen', label: 'sink', rect: { x: 578, y: 330, w: 42, h: 70 } },
      { room: 'kitchen', label: 'window', rect: { x: 606, y: 300, w: 18, h: 120 } },
      { room: 'kitchen', label: 'stove', rect: { x: 452, y: 440, w: 54, h: 36 } },
      { room: 'kitchen', label: 'counter', rect: { x: 440, y: 436, w: 176, h: 40 } },
      { room: 'kitchen', label: 'fridge', rect: { x: 348, y: 426, w: 48, h: 50 } },
    ],
  },
};

export const DEFAULT_LAYOUT = 'walkthrough';
export const layoutById = (id: string | undefined) => LAYOUTS[id ?? DEFAULT_LAYOUT] ?? LAYOUTS[DEFAULT_LAYOUT];
/** Rooms of the current (walkthrough) plan. */
export const ROOMS = LAYOUTS.walkthrough.rooms;

/** Names for every room id used by any plan or recording ('hallway' is outside the apartment). */
const ROOM_NAMES: Record<string, string> = { hallway: 'Building hallway' };
for (const l of Object.values(LAYOUTS)) for (const r of l.rooms) ROOM_NAMES[r.id] = r.name;

export const roomName = (id: string) => ROOM_NAMES[id] ?? 'Unknown room';

const inRect = (px: number, py: number, r: Rect, pad = 0) =>
  px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;

/** Plan pixel → room id, or null if the point is outside every room. */
export function roomAt(px: number, py: number, layoutId = DEFAULT_LAYOUT): string | null {
  const layout = layoutById(layoutId);
  const room = [...layout.rooms, ...(layout.outside ?? [])].find((r) => inRect(px, py, r.rect));
  return room ? room.id : null;
}

/** Nearest named landmark in the same room (within 14 plan px of its outline), else null. */
export function spotAt(px: number, py: number, roomId: string, layoutId = DEFAULT_LAYOUT): string | null {
  const dist = (r: Rect) => {
    const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
    const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
    return Math.hypot(dx, dy);
  };
  const hits = layoutById(layoutId).landmarks.filter((l) => l.room === roomId && dist(l.rect) <= 14);
  if (!hits.length) return null;
  // closest outline first; among landmarks that contain the point, the smallest (most specific) wins
  hits.sort((a, b) => dist(a.rect) - dist(b.rect) || a.rect.w * a.rect.h - b.rect.w * b.rect.h);
  return hits[0].label;
}

export function locateOnPlan(p: { x: number; y: number }, layoutId = DEFAULT_LAYOUT) {
  const px = p.x * PLAN_W;
  const py = p.y * PLAN_H;
  const roomId = roomAt(px, py, layoutId);
  if (!roomId) return null;
  return { roomId, spotLabel: spotAt(px, py, roomId, layoutId) };
}

/** Middle of a room (or an area outside the walls), for pinning a question taken from the video. */
export function roomAnchor(roomId: string, layoutId = DEFAULT_LAYOUT) {
  const layout = layoutById(layoutId);
  const r = [...layout.rooms, ...(layout.outside ?? [])].find((x) => x.id === roomId);
  return r ? { x: (r.rect.x + r.rect.w / 2) / PLAN_W, y: (r.rect.y + r.rect.h / 2) / PLAN_H } : null;
}

export const planPoint = (px: number, py: number) => ({ x: px / PLAN_W, y: py / PLAN_H });

export function locationLabel(roomId: string, spot: string | null) {
  const room = roomName(roomId);
  return spot && spot !== room.toLowerCase() ? `${room} · ${spot}` : room;
}
