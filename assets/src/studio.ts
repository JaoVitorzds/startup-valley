import { type Pixels, ink as K, gold as G, sea as V, coral as C, cream as W, oak as M } from './pixels.ts'
import { Iso } from './iso.ts'
import { drawStar } from './icons.ts'
import { tinyPlant } from './foliage.ts'
import { mug } from './tabletop.ts'

const steel = ['221d32', '39304a', '57405c', '896479', 'cd9986']
const paper = ['8f4646', 'b36a57', 'e7ac7d', 'ffe1aa', 'ffefc4']
const blanket = ['692034', 'a13536', 'd44636', 'ef5a3d', 'ff9664']
function chair(p: Iso, back: boolean) {
  const x = -4,
    y = 18
  if (!back) {
    for (const [a, b] of [
      [8, 4],
      [-8, -4],
      [5, -9],
      [-5, 9],
    ]) {
      p.column(x + a, y + b, 0, 2, 2, steel)
      p.wire(
        [
          [x + a, y + b, 3],
          [x, y, 5],
        ],
        K,
      )
      p.wire(
        [
          [x + a, y + b, 4],
          [x, y, 6],
        ],
        steel[2],
      )
      p.wire(
        [
          [x + a, y + b, 5],
          [x, y, 7],
        ],
        K,
      )
    }
    p.column(x, y, 5, 3, 10, steel)
    p.brick(x - 8, y - 7, 13, 16, 15, 4, C)
    p.wire(
      [
        [x - 6, y - 4, 17],
        [x + 4, y - 4, 17],
      ],
      C[4],
    )
  } else {
    p.brick(x - 5, y + 7, 12, 10, 2, 14, steel)
    p.brick(x - 9, y + 6, 18, 18, 4, 15, C)
    p.brick(x - 8, y + 6, 31, 16, 4, 3, C, C[0])
    if (!p.back) {
      p.wire(
        [
          [x - 8, y + 10, 19],
          [x + 8, y + 10, 19],
        ],
        C[1],
      )
      p.wire(
        [
          [x - 7, y + 10, 31],
          [x + 7, y + 10, 31],
        ],
        C[3],
      )
      p.wire(
        [
          [x - 9, y + 10, 19],
          [x - 9, y + 10, 30],
        ],
        C[0],
      )
    }
  }
}
function screen(p: Iso, x: number, y: number, z: number) {
  p.brick(x - 7, y - 5, z, 14, 10, 3, steel)
  p.brick(x - 9, y - 7, z + 3, 18, 13, 16, V)
  p.brick(x - 11, y + 3, z + 2, 22, 5, 18, V)
  if (!p.back) {
    p.brick(x - 9, y + 8, z + 5, 18, 1, 13, V, V[0])
    p.on(
      [
        [x - 8, y + 9, z + 6],
        [x + 8, y + 9, z + 6],
        [x + 8, y + 9, z + 17],
        [x - 8, y + 9, z + 17],
      ],
      K,
    )
    for (const [a, b, c] of [
      [-6, 5, 15],
      [-6, -1, 13],
      [-4, 6, 11],
      [-4, 2, 9],
      [-6, -3, 7],
    ])
      p.wire(
        [
          [x + a, y + 9, z + c],
          [x + b, y + 9, z + c],
        ],
        c > 11 ? V[5] : V[4],
      )
    p.wire(
      [
        [x + 6, y + 8, z + 3],
        [x + 8, y + 8, z + 3],
      ],
      G[3],
    )
  } else {
    p.wire(
      [
        [x - 7, y - 7, z + 6],
        [x + 6, y - 7, z + 6],
      ],
      V[1],
    )
    const [sx, sy] = p.at(x, y - 7, z + 12)
    drawStar(p, sx, sy, 5, G[4], G[2])
  }
  const a = p.rot === 0 || p.rot === 1 ? 9 : -9
  for (let i = -5; i <= 1; i += 2)
    p.wire(
      [
        [x + a, y + i, z + 11],
        [x + a, y + i, z + 16],
      ],
      V[0],
    )
  p.wire(
    [
      [x - 8, y - 4, z + 19],
      [x + 8, y - 4, z + 19],
    ],
    V[2],
  )
}
function keyboard(p: Iso) {
  p.brick(-10, -5, 27, 19, 7, 2, W)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 8; i++)
      p.wire(
        [
          [-9 + 2 * i, -4 + j * 2, 29],
          [-8 + 2 * i, -4 + j * 2, 29],
        ],
        j === 2 && i > 1 && i < 6 ? W[4] : W[1],
      )
  p.brick(12, -5, 27, 3, 5, 2, W)
}
function taskLamp(p: Iso) {
  const [x, y] = p.at(-22, -14, 27)
  p.column(-22, -14, 27, 4, 2, steel)
  const a = p.rot === 0 || p.rot === 1 ? 1 : -1
  for (const d of [-1, 1, 0]) {
    p.path(
      [
        [x + d, y - 1],
        [x - 6 * a + d, y - 12],
        [x + 3 * a + d, y - 22],
      ],
      d === 0 ? steel[3] : K,
    )
  }
  p.oval(x - 6 * a, y - 12, 2, 2, K)
  p.point(x - 6 * a, y - 12, steel[4])
  p.poly(
    [
      [x + 1 * a, y - 22],
      [x + 4 * a, y - 25],
      [x + 11 * a, y - 21],
      [x + 4 * a, y - 14],
    ],
    steel[1],
    K,
  )
  p.line(x + 4 * a, y - 15, x + 10 * a, y - 21, G[4])
  p.line(x + 5 * a, y - 15, x + 10 * a, y - 20, W[5])
}
function desk(p: Iso) {
  p.legs(-27, -24, 54, 26, 0, 24, 4, M)
  p.brick(-27, -24, 11, 54, 3, 14, M)
  p.brick(13, -22, 2, 14, 23, 22, M)
  if (!p.back)
    for (let j = 0; j < 2; j++) {
      p.brick(14, 1, 4 + 10 * j, 12, 2, 9, M, M[0])
      p.wire(
        [
          [18, 3, 10 + 10 * j],
          [22, 3, 10 + 10 * j],
        ],
        K,
      )
      p.wire(
        [
          [18, 3, 9 + 10 * j],
          [22, 3, 9 + 10 * j],
        ],
        G[3],
      )
    }
  p.brick(-29, -25, 23, 58, 30, 4, M)
  p.wire(
    [
      [-27, 4, 27],
      [27, 4, 27],
    ],
    M[5],
  )
  p.wire(
    [
      [-27, -22, 27],
      [25, -22, 27],
    ],
    M[4],
  )
  p.wire(
    [
      [-20, -4, 27],
      [-16, -4, 27],
    ],
    M[4],
  )
  const plant = () => tinyPlant(p, ...p.at(20, -16, 27))
  if (p.rot === 3 || p.rot === 2) plant()
  else taskLamp(p)
  if (p.back) {
    keyboard(p)
    mug(p, 21, -2, 27)
  }
  screen(p, 0, -15, 27)
  if (!p.back) keyboard(p)
  if (p.rot === 3 || p.rot === 2) taskLamp(p)
  else plant()
  if (!p.back) mug(p, 21, -2, 27)
}
export function workStation(p: Iso, layer: 'all' | 'frente' | 'fundo' = 'all') {
  if (layer !== 'frente') {
    if (p.back) chair(p, true)
    else desk(p)
    chair(p, false)
  }
  if (layer !== 'fundo') {
    if (p.back) desk(p)
    else chair(p, true)
  }
}
export function stationLayers() {
  const layers: Record<string, Pixels> = {}
  for (let rot = 0; rot < 4; rot++)
    for (const which of ['frente', 'fundo'] as const) {
      const p = new Iso(2, 2, rot, 128)
      workStation(p, which)
      layers[`posto-${rot}-${which}`] = p
    }
  return layers
}

