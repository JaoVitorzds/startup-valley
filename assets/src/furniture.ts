import { casework, trolley, urn, arcade, pillow, board } from './collection.ts'
import { type Pixels, ink as K, coral as C, cream as W, oak as M, type Pair } from './pixels.ts'
import { Iso } from './iso.ts'
import { monstera, fanPalm, tinyPlant } from './foliage.ts'
import { workStation, bed, lamp, rug } from './studio.ts'
const steel = ['281e37', '4c3552', '79526b', 'a07272', 'dd9a87']
const wine = ['461833', '712039', 'a42d37', 'd54b3a', 'ff8352']
import { mug, books } from './tabletop.ts'
function cushion(p: Iso, mid: number, n: number, design: number) {
  const face = (x: number, y: number): Pair => p.at(mid + x, 2 - Math.round(y / 5), 17 + y)
  const c = (u: number, v: number, w: number, h: number, color: string, border?: string) =>
    p.poly([face(u, v), face(u + w, v), face(u + w, v + h), face(u, v + h)], color, border)
  c(-n, 0, n * 2, n * 2, W[1], K)
  c(-n + 1, 1, n * 2 - 2, n * 2 - 2, W[4], W[2])
  if (design === 0) {
    p.poly([face(-n + 1, 1), face(n - 1, 1), face(0, n)], C[1])
    p.poly([face(-n + 1, 2 * n - 1), face(n - 1, 2 * n - 1), face(0, n)], C[2])
    p.line(...face(-n + 2, n), ...face(n - 2, n), W[3])
  } else {
    for (let i = -n + 2; i <= n - 1; i += 5) {
      p.line(...face(i, 1), ...face(Math.min(i + n, n - 1), Math.min(2 * n - 1, 2 * (n - i))), C[2])
      p.line(...face(i - 1, 1), ...face(Math.min(i + n - 1, n - 1), Math.min(2 * n - 1, 2 * (n - i) + 1)), C[1])
    }
  }
}
function sofa(p: Iso, small = false) {
  const w = small ? 14 : 30,
    high = small ? 36 : 38
  p.legs(-w + 1, -11, 2 * w - 2, 23, 0, 9, 3, M)
  p.brick(-w, -13, 5, 2 * w, 27, 6, wine)
  const back = () => {
    p.brick(-w, -13, 9, w * 2, 7, high - 9, C)
    if (!p.back) {
      for (const i of small ? [-w + 2] : p.rot === 0 ? [-w + 2, 0] : [0, -w + 2]) {
        const width = small ? w * 2 - 4 : w - 2
        p.brick(i, -10, 14, width, 6, high - 13, C, C[0])
        p.wire(
          [
            [i + 2, -4, high - 1],
            [i + width - 2, -4, high - 1],
          ],
          C[4],
        )
        for (const j of [5, width - 6])
          p.wire(
            [
              [i + j, -4, high - 6],
              [i + j + 1, -4, high - 7],
            ],
            C[1],
          )
      }
    } else {
      p.wire(
        [
          [-w + 1, -13, high - 3],
          [w - 1, -13, high - 3],
        ],
        C[3],
      )
      p.wire(
        [
          [-w + 1, -13, 11],
          [w - 1, -13, 11],
        ],
        C[0],
      )
      for (const i of [-w + 2, w - 2, -1]) {
        p.wire(
          [
            [i, -13, 12],
            [i, -13, high - 4],
          ],
          C[1],
        )
        p.wire(
          [
            [i + 1, -13, 12],
            [i + 1, -13, high - 4],
          ],
          C[3],
        )
      }
      p.wire(
        [
          [-w + 5, -13, 17],
          [-w + 8, -13, 16],
          [-w + 11, -13, 16],
        ],
        C[1],
      )
      p.wire(
        [
          [w - 2, -13, 25],
          [w - 4, -13, 26],
          [w - 5, -13, 26],
        ],
        C[1],
      )
    }
  }
  if (!p.back) back()
  const arm = (s: number) => {
    const a = s < 0 ? -w : w - 5
    p.brick(a, -12, 7, 5, 26, 18, C)
    p.wire(
      [
        [a + 1, 13, 25],
        [a + 1, -8, 25],
      ],
      C[4],
    )
    p.wire(
      [
        [a + 2, 10, 25],
        [a + 2, 3, 25],
      ],
      C[4],
    )
    p.wire(
      [
        [a + 2, 14, 16],
        [a + 2, 14, 22],
      ],
      C[3],
    )
    p.wire(
      [
        [a + 1, 14, 9],
        [a + 4, 14, 9],
      ],
      C[0],
    )
    p.wire(
      [
        [a + 1, 13, 25],
        [a + 3, 13, 25],
      ],
      C[5],
    )
  }
  const sign = p.rot === 0 || p.rot === 1 ? -1 : 1
  arm(sign)
  if (!p.back) {
    const n = w - 5
    for (const i of small ? [-n] : p.rot === 0 ? [-n, 0] : [0, -n]) {
      const width = small ? n * 2 : n
      p.brick(i, -4, 8, width, 18, 9, C, C[0])
      p.wire(
        [
          [i, 14, 15],
          [i + width, 14, 15],
        ],
        C[3],
      )
      p.wire(
        [
          [i + 1, 13, 17],
          [i + width - 1, 13, 17],
        ],
        C[4],
      )
      p.wire(
        [
          [i + 1, 13, 17],
          [i + 1, 10, 17],
        ],
        C[5],
      )
      p.wire(
        [
          [i + width - 4, 12, 17],
          [i + width - 1, 13, 17],
        ],
        C[4],
      )
      p.wire(
        [
          [i + 2, 12, 17],
          [i + 4, 12, 17],
        ],
        C[4],
      )
      p.wire(
        [
          [i, -3, 17],
          [i + width - 1, -3, 17],
        ],
        C[2],
      )
    }
    if (small) cushion(p, 0, 6, 0)
    else {
      cushion(p, -15, 8, 0)
      cushion(p, 15, 8, 1)
    }
  }
  arm(-sign)
  if (p.back) back()
}
function stool(p: Iso) {
  p.column(0, 0, 0, 10, 2, steel)
  p.column(0, 0, 2, 4, 4, steel)
  p.column(0, 0, 6, 3, 13, steel)
  p.oval(p.cx, p.cy - 9, 8, 4, K)
  p.oval(p.cx, p.cy - 10, 7, 3, steel[3])
  p.oval(p.cx, p.cy - 10, 6, 2, '')
  p.column(0, 0, 8, 3, 12, steel)
  p.column(0, 0, 17, 11, 4, wine)
  p.column(0, 0, 20, 12, 4, C)
  p.oval(p.cx, p.cy - 25, 9, 3, C[3])
  p.line(p.cx - 6, p.cy - 26, p.cx, p.cy - 28, C[4])
  p.rect(p.cx - 4, p.cy - 28, 5, 1, C[5])
  p.rect(p.cx + 4 - p.rot * 3, p.cy - 22, 3, 1, C[2])
}
function table(p: Iso) {
  p.legs(-20, -9, 40, 18, 0, 14, 4, M)
  p.brick(-20, -9, 9, 40, 18, 5, M)
  p.brick(-24, -12, 13, 48, 24, 4, M)
  p.wire(
    [
      [-20, -10, 17],
      [22, -10, 17],
      [22, 10, 17],
      [-20, 10, 17],
      [-20, -10, 17],
    ],
    M[4],
  )
  p.wire(
    [
      [-23, 12, 15],
      [23, 12, 15],
    ],
    M[4],
  )
  for (const i of [-6, -4, 4, 7])
    p.wire(
      [
        [i * 2, i, 17],
        [i * 2 + 6, i, 17],
      ],
      M[2],
    )
  const a = () => books(p, -17, 0, 17),
    b = () => tinyPlant(p, ...p.at(12, -4, 17))
  if (p.rot === 1 || p.rot === 2) {
    b()
    a()
  } else {
    a()
    b()
  }
  mug(p, 7, 6, 17)
}
type Item = [string, number, number, number, (p: Iso) => void]
const lobby: Item[] = [
  ['planta', 1, 1, 104, monstera],
  ['palmeira', 1, 1, 112, fanPalm],
  ['sofa', 2, 1, 96, sofa],
  ['mesa', 2, 1, 80, table],
  ['banco', 1, 1, 64, stool],
  ['poltrona', 1, 1, 96, (p) => sofa(p, true)],
]
const flat: Item[] = [
  ['posto', 2, 2, 128, workStation],
  ['cama', 2, 2, 128, bed],
  ['luz', 1, 1, 104, lamp],
  ['tapete', 2, 2, 80, rug],
]
const shop: Item[] = [
  ['estante', 2, 1, 128, casework],
  ['cafe', 2, 1, 120, trolley],
  ['vaso', 1, 1, 72, urn],
  ['arcade', 1, 1, 124, arcade],
  ['gato', 1, 1, 72, pillow],
  ['mural', 2, 1, 128, board],
]
export function furniture() {
  return [lobby, flat, shop].map((group) => {
    const result: Record<string, Pixels> = {}
    for (const [id, w, d, h, draw] of group)
      for (let rot = 0; rot < 4; rot++) {
        const p = new Iso(w, d, rot, h)
        draw(p)
        result[`${id}-${rot}`] = p
      }
    return result
  })
}
