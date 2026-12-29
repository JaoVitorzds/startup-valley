import {
  ink as K,
  gold as G,
  sea as T,
  coral as C,
  cream as W,
  oak as M,
  moss as L,
  type Pair,
} from './pixels.ts'
import type { Iso } from './iso.ts'
import { drawStar } from './icons.ts'
import { coffeeMaker } from './accents.ts'
import { corkboard } from './walls.ts'
import { mug } from './tabletop.ts'
import { tinyPlant } from './foliage.ts'

const dark = ['281a35', '3e2745', '5a3e61', '85576d', 'c6877c']
const fired = ['642238', '942c31', 'cc4d30', 'ed7842', 'fcab62', 'ffda93']

/** Draw a surface on the v face. All edges stay parallel to the floor axes. */
function facade(p: Iso, x: number, y: number, z: number, w: number, h: number, c: string, edge?: string) {
  p.on(
    [
      [x, y, z],
      [x + w, y, z],
      [x + w, y, z + h],
      [x, y, z + h],
    ],
    c,
    edge,
  )
}

export function casework(p: Iso) {
  p.legs(-28, -10, 56, 19, 0, 8, 4, M)
  p.brick(-29, -11, 5, 58, 21, 49, M)
  const side = p.rot <= 1 ? 29 : -29
  for (const v of [-8, 6]) {
    p.wire(
      [
        [side, v, 7],
        [side, v, 52],
      ],
      M[0],
    )
    p.wire(
      [
        [side, v + 1, 8],
        [side, v + 1, 52],
      ],
      M[3],
    )
  }
  for (const z of [9, 48])
    p.wire(
      [
        [side, -8, z],
        [side, 6, z],
      ],
      M[1],
    )
  if (!p.back) {
    facade(p, -27, 10, 7, 54, 45, M[0], K)
    for (const z of [7, 22, 37]) {
      facade(p, -26, 10, z, 52, 12, M[1])
      for (let k = 0; k < 3; k++) {
        const u = -25 + k * 17
        if (z === 7 && k !== 1) {
          facade(p, u, 10, z + 1, 14, 10, W[3], M[0])
          p.wire(
            [
              [u + 1, 10, z + 9],
              [u + 13, 10, z + 9],
            ],
            W[5],
          )
          p.wire(
            [
              [u + 5, 10, z + 6],
              [u + 9, 10, z + 6],
            ],
            M[0],
          )
        } else if (z === 22 && k === 0) {
          for (let m = 0; m < 3; m++) {
            const a = u + (m % 2)
            facade(p, a, 10, z + 1 + 3 * m, 13, 3, [T, W, C][m][2], K)
            p.wire(
              [
                [a + 1, 10, z + 2 + 3 * m],
                [a + 11, 10, z + 2 + 3 * m],
              ],
              W[4],
            )
          }
        } else if (z === 37 && k === 1) {
          for (let j = 0; j < 3; j++) {
            const x = u + 1 + 4 * j,
              h = [6, 11, 8][j]
            facade(p, x, 10, z + 1, 4, h, W[4], W[2])
            for (let b = 3; b < h; b += 3)
              p.wire(
                [
                  [x + 1, 10, z + b],
                  [x + 2, 10, z + b],
                ],
                T[1],
              )
          }
        } else {
          for (let j = 0; j < 4; j++) {
            const x = u + 3 * j,
              tint = [W, T, C, G, T][(k + j + z) % 5],
              h = 8 + ((j * 7 + k) % 5)
            facade(p, x, 10, z + 1, 3, h, tint[2], K)
            p.wire(
              [
                [x + 1, 10, z + 2],
                [x + 1, 10, z + h],
              ],
              tint[3],
            )
            p.wire(
              [
                [x + 1, 10, z + h - 2],
                [x + 2, 10, z + h - 2],
              ],
              tint[4],
            )
          }
        }
      }
      facade(p, -27, 11, z - 2, 54, 2, M[3], K)
      p.wire(
        [
          [-26, 11, z],
          [26, 11, z],
        ],
        M[4],
      )
    }
    for (const a of [-27, -10, 7, 25]) {
      facade(p, a, 11, 6, 2, 46, M[3], M[0])
      p.wire(
        [
          [a, 11, 8],
          [a, 11, 51],
        ],
        M[4],
      )
    }
  } else {
    for (let x = -24; x < 25; x += 8) {
      p.wire(
        [
          [x, -11, 7],
          [x, -11, 52],
        ],
        M[1],
      )
      p.wire(
        [
          [x + 1, -11, 7],
          [x + 1, -11, 52],
        ],
        M[3],
      )
      p.wire(
        [
          [x + 3, -11, 16 + (x % 4)],
          [x + 3, -11, 23 + (x % 5)],
        ],
        M[1],
      )
    }
    for (const z of [8, 49])
      p.wire(
        [
          [-27, -11, z],
          [27, -11, z],
        ],
        M[0],
      )
  }
  p.brick(-30, -12, 52, 60, 24, 3, M)
  // Curved crown with inset brass-edged half moon.
  const far = p.back ? -4 : 3
  for (let i = -15; i <= 15; i++) {
    const h = Math.round(Math.sqrt(225 - i * i) * 0.92)
    const [x, y] = p.at(i, far, 55)
    p.rect(x, y - h - 3, 1, h + 4, K)
    p.rect(x, y - h - 2, 1, h + 2, M[3])
    p.rect(x, y - h - 1, 1, h + 1, G[3])
    if (Math.abs(i) < 14) p.rect(x, y - h + 1, 1, h - 1, T[1])
  }
  drawStar(p, ...p.at(0, far, 61), 5, W[4], G[3])
  const [x, y] = p.at(21, 1, 55)
  tinyPlant(p, x, y)
  if (!p.back) {
    const [a, b] = p.at(21, 11, 54)
    p.line(a, b, a, b + 20, L[1])
    for (let i = 0; i < 6; i++) {
      const d = i % 2 ? -1 : 1,
        t = b + i * 3
      p.oval(a + d * 2, t, 3, 2, L[0])
      p.oval(a + d * 2, t, 2, 1, L[i % 2 ? 3 : 2])
      p.point(a + d * 3, t - 1, L[4])
    }
  }
}

