import { useMemo } from 'react';
import type { HomeData, Opening, Rect, RoomId, WallDef } from '../data/types';
import { footprint, kitchenRects, lineCorners, rectArea, rectCenter, roomPolys, splitWall, wallAxis, type Poly } from '../lib/geometry';
import { northArrowAngle } from '../lib/sun';
import type { WalkPose } from '../state/store';

const R = ({ r, className }: { r: Rect; className: string }) => <rect x={r.x0} y={-r.y1} width={r.x1 - r.x0} height={r.y1 - r.y0} className={className} />;
const P = ({ p, className }: { p: Poly; className: string }) => <polygon points={p.map(([x, y]) => `${x},${-y}`).join(' ')} className={className} />;

function doorPath(wall: WallDef, o: Opening): string {
  const L = o.to - o.from;
  const s = o.swing ?? 1;
  const start = (o.hinge ?? 'start') === 'start';
  const axis = wallAxis(wall);
  const face = axis === 'x' ? (s > 0 ? wall.rect.y1 : wall.rect.y0) : s > 0 ? wall.rect.x1 : wall.rect.x0;
  const along = start ? o.from : o.to;
  const H = axis === 'x' ? { x: along, y: face } : { x: face, y: along };
  const d0 = axis === 'x' ? { x: start ? 1 : -1, y: 0 } : { x: 0, y: start ? 1 : -1 };
  const n = axis === 'x' ? { x: 0, y: s } : { x: s, y: 0 };
  const closed = { x: H.x + d0.x * L, y: H.y + d0.y * L };
  const open = { x: H.x + n.x * L, y: H.y + n.y * L };
  const cross = d0.x * n.y - d0.y * n.x;
  const sweep = cross > 0 ? 0 : 1;
  return `M ${H.x} ${-H.y} L ${open.x} ${-open.y} A ${L} ${L} 0 0 ${sweep} ${closed.x} ${-closed.y}`;
}

interface Props {
  home: HomeData;
  selected?: RoomId | null;
  current?: RoomId | null;
  pose?: WalkPose | null;
  onSelect?: (id: RoomId) => void;
  labels?: boolean;
  className?: string;
  title?: string;
}

/** Plano 2D generado a partir de los mismos datos que el modelo 3D. */
export function PlanSvg({ home, selected, current, pose, onSelect, labels = true, className, title = 'Plano de la vivienda' }: Props) {
  const VB = home.planView;
  const solid = useMemo(() => home.walls.flatMap((w) => splitWall(w).filter((p) => p.h0 < 0.05).map((p) => ({ key: p.key, r: p.rect }))), [home]);
  const builtIns = useMemo(() => home.fixtures.filter((p) => p.type === 'storageBlock' || p.type === 'wardrobe').map((p) => ({ id: p.id, r: footprint(p) })), [home]);
  const windows = useMemo(
    () =>
      home.walls.flatMap((w) =>
        (w.openings ?? [])
          .filter((o) => o.kind === 'window' || o.kind === 'slider')
          .map((o) => {
            const axis = wallAxis(w);
            const c = axis === 'x' ? (w.rect.y0 + w.rect.y1) / 2 : (w.rect.x0 + w.rect.x1) / 2;
            return { id: o.id, x1: axis === 'x' ? o.from : c, y1: axis === 'x' ? c : o.from, x2: axis === 'x' ? o.to : c, y2: axis === 'x' ? c : o.to };
          }),
      ),
    [home],
  );
  const doors = useMemo(() => home.walls.flatMap((w) => (w.openings ?? []).filter((o) => o.kind === 'door' || o.kind === 'entry').map((o) => ({ id: o.id, d: doorPath(w, o) }))), [home]);
  const north = northArrowAngle();
  return (
    <svg className={className} viewBox={`${VB.x0} ${-VB.y1} ${VB.x1 - VB.x0} ${VB.y1 - VB.y0}`} role="img" aria-label={title}>
      <title>{title}</title>
      {home.roomInfo.map((room) => {
        const g = home.rooms[room.id];
        if (!g) return null;
        const cls = `plan-room${room.id === selected ? ' is-selected' : ''}${room.id === current ? ' is-current' : ''}${g.outdoor || g.floor === 'terrace' ? ' is-outdoor' : ''}`;
        return (
          <g
            key={room.id}
            className={onSelect ? 'plan-room-hit' : undefined}
            onClick={onSelect ? () => onSelect(room.id) : undefined}
            role={onSelect ? 'button' : undefined}
            aria-label={onSelect ? room.name : undefined}
            tabIndex={onSelect ? -1 : undefined}
          >
            {roomPolys(home, room.id).map((p, i) => (
              <P key={i} p={p} className={cls} />
            ))}
          </g>
        );
      })}
      {kitchenRects(home).map((r, i) => (
        <R key={`k${i}`} r={r} className="plan-fixture" />
      ))}
      {builtIns.map((b) => (
        <R key={b.id} r={b.r} className="plan-fixture" />
      ))}
      {solid.map((s) => (
        <R key={s.key} r={s.r} className="plan-wall" />
      ))}
      {home.walls.map((w) => w.line && <P key={w.id} p={lineCorners(w.line)} className="plan-wall" />)}
      {home.pillars.map((r, i) => (
        <R key={`p${i}`} r={r} className="plan-wall" />
      ))}
      {home.railings.map((r, i) => (
        <R key={`b${i}`} r={r} className="plan-railing" />
      ))}
      {windows.map((w) => (
        <line key={w.id} x1={w.x1} y1={-w.y1} x2={w.x2} y2={-w.y2} className="plan-window" />
      ))}
      {doors.map((d) => (
        <path key={d.id} d={d.d} className="plan-door" />
      ))}
      {labels &&
        home.roomInfo.map((room) => {
          const g = home.rooms[room.id];
          if (!g) return null;
          const biggest = [...g.rects].sort((a, b) => rectArea(b) - rectArea(a))[0];
          const c = room.labelAt ? { x: room.labelAt[0], y: room.labelAt[1] } : rectCenter(biggest);
          const vertical = biggest.y1 - biggest.y0 > (biggest.x1 - biggest.x0) * 1.6 && biggest.x1 - biggest.x0 < 1.5;
          return (
            <text key={room.id} x={c.x} y={-c.y} className="plan-label" textAnchor="middle" dominantBaseline="middle" transform={vertical ? `rotate(-90 ${c.x} ${-c.y})` : undefined}>
              {room.shortName}
            </text>
          );
        })}
      {pose && (
        <g className="plan-pose">
          <path d={`M ${pose.x} ${-pose.y} L ${pose.x + pose.dirX * 0.9 - pose.dirY * 0.45} ${-(pose.y + pose.dirY * 0.9 + pose.dirX * 0.45)} L ${pose.x + pose.dirX * 0.9 + pose.dirY * 0.45} ${-(pose.y + pose.dirY * 0.9 - pose.dirX * 0.45)} Z`} className="plan-cone" />
          <circle cx={pose.x} cy={-pose.y} r={0.16} className="plan-dot" />
        </g>
      )}
      <g transform={`translate(${VB.x1 - 0.55} ${-VB.y1 + 0.65}) rotate(${-north})`} className="plan-north">
        <circle r={0.38} />
        <path d="M 0 -0.3 L 0.13 0.15 L 0 0.07 L -0.13 0.15 Z" />
        <text y={-0.48} textAnchor="middle">N</text>
      </g>
      {home.planCaption && (
        <text x={home.planCaption.x} y={-home.planCaption.y} className="plan-caption">
          {home.planCaption.text}
        </text>
      )}
    </svg>
  );
}
