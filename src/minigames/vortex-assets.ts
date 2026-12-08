import { propSheets } from './vortex-props.ts'
import manifest from '../assets/ember-maps/assets.json' with { type: 'json' }
import { vortexMaps, type VortexItem, type VortexMapId } from './vortex.ts'

export function vortexAssets(map: VortexMapId) {
  return manifest.maps[vortexMaps[map].artKey]
}

export function assetUrl(path: string) {
  const [folder, file] = path.split('/')
  return new URL(`../assets/ember-maps/${folder}/${file}`, import.meta.url).href
}

export function swallowSize(item: Pick<VortexItem, 'tier'>) {
  return item.tier === 1 ? 'light' : item.tier <= 3 ? 'medium' : 'heavy'
}

export function swallowClip(map: VortexMapId, item: Pick<VortexItem, 'tier'>) {
  return vortexAssets(map).swallow[swallowSize(item)]
}

const textures = new Map<string, Promise<HTMLImageElement>>()

function loadTexture(path: string) {
  const cached = textures.get(path)
  if (cached) return cached
  const image = new Image()
  image.decoding = 'async'
  image.src = assetUrl(path)
  const ready = image.decode().then(() => image).catch(error => {
    textures.delete(path)
    throw error
  })
  textures.set(path, ready)
  return ready
}

export type VortexTextures = { background: HTMLImageElement; props: HTMLImageElement[] }

export async function loadVortexTextures(map: VortexMapId): Promise<VortexTextures> {
  const [background, ...props] = await Promise.all([vortexAssets(map).map, ...propSheets].map(loadTexture))
  return {background, props}
}
