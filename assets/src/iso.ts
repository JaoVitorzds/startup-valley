import { Pixels, ink as K, type Pair } from './pixels.ts'
export type XYZ = [number, number, number]
type Paint = string[]
/**
 * Coordinates in art pixels. 32 units along either floor axis = 1 tile.
 * Front points towards +v. Rotation 0 faces SW, 1 NW, 2 NE, 3 SE.
 */
export class Iso extends Pixels {
  rot: number
  cx: number
  cy: number
  back: boolean
  constructor(w: number, d: number, rot: number, h = 96) {
    super(32 * (w + d), h)
    this.cx = this.w / 2
    this.cy = h - 8 - (w + d) * 8
    this.rot = rot
    this.back = rot === 1 || rot === 2
  }
  at(u: number, v: number, z: number): Pair {
    for (let i = 0; i < this.rot; i++) {
      const t = u
      u = -v
      v = t
    }
    return [this.cx + Math.round(u - v), this.cy + Math.round((u + v) * 0.5) - z]
  }
  on(points: XYZ[], c: string, border?: string) {
    this.poly(
      points.map((a) => this.at(...a)),
      c,
      border,
    )
  }
  wire(points: XYZ[], c: string) {
    this.path(
      points.map((a) => this.at(...a)),
      c,
    )
  }
  brick(u: number, v: number, z: number, w: number, d: number, h: number, p: Paint, edge = K) {
    const [a, b, c, e] = [
      [u, v],
      [u + w, v],
      [u + w, v + d],
      [u, v + d],
    ].map(([x, y]) => this.at(x, y, z))
    const top = (pt: Pair): Pair => [pt[0], pt[1] - h]
    const base = [a, b, c, e],
      roof = base.map(top)
    // Painter's order for visible front and side planes.
    for (let i = 0; i < 4; i++) {
      const q = base[i],
        r = base[(i + 1) % 4]
      if (r[0] >= q[0]) continue
      const shade = r[1] > q[1] ? 1 : 2
      this.poly([q, r, top(r), top(q)], p[shade], edge)
      if (h > 5) {
        this.line(q[0] - 1, q[1] - 1, r[0] + 1, r[1] - 1, p[0])
        this.line(r[0] + 1, r[1] - h + 2, q[0] - 1, q[1] - h + 2, p[shade + 1])
      }
    }
    this.poly(roof, p[3], edge)
    if (w >= 4 && d >= 4)
      for (let i = 0; i < 4; i++) {
        const q = roof[i],
          r = roof[(i + 1) % 4]
        if (r[0] >= q[0]) this.line(q[0], q[1] + 1, r[0], r[1] + 1, p[4])
      }
    this.path([...roof, roof[0]], edge)
  }
  column(x: number, y: number, z: number, r: number, h: number, p: Paint) {
    const [a, b] = this.at(x, y, z),
      s = Math.ceil(r / 2)
    this.oval(a, b, r, s, K)
    this.rect(a - r, b - h, 2 * r + 1, h, K)
    this.oval(a, b - 1, r - 1, s, p[0])
    this.rect(a - r + 1, b - h, 2 * r, h, p[1])
    this.rect(a - r + 2, b - h, Math.max(1, r), h + 1, p[2])
    this.rect(a - r + 2, b - h, 1, h, p[3])
    this.oval(a, b - h, r, s, K)
    this.oval(a, b - h, r - 1, Math.max(0, s - 1), p[3])
  }
  legs(u: number, v: number, w: number, d: number, z: number, h: number, thick: number, p: Paint) {
    for (const a of [u, u + w - thick])
      for (const b of [v, v + d - thick]) this.brick(a, b, z, thick, thick, h, p)
  }
}
