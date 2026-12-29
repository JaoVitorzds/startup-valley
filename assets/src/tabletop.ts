import { ink as K, gold as G, sea as V, cream as W, oak as M } from './pixels.ts'
import type { Iso } from './iso.ts'
const plum = ['281738', '432142', '644068', '9a6176', 'd19887']
export function books(p: Iso, x: number, y: number, z: number) {
  for (const [i, pal] of [V, W, plum].entries()) {
    const a = x + (i % 2 === 0 ? 0 : 2)
    p.brick(a, y, z + i * 3, 11, 7, 3, pal, pal[0])
    p.wire(
      [
        [a, y + 7, z + i * 3 + 1],
        [a + 10, y + 7, z + i * 3 + 1],
      ],
      W[4],
    )
  }
  p.wire(
    [
      [x + 2, y + 2, z + 9],
      [x + 8, y + 2, z + 9],
    ],
    G[2],
  )
}
export function mug(p: Iso, u: number, v: number, h: number) {
  const [x, y] = p.at(u, v, h)
  p.box(x + 2, y - 6, 5, 6, K)
  p.rect(x + 3, y - 5, 3, 4, W[3])
  p.rect(x + 3, y - 4, 2, 2, M[1])
  p.column(u, v, h, 4, 6, W)
  p.oval(x, y - 6, 2, 1, M[1])
  p.rect(x - 3, y - 4, 1, 3, W[5])
}
