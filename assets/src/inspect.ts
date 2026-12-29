// Local visual proof. Run with node --experimental-strip-types assets/src/inspect.ts
import { spriteSheet } from './avatar.ts'
import { Pixels } from './pixels.ts'
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
const dest = process.argv[2] ?? '.local/art-preview'
mkdirSync(dest, { recursive: true })
const sample = new Pixels(48 * 7, 80 * 4)
const frames = [0, 4, 6, 10, 12, 17, 22]
for (let i = 0; i < 4; i++) {
  const t = performance.now()
  const sheet = spriteSheet({ skin: i, hair: i, color: i, top: i, pants: i, accessory: i })
  console.log(i, performance.now() - t)
  for (let j = 0; j < 7; j++) {
    const frame = new Pixels(48, 80)
    frame.copy(sheet, -frames[j] * 48, -(j === 2 ? 2 : j === 4 ? 1 : j === 6 ? 3 : 0) * 80)
    sample.copy(frame, j * 48, i * 80)
  }
}
await sharp(Buffer.from(sample.data.buffer), { raw: { width: sample.w, height: sample.h, channels: 4 } })
  .flatten({ background: '#ffd599' })
  .resize(sample.w * 4, null, { kernel: 'nearest' })
  .png()
  .toFile(`${dest}/elenco.png`)
