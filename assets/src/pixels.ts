/** Tiny integer brush shared by the sprite compiler and the in-browser costume compositor. */
export const ink = '29152f'
export const gold = ['8b3c29', 'd87518', 'ffb51b', 'ffdb47', 'fff3a3']
export const sea = ['132637', '174652', '196467', '2c9082', '64ceb0', 'a9f6c7']
export const coral = ['652333', 'ad3635', 'd95238', 'f67747', 'ffab68', 'ffdc92']
export const cream = ['804041', 'c4785d', 'e8ac78', 'ffda9f', 'ffebc5', 'fff4e3']
export const oak = ['522132', '803535', 'ac4930', 'd36b38', 'f49843', 'ffca70']
export const moss = ['202337', '2b4838', '4d762e', '8baf28', 'c9d739', 'f0eb73']
export type Pair = [number, number]
const lut = new Map<string, number>()
function rgba(c: string) {
  if (!c) return 0
  let n = lut.get(c)
  if (n === undefined) {
    const b = parseInt(c, 16)
    n = ((b >> 16) | (b & 65280) | ((b & 255) << 16) | 0xff000000) >>> 0
    lut.set(c, n)
  }
  return n
}
export class Pixels {
  data: Uint32Array
  w: number
  h: number
  constructor(w: number, h: number) {
    this.w = w
    this.h = h
    this.data = new Uint32Array(w * h)
  }
  clear() {
    this.data.fill(0)
  }
  point(x: number, y: number, c: string) {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.data[this.w * y + x] = rgba(c)
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    x = Math.round(x)
    y = Math.round(y)
    const a = Math.max(0, x),
      b = Math.min(this.w, x + w)
    if (a >= b) return
    const color = rgba(c)
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++)
      this.data.fill(color, j * this.w + a, j * this.w + b)
  }
  line(x: number, y: number, u: number, v: number, c: string) {
    const n = Math.max(Math.abs(u - x), Math.abs(v - y), 1)
    for (let i = 0; i <= n; i++) this.point(x + ((u - x) * i) / n, y + ((v - y) * i) / n, c)
  }
  path(p: Pair[], c: string) {
    for (let i = 1; i < p.length; i++) this.line(...p[i - 1], ...p[i], c)
  }
  oval(x: number, y: number, rx: number, ry: number, c: string) {
    for (let k = -ry; k <= ry; k++) {
      const i = Math.floor((rx + 0.42) * Math.sqrt(1 - (k / (ry + 0.42)) ** 2))
      this.rect(x - i, y + k, 2 * i + 1, 1, c)
    }
  }
  box(x: number, y: number, w: number, h: number, c: string, r = 1) {
    this.rect(x + r, y, w - r * 2, h, c)
    this.rect(x, y + r, w, h - r * 2, c)
    if (r > 1) this.rect(x + 1, y + 1, w - 2, h - 2, c)
  }
  poly(p: Pair[], c: string, edge?: string) {
    const ys = p.map((pt) => pt[1])
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs: number[] = []
      for (let i = 0; i < p.length; i++) {
        const [x1, y1] = p[i],
          [x2, y2] = p[(i + 1) % p.length]
        if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) xs.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1))
      }
      xs.sort((a, b) => a - b)
      for (let j = 0; j < xs.length; j += 2)
        this.rect(Math.round(xs[j]), y, Math.round(xs[j + 1]) - Math.round(xs[j]) + 1, 1, c)
    }
    this.path([...p, p[0]], edge ?? c)
  }
  stamp(x: number, y: number, p: string[], palette: Record<string, string>) {
    for (let j = 0; j < p.length; j++)
      for (let i = 0; i < p[j].length; i++) if (palette[p[j][i]]) this.point(x + i, y + j, palette[p[j][i]])
  }
  copy(src: Pixels, x: number, y: number, flip = false, opaque = false) {
    const a = src.data,
      b = this.data
    for (let j = 0; j < src.h; j++)
      if (y + j >= 0 && y + j < this.h) {
        const p = (y + j) * this.w + x
        if (opaque && !flip && x >= 0 && x + src.w <= this.w) b.set(a.subarray(j * src.w, (j + 1) * src.w), p)
        else
          for (let i = 0; i < src.w; i++) {
            const color = a[j * src.w + (flip ? src.w - 1 - i : i)]
            if ((opaque || color) && x + i >= 0 && x + i < this.w) b[p + i] = color
          }
      }
  }
  outline(c = ink) {
    const { w, h, data } = this,
      old = data.slice(),
      color = rgba(c)
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x
        if (!old[i] && (old[i - 1] || old[i + 1] || old[i - w] || old[i + w])) data[i] = color
      }
    return this
  }
  canvas() {
    const canvas = document.createElement('canvas')
    canvas.width = this.w
    canvas.height = this.h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('Seu navegador não disponibilizou o desenho 2D.')
    const img = ctx.createImageData(this.w, this.h)
    img.data.set(new Uint8ClampedArray(this.data.buffer))
    ctx.putImageData(img, 0, 0)
    return canvas
  }
}
