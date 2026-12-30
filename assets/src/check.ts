import { packAtlas } from './pack.ts'
/** Offline QA for costume seams, source compilation and transparent gutters. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { spriteSheet } from './avatar.ts'
import { fields, wardrobe, defaultLook, normalizeLook } from '../../packages/content/wardrobe.ts'
import type { Look } from '../../packages/shared/index.ts'
import { Pixels } from './pixels.ts'
import { icons } from './icons.ts'
import { furniture } from './furniture.ts'
import { wallProps } from './walls.ts'
import { stationLayers } from './studio.ts'
import { effects } from './effects.ts'
import { accents } from './accents.ts'

function bounds(p: Pixels) {
  let x = Infinity,
    y = Infinity,
    right = 0,
    bottom = 0,
    count = 0
  p.data.forEach((color, i) => {
    if (!color) return
    const a = i % p.w,
      b = Math.floor(i / p.w)
    x = Math.min(x, a)
    y = Math.min(y, b)
    right = Math.max(right, a)
    bottom = Math.max(bottom, b)
    count++
  })
  return { x, y, right, bottom, width: right - x + 1, height: bottom - y + 1, count }
}

const groups = [icons(), ...furniture(), accents(), effects(), stationLayers(), wallProps()]
const { atlas, manifest } = packAtlas(groups)
assert.deepEqual(JSON.parse(readFileSync('assets/src/frames.json', 'utf8')), manifest)
const packed = await sharp(`assets/dist/art/${manifest.file}`).ensureAlpha().raw().toBuffer()
assert(Buffer.from(atlas.data.buffer).equals(packed), 'Atlas pixels have changed')
let n = 0
for (const group of groups) {
  for (const [name, src] of Object.entries(group)) {
    const file = readFileSync(`assets/dist/art/${name}.png`)
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    assert.equal(info.width, src.w, name)
    assert.equal(info.height, src.h, name)
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] === 0) data.fill(0, i, i + 3)
    assert(Buffer.from(src.data.buffer).equals(data), `${name} has changed. Regenerate the sprites.`)
    const f = manifest.frames[name]
    assert(f && f.w === src.w && f.h === src.h, `Invalid rectangle for ${name}`)
    for (let v = -2; v < src.h + 2; v++)
      for (let u = -2; u < src.w + 2; u++) {
        const gutter = u === -2 || v === -2 || u === src.w + 1 || v === src.h + 1
        const a = Math.max(0, Math.min(src.w - 1, u)),
          b = Math.max(0, Math.min(src.h - 1, v))
        const expected = gutter ? 0 : src.data[b * src.w + a]
        if (atlas.data[(f.y + v) * atlas.w + f.x + u] !== expected)
          throw Error(`Invalid pixel, extrusion or gutter in ${name}`)
      }
    const b = bounds(src)
    assert(
      b.count > 20 &&
        b.x > 0 &&
        b.right < src.w - 1 &&
        b.bottom < src.h - 1 &&
        (name === 'pendente' || b.y > 0),
      `${name} touches a frame edge`,
    )
    n++
  }
}
const catalog = JSON.parse(readFileSync('packages/content/economia.json', 'utf8'))
const pieces = Object.assign({}, ...furniture())
for (const [name, , price, w, d] of catalog.items) {
  if (process.argv.includes('--lobby') && !pieces[`${name}-0`]) continue
  assert(price > 0)
  const rotations = new Set<string>()
  for (let i = 0; i < 4; i++) {
    const sprite = pieces[`${name}-${i}`]
    assert(sprite, `Missing ${name}-${i}`)
    assert.equal(sprite.w, (w + d) * 32, name)
    rotations.add(Buffer.from(sprite.data.buffer).toString('base64'))
  }
  assert.equal(rotations.size, 4, `Missing rotation of ${name}`)
}
const part = stationLayers()
for (let rot = 0; rot < 4; rot++) {
  const joined = new Pixels(128, 128)
  joined.copy(part[`posto-${rot}-fundo`], 0, 0)
  joined.copy(part[`posto-${rot}-frente`], 0, 0)
  assert.deepEqual(joined.data, pieces[`posto-${rot}`].data, 'Desk layers are not aligned')
}
let frames = 0
function validate(look: Look) {
  const front = new Pixels(48, 80)
  const sheet = spriteSheet(look)
  assert.equal(sheet.w, 48 * 24)
  assert.equal(sheet.h, 80 * 4)
  const cell = new Pixels(48, 80)
  for (let dir = 0; dir < 4; dir++) {
    const seen = new Set<string>()
    for (let f = 0; f < 24; f++) {
      cell.clear()
      for (let y = 0; y < 80; y++) {
        const start = (dir * 80 + y) * sheet.w + f * 48
        cell.data.set(sheet.data.subarray(start, start + 48), y * 48)
      }
      const b = bounds(cell)
      const tag = JSON.stringify({ look, dir, f })
      assert(b.x > 0 && b.y > 0 && b.right < 47 && b.bottom < 79 && b.count > 200, tag)
      if (f === 0) {
        assert(b.height >= 58 && b.height <= 68 && b.bottom === 72, tag)
        if (dir === 0) front.copy(cell, 0, 0)
      }
      const id = Buffer.from(cell.data.buffer).toString('base64')
      assert(!seen.has(id), `Repeated pose in ${tag}`)
      seen.add(id)
      frames++
    }
  }
  return Buffer.from(front.data.buffer).toString('base64')
}
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 4; j++) {
    const old = { hair: i, skin: j, pants: j, color: (j + i) % 4, accessory: (i + j + 1) % 4, top: i }
    const look = normalizeLook(old)
    if (old.accessory === 1) assert(look.glasses === 1 && look.accessory === 3)
    assert.equal(validate(old), validate(look))
  }

let options = 0
for (const key of fields) {
  const styles = new Set<string>()
  for (const [i, option] of wardrobe[key].options.entries()) {
    const drawn = validate({ ...defaultLook, [key]: i })
    assert(!styles.has(drawn), 'Estilo visual repetido: ' + option.name)
    styles.add(drawn)
    options++
  }
}
// Exercise layering with simultaneous headwear, hair, frames, sleeves and shoes.
for (let i = 0; i < 36; i++) {
  const look = { ...defaultLook }
  for (const [j, key] of fields.entries()) look[key] = (i + 5 * j) % wardrobe[key].options.length
  validate(look)
}
console.log(`Arte verificada • ${n} sprites, ${options} opções de aparência, ${frames} quadros de personagem`)
