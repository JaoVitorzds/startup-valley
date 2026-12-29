import { createHash } from 'node:crypto'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { Pixels } from './pixels.ts'
import { Iso } from './iso.ts'

/** Keep untrimmed frames so sitting, rotation and occlusion share one anchor. */
export function packAtlas(groups: Record<string, Pixels>[]) {
  const entries = groups.flatMap((group) => Object.entries(group))
  const width = 1024,
    margin = 2
  const frames: Record<
    string,
    { x: number; y: number; w: number; h: number; anchorX: number; anchorY: number }
  > = {}
  let x = 0,
    y = 0,
    line = 0
  entries.sort((a, b) => b[1].h - a[1].h || b[1].w - a[1].w)
  for (const [id, p] of entries) {
    if (p.w + margin * 2 > width || Object.hasOwn(frames, id)) throw Error(`Invalid atlas entry ${id}`)
    if (x + p.w + margin * 2 > width) {
      x = 0
      y += line
      line = 0
    }
    frames[id] = {
      x: x + margin,
      y: y + margin,
      w: p.w,
      h: p.h,
      anchorX: p.w / 2,
      anchorY: p instanceof Iso ? p.cy : p.h,
    }
    x += p.w + margin * 2
    line = Math.max(line, p.h + margin * 2)
  }
  const atlas = new Pixels(width, y + line)
  for (const [id, p] of entries) {
    const f = frames[id]
    // Extrude one pixel on all four edges, then leave a transparent gutter.
    for (let j = -1; j <= p.h; j++)
      for (let i = -1; i <= p.w; i++) {
        const u = Math.max(0, Math.min(i, p.w - 1)),
          v = Math.max(0, Math.min(j, p.h - 1))
        atlas.data[(f.y + j) * width + f.x + i] = p.data[v * p.w + u]
      }
  }
  const digest = createHash('sha256')
    .update(JSON.stringify(frames))
    .update(Buffer.from(atlas.data.buffer))
    .digest('hex')
  const file = `sprites-${digest.slice(0, 16)}.png`
  const manifest = { file, digest, width, height: atlas.h, margin, frames }
  return { atlas, manifest }
}

export async function writeAtlas(groups: Record<string, Pixels>[], dir: string) {
  const { atlas, manifest } = packAtlas(groups)
  const path = 'assets/src/frames.json'
  const prev = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')).file : undefined
  const png = sharp(Buffer.from(atlas.data.buffer), { raw: { width: atlas.w, height: atlas.h, channels: 4 } })
  await png.png({ compressionLevel: 9 }).toFile(`${dir}/${manifest.file}`)
  writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`)
  // Only remove the preceding generated file by its exact atlas name.
  if (
    typeof prev === 'string' &&
    /^sprites-[0-9a-f]{16}\.png$/.test(prev) &&
    prev !== manifest.file &&
    existsSync(`${dir}/${prev}`)
  ) {
    unlinkSync(`${dir}/${prev}`)
  }
  console.log(manifest.file, `${atlas.w}×${atlas.h}`, `${Object.keys(manifest.frames).length} sprites`)
}
