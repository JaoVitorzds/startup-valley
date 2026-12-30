import { normalizeLook } from '../../packages/content/wardrobe.ts'
import type { Look } from '../../packages/shared/index'
import { Pixels, ink as K, gold as G, cream as W, sea as V, coral as C } from './pixels.ts'
const skins = [
  ['77313b', 'b84d36', 'e47b41', 'ffab61', 'ffd38c'],
  ['421e32', '6b2f2c', '9f492e', 'cd6d3c', 'f4995a'],
  ['a23f41', 'd66a4c', 'f49769', 'ffc68a', 'ffe4b0'],
  ['63263a', '8f3832', 'bc5d34', 'ea8845', 'ffb666'],
  ['ae5057', 'de846d', 'f8af8f', 'ffe2c4', 'fff5de'],
  ['361a2a', '4f2330', '672d2b', '87423a', 'c57151'],
  ['682738', '893932', 'af5c3c', 'cf875f', 'fbb085'],
  ['301427', '36162a', '47212d', '60323b', '9f5543'],
]
const hairDyes = [
  ['251330', '3a1732', '542138', '793043', 'aa4d4a'],
  ['712e32', 'b95a37', 'e7924d', 'ffc975', 'fff1c6'],
  ['76203c', 'b82d49', 'eb3f5d', 'ff766e', 'ffc191'],
  ['221c42', '2b2857', '3c4881', '5371b5', '6fadde'],
  ['161122', '1c172a', '232337', '3a3650', '635778'],
  ['311727', '60252d', '884332', 'aa5838', 'dd8252'],
  ['682036', 'ad3c24', 'ea642e', 'fa9841', 'ffda84'],
  ['473857', '8d7f9e', 'c0b7d1', 'e0e0ef', 'fffef8'],
  ['152c41', '1d5254', '248779', '40c6ad', '92fcd7'],
  ['362044', '683e89', '9b56d1', 'cb90fa', 'ffdbfa'],
  ['360f30', '660f34', '9c2551', 'e43c64', 'ff877b'],
  ['1b2858', '285898', '408fe0', '57c5f5', 'c8f8ff'],
]
const violet = ['251937', '503673', '8551ad', 'bd89ed', 'edb2fc']
const berry = ['411931', '7e2848', 'bf3257', 'ed527b', 'ffa193']
const blue = ['18213b', '21385d', '335891', '548acc', '8cd2eb']
const black = ['151426', '232336', '33354b', '575372', '838baa']
const mint = ['182b3a', '214b52', '258568', '4ab99a', '91ecc1']
const leather = ['4f1c2f', '753229', '94482e', 'c9753f', 'ffaf60']
const ice = ['23305a', '315789', '488fc3', '68d7e1', 'cef9ff']
const jackets = [G, W, C, V, blue, violet, W, mint, black, berry, blue, black, mint, ice]
const trainers = [W, C, blue, leather, black, berry, mint, black, G, ice]
const irises = ['402234', 'b56a23', '31835f', '3b77bb', '8d53b5', '73849b']
const denims = [
  ['241832', '30213f', '433053', '594169', '715883'],
  ['292036', '423136', '655632', '877732', 'a99d52'],
  ['7a3f49', 'b17761', 'daa177', 'ffe0a6', 'fff1c6'],
  ['351831', '532145', '742955', '9f3d63', 'c95977'],
  blue,
  berry,
  mint,
  black,
  violet,
  leather,
  blue,
  V,
]

