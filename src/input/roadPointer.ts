// Hold on the road to steer. The center 8% is neutral for straights.
export function pointerSteer(x: number, width: number): number {
  if (width <= 0) return 0
  const offset = x / width - 0.5
  if (Math.abs(offset) <= 0.040001) return 0
  return Math.sign(offset) * Math.min(1, (Math.abs(offset) - 0.04) / 0.31)
}

export function attachRoadPointer(root: HTMLElement, onStart: () => void, cancel: () => void) {
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  let id: number | null = null
  const source = { steer: 0, throttle: 0, brake: false }
  function clear() {
    if (id !== null && root.hasPointerCapture(id)) root.releasePointerCapture(id)
    id = null
    source.steer = source.throttle = 0
    source.brake = false
  }
  function move(e: PointerEvent) {
    if (id !== e.pointerId) return
    source.steer = e.buttons & 1 ? pointerSteer(e.clientX, window.innerWidth) : 0
    source.throttle = e.buttons & 1 ? 1 : 0
    source.brake = !!(e.buttons & 2)
  }
  function end(e: PointerEvent) {
    if (e.pointerId !== id) return
    if (e.type !== 'pointerup') cancel()
    clear()
  }
  // Keep the initial target for the whole drag, even across HUD buttons.
  root.addEventListener('pointerdown', e => {
    if (e.target !== root || e.pointerType === 'touch' || id !== null ||
        (e.button !== 0 && e.button !== 2)) return
    e.preventDefault()
    onStart()
    root.setPointerCapture(e.pointerId)
    id = e.pointerId
    move(e)
  }, options)
  root.addEventListener('pointermove', move, options)
  root.addEventListener('pointerup', end, options)
  root.addEventListener('pointercancel', end, options)
  root.addEventListener('lostpointercapture', end, options)
  root.addEventListener('contextmenu', e => e.preventDefault(), options)
  return { source, clear, dispose() { clear(); listeners.abort() } }
}