export function trolley(p: Iso) {
  for (const u of [-23, 23])
    for (const v of [-9, 9]) {
      const [x, y] = p.at(u, v, 3)
      p.oval(x, y, 4, 4, K)
      p.oval(x, y, 3, 3, dark[2])
      p.oval(x, y, 1, 1, G[3])
    }
  p.brick(-26, -11, 5, 52, 22, 21, M)
  for (const v of p.back ? [-11] : [11]) {
    for (let i = -24; i < 24; i += 6) {
      p.wire(
        [
          [i, v, 7],
          [i, v, 24],
        ],
        M[1],
      )
      p.wire(
        [
          [i + 1, v, 7],
          [i + 1, v, 24],
        ],
        M[3],
      )
    }
    if (!p.back) {
      for (const x of [-24, -8, 8]) {
        facade(p, x, 12, 7, 15, 17, M[2], M[0])
        p.wire(
          [
            [x + 1, 12, 8],
            [x + 1, 12, 23],
            [x + 14, 12, 23],
          ],
          M[3],
        )
        p.wire(
          [
            [x + 5, 12, 19],
            [x + 10, 12, 19],
          ],
          K,
        )
        p.wire(
          [
            [x + 5, 12, 20],
            [x + 10, 12, 20],
          ],
          G[3],
        )
      }
    } else {
      for (let z = 10; z <= 16; z += 3)
        p.wire(
          [
            [-20, v, z],
            [-8, v, z],
          ],
          M[0],
        )
      facade(p, 7, v, 10, 12, 10, T[1], K)
      drawStar(p, ...p.at(13, v, 15), 4, G[4], G[2])
    }
  }
  p.brick(-28, -12, 25, 56, 24, 4, W)
  p.wire(
    [
      [-26, 11, 29],
      [26, 11, 29],
    ],
    W[5],
  )
  const grinder = () => {
    p.brick(-23, -6, 29, 10, 11, 3, dark)
    p.brick(-22, -5, 32, 8, 7, 11, dark)
    p.column(-18, -2, 43, 3, 4, M)
    p.column(-18, -2, 47, 7, 7, M)
    p.column(-18, -2, 54, 7, 2, dark)
    const [a, b] = p.at(-18, -2, 49)
    for (let i = -4; i < 5; i += 2) p.rect(a + i, b - 1 + (i % 3), 2, 1, M[4])
  }
  if (p.rot < 2) grinder()
  coffeeMaker(p, -8, -9, 29)
  if (p.rot >= 2) grinder()
  if (p.rot === 0 || p.rot === 1) {
    mug(p, 21, 5, 29)
    mug(p, 21, -4, 29)
  }
  if (!p.back) mug(p, -14, 6, 29)
}

