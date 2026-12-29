import { Pixels, ink as K, gold as G, sea as V, coral as C, cream as W, oak as M } from './pixels.ts'
import { Iso } from './iso.ts'
import { drawStar } from './icons.ts'
import { tinyPlant } from './foliage.ts'
import { hangingFern } from './accents.ts'
function lean(p: Pixels, source: Pixels, x: number, y: number, slope: number) {
  for (let i = 0; i < source.w; i++) {
    const origin = y + Math.round(i * slope)
    for (let j = 0; j < source.h; j++) {
      const c = source.data[j * source.w + i]
      if (c && x + i >= 0 && x + i < p.w && origin + j >= 0 && origin + j < p.h)
        p.data[(origin + j) * p.w + x + i] = c
    }
  }
}
function servers() {
  const p = new Iso(1, 1, 3, 104)
  p.cy = 87
  p.brick(-14, -13, 0, 28, 26, 50, V)
  p.brick(-14, -13, 51, 28, 26, 22, V)
  p.brick(-12, -11, 73, 24, 22, 1, V, V[1])
  for (let u = -10; u < 0; u += 2)
    p.wire(
      [
        [u, -7, 74],
        [u, 4, 74],
      ],
      V[2],
    )
  p.brick(-12, 13, 54, 24, 1, 16, V)
  p.on(
    [
      [-11, 14, 55],
      [11, 14, 55],
      [11, 14, 69],
      [-11, 14, 69],
    ],
    V[1],
  )
  drawStar(p, ...p.at(0, 14, 62), 6, G[4], G[2])
  for (const x of [-12, 1]) {
    p.brick(x, 13, 3, 11, 1, 44, V, V[1])
    p.on(
      [
        [x + 1, 14, 5],
        [x + 10, 14, 5],
        [x + 10, 14, 46],
        [x + 1, 14, 46],
      ],
      V[1],
      V[0],
    )
    for (let z = 7; z <= 19; z += 2)
      p.wire(
        [
          [x + 2, 14, z],
          [x + 8, 14, z],
        ],
        V[0],
      )
    for (let z = 24; z <= 42; z += 6) {
      p.wire(
        [
          [x + 1, 14, z - 1],
          [x + 9, 14, z - 1],
        ],
        K,
      )
      for (let i = 0; i < 3; i++) {
        const [a, b] = p.at(x + 2 + i * 3, 14, z + 2)
        p.rect(a, b, 2, 2, (z + i + x) % 4 === 0 ? V[4] : G[3])
      }
    }
  }
  for (let z = 7; z < 46; z += 11) {
    p.on(
      [
        [-14, -9, z],
        [-14, 3, z],
        [-14, 3, z + 7],
        [-14, -9, z + 7],
      ],
      V[1],
      V[0],
    )
    for (let i = -7; i <= 1; i += 2)
      p.wire(
        [
          [-14, i, z + 1],
          [-14, i, z + 5],
        ],
        V[0],
      )
  }
  for (let i = -10; i < 5; i += 3)
    p.wire(
      [
        [-14, i, 55],
        [-14, i, 66],
      ],
      V[0],
    )
  return p
}
export function corkboard(w: number, h: number) {
  const f = new Pixels(w, h)
  f.box(0, 0, w, h, K, 2)
  f.box(1, 1, w - 2, h - 2, M[2], 2)
  f.box(2, 2, w - 4, h - 4, M[4], 2)
  f.rect(3, 3, w - 6, h - 6, M[0])
  f.rect(5, 5, w - 10, h - 10, M[1])
  f.rect(6, 6, w - 11, h - 11, M[2])
  f.rect(3, 1, w - 6, 1, M[5])
  f.rect(1, 3, 1, h - 6, M[3])
  for (let i = 0; i < Math.floor((w * h) / 24); i++) {
    const a = 6 + ((i * 3919) % (w - 12)),
      b = 6 + ((i * 6203) % (h - 12))
    f.point(a, b, i % 3 ? M[3] : M[1])
  }
  const note = (x: number, y: number, a: number, b: number, paper: string, tag: string) => {
    f.rect(x + 1, y + 1, a, b, M[0])
    f.rect(x, y, a, b, paper)
    f.rect(x, y, a, 1, W[5])
    f.rect(x + Math.floor(a / 2) - 1, y - 1, 3, 3, M[0])
    f.rect(x + Math.floor(a / 2) - 1, y - 1, 2, 2, tag)
  }
  if (w >= 70) {
    note(10, 12, 23, 27, W[4], V[3])
    note(37, 9, 29, 22, W[3], C[3])
    note(10, 43, 15, 10, G[3], C[3])
    note(30, 37, 27, 18, W[4], V[3])
    note(70, 12, 11, 10, C[4], V[3])
    note(85, 10, 11, 11, G[3], C[2])
    note(73, 27, 15, 8, W[4], C[3])
    note(61, 39, 32, 15, W[3], C[3])
    f.box(12, 21, 18, 10, V[1])
    f.rect(13, 22, 16, 8, V[4])
    f.line(14, 29, 17, 26, V[1])
    f.line(18, 26, 20, 29, V[1])
    f.oval(25, 25, 1, 1, W[5])
    f.rect(19, 31, 4, 2, V[0])
    f.rect(17, 33, 8, 1, V[0])
    f.oval(52, 15, 3, 3, M[0])
    f.box(49, 17, 6, 6, V[1])
    f.rect(50, 15, 4, 3, W[2])
    f.path(
      [
        [44, 19],
        [48, 21],
        [54, 19],
        [58, 16],
      ],
      M[0],
    )
    f.path(
      [
        [45, 26],
        [51, 22],
        [57, 26],
      ],
      M[0],
    )
    f.rect(41, 40, 6, 4, M[1])
    f.rect(42, 41, 4, 2, W[5])
    f.path(
      [
        [44, 44],
        [44, 46],
        [38, 46],
        [38, 49],
      ],
      M[1],
    )
    f.path(
      [
        [44, 46],
        [50, 46],
        [50, 49],
      ],
      M[1],
    )
    f.rect(35, 48, 6, 4, C[3])
    f.rect(47, 48, 6, 4, V[3])
    for (let i = 0; i < 5; i++) f.rect(64 + i * 5, 50 - i * 2, 4, i * 2 + 1, i % 2 === 0 ? C[2] : V[2])
    for (let i = 0; i < 3; i++) f.rect(12, 46 + i * 2, 9 - i, 1, M[3])
  } else {
    note(7, 8, 17, 15, W[4], C[3])
    note(28, 8, 8, 8, G[3], V[4])
    note(40, 9, 8, 6, C[4], C[3])
    note(8, 28, 10, 8, G[3], C[3])
    note(22, 26, 9, 9, C[4], V[4])
    note(35, 20, 13, 17, W[4], V[4])
    f.path(
      [
        [10, 18],
        [13, 14],
        [15, 19],
        [20, 13],
      ],
      V[2],
    )
    f.rect(10, 20, 10, 1, M[2])
    for (let i = 0; i < 3; i++) f.rect(37 + i * 3, 32 - i * 3, 2, i * 3 + 2, i % 2 === 0 ? V[2] : C[2])
  }
  return f
}
function panel() {
  const p = new Pixels(112, 124)
  lean(p, corkboard(104, 64), 4, 55, -0.5)
  return p
}
function poster() {
  const p = new Pixels(48, 84),
    a = new Pixels(42, 59)
  a.rect(0, 0, 42, 59, K)
  a.rect(1, 1, 40, 57, M[2])
  a.rect(2, 2, 38, 55, W[4])
  a.oval(21, 21, 14, 14, V[1])
  a.oval(21, 21, 13, 13, V[2])
  a.rect(7, 20, 29, 28, V[2])
  a.rect(7, 32, 29, 17, C[4])
  a.rect(7, 41, 29, 10, C[2])
  for (const [x, y, w] of [
    [7, 38, 5],
    [11, 32, 6],
    [17, 36, 6],
    [23, 30, 5],
    [28, 37, 4],
    [32, 35, 4],
  ]) {
    a.rect(x, y, w, 50 - y, M[1])
    a.line(x + 2, y - 3, x + 2, y, C[2])
    for (let j = y + 2; j < 49; j += 4) a.rect(x + 1, j, w - 2, 2, j % 3 ? G[3] : C[3])
  }
  drawStar(a, 21, 20, 9, G[4], G[2])
  lean(p, a, 3, 2, 0.5)
  return p
}
function bookcase() {
  const p = new Pixels(96, 112),
    a = new Pixels(74, 63)
  for (const y of [25, 52]) {
    a.rect(1, y, 72, 8, K)
    a.rect(2, y + 1, 70, 6, M[1])
    a.rect(2, y + 1, 70, 3, M[4])
    a.rect(3, y + 1, 68, 1, M[5])
    for (let i = 0; i < 12; i++) {
      const x = 3 + 5 * i,
        h = 11 + ((i * 7 + y) % 9)
      if ((y === 25 && i < 5) || (y === 52 && i > 8)) continue
      const tint = [W, V, C, G, M][(i + y) % 5]
      a.rect(x, y - h, 6, h + 1, K)
      a.rect(x + 1, y - h + 1, 4, h - 1, tint[2])
      a.rect(x + 1, y - h + 1, 1, h - 2, tint[3])
      a.rect(x + 1, y - h + 3, 4, 1, tint[4])
      a.rect(x + 1, y - 3, 4, 1, tint[1])
    }
  }
  lean(p, a, 13, 45, -0.5)
  tinyPlant(p, 72, 64)
  hangingFern(p, 23, 63)
  return p
}
export function wallProps() {
  return { rack: servers(), painel: panel(), prateleira: bookcase(), cartaz: poster() }
}
