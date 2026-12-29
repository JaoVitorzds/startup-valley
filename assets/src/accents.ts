import {
  Pixels,
  ink as K,
  gold as G,
  coral as C,
  cream as W,
  oak as M,
  sea as V,
  moss as L,
  type Pair,
} from './pixels.ts'
import { Iso } from './iso.ts'
import { pot, tinyPlant } from './foliage.ts'
import { mug, books } from './tabletop.ts'
function shade(p: Pixels, x: number, y: number, r: number) {
  p.box(x - 4, y - r - 6, 9, 10, K)
  p.rect(x - 3, y - r - 5, 7, 6, G[0])
  p.rect(x - 2, y - r - 5, 5, 6, G[2])
  p.rect(x + 1, y - r - 5, 2, 6, G[4])
  p.oval(x, y, r, 4, K)
  p.oval(x, y, r - 1, 3, G[3])
  p.oval(x, y, r - 4, 2, W[5])
  for (let i = 0; i <= r; i++) {
    const s = Math.round(Math.sqrt((r + 0.3) ** 2 - i * i))
    p.rect(x - s, y - i, s * 2 + 1, 1, K)
    if (s > 1) {
      const a = Math.ceil(s * 0.54),
        b = Math.ceil(s * 0.25)
      p.rect(x - s + 1, y - i, s * 2 - 1, 1, G[0])
      p.rect(x - a - 2, y - i, s + a, 1, G[1])
      p.rect(x - b, y - i, s, 1, G[2])
      p.rect(x + b, y - i, Math.round(s * 0.35), 1, G[3])
      p.rect(x + a, y - i, Math.round(s * 0.15), 1, G[4])
    }
  }
  p.rect(x - r + 2, y - 1, 2 * r - 3, 1, G[0])
  p.rect(x - r + 1, y, 2 * r - 1, 1, K)
}
export function hangingFern(p: Pixels, x: number, y: number) {
  pot(p, x, y + 8, 11, 14, C)
  const leaf = (x: number, y: number, d: number, bright: number) => {
    const shape: Pair[] = [
      [x, y],
      [x + 4 * d, y - 4],
      [x + 7 * d, y - 3],
      [x + 8 * d, y + 3],
      [x + 6 * d, y + 1],
      [x + 4 * d, y + 2],
      [x + 2 * d, y + 5],
    ]
    p.poly(shape, L[bright], K)
    p.line(x + d, y, x + 4 * d, y - 3, L[bright + 1])
    p.rect(x + 4 * d, y - 3, 2, 1, L[bright + 2])
    p.line(x + 3 * d, y + 1, x + 5 * d, y - 1, L[1])
  }
  for (const i of [-1, 1]) {
    for (let j = 0; j < 3; j++) leaf(x + i * (1 + 4 * j), y - 11 - (j === 0 ? 4 : 0), i, j === 1 ? 3 : 2)
    leaf(x + i * 5, y - 9, i, 3)
  }
  for (const [a, j, length] of [
    [-11, -8, 6],
    [10, -6, 4],
    [4, -10, 2],
    [-2, -7, 3],
  ]) {
    for (let t = 0; t < length; t++) {
      const u = x + a + (t % 2 ? 1 : -1),
        v = y + j + t * 6
      if (t < length - 1) {
        p.line(u, v, u + (t % 2 ? -2 : 2), v + 6, L[0])
        p.line(u + 1, v, u + (t % 2 ? -1 : 3), v + 6, L[2])
      }
      leaf(u, v, (t % 2 ? 1 : -1) * (a > 0 ? 1 : -1), t % 2 === 0 ? 3 : 2)
    }
  }
}
export function coffeeMaker(p: Iso, u: number, v: number, z: number) {
  p.brick(u, v, z, 24, 14, 3, V)
  p.brick(u, v, z + 3, 25, 4, 20, V)
  p.brick(u, v, z + 3, 4, 15, 16, V)
  if (!p.back) {
    p.brick(u + 6, v + 6, z + 3, 17, 8, 1, W)
    for (let i = 7; i < 23; i += 2)
      p.wire(
        [
          [u + i, v + 7, z + 4],
          [u + i, v + 13, z + 4],
        ],
        W[1],
      )
    mug(p, u + 14, v + 9, z + 4)
    p.column(u + 14, v + 9, z + 14, 2, 7, M)
  }
  p.brick(u - 1, v - 1, z + 16, 27, 16, 7, V)
  if (!p.back) {
    p.brick(u + 16, v + 15, z + 18, 6, 1, 3, G)
    p.column(u + 6, v + 16, z + 20, 2, 2, W)
    p.column(u + 10, v + 16, z + 20, 1, 2, C)
  }
  for (const i of [5, 13, 21]) mug(p, u + i, v + 8, z + 23)
}
export function accents() {
  const pendente = new Pixels(40, 64)
  pendente.rect(18, 0, 4, 46, K)
  pendente.rect(19, 0, 1, 46, M[4])
  shade(pendente, 20, 58, 17)
  const samambaia = new Pixels(48, 80)
  for (const x of [14, 34]) {
    samambaia.line(24, 1, x, 32, K)
    samambaia.line(25, 1, x + 1, 32, M[2])
  }
  hangingFern(samambaia, 24, 43)
  const cachepo = new Pixels(32, 32)
  tinyPlant(cachepo, 16, 27, -1)
  const abajur = new Pixels(32, 40)
  abajur.oval(16, 34, 9, 4, K)
  abajur.oval(16, 33, 8, 3, G[1])
  abajur.oval(16, 33, 6, 2, G[3])
  abajur.rect(13, 12, 6, 22, K)
  abajur.rect(14, 12, 4, 21, G[1])
  abajur.rect(16, 12, 1, 21, G[3])
  shade(abajur, 16, 19, 11)
  const detail = (w: number, h: number, cy: number, paint: (p: Iso) => void) => {
    const a = new Iso(1, 1, 0, 64)
    a.cy = cy
    const p = new Pixels(w, h)
    paint(a)
    p.copy(a, Math.floor(w / 2) - a.cx, 0)
    return p
  }
  const livros = detail(32, 24, 16, (p) => books(p, -6, -3, 0))
  const caneca = detail(24, 16, 11, (p) => mug(p, -1, 0, 0))
  const cafeteira = detail(48, 48, 35, (p) => coffeeMaker(p, -12, -7, 0))
  return { pendente, samambaia, livros, cachepo, abajur, caneca, cafeteira }
}
