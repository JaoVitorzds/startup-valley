import {
  Pixels,
  ink as k,
  gold as g,
  oak as m,
  cream as w,
  sea as t,
  coral as r,
  moss as l,
  type Pair,
} from './pixels.ts'

export function drawStar(p: Pixels, x: number, y: number, n: number, light: string, dark: string) {
  const a = Math.round(n * 0.28)
  const points: Pair[] = [
    [x, y - n],
    [x + a, y - a],
    [x + n, y],
    [x + a, y + a],
    [x, y + n],
    [x - a, y + a],
    [x - n, y],
    [x - a, y - a],
  ]
  p.poly(points, dark)
  p.poly([points[0], points[7], points[6], [x, y]], light)
  p.poly([points[2], points[3], points[4], [x, y]], light)
  p.point(x, y, w[5])
}
export function icons() {
  const all: Record<string, Pixels> = {}
  const tile = (key: string) => (all[key] = new Pixels(24, 24))
  let p = tile('coin')
  p.oval(12, 13, 9, 9, m[1])
  p.oval(12, 12, 9, 9, g[1])
  p.oval(11, 11, 8, 8, g[3])
  p.oval(11, 11, 6, 6, g[1])
  p.oval(12, 12, 5, 5, g[2])
  p.path(
    [
      [5, 10],
      [6, 7],
      [9, 5],
      [12, 5],
    ],
    g[4],
  )
  p.rect(8, 3, 5, 1, w[5])
  p.rect(10, 19, 5, 1, g[2])
  drawStar(p, 12, 12, 5, w[5], g[3])
  p.point(19, 15, g[3])
  p = tile('star')
  drawStar(p, 12, 12, 10, g[3], g[1])
  drawStar(p, 12, 12, 7, w[5], g[2])
  p = tile('chat')
  p.box(2, 4, 20, 14, w[1], 2)
  p.poly(
    [
      [5, 14],
      [13, 15],
      [6, 21],
    ],
    w[1],
  )
  p.box(2, 4, 19, 13, w[3], 2)
  p.box(3, 4, 17, 11, w[4], 2)
  p.poly(
    [
      [6, 14],
      [12, 14],
      [6, 19],
    ],
    w[3],
  )
  p.rect(5, 5, 11, 1, w[5])
  for (const x of [6, 11, 16]) p.rect(x, 9, 2, 3, k)
  p = tile('bag')
  p.box(8, 2, 8, 5, k, 2)
  p.rect(10, 3, 4, 1, m[4])
  p.rect(10, 4, 4, 2, '')
  p.box(2, 12, 20, 9, m[0])
  p.box(3, 13, 18, 7, r[2])
  p.rect(4, 15, 16, 4, r[1])
  p.box(5, 5, 14, 17, k, 2)
  p.box(6, 6, 12, 15, r[1], 2)
  p.box(7, 12, 10, 8, r[2])
  p.rect(8, 14, 8, 1, r[3])
  p.box(5, 5, 14, 9, k, 2)
  p.box(6, 6, 12, 7, r[2], 2)
  p.box(7, 6, 10, 5, r[3])
  p.rect(8, 6, 5, 1, r[4])
  p.box(9, 11, 6, 5, m[0])
  p.rect(10, 12, 4, 3, g[2])
  p.rect(11, 13, 2, 1, m[1])
  p.rect(10, 12, 3, 1, g[4])
  p = tile('hammer')
  p.poly(
    [
      [2, 18],
      [14, 6],
      [17, 9],
      [5, 21],
    ],
    m[2],
  )
  p.line(3, 18, 14, 7, m[4])
  p.line(5, 19, 15, 9, m[1])
  p.poly(
    [
      [8, 6],
      [12, 2],
      [15, 3],
      [17, 6],
      [21, 8],
      [21, 12],
      [18, 15],
      [15, 13],
      [14, 10],
      [10, 9],
    ],
    '4d3753',
    k,
  )
  p.poly(
    [
      [9, 6],
      [12, 3],
      [14, 4],
      [11, 8],
    ],
    'a398aa',
  )
  p.line(11, 6, 13, 4, 'e3dde0')
  p.line(13, 7, 16, 10, '776481')
  p.poly(
    [
      [16, 11],
      [19, 8],
      [21, 10],
      [18, 14],
    ],
    '8e829c',
  )
  p.line(17, 11, 19, 9, 'd6c7cb')
  p = tile('lift')
  p.oval(12, 8, 7, 6, g[1])
  p.oval(12, 8, 6, 5, t[1])
  p.box(2, 7, 20, 14, g[2], 2)
  p.box(3, 8, 18, 13, t[1], 2)
  p.box(5, 9, 14, 12, k, 2)
  p.box(6, 10, 12, 11, t[2])
  p.rect(6, 11, 11, 9, t[3])
  p.rect(7, 11, 1, 9, t[4])
  p.rect(11, 10, 2, 11, t[0])
  p.rect(13, 11, 1, 9, t[4])
  p.rect(15, 11, 2, 9, t[2])
  p.rect(3, 14, 2, 4, r[3])
  p.point(3, 14, w[5])
  drawStar(p, 12, 6, 3, g[4], g[2])
  p = tile('cup')
  p.box(14, 8, 8, 9, w[2], 2)
  p.box(15, 9, 6, 7, w[5])
  p.box(15, 10, 5, 5, k)
  p.box(16, 11, 3, 3, '')
  p.box(3, 6, 14, 14, w[2], 3)
  p.box(3, 6, 12, 13, w[3], 3)
  p.box(4, 6, 9, 13, w[4], 2)
  p.oval(10, 7, 7, 3, w[5])
  p.oval(10, 7, 5, 2, m[0])
  p.oval(10, 8, 4, 1, m[2])
  p.rect(5, 11, 1, 4, w[5])
  p = tile('rocket')
  p.poly(
    [
      [3, 14],
      [11, 15],
      [10, 20],
      [7, 18],
      [3, 22],
      [4, 18],
      [2, 18],
    ],
    r[2],
  )
  p.poly(
    [
      [4, 18],
      [7, 14],
      [10, 16],
      [8, 19],
      [7, 17],
    ],
    g[2],
  )
  p.poly(
    [
      [3, 13],
      [3, 10],
      [7, 7],
      [13, 8],
      [17, 14],
      [14, 20],
      [11, 21],
      [11, 15],
    ],
    r[2],
    k,
  )
  p.poly(
    [
      [5, 12],
      [8, 7],
      [13, 4],
      [19, 2],
      [21, 2],
      [20, 9],
      [18, 13],
      [12, 18],
    ],
    w[3],
    k,
  )
  p.poly(
    [
      [6, 12],
      [10, 7],
      [15, 5],
      [18, 8],
      [11, 16],
    ],
    w[5],
  )
  p.poly(
    [
      [14, 4],
      [20, 2],
      [20, 8],
    ],
    r[2],
  )
  p.line(16, 4, 19, 3, r[4])
  p.oval(13, 10, 3, 3, k)
  p.oval(13, 10, 2, 2, t[3])
  p.point(12, 9, t[5])
  p = tile('leaf')
  p.box(6, 13, 12, 8, m[1], 2)
  p.box(7, 13, 10, 7, w[2], 2)
  p.rect(7, 14, 7, 5, w[4])
  p.rect(5, 12, 14, 3, m[1])
  p.rect(6, 12, 12, 2, w[4])
  for (const [a, b, d] of [
    [2, 9, 7],
    [21, 9, 16],
    [4, 5, 8],
    [18, 4, 14],
    [11, 3, 11],
  ]) {
    p.poly(
      [
        [12, 14],
        [a, b + 3],
        [a, b],
        [d, b - 1],
        [12, b + 3],
      ],
      l[1],
      k,
    )
    p.line(11, 12, d, b, l[3])
    p.line(d, b, a, b, l[4])
  }
  p = tile('cat')
  p.oval(10, 14, 8, 6, '423047')
  p.oval(9, 13, 6, 4, '60415c')
  p.oval(16, 15, 6, 5, '352637')
  p.poly(
    [
      [11, 14],
      [12, 7],
      [15, 10],
      [18, 10],
      [21, 7],
      [21, 14],
    ],
    '352637',
  )
  p.line(13, 9, 13, 11, r[3])
  p.line(20, 9, 20, 11, r[3])
  p.oval(17, 17, 4, 2, w[4])
  p.rect(16, 13, 2, 4, w[4])
  p.rect(14, 14, 2, 1, w[5])
  p.rect(18, 14, 2, 1, w[5])
  p.rect(16, 16, 2, 1, r[2])
  p.rect(7, 17, 6, 2, w[3])
  p.path(
    [
      [3, 16],
      [5, 18],
      [10, 18],
    ],
    k,
  )
  p.line(5, 19, 11, 19, '483048')
  p = tile('gear')
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const x = Math.round(12 + Math.cos(a) * 8),
      y = Math.round(12 + Math.sin(a) * 8)
    p.box(x - 2, y - 2, 5, 5, t[0])
    p.rect(x - 1, y - 1, 3, 3, t[3])
    p.rect(x - 1, y - 1, 2, 1, t[5])
  }
  p.oval(12, 12, 8, 8, t[0])
  p.oval(12, 12, 7, 7, t[2])
  p.oval(12, 11, 6, 6, t[4])
  p.oval(12, 12, 5, 5, t[3])
  p.oval(12, 12, 4, 4, t[0])
  p.oval(12, 12, 3, 3, g[1])
  p.oval(12, 11, 2, 2, g[3])
  p.rect(11, 10, 2, 1, g[4])
  for (const spr of Object.values(all)) spr.outline()
  return all
}
