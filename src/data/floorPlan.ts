// Rooms and named spots of each floor plan, in the drawing's 640×530 units.
// Used to work out which room (and spot) a click lands in. The drawings are in FloorPlanDrawing.
//
// 'walkthrough' is an APPROXIMATE layout of the spaces visible in the walkthrough video (not to
// scale, no measurements). What the video shows: the hallway door opens into one open room with the
// kitchen along the right wall, a dining area, and a living area with large windows at the far end;
// a laundry closet and the bedroom door are off the left side; the bedroom has its own window.
// Placing the bedroom beside the living room on the window wall was confirmed by the team.
// The bathroom is never entered in the video, so it is not drawn.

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
};

export const DEFAULT_LAYOUT = 'walkthrough';
export const layoutById = (id: string | undefined) => LAYOUTS[id ?? DEFAULT_LAYOUT] ?? LAYOUTS[DEFAULT_LAYOUT];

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

export const planPoint = (px: number, py: number) => ({ x: px / PLAN_W, y: py / PLAN_H });

export function locationLabel(roomId: string, spot: string | null) {
  const room = roomName(roomId);
  return spot && spot !== room.toLowerCase() ? `${room} · ${spot}` : room;
}
