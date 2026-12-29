import type { Look } from '../../packages/shared/index'
import { Pixels, ink as K, gold as G, cream as W, sea as V, coral as C } from './pixels.ts'
const skins = [
  ['77313b', 'b84d36', 'e47b41', 'ffab61', 'ffd38c'],
  ['421e32', '6b2f2c', '9f492e', 'cd6d3c', 'f4995a'],
  ['a23f41', 'd66a4c', 'f49769', 'ffc68a', 'ffe4b0'],
  ['63263a', '8f3832', 'bc5d34', 'ea8845', 'ffb666'],
]
const hairDyes = [
  ['251330', '3a1732', '542138', '793043', 'aa4d4a'],
  ['712e32', 'b95a37', 'e7924d', 'ffc975', 'fff1c6'],
  ['76203c', 'b82d49', 'eb3f5d', 'ff766e', 'ffc191'],
  ['221c42', '2b2857', '3c4881', '5371b5', '6fadde'],
]
const jackets = [G, W, C, V]
const denims = [
  ['241832', '30213f', '433053', '594169', '715883'],
  ['292036', '423136', '655632', '877732', 'a99d52'],
  ['7a3f49', 'b17761', 'daa177', 'ffe0a6', 'fff1c6'],
  ['351831', '532145', '742955', '9f3d63', 'c95977'],
]
const choose = (n: number) => n & 3
/** 48 × 80, foot point at (24,72). Every frame is drawn at its final native size. */
function pose(p: Pixels, l: Look, f: number, rear: boolean) {
  const S = skins[choose(l.skin)],
    H = hairDyes[choose(l.color)],
    J = jackets[choose(l.top)],
    D = denims[choose(l.pants)]
  const hair = choose(l.hair),
    acc = choose(l.accessory)
  const cadence = f - 4,
    walk = f >= 4 && f < 10,
    seat = f >= 10 && f < 16,
    type = f >= 12 && f < 16,
    wave = f >= 16 && f < 20,
    cheer = f >= 20
  const stride = walk ? [7, 3, -3, -7, -3, 3][cadence] : 0
  const lift = cheer ? [0, -2, -4, -2][f - 20] : 0
  const dy = lift + (seat ? 4 : 0) + (walk ? [0, -1, -1, 0, -1, -1][cadence] : f === 2 || f === 11 ? 1 : 0)
  const side = walk ? [0, 0, 1, 0, 0, -1][cadence] : 0
  const x = 24 + side,
    y = dy + 1
  const shine = (x: number, y: number) => {
    p.rect(x, y, 3, 1, H[3])
    p.point(x - 1, y + 1, H[2])
    p.point(x + 1, y, H[4])
  }
  function curl(x: number, y: number, r: number) {
    p.oval(x, y, r, r, H[0])
    p.oval(x, y - 1, r - 1, r - 1, H[1])
    p.oval(x - 1, y - 1, r - 2, r - 2, H[2])
    if (r > 3) shine(x - 2, y - r + 1)
  }
  const foot = (near: boolean) => {
    const forward = (near ? 1 : -1) * stride
    const raised = walk && ((near && cadence === 5) || (!near && cadence === 2))
    const sx = 24 + (near ? -4 : 3) * (rear ? -1 : 1) + (seat ? (near ? 7 : 8) : forward)
    const sy =
      67 + (near ? 1 : -1) + (seat ? 0 : Math.round(forward * (rear ? -0.36 : 0.36))) - (raised ? 3 : 0) + lift
    const hx = x + (near ? -4 : 3) * (rear ? -1 : 1),
      hy = 46 + y
    const knee = seat ? sx + 2 : Math.round((hx + sx) / 2) + (raised ? 4 : 0)
    const ky = seat ? hy + 5 : hy + 9
    p.poly(
      [
        [hx - 3, hy - 3],
        [hx + 3, hy - 3],
        [knee + 3, ky - 1],
        [sx + 3, sy - 4],
        [sx - 4, sy - 4],
        [knee - 4, ky + 1],
      ],
      near ? D[2] : D[1],
      K,
    )
    p.path(
      [
        [hx - 2, hy],
        [knee - 3, ky + 1],
        [sx - 3, sy - 6],
      ],
      D[near ? 3 : 2],
    )
    p.line(knee + 2, ky, sx + 2, sy - 5, D[0])
    p.line(knee + 1, ky, knee - 1, ky + 1, D[1])
    p.box(sx - 5, sy - 7, 9, 5, K)
    p.rect(sx - 4, sy - 6, 7, 2, D[near ? 3 : 2])
    p.rect(sx - 4, sy - 4, 7, 1, D[1])
    p.rect(sx - 3, sy - 3, 5, 2, S[2])
    p.rect(sx - 2, sy - 3, 3, 2, S[3])
    const a = sx - 4
    p.box(a, sy - 2, 9, 6, K)
    p.box(a + 2, sy, 10, 4, K)
    p.box(a + 1, sy - 1, 7, 4, W[4])
    p.rect(a + 7, sy + 1, 4, 2, W[4])
    p.rect(a + 1, sy + 2, 10, 1, W[2])
    p.rect(a + 1, sy + 1, 2, 1, W[1])
    p.rect(a + 4, sy, 3, 1, W[1])
    p.point(a + 5, sy - 1, W[5])
    if (rear) {
      p.rect(a + 1, sy, 5, 1, C[2])
      p.rect(a + 3, sy - 1, 2, 2, C[3])
    }
  }
  foot(false)
  foot(true)
  function arm(near: boolean) {
    const dx = (near ? -6 : 6) * (rear ? -1 : 1),
      sx = x + dx,
      sy = y + 34
    let ex = sx + (dx < 0 ? -3 : 2),
      ey = sy + 6
    let wx = ex + 2 + (dx < 0 ? -1 : 0) + Math.round((near ? -stride : stride) * 0.7),
      wy = sy + 10
    if (f === 1 && near) wy--
    if (f === 3 && !near) wx--
    if (walk) {
      ex += Math.round((near ? -stride : stride) / 3)
      wy -= Math.round(Math.abs(stride / 3))
      if ((near ? -stride : stride) > 0) {
        wx++
        wy--
      }
    }
    if (type) {
      ex = sx + 1
      ey = sy + 6
      wx = x + (dx < 0 ? 6 : 13) + (f >= 14 ? 1 : 0)
      wy = sy + 6 + ((f + (near ? 0 : 1)) % 2) * 2 - (rear ? 4 : 0)
    } else if (seat) {
      wx = ex + 6
      wy = sy + 9
    }
    if (cheer || (wave && near)) {
      ex = sx + (dx < 0 ? -5 : 4)
      ey = sy - 3
      wx = ex + (dx < 0 ? -3 : 3) + (wave ? [0, -2, 2, -1][f - 16] : 0)
      wy = ey - 7 + (f % 2)
      if (f === 23) wx += dx > 0 ? 1 : -1
    }
    const limb = (r: number, c: string) => {
      for (let i = 0; i <= 6; i++) {
        p.oval(Math.round(sx + ((ex - sx) * i) / 6), Math.round(sy + ((ey - sy) * i) / 6), r, r, c)
        p.oval(Math.round(ex + ((wx - ex) * i) / 6), Math.round(ey + ((wy - ey) * i) / 6), r, r, c)
      }
    }
    limb(3, K)
    limb(2, J[near ? 2 : 1])
    p.line(sx - 1, sy - 1, ex - 2, ey, J[near ? 3 : 2])
    p.line(ex, ey + 1, wx, wy + 1, J[0])
    p.line(ex - 1, ey - 1, ex + 1, ey, J[1])
    p.point(ex - 1, ey, J[3])
    p.line(sx - 1, sy + 1, sx + 1, sy + 2, J[near ? 3 : 2])
    p.oval(wx, wy, 3, 3, K)
    p.oval(wx, wy, 2, 2, S[2])
    p.rect(wx - 1, wy - 1, 3, 2, S[3])
    if ((wave && near) || cheer) {
      p.box(wx - 2, wy - 4, 5, 6, K)
      p.rect(wx - 1, wy - 3, 3, 5, S[3])
      p.rect(wx + 1, wy - 3, 1, 3, S[2])
      p.rect(wx - 1, wy - 5, 1, 3, K)
    }
  }
  if (hair === 3) {
    p.box(x - 11, y + 21, 20, 18, H[0], 4)
    p.box(x - 12, y + 27, 11, 13, H[1], 2)
    p.line(x - 10, y + 27, x - 11, y + 36, H[2])
  }
  arm(false)
  p.box(x - 7, y + 41, 15, 8, D[1], 2)
  p.rect(x - 6, y + 44, 12, 3, D[2])
  p.rect(x - 7, y + 43, 14, 2, K)
  p.box(x - 8, y + 30, 16, 16, K, 3)
  p.box(x - 7, y + 31, 14, 14, J[2], 2)
  p.rect(x - 7, y + 41, 14, 3, J[1])
  p.rect(x - 3, y + 28, 7, 5, K)
  p.rect(x - 2, y + 28, 5, 5, S[1])
  p.rect(x, y + 30, 3, 2, S[3])
  if (!rear) {
    p.poly(
      [
        [x - 1, y + 32],
        [x + 4, y + 32],
        [x + 5, y + 43],
        [x - 1, y + 43],
      ],
      W[4],
      K,
    )
    p.line(x - 3, y + 31, x - 1, y + 42, J[3])
    p.rect(x - 1, y + 33, 2, 1, J[1])
    p.line(x + 6, y + 34, x + 6, y + 42, J[3])
    p.rect(x - 5, y + 41, 4, 1, J[0])
    p.point(x - 2, y + 39, W[4])
    p.line(x + 1, y + 42, x + 4, y + 42, W[2])
    p.line(x, y + 33, x + 3, y + 33, W[2])
    p.line(x - 3, y + 37, x - 2, y + 38, J[0])
    p.point(x - 3, y + 36, W[5])
    p.line(x + 1, y + 41, x + 3, y + 40, W[3])
  } else {
    p.line(x - 5, y + 34, x + 4, y + 34, J[1])
    p.rect(x - 5, y + 35, 7, 1, J[3])
    p.line(x - 3, y + 42, x + 2, y + 41, J[0])
    p.line(x - 4, y + 30, x + 3, y + 31, J[3])
    p.line(x - 5, y + 31, x + 3, y + 32, J[0])
  }
  if (acc === 2) {
    p.box(x - 4, y + 30, 11, 5, K)
    p.rect(x - 2, y + 31, 6, 2, '62446c')
    for (const i of [-4, 5]) {
      p.oval(x + i, y + 33, 3, 4, K)
      p.oval(x + i, y + 33, 2, 3, '523156')
      p.rect(x + i - 1, y + 31, 1, 3, '9d6183')
    }
  }
  arm(true)
  // Hair is built in a back mass and a fringe, so the ear can sit between them.
  if (hair === 0 && !rear) {
    curl(x - 9, y + 15, 6)
    curl(x - 7, y + 12, 5)
    curl(x - 13, y + 17, 4)
    p.rect(x - 13, y + 13, 2, 3, H[2])
    p.rect(x - 9, y + 12, 2, 1, H[3])
    p.point(x - 7, y + 10, H[4])
  }
  p.oval(x, y + 21, 11, 10, H[0])
  p.oval(x, y + 20, 10, 9, H[1])
  p.oval(x - 1, y + 18, 8, 6, H[2])
  if (hair === 2) {
    for (const [i, j] of [
      [-9, 20],
      [-6, 14],
      [0, 13],
      [6, 15],
      [9, 20],
      [-9, 25],
      [-7, 28],
    ])
      curl(x + i, y + j, 5)
  }
  if (!rear) {
    p.box(x - 6, y + 17, 17, 15, K, 4)
    p.box(x - 5, y + 18, 15, 13, S[2], 3)
    p.box(x - 3, y + 18, 13, 12, S[3], 3)
    p.rect(x + 1, y + 30, 6, 1, S[2])
    p.point(x + 9, y + 27, S[2])
    p.point(x + 8, y + 21, S[4])
    p.oval(x - 6, y + 25, 3, 3, K)
    p.oval(x - 6, y + 25, 2, 2, S[2])
    p.rect(x - 7, y + 24, 2, 1, S[3])
    p.point(x - 6, y + 25, S[1])
    // Brows and two large reading pixels per eye.
    for (const i of [0, 7]) {
      p.rect(x + i - 1, y + 21, 3, 1, H[0])
      p.point(x + i - 2, y + 22, H[0])
      if (f === 3 || cheer) {
        p.line(x + i - 1, y + 24, x + i + 1, y + 24, K)
        p.point(x + i, y + 23, K)
      } else {
        p.rect(x + i, y + 23, 2, 3, K)
        p.point(x + i - 1, y + 23, H[0])
      }
    }
    p.rect(x - 2, y + 26, 3, 1, S[2])
    p.point(x - 1, y + 26, S[1])
    p.point(x + 5, y + 26, S[1])
    p.point(x + 4, y + 26, S[4])
    p.point(x + 2, y + 23, S[4])
    p.path(
      [
        [x + 2, y + 27],
        [x + 3, y + 28],
        [x + 5, y + 28],
        [x + 6, y + 27],
      ],
      S[0],
    )
    if (cheer) p.rect(x + 3, y + 27, 3, 1, W[5])
    if (hair === 0) {
      curl(x - 6, y + 18, 5)
      curl(x - 2, y + 15, 4)
      curl(x + 3, y + 15, 4)
      curl(x + 7, y + 16, 3)
      p.path(
        [
          [x - 3, y + 17],
          [x - 5, y + 21],
          [x - 4, y + 24],
          [x - 5, y + 26],
        ],
        H[0],
      )
      p.path(
        [
          [x + 8, y + 17],
          [x + 11, y + 20],
          [x + 10, y + 24],
          [x + 12, y + 26],
          [x + 11, y + 28],
        ],
        H[0],
      )
      p.rect(x - 7, y + 20, 3, 2, H[1])
      p.rect(x - 4, y + 14, 2, 1, H[3])
      p.point(x - 5, y + 15, H[3])
      p.point(x - 5, y + 20, H[2])
    }
    if (hair === 1) {
      p.box(x - 10, y + 14, 21, 6, H[0], 2)
      p.box(x - 9, y + 13, 19, 6, H[2], 2)
      for (const i of [-7, -3, 1, 5, 8]) curl(x + i, y + 15 + (i % 3 === 1 ? 1 : 0), 3)
      p.rect(x - 6, y + 18, 2, 5, H[0])
      p.rect(x - 7, y + 19, 2, 3, H[2])
      shine(x - 5, y + 12)
    }
    if (hair === 2) {
      curl(x - 5, y + 18, 5)
      curl(x, y + 16, 4)
      curl(x + 5, y + 16, 4)
      curl(x + 9, y + 18, 3)
      p.rect(x - 6, y + 20, 2, 4, H[0])
    }
    if (hair === 3) {
      p.poly(
        [
          [x - 9, y + 17],
          [x - 5, y + 13],
          [x + 4, y + 13],
          [x + 9, y + 17],
          [x + 3, y + 17],
          [x - 5, y + 22],
          [x - 6, y + 29],
          [x - 9, y + 28],
        ],
        H[1],
        H[0],
      )
      p.path(
        [
          [x - 8, y + 20],
          [x - 5, y + 17],
          [x + 1, y + 15],
        ],
        H[3],
      )
      p.path(
        [
          [x - 8, y + 23],
          [x - 3, y + 18],
          [x + 1, y + 17],
        ],
        H[2],
      )
      p.line(x - 9, y + 26, x - 10, y + 32, H[2])
    }
    if (acc === 1) {
      for (const i of [-3, 5]) {
        p.path(
          [
            [x + i, y + 22],
            [x + i + 5, y + 22],
            [x + i + 5, y + 25],
            [x + i + 4, y + 26],
            [x + i + 1, y + 26],
            [x + i, y + 25],
            [x + i, y + 22],
          ],
          K,
        )
        p.point(x + i + 1, y + 23, W[5])
      }
      p.line(x - 6, y + 22, x - 3, y + 23, K)
      p.rect(x + 3, y + 23, 2, 1, K)
    }
  } else {
    p.rect(x + 4, y + 24, 5, 6, S[1])
    p.oval(x + 8, y + 25, 3, 3, K)
    p.oval(x + 8, y + 25, 2, 2, S[2])
    p.rect(x + 8, y + 24, 2, 2, S[3])
    if (hair === 0) {
      curl(x - 6, y + 15, 6)
      curl(x - 3, y + 13, 5)
      curl(x - 9, y + 18, 5)
      p.path(
        [
          [x + 7, y + 19],
          [x + 6, y + 24],
          [x + 7, y + 25],
          [x + 6, y + 27],
        ],
        H[0],
      )
      curl(x - 4, y + 22, 5)
      curl(x + 2, y + 20, 4)
    } else if (hair === 1) {
      p.box(x - 8, y + 15, 16, 13, H[2], 3)
      for (let i = -7; i <= 5; i += 4) curl(x + i, y + 15, 4)
      p.rect(x - 6, y + 26, 12, 2, H[1])
      p.rect(x - 5, y + 28, 10, 2, H[0])
    } else if (hair === 2) {
      curl(x - 3, y + 22, 6)
      curl(x + 3, y + 19, 5)
      curl(x + 2, y + 26, 5)
    } else {
      p.box(x - 10, y + 18, 17, 22, H[0], 3)
      p.box(x - 9, y + 16, 15, 23, H[1], 3)
      for (const i of [-8, -4, 1, 4])
        p.path(
          [
            [x + i, y + 18],
            [x + i - 1, y + 25],
            [x + i + 1, y + 34],
          ],
          H[2],
        )
      shine(x - 4, y + 15)
      shine(x, y + 16)
    }
    if (acc === 1) p.rect(x + 8, y + 22, 4, 1, K)
  }
  if (acc === 0) {
    const ex = x + (rear ? 8 : -6)
    p.oval(ex, y + 28, 2, 3, K)
    p.oval(ex, y + 28, 1, 2, G[2])
    p.point(ex, y + 28, G[0])
    p.point(ex - 1, y + 27, G[4])
  }
  return p.outline()
}
export function spriteSheet(l: Look) {
  const sheet = new Pixels(48 * 24, 80 * 4)
  const cell = new Pixels(48, 80)
  for (let i = 0; i < 2; i++)
    for (let f = 0; f < 24; f++) {
      cell.clear()
      pose(cell, l, f, i === 1)
      sheet.copy(cell, 48 * f, i === 0 ? 0 : 240, false, true)
      sheet.copy(cell, 48 * f, i === 0 ? 80 : 160, true, true)
    }
  return sheet
}
export function avatar(l: Look): HTMLCanvasElement {
  return spriteSheet(l).canvas()
}
export function portrait(l: Look): HTMLCanvasElement {
  const p = new Pixels(32, 32)
  p.copy(pose(new Pixels(48, 80), l, 0, false), -7, -6)
  return p.canvas()
}