/** 48 × 80, foot point at (24,72). Every frame is drawn at its final native size. */
function pose(p: Pixels, l: Required<Look>, f: number, rear: boolean) {
  const S = skins[l.skin],
    H = hairDyes[l.color],
    J = jackets[l.top],
    D = denims[l.pants]
  const hair = l.hair,
    acc = l.accessory
  const { hat, shoes, glasses, eyes, top, pants } = l
  const covered = hat !== 0 && hat !== 3 && hat !== 8 && hat !== 9
  const skirt = pants === 5 || pants === 8 || pants === 10
  const short = skirt || pants === 4 || pants === 6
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
      67 +
      (near ? 1 : -1) +
      (seat ? 0 : Math.round(forward * (rear ? -0.36 : 0.36))) -
      (raised ? 3 : 0) +
      lift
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
    if (short) {
      p.poly(
        [
          [knee - 3, ky - 2],
          [knee + 2, ky - 2],
          [sx + 2, sy - 2],
          [sx - 3, sy - 2],
        ],
        S[near ? 3 : 2],
        K,
      )
      p.line(knee - 2, ky, sx - 2, sy - 3, S[near ? 4 : 3])
      if (!skirt) {
        p.line(knee - 3, ky - 3, knee + 2, ky - 3, D[4])
        p.line(knee - 3, ky - 2, knee + 2, ky - 2, D[0])
        p.rect(knee - 2, ky - 5, 4, 1, D[3])
      }
      if (pants === 6 || pants === 10) {
        p.box(sx - 4, sy - 7, 8, 6, K)
        p.rect(sx - 3, sy - 6, 6, 5, W[4])
        p.rect(sx - 3, sy - 5, 6, 1, D[2])
      }
    } else {
      if (pants === 9) {
        p.box(knee - 4, ky - 5, 7, 6, D[0])
        p.rect(knee - 3, ky - 4, 5, 4, D[3])
        p.rect(knee - 3, ky - 4, 5, 1, D[4])
        p.point(knee - 1, ky - 3, K)
      }
      if (pants === 11 || pants === 7) {
        p.path(
          [
            [hx - 2, hy],
            [knee - 2, ky],
            [sx - 2, sy - 5],
          ],
          pants === 7 ? black[3] : W[4],
        )
      }
      p.box(sx - 5, sy - 7, 9, 5, K)
      p.rect(sx - 4, sy - 6, 7, 2, D[near ? 3 : 2])
      p.rect(sx - 4, sy - 4, 7, 1, D[1])
      p.rect(sx - 3, sy - 3, 5, 2, S[2])
      p.rect(sx - 2, sy - 3, 3, 2, S[3])
    }
    const a = sx - 4,
      shoe = trainers[shoes]
    const tall = shoes === 2 || shoes === 3 || shoes === 7,
      flat = shoes === 5
    const sole =
      shoes === 8 ? 'c8f954' : shoes === 7 ? black[0] : shoes === 3 ? leather[0] : flat ? berry[1] : W[4]
    const h = tall ? 6 : flat ? 1 : 3
    p.box(a, sy - h, 9, h + 4, K)
    p.box(a + 2, sy, 10, 4, K)
    p.rect(a + 1, sy - h + 1, 7, h + 2, shoe[2])
    p.rect(a + 7, sy + 1, 4, 2, shoe[3])
    p.rect(a + 1, sy + 2, 10, 1, sole)
    p.rect(a + 1, sy + 1, 2, 1, shoe[1])
    p.rect(a + 1, sy - h + 1, 6, 1, shoe[3])
    p.point(a + 2, sy - h + 2, shoe[4])
    if (!flat) {
      p.rect(a + 5, sy - 1, 2, 1, shoes === 0 ? W[1] : shoe[4])
      p.rect(a + 6, sy, 2, 1, shoes === 0 ? W[1] : shoe[4])
    } else p.rect(a + 3, sy - 1, 3, 2, C[4])
    if (shoes === 1 || shoes === 2 || shoes === 4 || shoes === 6) {
      p.line(a + 2, sy + 1, a + 5, sy - 1, W[4])
      if (shoes === 6) p.rect(a + 1, sy + 2, 4, 1, G[3])
    }
    if (tall) {
      p.rect(a + 1, sy - 5, 7, 1, shoe[0])
      p.rect(a + 1, sy - 4, 2, 4, shoe[3])
      for (const i of [-3, -1]) p.rect(a + 5, sy + i, 3, 1, shoes === 7 ? G[1] : shoe[4])
      if (shoes === 7) p.rect(a + 2, sy - 4, 2, 1, black[4])
    }
    if (shoes === 8) {
      p.rect(a + 1, sy - 2, 7, 4, black[1])
      p.line(a + 2, sy + 1, a + 6, sy - 2, sole)
      p.point(a + 3, sy - 1, sole)
    }
    if (shoes === 9) {
      p.poly(
        [
          [a + 3, sy + 1],
          [a - 2, sy - 1],
          [a - 4, sy - 6],
          [a + 2, sy - 4],
        ],
        ice[4],
        ice[0],
      )
      p.line(a - 1, sy - 3, a + 1, sy - 2, ice[2])
      p.rect(a, sy - 1, 4, 1, W[5])
    }
    if (rear) p.rect(a + 1, sy, 3, 1, shoe[1])
  }
  if (acc === 10) {
    for (const d of [-1, 1]) {
      const n = x + d * 7
      const w = cheer ? 12 : 10
      for (const j of [-1, 1]) {
        const yy = y + 36,
          tx = n + d * w,
          ty = yy + j * (j < 0 ? 13 : 9)
        p.poly(
          [
            [n, yy],
            [n + 3 * d, yy + 6 * j],
            [tx - 3 * d, ty],
            [tx, ty],
            [tx - d, ty - 4 * j],
            [tx - 4 * d, yy + 1 * j],
          ],
          ice[3],
          violet[1],
        )
        p.line(n, yy, tx - 2 * d, ty + -2 * j, ice[4])
        p.point(tx - 2 * d, ty - j, W[5])
      }
    }
  }
  foot(false)
  foot(true)
  if (skirt) {
    const len = pants === 8 ? 14 : pants === 10 ? 11 : 9
    const h = y + 44 + len - (seat ? 2 : 0)
    const left = x - 11 + (seat ? 2 : 0),
      right = x + 10 + (seat ? 6 : 0)
    p.poly(
      [
        [x - 7, y + 43],
        [x + 6, y + 43],
        [right, h - 2],
        [x + 4, h],
        [x - 3, h],
        [left, h - 2],
      ],
      D[2],
      K,
    )
    for (let k = 0; k < 5; k++) {
      const u = x - 6 + k * 3,
        v = left + 3 + k * 4 + (seat ? 1 : 0)
      p.line(u, y + 45, v, h - 2, D[1])
      p.line(u + 1, y + 45, v + 1, h - 2, D[3])
    }
    if (pants === 10) {
      for (let j = -6; j <= 6; j += 4) p.line(x + j, y + 45, x + j * 1.4, h - 2, C[2])
      for (let j = y + 47; j < h - 2; j += 4) p.line(x - 7, j, x + 7, j, W[3])
    }
    p.path(
      [
        [left + 2, h - 3],
        [x - 3, h - 1],
        [x + 5, h - 1],
        [right - 2, h - 3],
      ],
      pants === 5 ? berry[4] : D[3],
    )
  }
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
    const tee = top === 4 || top === 6 || top === 7 || top === 8 || top === 11 || top === 12
    if (tee || top === 10) {
      const skin = tee ? S : W
      const h = top === 7 ? 1 : top === 10 ? 2 : 5
      for (let i = h; i <= 12; i++) {
        const xx = i <= 6 ? sx + ((ex - sx) * i) / 6 : ex + ((wx - ex) * (i - 6)) / 6
        const yy = i <= 6 ? sy + ((ey - sy) * i) / 6 : ey + ((wy - ey) * (i - 6)) / 6
        p.oval(Math.round(xx), Math.round(yy), 2, 2, skin[near ? 3 : 2])
        p.point(xx - 1, yy, skin[near ? 4 : 3])
        if (i === h && top !== 7) p.rect(xx - 2, yy - 1, 4, 1, J[1])
      }
    }
    if (top === 5 || top === 9 || top === 13) p.rect(wx - 2, wy - 3, 5, 2, J[3])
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
  if (hair === 3 || hair === 13) {
    p.box(x - 11, y + 21, 20, 18, H[0], 4)
    p.box(x - 12, y + 27, 11, 13, H[1], 2)
    p.line(x - 10, y + 27, x - 11, y + 36, H[2])
  }
  if (acc === 7 && !rear) {
    p.box(x - 11, y + 30, 10, 14, K, 2)
    p.rect(x - 10, y + 32, 7, 11, leather[2])
    p.rect(x - 10, y + 33, 6, 1, leather[4])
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
  // The shirt silhouette is shared with the arm pivot, while hems, folds and seams differ.
  if (top >= 4) {
    const cloth = top === 6 ? W[4] : top === 9 ? berry[2] : J[2]
    p.rect(x - 6, y + 32, 13, 12, cloth)
    p.rect(x - 6, y + 33, 2, 9, J[1])
    p.rect(x - 4, y + 33, 1, 6, J[3])
    p.rect(x - 6, y + 43, 13, 1, J[1])
    p.rect(x + 5, y + 33, 1, 9, J[3])
    p.path(
      [
        [x - 5, y + 41],
        [x - 3, y + 42],
        [x + 1, y + 41],
      ],
      J[1],
    )
    p.rect(x, y + 32, 4, 1, J[0])
    if (top === 4) {
      for (const row of [34, 38, 42]) {
        p.rect(x - 6, y + row, 13, 2, W[4])
        p.rect(x - 6, y + row, 2, 2, W[2])
      }
      p.rect(x + 4, y + 35, 3, 3, C[2])
      p.point(x + 5, y + 35, W[4])
    }
    if (top === 5) {
      p.box(x - 8, y + 29, 16, rear ? 10 : 6, violet[0], 2)
      p.box(x - 7, y + 30, 14, rear ? 8 : 4, violet[2], 2)
      p.rect(x - 4, y + 32, 9, rear ? 3 : 1, violet[3])
      if (!rear) {
        p.rect(x - 1, y + 34, 1, 4, W[4])
        p.rect(x + 4, y + 34, 1, 3, W[4])
        p.path(
          [
            [x - 3, y + 42],
            [x - 1, y + 39],
            [x + 4, y + 39],
            [x + 6, y + 42],
          ],
          violet[1],
        )
      }
    }
    if (top === 6) {
      p.rect(x - 5, y + 33, 11, 2, W[3])
      p.rect(x - 6, y + 41, 13, 2, W[3])
      if (!rear) {
        p.line(x - 2, y + 31, x + 1, y + 35, W[1])
        p.line(x + 5, y + 31, x + 3, y + 35, W[1])
        for (let j = 35; j <= 42; j += 3) p.point(x + 2, y + j, W[0])
        p.rect(x - 3, y + 36, 4, 2, W[2])
      }
    }
    if (top === 7) {
      p.rect(x - 6, y + 32, 2, 10, W[4])
      p.rect(x - 5, y + 42, 12, 1, W[4])
      p.rect(x, y + 35, 4, 1, W[5])
      p.rect(x + 3, y + 36, 1, 4, W[5])
    }
    if (top === 8) {
      p.rect(x - 3, y + 36, 5, 1, black[4])
      p.rect(x + 2, y + 36, 3, 1, black[3])
      p.rect(x + 2, y + 37, 3, 2, black[0])
    }
    if (top === 9) {
      for (let i = -4; i < 5; i += 3)
        for (let j = 34; j < 42; j += 3) {
          p.point(x + i, y + j, berry[3])
          p.point(x + i + 1, y + j + 1, berry[4])
          p.point(x + i + 2, y + j, berry[3])
        }
      p.rect(x - 6, y + 43, 13, 1, berry[0])
    }
    if (top === 10) {
      p.rect(x - 6, y + 42, 13, 1, W[4])
      p.rect(x - 6, y + 40, 13, 1, blue[0])
      if (!rear) {
        p.rect(x + 2, y + 33, 1, 9, blue[0])
        for (let i = 34; i <= 40; i += 3) p.point(x + 3, y + i, W[4])
      }
      const tx = x + (rear ? 0 : -2)
      p.path(
        [
          [tx - 2, y + 34],
          [tx, y + 39],
          [tx + 2, y + 34],
        ],
        G[3],
      )
      p.line(tx, y + 37, tx + 1, y + 35, G[4])
    }
    if (top === 11) {
      p.rect(x - 5, y + 33, 11, 9, '282346')
      p.rect(x, y + 34, 1, 7, G[3])
      p.rect(x - 2, y + 37, 5, 1, G[3])
      p.rect(x - 1, y + 36, 3, 3, G[4])
      p.point(x + 4, y + 34, W[5])
      p.point(x - 4, y + 40, W[5])
      p.point(x - 3, y + 34, violet[3])
    }
    if (top === 12) {
      p.rect(x + 1, y + 34, 1, 9, mint[0])
      for (const [u, v] of [
        [-4, 36],
        [4, 34],
        [3, 40],
        [-2, 41],
      ]) {
        p.rect(x + u - 1, y + v, 3, 1, C[4])
        p.rect(x + u, y + v - 1, 1, 3, C[3])
        p.point(x + u, y + v, G[3])
        p.line(x + u, y + v + 2, x + u + 2, y + v + 1, mint[4])
      }
    }
    if (top === 13) {
      p.rect(x - 6, y + 39, 13, 3, violet[3])
      p.rect(x - 6, y + 42, 13, 1, ice[4])
      p.line(x - 6, y + 38, x + 3, y + 33, ice[3])
      p.line(x - 5, y + 39, x + 4, y + 34, ice[4])
      p.line(x + 2, y + 32, x + 2, y + 43, ice[0])
      p.point(x + 3, y + 35, W[5])
    }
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
  if (acc === 4 || acc === 6) {
    const scarf = acc === 4 ? berry : blue
    p.box(x - 7, y + 29, 15, 6, scarf[0], 2)
    p.rect(x - 6, y + 31, 13, 3, scarf[2])
    p.rect(x - 5, y + 32, 12, 1, scarf[3])
    if (acc === 4) {
      p.poly(
        [
          [x - 3, y + 33],
          [x + 6, y + 33],
          [x + 2, y + 38],
        ],
        berry[2],
        berry[0],
      )
      p.point(x + 2, y + 35, W[4])
    } else {
      p.rect(x - 4, y + 34, 6, 8, blue[0])
      p.rect(x - 3, y + 33, 4, 8, blue[2])
      p.rect(x - 3, y + 36, 4, 1, ice[3])
      p.rect(x - 3, y + 39, 4, 1, ice[3])
      p.rect(x - 3, y + 42, 1, 2, W[4])
      p.rect(x, y + 42, 1, 2, W[4])
    }
  }
  if (acc === 5) {
    p.line(x - 5, y + 31, x + 5, y + 43, leather[0])
    p.line(x - 4, y + 31, x + 6, y + 43, leather[2])
    p.line(x - 3, y + 31, x + 7, y + 43, leather[3])
    p.box(x + 2, y + 39, 8, 7, leather[0])
    p.rect(x + 3, y + 40, 6, 5, leather[2])
    p.rect(x + 3, y + 41, 6, 1, leather[3])
    p.point(x + 6, y + 42, G[3])
  }
  if (acc === 7) {
    for (const d of [-1, 1]) {
      p.rect(x + d * 5 - 1, y + 31, 3, 10, leather[0])
      p.rect(x + d * 5, y + 31, 1, 8, leather[3])
      p.rect(x + d * 5 - 1, y + 38, 3, 1, G[3])
    }
    if (rear) {
      p.box(x - 9, y + 29, 16, 17, leather[0], 3)
      p.box(x - 8, y + 30, 14, 15, leather[2], 2)
      p.box(x - 7, y + 37, 12, 7, leather[0])
      p.rect(x - 6, y + 38, 10, 5, leather[3])
      p.rect(x - 6, y + 39, 10, 1, leather[1])
      p.rect(x - 7, y + 32, 12, 2, leather[3])
      p.rect(x - 2, y + 34, 3, 2, G[3])
    }
  }
  if (acc === 9 && !rear) {
    p.path(
      [
        [x - 4, y + 30],
        [x, y + 38],
        [x + 5, y + 31],
      ],
      K,
    )
    p.box(x - 4, y + 36, 12, 9, K, 2)
    p.rect(x - 3, y + 37, 10, 7, black[2])
    p.rect(x - 3, y + 37, 10, 2, W[2])
    p.oval(x + 2, y + 40, 3, 3, K)
    p.oval(x + 2, y + 40, 2, 2, ice[1])
    p.point(x + 1, y + 39, ice[4])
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
  const flick = walk ? Math.round(stride / 4) : cheer ? 1 : 0
  if (hair === 6) {
    p.oval(x, y + 19, 15, covered ? 10 : 12, H[1])
    p.oval(x, y + 18, 14, covered ? 9 : 11, H[2])
    for (const [u, v, b] of [
      [-10, 12, 5],
      [-5, 11, 5],
      [2, 11, 5],
      [9, 13, 6],
      [12, 18, 5],
      [-13, 17, 6],
      [-12, 23, 5],
      [-9, 28, 4],
      [12, 23, 4],
    ])
      curl(x + u, y + v + (covered && v < 14 ? 4 : 0), b)
  }
  if (hair === 11) {
    const bun = covered ? 5 : 0
    curl(x + 9, y + 12 + bun, 6)
    curl(x - 10, y + 12 + bun, 6)
    curl(x - 12, y + 14 + bun, 5)
    p.line(x - 8, y + 11, x - 10, y + 16, C[3])
    p.line(x + 8, y + 11, x + 10, y + 15, C[3])
  }
  if (hair === 9) {
    p.poly(
      [
        [x - 6, y + 11],
        [x - 11, y + 8],
        [x - 16, y + 10],
        [x - 18 + flick, y + 18],
        [x - 17 + flick, y + 23],
        [x - 19 + flick, y + 28],
        [x - 14 + flick, y + 26],
        [x - 10, y + 18],
      ],
      H[2],
      H[0],
    )
    p.path(
      [
        [x - 9, y + 11],
        [x - 14, y + 12],
        [x - 15 + flick, y + 21],
      ],
      H[3],
    )
    p.line(x - 11, y + 16, x - 8, y + 10, G[2])
    shine(x - 15, y + 12)
  }
  if (hair === 5) {
    p.box(x - 11, y + 15, 22, 15, H[0], 4)
    p.box(x - 10, y + 15, 20, 14, H[2], 3)
    p.rect(x - 9, y + 25, 16, 3, H[1])
  }
  if (hair === 7) {
    for (let i = -10; i <= 10; i += 4) {
      if (!rear && i > -6 && i < 10) continue
      for (let j = 17; j < 37; j += 3) {
        const u = x + i + ((j % 2) * 2 - 1) + Math.round((flick * (j - 17)) / 21)
        p.oval(u, y + j, 2, 3, H[0])
        p.oval(u, y + j - 1, 1, 2, H[2])
        p.point(u - 1, y + j - 2, H[3])
        if (j === 35) {
          p.rect(u - 1, y + j - 1, 3, 1, G[3])
          p.point(u, y + j + 1, H[4])
        }
      }
    }
  }
  if (hair === 13) {
    for (const d of [-1, 1]) {
      if (!rear && d === 1) continue
      for (let j = 15; j <= 38; j += 5) curl(x + d * (rear ? 6 : 10) + ((j % 2) * 2 - 1) + flick, y + j, 5)
    }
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
      if (f === 3 || cheer || eyes === 6) {
        p.line(x + i - 1, y + 24, x + i + 1, y + 24, K)
        p.point(x + i, y + 23, K)
      } else if (eyes === 7) {
        p.rect(x + i - 1, y + 24, 4, 1, K)
        p.point(x + i - 1, y + 23, K)
        p.point(x + i + 2, y + 23, K)
      } else {
        p.rect(x + i - 1, y + 23, 3, 3, K)
        p.point(x + i - 2, y + 23, H[0])
        p.rect(x + i, y + 24, 2, 2, irises[eyes])
        p.point(x + i, y + 24, K)
        p.point(x + i, y + 23, W[5])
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
    } else if (hair === 3 || hair === 13) {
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
  }
  if (hair === 4 || hair === 12) {
    p.oval(x - 6, y + 20, 4, 4, H[1])
    p.oval(x - 5, y + 18, 5, 3, H[2])
    p.rect(x - 8, y + 17, 3, 1, H[3])
    for (let i = -8; i <= 3; i += 3) p.point(x + i, y + 16 + (i % 2), H[3])
    if (hair === 12 && covered) {
      p.line(x - 9, y + 18, x - 5, y + 22, H[4])
      p.line(x - 9, y + 21, x - 6, y + 23, H[3])
    }
    if (hair === 12 && !covered) {
      p.poly(
        [
          [x - 5, y + 16],
          [x - 4, y + 8],
          [x - 2, y + 11],
          [x + 2, y + 6],
          [x + 3, y + 10],
          [x + 7, y + 6],
          [x + 7, y + 10],
          [x + 10, y + 9],
          [x + 8, y + 16],
          [x + 5, y + 18],
        ],
        H[2],
        H[0],
      )
      p.line(x + 1, y + 14, x + 6, y + 9, H[3])
      p.line(x - 2, y + 13, x + 1, y + 9, H[4])
      p.line(x - 3, y + 16, x + 4, y + 14, H[1])
    }
  }
  if (hair === 5) {
    p.box(x - 9, y + 12, 20, 7, H[1], 3)
    p.rect(x - 10, y + 16, 6, 13, H[1])
    p.rect(x - 9, y + 16, 4, 11, H[2])
    p.rect(x - 7, y + 14, 14, 5, H[2])
    p.rect(x - 6, y + 15, 7, 1, H[3])
    shine(x + 3, y + 15)
    for (let i = -4; i < 9; i += 3) p.rect(x + i, y + 18, 2, 2, H[1])
  }
  if (hair === 6 || hair === 11 || hair === 13) {
    for (let i = -7; i <= 8; i += 5) curl(x + i, y + 15 + (i === -7 ? 3 : 0), hair === 6 ? 5 : 4)
    if (hair === 13) {
      curl(x - 9, y + 20, 5)
      curl(x - 10, y + 26, 4)
      if (rear) for (let i = 0; i < 4; i++) curl(x - 3 + (i % 2) * 4, y + 20 + i * 6, 5)
    }
  }
  if (hair === 7) {
    for (let i = -7; i < 8; i += 4) {
      p.path(
        [
          [x + i - 2, y + 18],
          [x + i, y + 14],
          [x + i + 2, y + 13],
        ],
        H[0],
      )
      p.line(x + i - 1, y + 18, x + i + 1, y + 15, H[3])
      p.point(x + i - 1, y + 17, G[3])
    }
  }
  if (hair === 8 && covered) {
    p.line(x - 8, y + 21, x + 2, y + 17, H[3])
    p.line(x - 6, y + 22, x + 4, y + 18, H[2])
  }
  if (hair === 8 && !covered) {
    p.poly(
      [
        [x - 8, y + 17],
        [x - 5, y + 12],
        [x + 3, y + 10],
        [x + 9, y + 7],
        [x + 12, y + 10],
        [x + 11, y + 15],
        [x + 7, y + 18],
        [x - 1, y + 18],
        [x - 6, y + 21],
      ],
      H[2],
      H[0],
    )
    p.path(
      [
        [x - 6, y + 16],
        [x, y + 13],
        [x + 6, y + 12],
        [x + 9, y + 9],
      ],
      H[3],
    )
    p.path(
      [
        [x - 3, y + 17],
        [x + 6, y + 15],
        [x + 10, y + 12],
      ],
      H[1],
    )
    shine(x + 3, y + 12)
  }
  if (hair === 9 || hair === 10) {
    const end = hair === 9 ? 19 : 23
    p.poly(
      [
        [x - 8, y + 17],
        [x - 5, y + 13],
        [x + 2, y + 11],
        [x + 9, y + 13],
        [x + 10, y + 17],
        [x + 6, y + 15],
        [x + 1, y + end - 4],
        [x - 4, y + end],
        [x - 7, y + end + 1],
      ],
      H[2],
      H[0],
    )
    p.path(
      [
        [x - 5, y + end - 3],
        [x + 1, y + 14],
        [x + 4, y + 13],
      ],
      H[3],
    )
    if (hair === 10) p.line(x - 5, y + 22, x + 3, y + 16, H[1])
    shine(x + 2, y + 13)
  }
  if (rear && [4, 6, 8, 9, 10, 11, 12].includes(hair)) {
    for (const i of [-6, -2, 2])
      p.path(
        [
          [x + i - 1, y + 23],
          [x + i - 1, y + 25],
          [x + i + 1, y + 27],
        ],
        H[1],
      )
    p.line(x - 5, y + 28, x + 1, y + 28, H[0])
    p.point(x - 6, y + 24, H[3])
    p.point(x - 5, y + 25, H[2])
  }
  if (glasses > 0) {
    const tone = [K, K, '945328', 'c01f46', '1b3253', K, 'af6329', 'eb4976', '3899a2'][glasses]
    if (rear) p.rect(x + 8, y + 22, 4, 1, tone)
    else {
      p.line(x - 6, y + 22, x - 3, y + 23, tone)
      p.rect(x + 3, y + 23, 2, 1, tone)
      if (glasses === 8) {
        p.box(x - 4, y + 21, 16, 6, K)
        p.rect(x - 3, y + 22, 14, 4, ice[1])
        p.rect(x - 3, y + 23, 14, 1, ice[3])
        p.line(x - 2, y + 25, x + 1, y + 22, ice[4])
        p.line(x + 1, y + 25, x + 4, y + 22, ice[4])
      } else
        for (const i of [-3, 5]) {
          const u = x + i
          if (glasses === 7) {
            p.poly(
              [
                [u - 1, y + 23],
                [u, y + 21],
                [u + 2, y + 22],
                [u + 4, y + 21],
                [u + 6, y + 23],
                [u + 2, y + 27],
              ],
              berry[2],
              berry[0],
            )
            p.point(u + 1, y + 23, W[5])
            p.point(u + 4, y + 22, berry[4])
          } else {
            if (glasses === 5 || glasses === 6) {
              p.box(u, y + 22, 6, 5, glasses === 5 ? black[0] : leather[0])
              p.rect(u + 1, y + 24, 4, 2, glasses === 5 ? black[2] : leather[1])
            }
            const round = glasses === 2 || glasses === 6,
              hi = round ? 21 : 22,
              lo = round ? 27 : glasses === 4 ? 25 : 26
            const k = glasses === 4 ? 0 : round ? 2 : 1
            p.path(
              [
                [u + k, y + hi],
                [u + 5 - k, y + hi],
                [u + 5, y + hi + k],
                [u + 5, y + lo - k],
                [u + 5 - k, y + lo],
                [u + k, y + lo],
                [u, y + lo - k],
                [u, y + hi + k],
                [u + k, y + hi],
              ],
              tone,
            )
            p.point(u + 1, y + 23, W[5])
            if (glasses === 3) p.line(i < 0 ? u - 2 : u + 7, y + 21, i < 0 ? u + 2 : u + 3, y + 22, tone)
            if (glasses === 6) p.rect(u + 1, y + 22, 4, 1, G[3])
          }
        }
    }
  }
  if (acc === 0) {
    const ex = x + (rear ? 8 : -6)
    p.oval(ex, y + 28, 2, 3, K)
    p.oval(ex, y + 28, 1, 2, G[2])
    p.point(ex, y + 28, G[0])
    p.point(ex - 1, y + 27, G[4])
  }
  if (acc === 1 || acc === 8) {
    const u = x + (rear ? 8 : -6)
    p.line(u, y + 27, u, y + 30, G[2])
    p.poly(
      [
        [u, y + 28],
        [u - 2, y + 31],
        [u, y + 34],
        [u + 2, y + 31],
      ],
      acc === 1 ? ice[3] : G[3],
      K,
    )
    if (acc === 8) p.rect(u - 3, y + 30, 7, 2, G[3])
    p.point(u, y + 30, W[5])
  }
  if (hat === 1 || hat === 7 || hat === 4 || hat === 6 || hat === 5) {
    const pal = hat === 7 ? black : hat === 4 ? G : hat === 6 ? leather : hat === 5 ? berry : C
    p.box(x - 11, y + 8, 22, 10, K, 4)
    p.box(x - 10, y + 9, 20, 8, pal[2], 3)
    p.rect(x - 7, y + 10, 13, 2, pal[3])
    p.rect(x - 8, y + 12, 4, 3, pal[3])
    p.rect(x - 11, y + 15, 22, 2, pal[1])
    if (hat === 7)
      for (const i of [-11, 4]) {
        p.poly(
          [
            [x + i, y + 12],
            [x + i + 1, y + 5],
            [x + i + 7, y + 10],
          ],
          pal[2],
          K,
        )
        p.poly(
          [
            [x + i + 2, y + 8],
            [x + i + 2, y + 11],
            [x + i + 5, y + 10],
          ],
          berry[3],
        )
      }
    if (hat === 4 || hat === 6) {
      p.rect(x - 10, y + 12, 20, 3, hat === 4 ? V[2] : C[2])
      const w = hat === 6 ? 16 : 13
      p.oval(x, y + 17, w, 3, K)
      p.oval(x, y + 17, w - 1, 2, hat === 6 ? G[3] : pal[3])
      p.rect(x - w + 3, y + 18, w * 2 - 5, 1, hat === 6 ? G[1] : pal[2])
      if (hat === 6) {
        p.rect(x - 7, y + 10, 14, 2, G[3])
        for (let i = -9; i < 10; i += 3) p.point(x + i, y + 16, W[4])
      }
    } else if (hat === 5) {
      p.oval(x - 4, y + 12, 11, 5, berry[1])
      p.oval(x - 3, y + 11, 10, 4, berry[2])
      p.rect(x - 10, y + 9, 8, 2, berry[3])
      p.rect(x - 3, y + 6, 2, 2, K)
      p.rect(x + 6, y + 12, 3, 3, G[2])
    } else {
      p.oval(x + (rear ? -9 : 9), y + 17, 7, 2, K)
      p.oval(x + (rear ? -9 : 9), y + 16, 6, 1, pal[3])
      p.rect(x - 1, y + 7, 3, 2, pal[1])
      if (!rear) {
        p.rect(x + 4, y + 10, 1, 5, W[4])
        p.rect(x + 2, y + 12, 5, 1, W[4])
        p.point(x + 4, y + 12, G[3])
      } else p.box(x - 6, y + 13, 9, 3, K)
    }
  }
  if (hat === 2) {
    p.box(x - 11, y + 8, 22, 11, V[0], 4)
    p.box(x - 10, y + 9, 20, 10, V[2], 3)
    p.box(x - 12, y + 14, 24, 6, V[0], 2)
    p.rect(x - 11, y + 15, 22, 4, V[2])
    p.rect(x - 8, y + 10, 14, 2, V[3])
    for (let i = -9; i < 10; i += 3) p.rect(x + i, y + 15, 1, 4, V[1])
    p.rect(x + 4, y + 15, 4, 3, C[4])
    p.point(x + 5, y + 16, C[2])
  }
  if (hat === 3) {
    p.path(
      [
        [x - 10, y + 19],
        [x - 6, y + 14],
        [x, y + 12],
        [x + 6, y + 13],
        [x + 10, y + 17],
      ],
      berry[3],
    )
    p.path(
      [
        [x - 10, y + 20],
        [x - 6, y + 15],
        [x, y + 13],
        [x + 6, y + 14],
        [x + 10, y + 18],
      ],
      berry[1],
    )
    p.poly(
      [
        [x - 6, y + 14],
        [x - 12, y + 10],
        [x - 12, y + 17],
        [x - 7, y + 15],
        [x - 3, y + 9],
        [x, y + 13],
      ],
      berry[3],
      berry[0],
    )
    p.rect(x - 8, y + 13, 3, 3, berry[4])
  }
  if (hat === 8) {
    for (let i = -11; i < 11; i += 2) p.rect(x + i, y + 14 + Math.round((i * i) / 35), 3, 2, '397354')
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 5,
        v = y + 13 + i * i
      p.oval(u, v, 3, 3, K)
      p.oval(u, v, 2, 2, i % 2 ? W[4] : berry[3])
      p.rect(u - 1, v - 3, 3, 1, i % 2 ? W[5] : berry[4])
      p.rect(u - 1, v - 1, 2, 2, G[2])
      p.point(u, v, W[5])
    }
  }
  if (hat === 9) {
    p.poly(
      [
        [x - 8, y + 15],
        [x - 10, y + 8],
        [x - 4, y + 12],
        [x, y + 6],
        [x + 5, y + 12],
        [x + 10, y + 8],
        [x + 8, y + 15],
      ],
      G[2],
      G[0],
    )
    p.rect(x - 8, y + 14, 17, 2, G[3])
    p.rect(x - 8, y + 16, 17, 1, G[0])
    p.oval(x, y + 12, 2, 3, G[1])
    p.rect(x - 1, y + 11, 3, 3, berry[2])
    p.point(x - 1, y + 11, W[5])
    p.point(x, y + 7, W[5])
    p.point(x + 6, y + 13, W[5])
    p.point(x - 6, y + 13, W[5])
  }
  return p.outline()
}
export function spriteSheet(l: Look) {
  const look = normalizeLook(l)
  const sheet = new Pixels(48 * 24, 80 * 4)
  const cell = new Pixels(48, 80)
  for (let i = 0; i < 2; i++)
    for (let f = 0; f < 24; f++) {
      cell.clear()
      pose(cell, look, f, i === 1)
      sheet.copy(cell, 48 * f, i === 0 ? 0 : 240, false, true)
      sheet.copy(cell, 48 * f, i === 0 ? 80 : 160, true, true)
    }
  return sheet
}
export function avatar(l: Look): HTMLCanvasElement {
  return spriteSheet(l).canvas()
}
export function still(l: Look): HTMLCanvasElement {
  return pose(new Pixels(48, 80), normalizeLook(l), 0, false).canvas()
}
export function portrait(l: Look): HTMLCanvasElement {
  const p = new Pixels(32, 32)
  p.copy(pose(new Pixels(48, 80), normalizeLook(l), 0, false), -8, -6)
  return p.canvas()
}
