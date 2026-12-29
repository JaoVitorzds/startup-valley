import {
  Pixels as P,
  sea as T,
  gold as G,
  cream as C,
  coral as R,
  oak as W,
  moss as M,
  ink as K,
  type Pair,
} from '../../../assets/src/pixels';
import map from '../../../packages/content/lobby.json';
export function random(seed = 417) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function star(p: P, x: number, y: number, r: number, c = G[3]) {
  const pts: Pair[] = [];
  for (let k = 0; k < 8; k++) {
    let a = (k * Math.PI) / 4,
      d = k % 2 ? r * 0.32 : r;
    pts.push([x + Math.round(d * Math.cos(a)), y + Math.round(d * Math.sin(a))]);
  }
  p.poly(pts, c);
}
export function sky(w = 1120, h = 720, level = 0) {
  const p = new P(w, h),
    r = random(411 + level),
    y0 = 128 + level * 20;
  const colors = ['a778b0', 'ce82aa', 'e888a3', 'fa9390', 'ffa687', 'ffbc87', 'ffd48e', 'ffe6ac'];
  for (let y = 0; y <= h; y++) p.rect(0, y, w, 1, colors[Math.min(7, Math.floor((y * 8) / (y0 + 38)))]);
  for (let i = 0; i < 88; i++) {
    const x = Math.floor(w * r()),
      y = Math.floor(y0 * r()),
      c = ['ffb387', 'ffcc8e', 'ffda99'][i % 3];
    for (let j = 0; j < 6; j++)
      p.oval(x + j * 8, y - j * 2, 7 + Math.floor(r() * 16), Math.floor(r() * 5), c);
  }
  p.oval(w / 2 - 113, y0 - 12, 21, 21, 'fff3ad');
  for (let i = 0; i < 4; i++) p.rect(w / 2 - 136, y0 - 11 + i * 5, 50, 1, 'ffce83');
  for (let l = 0; l < 6; l++) {
    const dark = ['cb84a1', 'ad76a3', '9269a0', '72578c', '594772', '40375c'][l],
      lite = ['e599a3', 'd38cad', 'b583b2', '996e9f', '7a5c87', '694b70'][l];
    for (let x = -15; x < w; ) {
      const ww = 9 + Math.floor(r() * (19 + l * 9)),
        y = y0 + l * (l < 4 ? 26 : 47) - Math.floor(r() * (24 + l * 16)),
        side = Math.floor(ww * 0.29);
      p.rect(x, y, ww, h - y, dark);
      p.rect(x + side, y, ww - side, h - y, lite);
      p.rect(x + side + 2, y - 3, ww / 3, 3, dark);
      if (r() < 0.32) {
        p.rect(x + 4, y - 17, 2, 18, dark);
        p.rect(x + 3, y - 10, 4, 4, dark);
        p.rect(x + 4, y - 18, 1, 1, C[4]);
      }
      for (let a = side + 3; a < ww - 2; a += 4 + l)
        for (let b = 5; b < 170; b += 6 + l)
          if (r() > 0.15)
            p.rect(x + a, y + b, 2 + l / 2, 3, r() > 0.79 ? (l > 2 ? 'ffd289' : 'ffc995') : dark);
      x += ww + Math.floor(3 * r());
    }
  }
  return p;
}
export function vines(p: P, x: number, y: number, n = 5, len = 34, seed = 30) {
  const r = random(seed);
  for (let i = 0; i < n; i++) {
    let a = x + i * 5,
      b = y - 3,
      h = 5 + Math.floor(r() * len);
    p.line(a, b, a, b + h, M[0]);
    for (let j = 0; j < h; j += 4) {
      const d = j % 8 ? 1 : -1,
        cx = a + d * 2,
        cy = b + j;
      p.oval(cx, cy, 4, 3, M[0]);
      p.oval(cx, cy, 3, 2, M[1]);
      p.line(cx - 2 * d, cy - 2, cx + d * 2, cy, M[3]);
      p.line(cx + 2 * d, cy, cx + 3 * d, cy + 3, M[2]);
      p.point(cx, cy - 2, M[4]);
    }
  }
}
export function pendant(p: P, x: number, y: number) {
  p.rect(x - 1, 0, 3, y, K);
  p.rect(x, 0, 1, y, G[1]);
  p.box(x - 4, y - 8, 9, 12, K);
  p.rect(x - 2, y - 7, 4, 8, G[2]);
  p.rect(x - 1, y - 7, 1, 8, G[4]);
  for (let i = 0; i < 3; i++) p.oval(x, y + 11, 15 - i, 13 - i, [K, G[0], G[2]][i]);
  p.oval(x - 5, y + 10, 6, 10, G[1]);
  p.oval(x + 6, y + 9, 3, 9, G[3]);
  p.rect(x + 5, y + 3, 2, 7, G[4]);
  p.rect(x - 16, y + 11, 33, 15, '');
  p.oval(x, y + 11, 16, 3, K);
  p.oval(x, y + 11, 14, 2, G[3]);
  p.oval(x, y + 11, 9, 1, 'fff6bf');
}
export function arch(p: P, x: number, y: number, w: number, h: number, c: string, ry = w / 2) {
  for (let i = 0; i < ry; i++) {
    const half = Math.round((w / 2) * Math.sqrt(1 - (1 - i / ry) ** 2));
    p.rect(x - half, y + i, 2 * half + 1, 1, c);
  }
  p.rect(x - Math.floor(w / 2), y + ry, w + 1, h - ry, c);
}
export function lobbyBase() {
  const p = new P(896, 810),
    X = 448,
    Y = 160,
    r = random();
  // Two-tone ceramic with speckled glaze and occasional inlay
  for (let i = -1; i < 20; i++)
    for (let j = -1; j < 20; j++) {
      const a = X + (i - j) * 32,
        b = Y + (i + j) * 16;
      const light = i < 13 && j < 13 ? map.layers[0].data![j * 13 + i] === 1 : (i + j) % 2 === 0;
      const c = light ? ['ffe3ba', 'ffe6c1', 'ffdfb1'] : ['f2b78a', 'f7c095', 'f1b483'];
      p.poly(
        [
          [a, b - 16],
          [a + 32, b],
          [a, b + 16],
          [a - 32, b],
        ],
        c[Math.floor(r() * 3)],
        'ffd19e',
      );
      for (let k = 0; k < 20; k++) {
        const u = Math.floor(r() * 30) - 15,
          v = Math.floor(r() * 30) - 15;
        p.rect(a + u - v, b + (u + v) / 2, 1 + (k % 2), 1, light ? 'ffdaa8' : 'fac89b');
      }
    }
  // Matte ochre shadows hugging the sill
  for (const d of [-1, 1]) {
    for (let k = 0; k < 417; k++) {
      const x = X + k * d,
        y = Y + Math.round(k / 2) - 16;
      p.rect(x, y - 200, 1, 204, '');
      p.rect(x, y - 21, 1, 26, T[0]);
      p.rect(x, y - 19, 1, 21, T[2]);
      p.rect(x, y - 15, 1, 3, T[3]);
      p.rect(x, y - 5, 1, 2, T[1]);
      if (k % 64 < 8) {
        p.rect(x, y - 198, 1, 180, K);
        if (k % 64 > 0 && k % 64 < 7) p.rect(x, y - 198, 1, 179, k % 64 < 3 ? T[3] : T[1]);
      }
      for (const t of [52, 111, 151]) {
        p.rect(x, y - t, 1, 5, T[0]);
        p.rect(x, y - t + 1, 1, 2, T[2]);
      }
      const curve = Math.round(31 * Math.sqrt(1 - (((k % 64) - 32) / 32) ** 2));
      p.rect(x, y - 112 - curve, 1, 5, T[0]);
      p.rect(x, y - 111 - curve, 1, 2, T[2]);
      p.rect(x, y - 163, 1, 16, K);
      p.rect(x, y - 161, 1, 12, T[1]);
      p.rect(x, y - 160, 1, 3, T[3]);
      if (k % 64 > 7 && k % 64 < 13) p.rect(x, y - 110, 1, 57, 'ffd99c');
    }
  }
  // Portal set back in a cut corner, tiled jambs and brass lift trim
  const base = Y + 54;
  p.rect(X - 97, base - 204, 195, 205, 'f3ac80');
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 13; j++) {
      p.rect(
        X - 97 + i * 15,
        base - 194 + j * 15,
        14,
        14,
        j >= 11 ? R[2 + ((i + j) % 2)] : ['ffd3a1', 'ffcf9a', 'ffc895'][Math.floor(r() * 3)],
      );
    }
  for (let n = 0; n < 4; n++) {
    arch(p, X, base - 143 + n, 75 - n * 2, 80, [K, T[1], G[3], T[1]][n], 32);
    arch(p, X, base - 110 + n, 143 - n * 2, 110 - n, [K, T[1], G[3], T[1]][n], 22);
  }
  star(p, X, base - 122, 13);
  for (const d of [-1, 1]) {
    const x = X + 34 * d;
    for (let i = 0; i < 5; i++) arch(p, x, base - 78 + i, 55 - i * 2, 79 - i, [K, T[3], T[4], T[0], K][i], 9);
    for (let i = 0; i < 3; i++) arch(p, x, base - 100 + i, 39 - i * 2, 19 - i, [K, G[2], '702934'][i], 17);
    for (let t = -3; t < 4; t++) {
      const a = t * 0.45;
      p.line(
        x + 14 * Math.sin(a),
        base - 83 - 14 * Math.cos(a),
        x + 11 * Math.sin(a),
        base - 83 - 11 * Math.cos(a),
        G[3],
      );
    }
    p.oval(x, base - 83, 4, 2, G[2]);
    p.line(x, base - 83, x + 7 * d, base - 92, G[4]);
    const lamp = X + d * 84;
    p.box(lamp - 5, base - 84, 11, 28, K, 2);
    p.rect(lamp - 4, base - 81, 9, 21, G[1]);
    p.rect(lamp - 3, base - 79, 7, 17, G[3]);
    p.rect(lamp - 1, base - 78, 3, 14, 'fff6cc');
    p.rect(X + d * 97 - 2, base - 218, 5, 219, K);
    p.rect(X + d * 97 - 1, base - 218, 3, 219, W[3]);
    vines(p, X + d * 88 - 13, base - 148, 6, 43, d === 1 ? 401 : 320);
  }
  p.box(X - 5, base - 49, 11, 23, K);
  p.rect(X - 4, base - 48, 9, 21, G[1]);
  p.rect(X - 3, base - 47, 7, 19, T[0]);
  for (const d of [-1, 1])
    p.poly(
      [
        [X - 2, base - 38 + d * 3],
        [X + 2, base - 38 + d * 3],
        [X, base - 38 + d * 7],
      ],
      G[3],
    );
  for (let i = 0; i < 6; i++)
    p.poly(
      [
        [X - 60 + i, base + 1 + i],
        [X + 60 - i, base + 1 + i],
        [X + 73 - i, base + 25 - i],
        [X - 73 + i, base + 25 - i],
      ],
      [K, '882637', G[2], 'a22830', R[2], 'b73838'][i],
    );
  star(p, X, base + 13, 10);
  for (let i = 0; i < 4; i++) arch(p, X, Y + 250 + i, 88 - i * 2, 43 - i, [C[4], T[2], G[3], T[2]][i], 33);
  for (let k = -39; k <= 39; k += 4)
    for (let j = 3; j < 42; j += 4)
      if ((k * k) / 1550 + (j - 35) ** 2 / 950 < 0.99)
        p.rect(X + k, Y + 250 + j, 3, 3, r() > 0.5 ? T[1] : '216e69');
  star(p, X, Y + 276, 14);
  return p;
}
export function doors() {
  const p = new P(22, 74);
  p.rect(0, 0, 22, 74, K);
  p.rect(1, 1, 20, 72, T[1]);
  p.rect(2, 5, 18, 65, '256758');
  p.rect(3, 9, 15, 59, '317664');
  p.rect(1, 6, 1, 65, T[4]);
  p.rect(20, 2, 1, 69, T[3]);
  for (let i = 0; i < 18; i++) p.rect(i + 2, 20 + Math.floor(i / 2), 1, 13, '387e68');
  return p;
}
function mug(p: P, x: number, y: number) {
  p.oval(x + 5, y - 4, 3, 3, K);
  p.oval(x + 5, y - 4, 2, 2, C[4]);
  p.box(x - 4, y - 9, 10, 10, K);
  p.box(x - 3, y - 8, 8, 8, C[4]);
  p.rect(x - 2, y - 7, 6, 2, W[0]);
  p.rect(x + 3, y - 5, 1, 5, C[2]);
}
export function boothBack(cafe: boolean) {
  const p = new P(184, 159);
  if (cafe) {
    for (let i = 0; i < 12; i++) {
      const x = 8 + i * 14,
        y = 20 + 4 * i,
        c = i % 2 ? C[4] : R[3],
        shadow = i % 2 ? C[2] : R[1];
      p.poly(
        [
          [x + 14, y - 14],
          [x + 28, y - 10],
          [x + 14, y + 6],
          [x, y + 2],
        ],
        c,
        shadow,
      );
      p.poly(
        [
          [x, y + 2],
          [x + 14, y + 6],
          [x + 14, y + 17],
          [x, y + 13],
        ],
        shadow,
        W[0],
      );
      p.line(x + 1, y + 3, x + 13, y + 6, c);
    }
    p.rect(162, 78, 5, 73, K);
    p.rect(163, 78, 2, 72, G[1]);
    for (let i = 0; i < 3; i++) {
      const x = 109 + i * 15,
        y = 72 + i * 4;
      p.box(x, y, 14, 19, K);
      p.rect(x + 1, y + 1, 12, 17, W[4]);
      p.rect(x + 1, y + 2, 12, 2, C[3]);
      p.rect(x + 4, y + 6, 6, 8, W[1]);
    }
  } else {
    for (let i = 0; i < 149; i++) {
      const x = 16 + i,
        y = 57 - Math.floor(i / 4);
      p.rect(x, y, 1, 84, K);
      p.rect(x, y + 2, 1, 80, W[2]);
      p.rect(x, y + 2, 1, 3, W[4]);
      for (let j = 0; j < 4; j++) {
        p.rect(x, y + 7 + j * 18, 1, 16, i % 18 < 3 ? W[3] : W[0]);
        if (i % 18 >= 6 && i % 18 < 16 && (i - (i % 18) + 19 * j) % 7 < 3) {
          p.rect(x, y + 14 + j * 18, 1, 8, C[3]);
          p.point(x, y + 14 + j * 18 + Math.min((i % 18) - 6, 15 - (i % 18)), W[3]);
        } else if (i % 18 > 4) p.point(x, y + 8 + j * 18, W[1]);
      }
    }
    arch(p, 100, 3, 49, 33, K, 21);
    arch(p, 100, 5, 45, 30, G[2], 20);
    arch(p, 100, 7, 43, 27, T[1], 19);
    star(p, 100, 18, 9);
    vines(p, 20, 54, 5, 27);
  }
  return p;
}
export function counter(cafe: boolean) {
  const p = new P(186, 111);
  for (let i = 0; i < 176; i++) {
    const x = 5 + i,
      y = 49 + Math.round((cafe ? 1 : -1) * (i - 86) * 0.22) - Math.max(0, Math.abs(i - 88) - 70);
    p.rect(x, y - 7, 1, 47, K);
    p.rect(x, y - 6, 1, 44, cafe ? T[1] : W[1]);
    p.rect(x, y, 1, 34, cafe ? C[2] : W[2]);
    p.rect(x, y - 17, 1, 19, K);
    p.rect(x, y - 16, 1, 14, cafe ? C[4] : C[3]);
    if (i % 5 === 2) p.point(x, y - 10, C[2]);
    p.rect(x, y - 3, 1, 5, C[2]);
    p.rect(x, y - 2, 1, 2, C[4]);
    if (i % 9 > 0) {
      p.rect(x, y + 3, 1, 30, cafe ? C[3] : W[3]);
      p.rect(x, y + 3, 1, 3, cafe ? C[2] : W[2]);
    }
    if (!cafe) {
      if (i % 9 === 2) p.rect(x, y + 5, 1, 28, W[4]);
      p.rect(x, y + 34, 1, 1, G[2]);
    } else for (let j = 0; j < 3; j++) p.rect(x, y + 6 + j * 9, 1, 1, C[2]);
  }
  if (cafe) {
    p.box(117, 21, 44, 34, K, 3);
    p.box(119, 23, 40, 29, T[2]);
    p.rect(120, 24, 38, 4, T[4]);
    p.rect(121, 32, 36, 17, T[0]);
    p.rect(119, 50, 40, 3, T[3]);
    p.rect(125, 29, 4, 5, G[3]);
    p.rect(146, 30, 8, 2, C[3]);
    for (let i = 0; i < 3; i++) mug(p, 125 + i * 11, 22);
    mug(p, 140, 48);
    mug(p, 88, 37);
    p.box(33, 10, 16, 20, K);
    p.rect(35, 12, 12, 17, '603047');
    p.poly(
      [
        [30, 0],
        [52, 0],
        [47, 12],
        [35, 12],
      ],
      W[0],
      K,
    );
    p.rect(32, 2, 18, 2, C[2]);
    p.rect(36, 15, 10, 2, W[1]);
    p.rect(38, 19, 3, 3, C[2]);
    p.rect(36, 28, 11, 1, W[1]);
    p.rect(37, 6, 10, 1, W[2]);
    p.rect(33, 8, 3, 2, W[3]);
  } else {
    p.box(88, 19, 32, 21, K);
    p.box(89, 20, 30, 18, '51405a');
    p.rect(92, 22, 24, 1, '886078');
    p.rect(100, 30, 8, 12, K);
    p.rect(96, 40, 16, 3, K);
    p.oval(147, 27, 10, 3, K);
    p.oval(147, 24, 7, 5, G[1]);
    p.oval(149, 23, 4, 4, G[3]);
    p.rect(146, 16, 3, 4, K);
    p.oval(47, 49, 10, 3, K);
    p.oval(47, 48, 8, 2, G[2]);
    p.rect(45, 20, 4, 28, K);
    p.rect(46, 20, 2, 29, G[2]);
    p.oval(47, 18, 13, 10, K);
    p.oval(47, 18, 12, 9, G[1]);
    p.oval(51, 17, 6, 8, G[3]);
    p.rect(33, 18, 29, 12, '');
    p.rect(33, 18, 29, 2, K);
    p.rect(45, 19, 4, 12, K);
    p.rect(46, 20, 2, 11, G[2]);
    vines(p, 68, 49, 4, 26);
  }
  return p;
}