export function bed(p: Iso) {
  p.legs(-21, -28, 42, 56, 0, 9, 4, M)
  p.brick(-22, -28, 5, 44, 56, 7, M)
  const head = () => {
    p.brick(-23, -30, 4, 46, 4, 27, M)
    p.brick(-24, -31, 29, 48, 6, 4, M)
    if (!p.back)
      p.wire(
        [
          [-21, -26, 26],
          [21, -26, 26],
        ],
        M[4],
      )
    else
      for (let u = -20; u <= 20; u += 8)
        p.wire(
          [
            [u, -30, 6],
            [u, -30, 29],
          ],
          M[1],
        )
  }
  if (!p.back) head()
  p.brick(-21, -25, 11, 42, 52, 6, paper)
  p.brick(-22, -7, 10, 44, 35, 10, blanket)
  p.brick(-22, -8, 16, 44, 5, 5, W, W[1])
  p.wire(
    [
      [-22, -4, 21],
      [21, -4, 21],
    ],
    W[5],
  )
  p.wire(
    [
      [-21, 26, 20],
      [21, 26, 20],
    ],
    C[4],
  )
  p.wire(
    [
      [-20, 24, 20],
      [20, 24, 20],
    ],
    C[2],
  )
  p.wire(
    [
      [-20, 20, 20],
      [20, 20, 20],
    ],
    C[3],
  )
  p.wire(
    [
      [-15, 0, 20],
      [-9, 0, 20],
    ],
    C[3],
  )
  for (const i of [-19, -16, 14, 19]) {
    p.wire(
      [
        [i, 28, 12],
        [i, 28, 18],
        [i, 25, 20],
      ],
      C[1],
    )
    p.wire(
      [
        [i + 1, 28, 12],
        [i + 1, 28, 18],
        [i + 1, 25, 20],
      ],
      C[3],
    )
  }
  for (const t of p.rot < 2 ? [-19, 1] : [1, -19]) {
    p.brick(t, -23, 17, 18, 12, 5, W, W[0])
    p.wire(
      [
        [t + 2, -21, 22],
        [t + 15, -21, 22],
      ],
      W[4],
    )
    p.wire(
      [
        [t + 1, -12, 22],
        [t + 15, -12, 22],
      ],
      W[4],
    )
  }
  p.brick(-7, -19, 22, 13, 8, 3, C, C[0])
  if (p.back) head()
}
export function lamp(p: Iso) {
  p.column(0, 0, 0, 11, 3, M)
  p.column(0, 0, 3, 8, 2, G)
  p.column(0, 0, 5, 2, 38, G)
  const { cx: x, cy: y } = p
  p.oval(x, y - 43, 14, 6, K)
  p.oval(x, y - 43, 13, 5, G[2])
  p.oval(x, y - 43, 11, 4, W[5])
  p.poly(
    [
      [x - 15, y - 44],
      [x - 9, y - 61],
      [x + 9, y - 61],
      [x + 15, y - 44],
      [x + 8, y - 42],
      [x - 8, y - 42],
    ],
    G[1],
    K,
  )
  p.poly(
    [
      [x - 11, y - 44],
      [x - 6, y - 61],
      [x + 3, y - 61],
      [x + 6, y - 43],
      [x - 7, y - 43],
    ],
    G[3],
  )
  p.poly(
    [
      [x - 7, y - 44],
      [x - 4, y - 61],
      [x, y - 61],
      [x, y - 44],
    ],
    G[4],
  )
  p.line(x + 6, y - 60, x + 10, y - 45, G[0])
  p.oval(x, y - 61, 9, 4, K)
  p.oval(x, y - 61, 8, 3, G[2])
  p.oval(x, y - 61, 6, 2, W[5])
  const [a] = p.at(5, 6, 43),
    b = y - 41
  p.line(a, b, a, b + 12, M[0])
  p.oval(a, b + 12, 1, 2, M[1])
  p.point(a, b + 11, G[3])
}
export function rug(p: Iso) {
  const border = (n: number, c: string) =>
    p.on(
      [
        [-n, -n, 0],
        [n, -n, 0],
        [n, n, 0],
        [-n, n, 0],
      ],
      c,
    )
  border(30, M[0])
  border(29, W[2])
  border(27, C[1])
  border(25, W[3])
  border(23, C[1])
  for (const i of [-1, 1]) {
    for (let v = -27; v <= 27; v += 3)
      p.wire(
        [
          [30 * i, v, 0],
          [32 * i, v, 0],
        ],
        v % 2 === 0 ? M[1] : W[3],
      )
    for (let v = -20; v <= 20; v += 8)
      p.on(
        [
          [i * 20, v, 0],
          [i * 17, v + 3, 0],
          [i * 14, v, 0],
          [i * 17, v - 3, 0],
        ],
        W[3],
      )
  }
  for (let j = -1; j < 2; j++)
    for (let i = -1; i < 2; i++) {
      const x = i * 8,
        y = j * 12
      p.on(
        [
          [x - 4, y, 0],
          [x, y - 4, 0],
          [x + 4, y, 0],
          [x, y + 4, 0],
        ],
        i === 0 ? C[2] : W[2],
      )
    }
  const [a, b] = p.at(0, -6, 0)
  drawStar(p, a, b, 7, W[5], G[3])
}
