import {
  Pixels as P,
  ink as K,
  gold as G,
  cream as C,
  coral as R,
  sea as T,
  oak as W,
  moss as M,
} from '../../../assets/src/pixels';
import { arch, star, random, vines } from './art';
function tree(p: P, x: number, y: number, h: number, pink: boolean, seed: number) {
  const r = random(seed);
  const tones = pink
    ? ['5b345e', '88467b', 'bd5488', 'e379a8', 'ffa2bd']
    : ['272238', '263842', '41523a', '728334', 'b5b93a'];
  p.rect(x - 3, y - h, 7, h, K);
  p.rect(x + 1, y - h, 2, h, W[1]);
  for (let i = 0; i < 14; i++) {
    const a = x + Math.round((r() - 0.5) * h),
      b = y - h + Math.round((r() - 0.4) * h * 0.48);
    for (let j = 0; j < 3; j++) p.line(x + j - 2, y - h * 0.42, a + j, b, K);
    for (let j = 0; j < 23; j++) {
      const cx = Math.round(a + (r() - 0.5) * 30),
        cy = Math.round(b + (r() - 0.5) * 20);
      p.oval(cx, cy, 4, 4, tones[0]);
      p.oval(cx, cy - 2, 4, 3, tones[1 + (i % 2)]);
      p.rect(cx, cy - 5, 3, 2, tones[3]);
      if (r() > 0.5) p.rect(cx + 2, cy - 6, 3, 1, tones[4]);
    }
  }
}
function bay(p: P, x: number, y: number, w: number, h: number, k: number) {
  const r = random(4 + k * 131);
  p.rect(x, y, w, h, K);
  p.rect(x + 2, y + 2, w - 4, h - 4, W[1]);
  p.rect(x + 2, y + 4, w - 4, h - 6, k % 5 === 0 ? 'ae5054' : 'e57741');
  p.rect(x + 2, y + 6, w - 4, h - 9, k % 5 === 0 ? 'ca6660' : 'ffab4d');
  p.rect(x + 2, y + h - 7, w - 4, 5, W[2]);
  if (w > 48) {
    p.rect(x + w - 20, y + 8, 14, 12, C[3]);
    p.rect(x + w - 18, y + 10, 4, 4, R[2]);
    p.rect(x + w - 12, y + 10, 4, 6, T[3]);
    if (k % 3 !== 0) {
      p.rect(x + w / 2 - 12, y + h - 12, 24, 3, W[1]);
      p.rect(x + w / 2 - 5, y + h - 19, 12, 8, T[0]);
      p.rect(x + w / 2 - 3, y + h - 18, 8, 6, T[4]);
      for (const d of [-1, 1]) {
        const a = x + Math.floor(w / 2) + d * 14;
        p.box(a - 3, y + h - 16, 7, 13, K);
        p.oval(a, y + h - 18, 4, 4, K);
        p.rect(a + (d > 0 ? -4 : 2), y + h - 18, 3, 3, W[4]);
        p.rect(a - 2, y + h - 12, 5, 7, d === 1 ? T[2] : R[2]);
      }
    } else {
      p.box(x + 18, y + h - 14, 29, 11, R[1]);
      p.rect(x + 19, y + h - 12, 27, 6, R[3]);
      p.oval(x + 30, y + h - 16, 6, 3, K);
    }
  }
  p.rect(x + 8, y + h - 10, 7, 7, W[1]);
  for (let j = 0; j < 8; j++) {
    const a = x + 7 + Math.floor(r() * 10);
    p.oval(a, y + h - 12 - Math.floor(r() * 8), 3, 4, M[(j % 3) + 1]);
  }
  for (let i = 0; i < w; i += 15) p.rect(x + i, y, 2, h, K);
  p.rect(x, y + 5, w, 2, W[0]);
  p.rect(x - 1, y + h, w + 2, 2, C[4]);
  p.rect(x - 1, y + h + 2, w + 2, 2, C[1]);
}
export function tower() {
  const p = new P(300, 408);
  // Antenna, water tank and roof garden
  p.rect(223, 4, 3, 87, K);
  p.rect(212, 13, 26, 2, K);
  p.rect(218, 28, 13, 1, K);
  p.oval(222, 4, 2, 2, R[2]);
  p.oval(171, 24, 21, 7, K);
  p.rect(150, 24, 43, 35, K);
  p.oval(171, 24, 19, 6, C[2]);
  p.rect(152, 24, 39, 26, C[1]);
  p.rect(165, 23, 25, 26, C[2]);
  p.rect(184, 23, 3, 26, C[3]);
  p.rect(71, 66, 129, 31, K);
  p.rect(74, 68, 110, 19, T[1]);
  p.rect(79, 43, 3, 33, K);
  p.rect(132, 37, 3, 40, K);
  p.poly(
    [
      [70, 43],
      [127, 31],
      [161, 36],
      [100, 48],
    ],
    W[3],
    K,
  );
  tree(p, 132, 73, 40, false, 52);
  for (let i = 0; i < 6; i++) {
    p.rect(75 + i * 9, 44 - i * 2, 1, 10, K);
    p.oval(75 + i * 9, 53 - i * 2, 2, 2, G[4]);
  }
  for (let i = 0; i < 22; i++) p.rect(76 + i * 6, 62, 2, 15, K);
  p.rect(75, 62, 132, 2, K);
  // Six terraced floors wrap a ribbed central column
  for (let i = 0; i < 7; i++) {
    const y = 71 + i * 37,
      x = 89 - 9 * i;
    p.rect(x, y, 256 - x, 39, K);
    p.rect(x + 2, y + 2, 252 - x, 38, 'ffc68a');
    p.rect(x + 2, y + 2, 125 - x, 38, 'c67f73');
    bay(p, x + 6, y + 5, 114 - x, 29, i + 31);
    bay(p, 125, y + 5, 25, 29, i + 13);
    bay(p, 174, y + 5, 76, 29, i);
    if (i % 2 === 0) {
      vines(p, x + 4, y + 3, 4, 27, i + 5);
      p.poly(
        [
          [x + 23, y + 6],
          [x + 42, y + 6],
          [x + 35, y + 14],
          [x + 16, y + 14],
        ],
        R[2],
        W[0],
      );
    }
    for (let j = 0; j < 3; j++) {
      const a = 150 + j * 8;
      p.rect(a, y, 7, 39, R[0]);
      p.rect(a + 2, y, 4, 39, R[2]);
      p.rect(a + 3, y, 2, 39, R[4]);
    }
    p.rect(119, y, 6, 38, T[1]);
    p.rect(120, y, 1, 38, T[3]);
  }
  for (let n = 0; n < 3; n++) arch(p, 209, 35 + n, 65 - n * 2, 40 - n, [K, C[3], T[1]][n], 25);
  for (let i = -3; i <= 3; i++) p.rect(209 + 6 * i, 47, 1, 24, T[2]);
  star(p, 209, 56, 15);
  p.rect(35, 330, 221, 70, K);
  p.rect(37, 330, 217, 68, C[2]);
  p.rect(118, 330, 4, 68, T[1]);
  for (const a of [70, 151, 222]) {
    arch(p, a, 332, a === 151 ? 83 : 43, 66, K, 19);
    arch(p, a, 334, a === 151 ? 79 : 39, 61, 'ed873a', 17);
    for (let i = -1; i < 2; i++) p.rect(a + 12 * i, 337, 2, 60, K);
    p.rect(a - 21, 363, 43, 2, K);
    p.oval(a + 6, 356, 3, 4, G[4]);
  }
  p.box(89, 346, 125, 20, K, 5);
  p.box(91, 347, 121, 18, R[1], 4);
  p.box(92, 348, 118, 9, R[2], 4);
  p.rect(97, 349, 107, 2, R[4]);
  for (let j = 0; j < 12; j++) p.oval(99 + 9 * j, 361, 2, 1, G[4]);
  for (const x of [40, 91, 206, 230]) {
    p.rect(x, 389, 21, 12, W[1]);
    p.rect(x + 1, 390, 19, 9, R[2]);
    vines(p, x, 383, 5, 4, x);
  }
  p.rect(111, 398, 90, 3, C[4]);
  p.rect(107, 401, 98, 3, C[2]);
  return p;
}
export function street() {
  const p = new P(1060, 354);
  const r = random(713);
  // Cable-stayed bridge and low-rise neighbors
  for (const x of [186, 872]) {
    p.rect(x, 8, 6, 194, '604264');
    for (let i = 0; i < 8; i++)
      for (const d of [-1, 1]) p.line(x, 16 + i * 8, x + d * (95 - i * 10), 115, 'ed9e8b');
  }
  p.rect(0, 114, 1060, 9, '644467');
  p.rect(0, 114, 1060, 2, 'ffc596');
  for (let x = 0; x < 1050; ) {
    const w = 84 + Math.floor(r() * 55),
      y = 117 + Math.floor(r() * 87);
    p.rect(x, y, w, 285 - y, K);
    p.rect(x + 2, y + 2, w - 5, 281 - y, x % 2 ? 'c37e76' : 'd29385');
    p.rect(x + 6, y - 12, 25, 13, '784359');
    for (let i = 0; i < 3; i++) {
      if (y + i * 45 + 40 > 276) break;
      bay(p, x + 10, y + 6 + i * 45, w - 22, 35, i + x);
    }
    vines(p, x + 16, y + 1, 5, 28, x + 2);
    x += w;
  }
  p.rect(0, 278, 1060, 76, '563958');
  p.rect(0, 278, 1060, 21, 'ed9c76');
  p.rect(0, 300, 1060, 3, C[3]);
  for (let i = 0; i < 4000; i++) {
    const x = Math.floor(r() * 1060),
      y = Math.floor(r() * 21);
    p.rect(x, 278 + y, 2, 1, r() > 0.55 ? C[3] : C[1]);
  }
  for (let i = 0; i < 1060; i += 40) p.rect(i, 329, 20, 2, 'ffbf71');
  for (let i = 0; i < 6; i++)
    p.poly(
      [
        [306 + 14 * i, 305],
        [313 + 14 * i, 305],
        [285 + i * 14, 352],
        [278 + i * 14, 352],
      ],
      'ffc99d',
    );
  for (const a of [46, 171, 288, 395, 698, 816, 972])
    tree(p, a, 288, a % 2 ? 87 : 65, a === 395 || a === 816, a);
  for (let x = 75; x < 1050; x += 164) {
    p.rect(x, 231, 3, 59, K);
    p.rect(x - 2, 279, 7, 13, K);
    p.box(x - 4, 222, 11, 15, K);
    p.rect(x - 3, 224, 9, 10, G[2]);
    p.rect(x - 2, 224, 6, 9, G[4]);
  }
  return p;
}
export function taxi() {
  const p = new P(70, 38);
  p.poly(
    [
      [2, 27],
      [4, 17],
      [13, 15],
      [21, 6],
      [44, 6],
      [54, 16],
      [65, 18],
      [68, 29],
      [4, 29],
    ],
    G[2],
    K,
  );
  p.rect(29, 2, 10, 4, C[4]);
  p.poly(
    [
      [17, 15],
      [22, 8],
      [42, 8],
      [51, 15],
    ],
    T[1],
    K,
  );
  p.rect(31, 7, 2, 9, K);
  p.rect(5, 20, 60, 3, G[1]);
  p.rect(59, 20, 6, 3, G[4]);
  for (const x of [15, 53]) {
    p.oval(x, 29, 6, 6, K);
    p.oval(x, 29, 3, 3, C[2]);
  }
  return p;
}