export function urn(p: Iso) {
  const { cx: x, cy: y } = p
  const profile = [
    8, 9, 9, 8, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 17, 17, 17, 16, 15, 14, 13, 11, 9, 8, 7, 7, 7, 7, 8, 9,
    10, 10, 9,
  ]
  p.oval(x, y, 8, 4, K)
  for (let i = 0; i < profile.length; i++) p.rect(x - profile[i], y - i - 1, profile[i] * 2 + 1, 3, fired[1])
  for (let i = 1; i < profile.length; i++) {
    const r = profile[i]
    for (let j = -r; j <= r; j++) {
      const u = j / r,
        curv = Math.round(r * 0.46 * Math.sqrt(1 - u * u))
      let c = fired[u < -0.77 ? 2 : u < -0.54 ? 4 : u < 0.05 ? 3 : u < 0.72 ? 2 : 1]
      if (i === 1 || i === 2 || i === 29 || i === 24) c = fired[1]
      if (i === 4 || i === 8 || i === 18 || i === 22 || i === 30) c = W[u < 0.25 ? 4 : 2]
      if (i >= 10 && i <= 16) {
        c = T[u < 0.3 ? 2 : 1]
        const t = (j + 30 + p.rot * 3) % 10
        if (Math.abs(t - 5) + Math.abs(i - 13) <= 3) c = W[u < 0.3 ? 4 : 2]
        if (Math.abs(t - 5) + Math.abs(i - 13) <= 1) c = G[2]
      }
      p.rect(x + j, y - i + curv - 2, 1, 3, Math.abs(j) === r ? K : c)
    }
  }
  p.oval(x, y - 32, 10, 5, K)
  p.oval(x, y - 32, 9, 4, fired[3])
  p.oval(x, y - 32, 7, 3, fired[0])
  p.oval(x, y - 31, 6, 2, K)
  p.line(x - 8, y - 34, x - 3, y - 35, W[3])
  p.outline(K)
}

export function arcade(p: Iso) {
  p.brick(-12, -11, 0, 24, 22, 5, dark)
  p.brick(-12, -11, 4, 24, 19, 24, T)
  p.brick(-13, -12, 28, 26, 26, 4, C)
  p.brick(-12, -12, 32, 24, 15, 27, T)
  p.brick(-13, -13, 58, 26, 21, 10, C)
  if (!p.back) {
    facade(p, -10, 8, 6, 20, 20, T[1], K)
    facade(p, -4, 8, 14, 8, 10, dark[1], K)
    p.wire(
      [
        [-2, 8, 21],
        [1, 8, 21],
      ],
      G[3],
    )
    p.wire(
      [
        [-1, 8, 16],
        [2, 8, 16],
      ],
      C[3],
    )
    facade(p, -11, 3, 34, 22, 23, dark[2], K)
    facade(p, -9, 3, 36, 18, 19, '261939', T[3])
    for (const [u, h] of [
      [-8, 48],
      [6, 50],
      [-3, 53],
      [3, 46],
      [5, 39],
    ])
      p.point(...p.at(u, 3, h), W[4])
    drawStar(p, ...p.at(-4, 3, 49), 3, G[4], G[2])
    p.on(
      [
        [-3, 3, 38],
        [1, 3, 45],
        [5, 3, 38],
        [1, 3, 40],
      ],
      T[4],
    )
    p.wire(
      [
        [0, 3, 38],
        [2, 3, 38],
      ],
      C[4],
    )
    p.column(-7, 8, 32, 3, 1, dark)
    p.column(-7, 8, 33, 1, 4, W)
    const [a, b] = p.at(-7, 8, 38)
    p.oval(a, b, 3, 3, K)
    p.oval(a, b, 2, 2, C[2])
    p.point(a - 1, b - 1, C[5])
    p.column(3, 10, 32, 2, 1, G)
    p.column(8, 8, 32, 2, 1, C)
    facade(p, -11, 8, 60, 22, 6, T[1], K)
    for (const u of [-7, 0, 7]) drawStar(p, ...p.at(u, 8, 63), 2, G[4], G[2])
  } else {
    for (const z of [9, 11, 13, 49, 51, 53])
      p.wire(
        [
          [-7, -12, z],
          [7, -12, z],
        ],
        T[0],
      )
    facade(p, -8, -12, 35, 16, 11, dark[2], K)
    for (const u of [-6, 6]) p.point(...p.at(u, -12, 44), G[3])
    p.wire(
      [
        [-5, -12, 41],
        [5, -12, 41],
      ],
      W[3],
    )
    p.wire(
      [
        [-5, -12, 39],
        [0, -12, 39],
      ],
      W[2],
    )
  }
  const s = p.rot === 0 || p.rot === 1 ? 12 : -12
  for (const z of [6, 19, 35, 47]) {
    const c = z % 2 ? C[3] : G[3]
    p.on(
      [
        [s, -9, z],
        [s, -2, z + 6],
        [s, 2, z + 6],
        [s, -6, z],
      ],
      c,
    )
  }
  drawStar(p, ...p.at(s, -4, 45), 4, W[4], G[2])
}

