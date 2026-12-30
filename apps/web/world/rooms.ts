import {
  Pixels as P,
  ink as K,
  gold as G,
  sea as T,
  cream as C,
  coral as R,
  oak as W,
  moss as M,
} from '../../../assets/src/pixels';
import { random, star, sky } from './art';
import type { Place } from '../../../packages/shared';

// The same 2:1 axes define the collision grid, timber seams, wall pattern and window reveals.
// Extra wall and joinery continue past the viewport, with no exposed outside of the building.
export const surround = 240;
export const ceiling = 330;
const round = Math.round,
  floor = Math.floor;

function bookcase(a: P, x: number, y: number, w: number, studio: boolean) {
  const r = random(395);
  a.rect(x - 2, y + 2, w + 4, 63, 'a96045');
  a.rect(x, y, w, 62, K);
  a.rect(x + 2, y + 2, w - 4, 57, W[2]);
  const spines = ['195456', '3e9691', 'd45340', 'f2b64f', 'ffda91', '94444b', '597583'];
  for (let row = 0; row < 3; row++) {
    const yy = y + 4 + row * 18;
    a.rect(x + 4, yy, w - 8, 16, W[0]);
    a.rect(x + 4, yy + 3, w - 8, 13, '733741');
    for (let k = x + 6; k < x + w - 9; ) {
      if ((k > x + w * 0.6 && row === 1) || (row === 2 && k < x + 19)) {
        k += 5;
        continue;
      }
      const width = 2 + floor(r() * 4),
        h = 7 + floor(r() * 8);
      const c = spines[floor(r() * spines.length)];
      a.rect(k, yy + 16 - h, width, h, c);
      a.rect(k, yy + 16 - h, width, 1, C[3]);
      if (r() > 0.3) a.rect(k, yy + 13, width, 1, W[1]);
      k += width + 1;
    }
    a.rect(x + 2, yy + 16, w - 4, 1, W[4]);
    a.rect(x + 1, yy + 17, w - 2, 1, K);
  }
  a.rect(x - 1, y - 2, w + 2, 4, K);
  a.rect(x, y - 1, w, 2, W[4]);
  a.rect(x - 1, y + 58, w + 2, 4, K);
  a.rect(x, y + 58, w, 2, W[4]);
  const xx = x + w - 15;
  a.rect(xx - 6, y + 26, 11, 11, K);
  a.rect(xx - 5, y + 27, 9, 9, C[4]);
  a.rect(xx - 4, y + 28, 7, 7, T[2]);
  star(a, xx, y + 31, 3);
  if (!studio) {
    a.oval(x + 12, y + 48, 4, 5, T[3]);
    a.rect(x + 10, y + 41, 5, 4, T[4]);
  }
}
function vista(a: P, x: number, y: number, w: number) {
  a.rect(x - 2, y + 2, w + 4, 43, '84393a');
  a.rect(x, y, w, 42, K);
  a.rect(x + 1, y + 1, w - 2, 40, W[4]);
  a.rect(x + 3, y + 3, w - 6, 36, C[4]);
  a.rect(x + 5, y + 5, w - 10, 32, 'e6785a');
  a.oval(x + floor(w * 0.59), y + 17, 7, 7, G[4]);
  for (let i = 5; i < w - 5; i++) {
    const edge = round(22 + Math.sin(i * 0.27) * 3);
    a.rect(x + i, y + edge, 1, 37 - edge, 'a44855');
    const shore = round(25 + Math.sin(i * 0.18 + 0.5) * 3);
    a.rect(x + i, y + shore, 1, 37 - shore, T[1]);
    a.rect(x + i, y + 30, 1, 7, T[3]);
    if (i % 6 < 4) a.point(x + i, y + 31 + (i % 3), C[3]);
  }
  for (let j = 0; j < 3; j++)
    a.path(
      [
        [x + 7 + j * 6, y + 11 + j],
        [x + 9 + j * 6, y + 13 + j],
        [x + 11 + j * 6, y + 11 + j],
      ],
      K,
    );
}
function door(a: P, end: number) {
  const x = end - 48,
    y = 59;
  a.rect(x - 4, y + 1, 52, 103, '884036');
  a.rect(x - 2, y - 1, 50, 104, K);
  a.rect(x, y, 46, 103, W[2]);
  a.rect(x + 1, y + 1, 44, 3, W[4]);
  a.rect(x + 2, y + 5, 42, 98, K);
  a.rect(x + 5, y + 7, 36, 93, T[1]);
  a.rect(x + 6, y + 8, 34, 92, T[2]);
  for (const [dy, height] of [
    [45, 48],
    [12, 28],
  ]) {
    a.rect(x + 9, y + dy, 28, height, T[0]);
    a.rect(x + 10, y + dy + 1, 26, height - 2, T[3]);
    a.rect(x + 11, y + dy + 2, 24, height - 4, T[1]);
    a.rect(x + 12, y + dy + 4, 22, height - 7, T[2]);
  }
  a.oval(x + 23, y + 26, 9, 10, T[0]);
  a.oval(x + 23, y + 26, 8, 9, G[1]);
  a.oval(x + 23, y + 26, 6, 7, T[1]);
  star(a, x + 23, y + 26, 6, G[3]);
  a.rect(x + 6, y + 54, 6, 14, K);
  a.rect(x + 7, y + 55, 4, 12, G[1]);
  a.box(x + 7, y + 56, 11, 5, K);
  a.rect(x + 8, y + 57, 9, 2, G[3]);
  a.rect(x + 8, y + 63, 2, 3, K);
  for (const y of [82, 129]) a.rect(x + 40, y, 3, 8, G[1]);
  a.rect(x - 2, 159, 50, 3, W[0]);
  a.rect(x - 2, 158, 50, 1, C[2]);
}
function hangingPlant(a: P, x: number, y: number) {
  for (let d = -1; d <= 1; d += 2) a.line(x, y - 17, x + d * 8, y, K);
  a.box(x - 8, y, 16, 10, K, 2);
  a.rect(x - 6, y + 2, 12, 7, 'df7041');
  a.rect(x - 8, y + 1, 16, 2, C[2]);
  const r = random(7893);
  for (let i = 0; i < 7; i++) {
    const u = x - 10 + i * 3,
      v = y - 5 + round(r() * 5),
      length = round(r() * 19) + 5;
    for (let j = 0; j < length; j += 4) {
      const leaf = u + round(Math.sin(j * 0.3) * 2);
      a.oval(leaf, v + j, 3, 3, '2b3431');
      a.oval(leaf, v + j - 1, 2, 2, i % 2 ? M[2] : '47733d');
      a.rect(leaf - 1, v + j - 2, 2, 2, j % 3 ? M[3] : M[4]);
    }
  }
}
function wallTexture(len: number, right: boolean, studio: boolean, windows: number, tier: number) {
  const a = new P(len + surround, 162);
  const base = right ? (studio ? 'ae4641' : 'cf6548') : studio ? 'ffb16b' : 'ffd998';
  a.rect(0, 0, a.w, 162, base);
  for (let i = 0; i < a.w; i += 10) {
    a.rect(i, 0, 1, 129, right ? 'b85643' : 'efbc80');
    a.rect(i + 1, 0, 1, 129, right ? 'e37350' : 'ffe2a1');
    for (let j = 8 + (i % 20); j < 128; j += 20) {
      a.rect(i + 5, j, 1, 3, right ? 'ec895c' : 'ecaf71');
      a.rect(i + 4, j + 1, 3, 1, right ? 'ec895c' : 'ecaf71');
    }
  }
  // Walnut panels and brass rails.
  a.rect(0, 122, a.w, 40, W[0]);
  for (let i = 0; i < a.w; i += 22) {
    a.rect(i + 1, 126, 21, 29, right ? '9b4634' : 'b65d38');
    a.rect(i + 3, 129, 16, 23, '71313a');
    a.rect(i + 4, 130, 14, 21, right ? 'a54c33' : 'b95537');
    a.rect(i + 4, 150, 15, 1, W[3]);
  }
  for (const [y, c] of [
    [122, K],
    [123, W[4]],
    [124, W[3]],
    [155, K],
    [156, W[4]],
    [157, W[2]],
    [161, K],
  ] as const)
    a.rect(0, y, a.w, 1, c);
  if (!studio && tier === 3) {
    for (let y = 0; y < 121; y += 10) {
      for (let x = (y % 20) * 1.15 - 22; x < len; x += 23) {
        a.rect(x, y, 23, 10, right ? '7f3d44' : 'bf795e');
        a.rect(x + 1, y, 22, 9, right ? (x % 2 ? 'b55845' : 'b35a4a') : x % 2 ? 'df9267' : 'efad78');
        a.rect(x + 1, y, 22, 1, right ? 'db8262' : 'ffd89e');
      }
    }
  }
  const e = windows;
  // Glazing is transparent only inside the frames. A fixed city is painted behind them.
  a.rect(0, 6, e + 6, 137, K);
  a.rect(0, 8, e + 4, 133, T[1]);
  a.rect(0, 10, e + 2, 129, T[3]);
  a.rect(0, 13, e, 124, K);
  for (let i = 6; i < e - 3; i++) {
    const k = (i - 4) % 32;
    if (k === 0 || k >= 29) {
      a.rect(i, 14, 1, 122, k === 29 ? T[3] : T[0]);
      continue;
    }
    a.rect(i, 16, 1, 118, '');
    for (const j of [53, 112]) {
      a.rect(i, j, 1, 4, T[0]);
      a.point(i, j + 3, T[3]);
    }
  }
  a.rect(2, 11, 2, 126, T[3]);
  a.rect(0, 135, e + 7, 7, K);
  a.rect(0, 136, e + 6, 2, C[3]);
  a.rect(0, 138, e + 5, 2, W[3]);
  // Folded curtains pulled to the outer jamb.
  for (let j = 8; j < 140; j++) {
    const width = round(6 + Math.abs(j - 90) * 0.18);
    for (let i = 0; i < width; i++) {
      const col =
        j >= 86 && j <= 90 ? G[2] : ['166466', '174652', '237b76', '39a58b', '62c59a', '349581'][i % 6];
      a.point(e + 5 - i, j, i === width - 1 || !i || j === 86 || j === 91 ? T[0] : col);
    }
  }
  if (!right) {
    const available = len - e - 16;
    const width = Math.min(74, available - 25);
    if (!studio) bookcase(a, len - width - 28, 52, width, studio);
    if (!studio && available > 130) vista(a, e + 16, 65, 38);
    if (tier === 2 && !studio) {
      for (let i = 5; i < e - 2; i++) {
        a.rect(i, 94, 1, 4, T[0]);
        a.rect(i, 94, 1, 1, C[2]);
        if (i % 12 < 2) a.rect(i, 97, 1, 36, T[1]);
        a.rect(i, 123, 1, 11, W[3]);
        if (i % 14 === 0) a.rect(i, 123, 1, 11, W[0]);
      }
      for (let i = 16; i < e - 9; i += 32) {
        a.box(i - 7, 115, 15, 14, K, 2);
        a.rect(i - 5, 116, 11, 11, R[2]);
        a.rect(i - 6, 117, 13, 2, C[3]);
        for (let j = -1; j <= 1; j++) {
          a.oval(i + j * 5, 111 + j * 2, 5, 6, M[1]);
          a.oval(i + j * 5, 109 + j * 2, 4, 4, M[2]);
          a.oval(i + j * 5, 107 + j * 2, 3, 3, M[3]);
          a.oval(i + j * 5, 106 + j * 2, 2, 2, j === 0 ? G[3] : R[3]);
        }
      }
    }
    hangingPlant(a, e - 15, 70);
  } else {
    const avail = len - 54 - e - 12;
    if (avail > 29) vista(a, e + 10 + floor(Math.max(0, avail - 44) / 2), 46, Math.min(44, avail));
    if (avail > 103) {
      a.rect(e + 12, 47, 15, 3, W[0]);
      hangingPlant(a, e + 19, 66);
    }
    door(a, len);
  }
  for (let i = len; i < a.w; i += 18) {
    a.rect(i, 0, 18, 162, K);
    a.rect(i + 2, 0, 15, 162, '77333a');
    a.rect(i + 2, 0, 2, 162, W[2]);
    a.rect(i + 6, 0, 7, 162, '592435');
  }
  return a;
}
// A slatted oak book rail along each near wall, with rooted plants in the recesses.
function planter(p: P, x: number, y: number, d: number) {
  const r = random(185 + d);
  for (let i = 0; i < 86; i++) {
    const z = y + floor(i / 2),
      u = x + d * i;
    p.rect(u, z, 1, 30, K);
    p.rect(u, z + 2, 1, 15, '492036');
    p.rect(u, z + 17, 1, 2, '231c32');
    p.rect(u, z + 19, 1, 3, W[2]);
    p.rect(u, z + 22, 1, 5, W[0]);
    p.rect(u, z + 26, 1, 1, W[3]);
  }
  for (let i = 0; i < 30; i++) {
    const u = x + d * round(r() * 74),
      v = y + round(Math.abs(u - x) / 2) + 9;
    let xx = u,
      yy = v;
    const slope = r() - 0.5,
      drop = i % 5 === 0;
    for (let j = 0, n = round(r() * 7) + 3; j < n; j++) {
      xx += slope * 4;
      yy += drop ? 3 : -3;
      const leaf = xx + (j % 2 === 0 ? -2 : 2);
      p.rect(xx, yy, 1, 4, '20343c');
      p.oval(leaf, yy, 4, 4, '1d2438');
      p.oval(leaf, yy - 1, 3, 3, i % 3 ? '28514b' : '34705d');
      p.line(xx, yy, leaf, yy - 3, i % 2 ? '55985a' : '86ad5b');
    }
    if (i % 6 === 0) {
      p.oval(xx, yy, 3, 3, 'd85b4b');
      p.rect(xx - 1, yy - 2, 3, 2, 'ffb660');
    }
  }
}
export function interior(room: Place) {
  const Wd = room.w * 32,
    H = room.h * 32,
    X = H + surround,
    Y = ceiling - 16,
    studio = room.kind === 'studio';
  const p = new P(Wd + H + 2 * surround, Y + (Wd + H) / 2 + surround + 80);
  const r = random(815 + room.tier);
  const windows = room.tier === 1 ? (studio ? 100 : 68) : room.tier === 2 ? 132 : 164;
  const city = sky(730, 360, 0);
  const sunOffset = 286;
  const planks = studio
    ? ['cb885f', 'd69162', 'd68e61', 'db9466', 'd68c5b']
    : ['edac71', 'f2b575', 'f4b97f', 'efaf76', 'edaa72'];
  const left = wallTexture(H, false, studio, windows, room.tier),
    right = wallTexture(Wd, true, studio, windows, room.tier);
  for (let x = -H - surround; x < Wd + surround; x++) {
    const xx = X + x,
      k = Math.abs(x),
      ya = Y + Math.floor(k / 2);
    const wall = x < 0 ? left : right;
    p.rect(xx, 0, 1, ya, '663243');
    for (let y = ya - 162; y < ya; y++) {
      const c = wall.data[(y - ya + 162) * wall.w + k];
      const by = y - Y + 167;
      p.data[y * p.w + xx] = c || city.data[by * city.w + sunOffset + x];
    }
    for (let i = 0; i < 3; i++) {
      const yy = ya - 163 - i * 12;
      p.rect(xx, yy - 11, 1, 11, i === 0 ? 'aa5537' : '743440');
      p.point(xx, yy - 2, W[3]);
      p.point(xx, yy, K);
    }
    const bottom = Y + Math.min(Wd - Math.ceil(x / 2), H + Math.floor(x / 2));
    for (let y = ya; y < bottom; y++) {
      const u = 2 * (y - Y) + x,
        v = 2 * (y - Y) - x;
      const row = floor((u + 1) / 26),
        off = v + row * 43 + 500;
      const edge = (u + 27) % 26,
        end = off % 125;
      const light = u > 21 && u < 170 && v > 8 && v < 2 * windows - 12 && (v + 6) % 64 > 8 && u % 83 > 6;
      let c = planks[(row * 17 + floor(off / 125) * 3) % 5];
      if (r() < 0.013) c = 'dc955f';
      if (edge < 2 || end < 2) c = 'c67a53';
      else if (edge === 2 || end === 3) c = 'ffd697';
      if (light) c = edge < 2 || end < 2 ? 'df9655' : edge === 2 ? 'fff1b3' : row % 2 ? 'ffd992' : 'ffcf83';
      if (u < 18 || v < 12) c = edge < 2 || end < 2 ? '8c4b3d' : u < 6 || v < 6 ? '9b543f' : 'c98053';
      const band = Math.min(2 * Wd - u, 2 * H - v);
      if (band < 9) c = band < 4 ? W[0] : band < 7 ? W[3] : C[3];
      p.point(xx, y, c);
    }
    // The broad sill in the foreground is a continuous built-in, not the outside of a floating floor.
    const start = Math.max(ya, bottom);
    const b = Math.abs(x - Wd + H);
    p.rect(xx, start, 1, p.h, '412034');
    for (let z = 0; z < Math.min(44, p.h - start); z++) {
      const j = (b + z) % 32;
      const color =
        z < 2
          ? K
          : z < 5
            ? W[4]
            : z < 14
              ? j === 0
                ? W[1]
                : W[2]
              : z < 17
                ? W[0]
                : z === 17
                  ? C[2]
                  : z < 23
                    ? W[2]
                    : z < 26
                      ? K
                      : z === 28
                        ? '985042'
                        : b % 28 === 0
                          ? '391c31'
                          : '693040';
      p.point(xx, start + z, color);
    }
    for (let i = 45; i < 240; i++) {
      const u = b % 42;
      const c =
        i === 45 || i === 96
          ? K
          : i === 46 || i === 95
            ? '8f4943'
            : i > 46 && i < 95
              ? u < 2
                ? '301c30'
                : u < 4
                  ? '87413d'
                  : u < 7
                    ? '61303b'
                    : '502639'
              : i % 20 === 0
                ? '53293b'
                : '3c2033';
      p.point(xx, start + i, c);
    }
  }
  for (const d of [-1, 1]) {
    const edge = d < 0 ? H : Wd;
    planter(p, X + d * (edge + 15), Y + edge / 2 + 36, -d);
  }
  return p;
}
