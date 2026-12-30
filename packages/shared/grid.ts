import map from '../content/lobby.json';
import { economy, type Place, type Item, type Point } from './index';
export function project({ x, y }: Point) {
  return { x: (x - y) * 32, y: (x + y) * 16 };
}
export function unproject(x: number, y: number) {
  return { x: Math.floor(x / 64 + y / 32 + 0.5), y: Math.floor(y / 32 - x / 64 + 0.5) };
}
export function layer(name: string) {
  return (map.layers.find((l) => l.name === name)?.objects ?? []).map((o) => ({
    id: o.name,
    x: (o.x - 16) / 32,
    y: (o.y - 16) / 32,
  }));
}
const key = ({ x, y }: Point) => x + ',' + y,
  blocks = new Set(layer('blockers').map(key));
export const spawn = (p: Place): Point =>
  p.kind === 'lobby' ? { x: layer('spawn')[0].x, y: layer('spawn')[0].y } : { x: p.w - 1, y: 1 };
const dims = (i: Item) => economy.items.find((a) => a[0] === i.kind)!;
export function cells(i: Item): Point[] {
  if (i.x === null || i.y === null) return [];
  const [, , , w, h] = dims(i),
    n = i.rot % 2 ? h : w;
  return Array.from({ length: w * h }, (_, k) => ({ x: i.x! + (k % n), y: i.y! + Math.floor(k / n) }));
}
function free(p: Place) {
  const solid =
    p.kind === 'lobby'
      ? blocks
      : new Set([
          key({ x: p.w - 1, y: 0 }),
          ...(p.kind === 'studio' ? ['0,0'] : []),
          ...p.items
            .filter((i) => i.kind !== 'tapete')
            .flatMap(cells)
            .map(key),
        ]);
  return (a: Point) =>
    Number.isInteger(a.x) &&
    Number.isInteger(a.y) &&
    a.x >= 0 &&
    a.y >= 0 &&
    a.x < p.w &&
    a.y < p.h &&
    !solid.has(key(a));
}
export const walkable = (p: Place, a: Point) => free(p)(a);
const around = ({ x, y }: Point) => [
  { x: x + 1, y },
  { x, y: y + 1 },
  { x: x - 1, y },
  { x, y: y - 1 },
];
const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export function route(place: Place, from: Point, to: Point): Point[] | null {
  const ok = free(place);
  if (!ok(to) || !Number.isInteger(from.x) || !Number.isInteger(from.y)) return null;
  const q = [{ a: from, path: [] as Point[], f: 0 }],
    best = new Map([[key(from), 0]]);
  while (q.length) {
    q.sort((a, b) => b.f - a.f || a.path.length - b.path.length);
    const { a, path } = q.pop()!;
    if (distance(a, to) === 0) return path;
    for (const n of around(a)) {
      const g = path.length + 1;
      if (!ok(n) || g >= (best.get(key(n)) ?? Infinity)) continue;
      best.set(key(n), g);
      q.push({ a: n, path: [...path, n], f: g + distance(n, to) });
    }
  }
  return null;
}
export function goal(p: Place, from: Point, target: string): Point | null {
  if (p.kind === 'lobby') {
    const pt = layer('interaction').find((t) => t.id === target);
    return pt ? { x: pt.x, y: pt.y } : null;
  }
  const opts =
    target === 'lift'
      ? [spawn(p)]
      : target === 'board' && p.kind === 'studio'
        ? around({ x: 0, y: 0 })
        : p.items
            .filter((i) => i.id === target)
            .flatMap(cells)
            .flatMap(around);
  return (
    opts
      .filter(free(p))
      .map((a) => ({ a, d: route(p, from, a)?.length ?? Infinity }))
      .sort((a, b) => a.d - b.d)
      .find((t) => isFinite(t.d))?.a ?? null
  );
}
export function seat(p: Place, target: string): Point | null {
  if (p.kind === 'lobby')
    return target === 'left' ? { x: 6, y: 12 } : target === 'right' ? { x: 12, y: 6 } : null;
  const i = p.items.find((i) => i.id === target && dims(i)[5] === 'seat');
  return i ? (cells(i)[0] ?? null) : null;
}
export function invalid(p: Place, i: Item): string {
  if (!dims(i) || !Number.isInteger(i.rot) || i.rot < 0 || i.rot > 3) return 'Peça inválida';
  const occupied = cells(i);
  if (
    !occupied.length ||
    occupied.some(
      (a) =>
        !Number.isInteger(a.x) || !Number.isInteger(a.y) || a.x < 0 || a.x >= p.w || a.y < 0 || a.y >= p.h,
    )
  )
    return 'Fora do piso';
  if (occupied.some((a) => (a.x === p.w - 1 && a.y <= 2) || (p.kind === 'studio' && a.x === 0 && a.y === 0)))
    return 'Bloqueia a porta ou o mural';
  const other = p.items.filter((o) => o.id !== i.id);
  if (
    other.some(
      (o) =>
        (o.kind === 'tapete') === (i.kind === 'tapete') &&
        cells(o).some((a) => occupied.some((b) => distance(a, b) === 0)),
    )
  )
    return 'Já há um móvel aqui';
  const updated = { ...p, items: [...other, i] },
    entry = spawn(p);
  if (
    !goal(updated, entry, i.id) ||
    updated.items.some((o) => o.kind === 'posto' && o.x !== null && !goal(updated, entry, o.id))
  )
    return 'Sem acesso ao móvel ou ao PC';
  if (p.kind === 'studio' && !goal(updated, entry, 'board')) return 'Bloqueia o mural';
  return '';
}

// Reproject furniture from the old room. Wall furniture stays against its wall.
// A rotated floor item or custom centre layout keeps its offset from the entrance.
export function expandedItem(item: Item, place: Place, width: number, height: number): Item {
  if (item.x === null || item.y === null) return item;
  const leftWall = place.kind === 'home' && item.x === 0 && item.y > 0;
  return {
    ...item,
    x: leftWall ? 0 : item.x + width - place.w,
    y: item.y + (leftWall ? height - place.h : 0),
    v: item.v + 1,
  };
}
