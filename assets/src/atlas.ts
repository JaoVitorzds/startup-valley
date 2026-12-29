import manifest from './frames.json'

/** Shared preload. The scene can keep rendering while the network request is pending. */
const bitmap = typeof Image !== 'undefined' ? new Image() : undefined
const cache = new Map<string, HTMLCanvasElement>()
const frames = new Map(Object.entries(manifest.frames))
let loaded = false
export const atlasReady = new Promise<boolean>((resolve) => {
  if (!bitmap) {
    resolve(false)
    return
  }
  bitmap.onload = () => {
    loaded = bitmap.naturalWidth === manifest.width && bitmap.naturalHeight === manifest.height
    resolve(loaded)
  }
  bitmap.onerror = () => resolve(false)
  bitmap.src = `/art/${manifest.file}`
})

/** Return the same canvas on subsequent calls. Draw to the scene, never to this canvas. */
export function getSprite(key: string): HTMLCanvasElement | undefined {
  const found = cache.get(key)
  if (found) return found
  const frame = frames.get(key)
  if (!frame || !bitmap || !loaded) return
  const canvas = document.createElement('canvas')
  canvas.width = frame.w
  canvas.height = frame.h
  const context = canvas.getContext('2d')
  if (!context) return
  context.imageSmoothingEnabled = false
  context.drawImage(bitmap, frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h)
  cache.set(key, canvas)
  return canvas
}
