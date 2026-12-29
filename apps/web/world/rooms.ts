import {
  Pixels as P,
  gold as G,
  sea as T,
  ink as K,
  oak as W,
  coral as R,
  cream as C,
} from '../../../assets/src/pixels';
import { random, star, vines } from './art';
import type { Place } from '../../../packages/shared';
export function interior(room: Place) {
  const w = room.w * 32,
    h = room.h * 32,
    X = h,
    Y = 167,
    studio = room.kind === 'studio',
    r = random(room.tier * 7);
  const p = new P(w + h + 2, Math.ceil((w + h) / 2) + Y + 280);
  const amber = ['ec9752', 'ef9f5a', 'ea8e51', 'f5a95d', 'ed9551'];
  // Axes u and v in half-tile lengths give a continuous diamond and a cut floor slab.
  for (let x = -h; x < w; x++) {
    const y = Y - 16 + Math.floor(Math.abs(x) / 2);
    const bottom = Y - 16 + Math.min(w - Math.ceil(x / 2), h + Math.floor(x / 2));
    const side = x < w - h;
    const u = side ? x + h : w - x;
    const xx = x + X;
    p.rect(xx, bottom, 1, 300, K);
    p.rect(xx, bottom + 2, 1, 21, side ? T[1] : T[2]);
    p.rect(xx, bottom + 2, 1, 2, T[3]);
    if (u % 16 === 0) p.rect(xx, bottom + 4, 1, 19, T[0]);
    p.rect(xx, bottom + 25, 1, 275, side ? 'bf5b54' : 'ef9667');
    for (let i = 0; i < 3; i++) {
      const n = bottom + 36 + i * 90;
      if (u % 64 >= 6 && u % 64 < 58) {
        p.rect(xx, n, 1, 69, T[0]);
        p.rect(xx, n + 2, 1, 64, T[2]);
        if (u % 64 >= 10 && u % 64 < 54 && u % 16 > 1) {
          p.rect(xx, n + 6, 1, 57, side ? '834257' : 'ab5652');
          p.rect(xx, n + 10, 1, 23, side ? 'c86445' : 'f89759');
          p.rect(xx, n + 38, 1, 20, G[1]);
        }
      }
      if (u % 64 >= 3 && u % 64 <= 61) {
        p.rect(xx, n - 3, 1, 16, K);
        p.rect(xx, n - 2, 1, 14, R[1]);
        p.rect(xx, n - 2, 1, 10, u % 16 ? R[2] : R[3]);
        p.rect(xx, n - 2, 1, 1, R[4]);
      }
    }
    for (let v = y; v <= bottom; v++) {
      const a = (v - Y + 16) * 2 + x,
        b = (v - Y + 16) * 2 - x;
      const board = Math.floor((a + 2 * w) / 17),
        end = (b + board * 29) % 119,
        edge = (a + 2 * w) % 17;
      let color = amber[(board * 7 + Math.floor((b + board * 29) / 119)) % 5];
      if (edge <= 1 || end < 2) color = 'ce7546';
      else if (edge === 2 || end === 3) color = 'ffc26e';
      else if (r() < 0.016) color = 'db8148';
      if (a < 26 || b < 24) color = edge <= 1 ? 'a55040' : 'c77647';
      if (((a > 45 && a < 89) || (a > 100 && a < 141)) && b > 30 && b < 143 && b % 55 > 5)
        color = edge <= 1 ? 'dd8542' : 'ffbc63';
      p.point(xx, v, color);
    }
    p.rect(xx, bottom, 1, 2, W[1]);
  }
  for (const d of [-1, 1]) {
    const len = d > 0 ? w : h,
      windowEnd = room.tier >= 2 ? 122 : 75;
    for (let i = 0; i < len; i++) {
      const x = X + i * d,
        y = Y - 16 + Math.floor(i / 2),
        wall = d < 0 ? (studio ? 'f08c5b' : 'ffd197') : studio ? 'bf4948' : 'e86551';
      if (i <= windowEnd) {
        if (i % 38 < 5 || i === windowEnd) {
          p.rect(x, y - 134, 1, 135, K);
          p.rect(x, y - 133, 1, 132, i % 38 === 1 ? T[3] : T[1]);
        }
        const curve = Math.round(30 * Math.sqrt(Math.max(0, 1 - (((i % 76) - 38) / 38) ** 2)));
        for (const pos of [34, 80, 99 + curve]) {
          p.rect(x, y - pos, 1, 5, T[0]);
          p.rect(x, y - pos + 1, 1, 2, T[2]);
        }
      } else {
        p.rect(x, y - 137, 1, 138, wall);
        if (i < windowEnd + 9) p.rect(x, y - 132, 1, 124, T[1]);
        if (i >= len - 5) p.rect(x, y - 134, 1, 137, i === len - 1 ? K : C[2]);
      }
      p.rect(x, y - 145, 1, 14, T[0]);
      p.rect(x, y - 143, 1, 8, T[2]);
      p.rect(x, y - 142, 1, 2, T[4]);
      p.rect(x, y - 9, 1, 10, K);
      p.rect(x, y - 8, 1, 6, i <= windowEnd ? T[1] : W[2]);
      p.rect(x, y - 8, 1, 1, i <= windowEnd ? T[3] : W[4]);
    }
  }
  for (let a = 0; a < 42; a++) {
    const x = X + w - 56 + a,
      y = Y - 16 + Math.floor((w - 56 + a) / 2);
    p.rect(x, y - 94, 1, 95, K);
    p.rect(x, y - 92, 1, 92, T[2]);
    if (a > 2 && a < 39) p.rect(x, y - 88, 1, 89, T[0]);
    if (a >= 5 && a < 37) {
      p.rect(x, y - 86, 1, 86, T[1]);
      p.rect(x, y - 82, 1, 44, T[0]);
      p.rect(x, y - 33, 1, 28, T[0]);
    }
    if (a >= 7 && a < 35) {
      p.rect(x, y - 80, 1, 40, T[1]);
      p.rect(x, y - 31, 1, 25, T[1]);
    }
  }
  const x = X + w - 35,
    y = Y - 16 + Math.floor((w - 35) / 2);
  star(p, x, y - 65, 8);
  p.box(x - 15, y - 43, 5, 12, K);
  p.rect(x - 14, y - 42, 3, 10, G[2]);
  p.rect(x - 13, y - 40, 8, 3, G[3]);
  if (room.tier > 1) {
    // Open-air side, balustrade and a trailing planter.
    for (let i = h - 66; i < h; i++) {
      const x = X - i,
        y = Y - 16 + Math.floor(i / 2);
      p.rect(x, y - 155, 1, 146, '');
      if (i % 10 < 3) p.rect(x, y - 37, 1, 32, T[0]);
      p.rect(x, y - 40, 1, 6, T[1]);
      p.rect(x, y - 40, 1, 2, T[3]);
    }
    vines(p, X - h + 20, Y + h / 2 - 60, 5, 29);
  }
  return p;
}