export function pillow(p: Iso) {
  const { cx: x, cy: y, rot } = p
  p.oval(x, y, 22, 10, K)
  p.oval(x, y - 1, 21, 10, C[0])
  p.oval(x, y - 3, 22, 10, C[1])
  p.oval(x, y - 5, 22, 10, K)
  p.oval(x, y - 5, 21, 9, C[3])
  p.oval(x, y - 5, 19, 8, W[4])
  p.oval(x, y - 5, 17, 7, C[2])
  for (const i of [-12, -6, 0, 6, 12]) p.rect(x + i, y + 5 - Math.round((i * i) / 48), 1, 3, C[0])
  const dir = rot === 0 || rot === 1 ? -1 : 1,
    dy = p.back ? -4 : 0
  const at = (u: number, v: number): Pair => [x + dir * u, y + v + dy]
  const body = () => {
    p.oval(...at(-3, -10), 13, 8, K)
    p.oval(...at(-3, -10), 12, 7, dark[1])
    p.oval(...at(-3, -13), 8, 3, dark[2])
    p.path([at(-12, -11), at(-10, -14), at(-7, -15)], dark[3])
    p.oval(...at(-3, -5), 11, 4, K)
    p.oval(...at(-3, -5), 10, 3, dark[1])
    p.path([at(-12, -4), at(-9, -3), at(-3, -3), at(2, -6)], dark[2])
    p.oval(...at(4, -6), 3, 2, W[4])
  }
  if (!p.back) body()
  for (const i of [3, 13]) {
    p.poly([at(i - 2, -13), at(i, -22), at(i + 5, -16)], K)
    p.poly([at(i, -14), at(i + 1, -20), at(i + 3, -16)], C[2])
  }
  p.oval(...at(9, -12), 8, 7, K)
  p.oval(...at(9, -12), 7, 6, dark[1])
  if (!p.back) {
    p.poly([at(8, -15), at(13, -8), at(11, -6), at(6, -6), at(4, -8)], W[4])
    for (const a of [5, 12]) p.path([at(a - 1, -12), at(a, -11), at(a + 2, -12)], G[4])
    p.rect(...at(9, -10), 2, 1, C[2])
    p.point(...at(9, -8), K)
    p.oval(...at(14, -5), 3, 2, W[4])
    p.oval(...at(9, -5), 2, 1, W[5])
  } else body()
}

export function board(p: Iso) {
  for (const a of [-23, 23]) {
    p.brick(a - 2, -10, 0, 4, 20, 4, M)
    p.brick(a - 1, -1, 4, 3, 3, 26, M)
  }
  p.brick(-29, -2, 15, 58, 4, 46, M)
  if (!p.back) {
    const page = corkboard(56, 44)
    for (let u = 0; u < page.w; u++)
      for (let v = 0; v < page.h; v++) {
        const [x, y] = p.at(u - 28, 2, 60 - v)
        p.data[y * p.w + x] = page.data[v * page.w + u]
      }
    p.brick(-27, 2, 15, 54, 5, 2, M)
    p.brick(6, 3, 17, 8, 2, 2, W)
    p.brick(15, 3, 17, 8, 2, 2, C)
  } else {
    for (const i of [-24, 24]) p.brick(i - 1, -3, 16, 3, 2, 43, M)
    p.wire(
      [
        [-21, -2, 18],
        [21, -2, 58],
      ],
      M[0],
    )
    p.wire(
      [
        [-21, -2, 19],
        [21, -2, 59],
      ],
      M[3],
    )
    for (const i of [-22, 22]) for (const z of [18, 58]) p.point(...p.at(i, -3, z), G[3])
  }
}
