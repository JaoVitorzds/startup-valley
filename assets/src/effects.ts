import { Pixels, gold as G, cream as W, moss as L, ink as K } from './pixels.ts'
import { drawStar } from './icons.ts'
function frames(w: number, h: number, n: number, draw: (p: Pixels, f: number) => void) {
  const sheet = new Pixels(w * n, h)
  for (let f = 0; f < n; f++) {
    const cell = new Pixels(w, h)
    draw(cell, f)
    sheet.copy(cell, f * w, 0)
  }
  return sheet
}
export function effects() {
  const vapor = frames(16, 24, 6, (p, f) => {
    for (const [x, k] of [
      [5, 0],
      [10, 3],
    ]) {
      const age = (f + k) % 6,
        y = 22 - age * 3
      for (let i = 0; i < Math.min(7, age * 2 + 2); i++) {
        const j = Math.round(Math.sin((i + age) * 0.85 + f) * 1.4)
        if (y - i < 1 || (age === 5 && i % 2 === 0)) continue
        p.point(x + j, y - i, W[4])
        p.point(x + j + 1, y - i, W[5])
      }
    }
  })
  const brilho = frames(32, 32, 5, (p, f) => {
    for (const [x, y, d] of [
      [13, 16, 0],
      [24, 8, 1],
      [23, 24, 2],
    ]) {
      const radius = [2, 8, 6, 3, 1][(f + 5 - d) % 5]
      if (f >= d) drawStar(p, x, y, d === 0 ? radius : Math.ceil(radius * 0.62), W[5], G[3])
    }
    if (f > 1 && f < 4)
      for (const [x, y] of [
        [2, 7],
        [14, 4],
        [5, 26],
        [27, 16],
      ])
        p.rect(x, y, 2, 2, G[4])
  })
  const folhas = frames(24, 24, 4, (p, f) => {
    const j = [0, 2, 0, -1][f]
    for (const d of [-1, 1]) {
      const x = 12 + 8 * d + j,
        y = 9 - d * j
      p.poly(
        [
          [12, 20],
          [x, 15],
          [x, 11],
          [x + d, y - 3],
          [x - 5 * d, y - 2],
          [x - 7 * d, 11],
        ],
        L[d < 0 ? 3 : 2],
        K,
      )
      p.path(
        [
          [12, 19],
          [x - 4 * d, 12],
          [x, y],
        ],
        L[1],
      )
      p.line(x - 4 * d, y, x, y - 2, L[4])
      p.line(x - 4 * d, y + 1, x - 3 * d, y, L[3])
    }
  })
  return { vapor, brilho, folhas }
}
