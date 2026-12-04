import type { CSSProperties, ReactNode } from 'react';
import { DEFAULT_LAYOUT, PLAN_H, PLAN_W, layoutById, type Room } from '../data/floorPlan';
import type { Point, QuestionStatus } from '../state/types';
import { FloorPlanDrawing } from './FloorPlanDrawing';
import { Icon } from './Icon';
import { PinBadge } from './PinBadge';

export type PlanPin = {
  id: string;
  n: number | string;
  plan: Point;
  status?: QuestionStatus;
  focused?: boolean;
  selected?: boolean;
  draft?: boolean;
  label: string;
  onClick?: () => void;
};
export type PlanMarker = { id: string; plan: Point; label: string; onClick?: () => void };
export type RoomHighlight = { roomId: string; tone: 'current' | 'selected' | 'attention' | 'muted'; tag?: ReactNode };
export type PlanAnchor = { key: string; plan: Point; node: ReactNode };

type Props = {
  pins?: PlanPin[];
  observations?: PlanMarker[];
  highlights?: RoomHighlight[];
  anchors?: PlanAnchor[];
  onPlanClick?: (p: Point) => void;
  onRoomClick?: (roomId: string) => void;
  showFooter?: boolean;
  testId?: string;
  /** which plan to draw — the tour's recording decides (see tourLayoutId) */
  layoutId?: string;
};

const pct = (v: number) => `${(v * 100).toFixed(3)}%`;

/** Keeps a floating note next to its pin, flipped away from the nearest edges. */
function anchorPosition(p: Point): CSSProperties {
  const gap = 20;
  return {
    ...(p.x > 0.55 ? { right: `calc(${pct(1 - p.x)} + ${gap}px)` } : { left: `calc(${pct(p.x)} + ${gap}px)` }),
    ...(p.y > 0.55 ? { bottom: `calc(${pct(1 - p.y)} - 10px)` } : { top: `calc(${pct(p.y)} - 10px)` }),
  };
}

const roomBox = (r: Room): CSSProperties => ({
  left: pct(r.rect.x / PLAN_W),
  top: pct(r.rect.y / PLAN_H),
  width: pct(r.rect.w / PLAN_W),
  height: pct(r.rect.h / PLAN_H),
});

/**
 * The floor plan with pins, Aisha's notes and room highlights layered on top.
 * Everything is positioned in percentages of the drawing, so it stays put at any size.
 */
export function FloorPlan({ pins = [], observations = [], highlights = [], anchors = [], onPlanClick, onRoomClick, showFooter = true, testId, layoutId = DEFAULT_LAYOUT }: Props) {
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onPlanClick) return;
    const r = e.currentTarget.getBoundingClientRect();
    onPlanClick({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
  };

  return (
    <div className={`plan ${onPlanClick ? 'clickable' : ''}`} data-testid={testId} onClick={handleClick}>
      <FloorPlanDrawing showFooter={showFooter} layoutId={layoutId} />

      {layoutById(layoutId).rooms.map((room) => {
        const h = highlights.find((x) => x.roomId === room.id);
        const tag = h?.tag && <span className="plan-room-tag">{h.tag}</span>;
        if (onRoomClick) {
          return (
            <button
              key={room.id}
              type="button"
              className={`plan-room hoverable ${h?.tone ?? ''}`}
              style={roomBox(room)}
              aria-label={`Open ${room.name}`}
              data-room={room.id}
              onClick={(e) => {
                e.stopPropagation();
                onRoomClick(room.id);
              }}
            >
              {tag}
            </button>
          );
        }
        if (!h) return null;
        return (
          <div key={room.id} className={`plan-room ${h.tone}`} style={roomBox(room)} data-room={room.id}>
            {tag}
          </div>
        );
      })}

      {observations.map((o) => (
        <button
          key={o.id}
          type="button"
          className="obs-marker"
          style={{ left: pct(o.plan.x), top: pct(o.plan.y) }}
          aria-label={o.label}
          title={o.label}
          onClick={(e) => {
            e.stopPropagation();
            o.onClick?.();
          }}
        >
          <Icon name="info" size={14} />
        </button>
      ))}

      {pins.map((p) => (
        <PinBadge
          key={p.id}
          n={p.n}
          status={p.status}
          focused={p.focused}
          selected={p.selected}
          draft={p.draft}
          label={p.label}
          onClick={p.onClick}
          style={{ left: pct(p.plan.x), top: pct(p.plan.y) }}
        />
      ))}

      {anchors.map((a) => (
        <div key={a.key} className="plan-anchor" style={anchorPosition(a.plan)} onClick={(e) => e.stopPropagation()}>
          {a.node}
        </div>
      ))}
    </div>
  );
}
