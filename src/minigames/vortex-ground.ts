export type VortexCamera = { x: number; y: number; scale: number; width: number; height: number }

// Canvas size and pointer positions here are CSS pixels. DPR is applied only when drawing.
export function worldViewport(camera: VortexCamera) {
  const width = camera.width / camera.scale
  const height = camera.height / camera.scale
  return { x: camera.x - width / 2, y: camera.y - height / 2, width, height }
}

export function worldPoint(camera: VortexCamera, screenX: number, screenY: number) {
  const view = worldViewport(camera)
  return { x: view.x + screenX / camera.scale, y: view.y + screenY / camera.scale }
}
