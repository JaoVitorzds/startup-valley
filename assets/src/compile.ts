import { writeAtlas } from './pack.ts'
/** Run in the repo root with node assets/src/compile.ts. No network or private concept files required. */
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'
import { wallProps } from './walls.ts'
import { stationLayers } from './studio.ts'
import { effects } from './effects.ts'
import { accents } from './accents.ts'
import { icons } from './icons.ts'
import { Pixels } from './pixels.ts'
import { furniture } from './furniture.ts'
const dir = 'assets/dist/art'
mkdirSync(dir, { recursive: true })
const dest = process.argv[2]
if (dest) mkdirSync(dest, { recursive: true })
const img = (p: Pixels) => sharp(Buffer.from(p.data.buffer), { raw: { width: p.w, height: p.h, channels: 4 } })
const groups = [icons(), ...furniture(), accents(), effects(), stationLayers(), wallProps()]
for (const [index, group] of groups.entries()) {
  const entries = Object.entries(group)
  const cell = index ? 164 : 26
  const cols = index ? 4 : 11
  const plate = new Pixels(cols * cell, Math.ceil(entries.length / cols) * cell)
  for (let i = 0; i < entries.length; i++) {
    const [name, p] = entries[i]
    await img(p).png({ palette: true, compressionLevel: 9, dither: 0 }).toFile(`${dir}/${name}.png`)
    plate.copy(
      p,
      (i % cols) * cell + Math.floor((cell - p.w) / 2),
      Math.floor(i / cols) * cell + Math.floor((cell - p.h) / 2),
    )
  }
  if (dest)
    await img(plate)
      .flatten({ background: '#ffd69e' })
      .resize(plate.w * (index ? 2 : 5), null, { kernel: 'nearest' })
      .png()
      .toFile(`${dest}/arte-${index}.png`)
}
await writeAtlas(groups, dir)
