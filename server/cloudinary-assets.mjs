import {readFile} from 'node:fs/promises'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..')

export const cloudinaryManifest = path.join(root, '.studio', 'objects', 'cloudinary-builtins.json')
let cached
let refreshAt = 0
export async function cloudAssetUrl(key) {
  if (Date.now() >= refreshAt) {
    refreshAt = Date.now() + 10_000
    cached = readFile(cloudinaryManifest, 'utf8').then(JSON.parse).catch(() => ({}))
  }
  const link = (await cached)?.[key]
  return typeof link === 'string' && /^https:\/\/res\.cloudinary\.com\//.test(link) ? link : undefined
}
