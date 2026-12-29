import { type Pixels, ink as K, moss as L, oak as M, cream as W, coral as C, type Pair } from './pixels.ts'
import type { Iso } from './iso.ts'
/** Earthenware collection, with fluted side walls, a glazed rim and loose soil. */
export function pot(p: Pixels, x: number, y: number, r: number, h: number, pal = M) {
  const b = Math.ceil(r / 2),
    t = y - h
  for (let i = 0; i < h; i++) {
    const radius = Math.round(r - 2 + (1.5 * i) / h)
    p.oval(x, y - i, radius, b, i === 0 ? K : pal[1])
    p.oval(x, y - i, radius - 1, b - 1, pal[i < 2 ? 0 : 1])
    p.rect(x - radius + 1, y - i, 2 * radius - 1, 2, pal[2])
    p.rect(x - radius + 2, y - i, radius, 2, pal[3])
    p.point(x - radius, y - i, K)
    p.point(x + radius, y - i, K)
  }
  for (let i = -r + 3; i <= r - 3; i += 3) {
    const base = y + Math.round(b * Math.sqrt(1 - (i / r) ** 2)) - 3
    p.line(x + i, base, x + i, base - h + 7, pal[i < 0 ? 4 : 3])
    p.line(x + i + 1, base + 1, x + i + 1, base - h + 8, pal[i < 0 ? 2 : 1])
  }
  p.oval(x, t + 2, r, b, pal[0])
  p.oval(x, t + 1, r, b, pal[1])
  p.oval(x, t, r, b, K)
  p.oval(x, t, r - 1, b - 1, pal[3])
  p.oval(x, t - 1, r - 1, b - 2, pal[4])
  p.oval(x, t, r - 2, Math.max(1, b - 2), K)
  p.line(x - r + 2, t + 2, x - r + 4, t + 3, pal[5])
  p.line(x - 3, t + b - 1, x + 2, t + b - 1, pal[4])
}
export function tinyPlant(p: Pixels, x: number, y: number, a = 1) {
  pot(p, x, y, 5, 7, W)
  for (const i of [-1, 1, 0]) {
    const u = x + i * 6,
      v = y - 13 - (i === 0 ? 3 : i * a)
    p.poly(
      [
        [x, y - 7],
        [u - i * 4, v - 1],
        [u, v],
        [u + i, v + 3],
        [u - i * 2, v + 1],
      ],
      L[i === 0 ? 3 : 2],
      L[0],
    )
    p.line(u, v, x, y - 8, L[3])
    p.line(u - i, v, u - i * 2, v, L[4])
  }
}
/** A heart-shaped monstera blade, drawn from the petiole towards the tip. */
function splitLeaf(p: Pixels, x: number, y: number, d: number, shade: number, size = 1) {
  const local = (coords: Pair[]): Pair[] =>
    coords.map(([i, j]) => [x + Math.round(i * size) * d, y + Math.round(j * size)])
  p.poly(
    local([
      [-2, 3],
      [-2, -1],
      [1, -4],
      [7, -5],
      [11, -3],
      [15, 1],
      [16, 7],
      [15, 11],
      [12, 10],
      [11, 5],
      [10, 6],
      [11, 12],
      [8, 12],
      [5, 7],
      [6, 11],
      [4, 11],
      [1, 8],
      [0, 4],
      [-1, 5],
    ]),
    L[1],
    K,
  )
  p.poly(
    local([
      [-1, 2],
      [1, -3],
      [7, -4],
      [11, -2],
      [14, 1],
      [15, 5],
      [12, 2],
      [8, 0],
      [4, 0],
      [2, 1],
    ]),
    L[shade + 1],
  )
  p.poly(
    local([
      [2, 2],
      [7, 2],
      [10, 5],
      [10, 10],
      [8, 9],
      [7, 6],
      [5, 4],
      [4, 4],
      [5, 7],
      [3, 7],
    ]),
    L[shade],
  )
  p.path(
    local([
      [1, 2],
      [4, 0],
      [8, 0],
      [11, 2],
      [13, 5],
    ]),
    L[0],
  )
  p.path(
    local([
      [0, 0],
      [3, -2],
      [7, -2],
      [10, -1],
    ]),
    L[shade + 2],
  )
  p.path(
    local([
      [7, 1],
      [9, 3],
      [8, 5],
    ]),
    L[1],
  )
  p.path(
    local([
      [12, 3],
      [14, 6],
      [14, 8],
    ]),
    L[2],
  )
  p.path(
    local([
      [4, -4],
      [6, -4],
    ]),
    L[4],
  )
  p.path(
    local([
      [3, 2],
      [4, 3],
      [5, 5],
    ]),
    L[shade + 1],
  )
  p.path(
    local([
      [7, 2],
      [8, 4],
      [8, 7],
    ]),
    L[shade + 1],
  )
  p.path(
    local([
      [10, 2],
      [12, 4],
      [13, 7],
    ]),
    L[shade + 1],
  )
}
export function monstera(p: Iso) {
  const { cx: x, cy: y, rot } = p
  pot(p, x, y + 1, 12, 16, C)
  const poses = [
    [-4, -59, -1, 1.31],
    [4, -56, 1, 1.4],
    [1, -65, rot % 2 === 1 ? -1 : 1, 1.14],
    [-9, -43, -1, 1.24],
    [8, -43, 1, 1.28],
    [1, -50, -1, 1.25],
    [-1, -39, 1, 1.04],
  ]
  for (const [i, j, d, n] of poses) {
    const u = x + i + ((rot * 5 + Math.abs(i)) % 3) - 1,
      v = y + j - (rot % 2) * 2
    const a: Pair[] = [
      [x + Math.round(i / 3), y - 15],
      [x + Math.round(i * 0.63), v + 6],
      [u, v],
    ]
    p.path(a, K)
    p.path(
      a.map(([x, y]) => [x - 1, y]),
      L[2],
    )
    p.path(
      a.map(([x, y]) => [x + 1, y]),
      L[0],
    )
    p.line(x + Math.round(i / 3) - 1, y - 17, x + Math.round(i * 0.6) - 1, v + 7, L[3])
    splitLeaf(p, u, v, d, i <= 0 || i === 4 ? 2 : 1, n)
  }
}
/** Longer blades alternate behind and in front of one another. */
export function fanPalm(p: Iso) {
  const { cx: x, cy: y, rot } = p
  pot(p, x, y + 1, 11, 18, W)
  for (const [i, j] of [
    [-6, -73],
    [10, -75],
    [-18, -68],
    [20, -66],
    [-26, -54],
    [26, -52],
    [-8, -58],
    [15, -55],
    [-23, -43],
    [25, -41],
    [-14, -48],
    [10, -46],
  ]) {
    const d = i > 0 ? 1 : -1
    const u = x + i + (rot % 2 === 1 ? -d : 0),
      v = y + j + ((i + 30 + rot * 2) % 5)
    const base = x + Math.round(i / 5)
    const mid = Math.round((u + base) / 2)
    p.poly(
      [
        [base - 3, y - 17],
        [mid - 6 * d, v + 9],
        [u - 7 * d, v - 3],
        [u - d, v - 3],
        [u + 2 * d, v + 1],
        [u + 2 * d, v + 8],
        [u - 2 * d, v + 5],
        [mid + 4 * d, v + 11],
        [base + 3, y - 18],
      ],
      L[i > 0 ? 1 : 2],
      K,
    )
    p.poly(
      [
        [base, y - 23],
        [mid - 4 * d, v + 8],
        [u - 6 * d, v - 2],
        [u, v - 1],
        [u - 4 * d, v + 2],
        [mid, v + 10],
      ],
      L[i < 0 ? 3 : 2],
    )
    p.path(
      [
        [base, y - 18],
        [mid, v + 8],
        [u - 3 * d, v + 1],
        [u, v + 1],
      ],
      L[0],
    )
    p.path(
      [
        [mid - 2 * d, v + 7],
        [u - 4 * d, v],
        [u - 1 * d, v],
      ],
      L[4],
    )
    p.line(base - 1, y - 20, mid - 1, v + 9, L[i < 0 ? 3 : 2])
    p.line(mid + 2 * d, v + 10, u - 3 * d, v + 4, L[2])
    p.line(mid - 3 * d, v + 8, mid - 4 * d, v + 8, L[4])
  }
}
