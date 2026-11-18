// Rooms and named spots of the Baltimore Ave floor plan, in the drawing's 640×530 units.
// Used to work out which room (and spot) a click lands in. The drawing itself is FloorPlanDrawing.

export const PLAN_W = 640;
export const PLAN_H = 530;

/** The apartment interior; clicks outside it never create pins. */
export const APARTMENT_BOUNDS = { x: 24, y: 24, w: 592, h: 452 };

export type Room = { id: string; name: string; rect: { x: number; y: number; w: number; h: number } };

// Room boundaries follow the interior walls of the Figma plan.
export const ROOMS: Room[] = [
  { id: 'bedroom', name: 'Bedroom', rect: { x: 20, y: 20, w: 320, h: 200 } },
  { id: 'closet', name: 'Closet', rect: { x: 340, y: 20, w: 100, h: 140 } },
  { id: 'bath', name: 'Bath', rect: { x: 440, y: 20, w: 180, h: 140 } },
  { id: 'entry', name: 'Entry', rect: { x: 340, y: 160, w: 280, h: 120 } },
  { id: 'living', name: 'Living room', rect: { x: 20, y: 220, w: 320, h: 260 } },
  { id: 'kitchen', name: 'Kitchen', rect: { x: 340, y: 280, w: 280, h: 200 } },
];

export const roomById = (id: string) => ROOMS.find((r) => r.id === id);
export const roomName = (id: string) => roomById(id)?.name ?? 'Unknown room';

/** Named spots drawn on the plan (windows, fixtures). Used for "Kitchen · sink" style labels. */
type Landmark = { room: string; label: string; rect: { x: number; y: number; w: number; h: number } };
export const LANDMARKS: Landmark[] = [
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
];

const inRect = (px: number, py: number, r: { x: number; y: number; w: number; h: number }, pad = 0) =>
  px >= r.x - pad && px <= r.x + r.w + pad && py >= r.y - pad && py <= r.y + r.h + pad;

/** Plan pixel → room id, or null if the point is outside the apartment. */
export function roomAt(px: number, py: number): string | null {
  const b = APARTMENT_BOUNDS;
  if (!inRect(px, py, b)) return null;
  const room = ROOMS.find((r) => inRect(px, py, r.rect));
  return room ? room.id : null;
}

/** Nearest named landmark in the same room (within 14 plan px of its outline), else null. */
export function spotAt(px: number, py: number, roomId: string): string | null {
  const dist = (r: { x: number; y: number; w: number; h: number }) => {
    const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
    const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
    return Math.hypot(dx, dy);
  };
  const hits = LANDMARKS.filter((l) => l.room === roomId && dist(l.rect) <= 14);
  if (!hits.length) return null;
  // closest outline first; among landmarks that contain the point, the smallest (most specific) wins
  hits.sort((a, b) => dist(a.rect) - dist(b.rect) || a.rect.w * a.rect.h - b.rect.w * b.rect.h);
  return hits[0].label;
}

export function locateOnPlan(p: { x: number; y: number }) {
  const px = p.x * PLAN_W;
  const py = p.y * PLAN_H;
  const roomId = roomAt(px, py);
  if (!roomId) return null;
  return { roomId, spotLabel: spotAt(px, py, roomId) };
}

export const planPoint = (px: number, py: number) => ({ x: px / PLAN_W, y: py / PLAN_H });

export function locationLabel(roomId: string, spot: string | null) {
  const room = roomName(roomId);
  return spot && spot !== room.toLowerCase() ? `${room} · ${spot}` : room;
}
