import type { InputState } from '../sim/types.ts'
import type { Settings } from '../core/storage.ts'
import type { Source } from './steer.ts'
import { touchSteer, keyboardSteer, gamepadSteer, tiltSteer, mergeInputs } from './steer.ts'

export const TILT_FALLBACK_NOTICE = "Tilt isn't available, using touch steering."

type Zone = 'brake' | 'item'
type Point = { x: number; y: number; id: number }

// Pure touch bookkeeping; DOM listeners just forward to it.
export function createTouchTracker() {
  const pts = new Map<number, Point & { zone?: Zone }>()
  const ptsOut: Point[] = []
  const btnOut: { id: number }[] = []
  const addPoint = (p: Point & { zone?: Zone }): void => { ptsOut.push(p) }
  const addButton = (p: Point & { zone?: Zone }): void => { if (p.zone) btnOut.push(p) }
  return {
    start(id: number, x: number, y: number, zone?: Zone) { pts.set(id, { id, x, y, zone }) },
    move(id: number, x: number, y: number) {
      const p = pts.get(id)
      if (p) { p.x = x; p.y = y }
    },
    end(id: number) { pts.delete(id) },
    cancel(id: number) { pts.delete(id) },
    // both return a reused array that is overwritten by the next call (read it, don't keep it)
    points(): Point[] {
      ptsOut.length = 0
      pts.forEach(addPoint)
      return ptsOut
    },
    buttons(): { id: number }[] {
      btnOut.length = 0
      pts.forEach(addButton)
      return btnOut
    },
    braking(): boolean {
      for (const p of pts.values()) if (p.zone === 'brake') return true
      return false
    },
    clear() { pts.clear() },
  }
}

export type TiltDeps = {
  requestPermission?: () => Promise<'granted' | 'denied'>
  waitForOrientation: (timeoutMs: number) => Promise<boolean>
}

export async function requestTiltWith(deps: TiltDeps, onFallback: () => void): Promise<boolean> {
  let ok = false
  try {
    const perm = deps.requestPermission ? await deps.requestPermission() : 'granted'
    ok = perm === 'granted' && (await deps.waitForOrientation(1000))
  } catch {
    ok = false
  }
  if (!ok) onFallback()
  return ok
}

function screenAngle(): 0 | 90 | -90 | 180 {
  const raw = (screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 0) | 0
  const a = ((raw % 360) + 360) % 360
  return a === 90 ? 90 : a === 270 ? -90 : a === 180 ? 180 : 0
}

// Resolves true as soon as a deviceorientation event with data arrives, false after `ms`.
function waitForOrientation(ms: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (typeof window.DeviceOrientationEvent === 'undefined') return resolve(false)
    const done = (v: boolean) => {
      clearTimeout(timer)
      window.removeEventListener('deviceorientation', handler)
      resolve(v)
    }
    const handler = (e: DeviceOrientationEvent) => { if (e.gamma != null || e.beta != null) done(true) }
    const timer = setTimeout(() => done(false), ms)
    window.addEventListener('deviceorientation', handler)
  })
}

export function createInput(
  root: HTMLElement,
  getSettings: () => Settings,
  setSettings: (patch: Partial<Settings>) => void,
  notify: (msg: string) => void,
): { read(): InputState & { camToggle: boolean }; requestTilt(): Promise<boolean>; verifyTilt(): void; dispose(): void } {
  const tracker = createTouchTracker()
  const keys = new Set<string>()
  let camToggle = false
  let padYDown = false
  let touchSeen = false
  let gamma = 0
  let beta = 0

  // --- touch layer ---
  root.hidden = false
  root.style.cssText = 'position:fixed;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;'
  const mkBtn = (label: string, side: 'left' | 'right', color: string, disabled: boolean) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    if (disabled) b.setAttribute('aria-disabled', 'true')
    b.dataset.zone = label === 'BRAKE' ? 'brake' : 'item'
    b.style.cssText = `position:absolute;bottom:max(16px,env(safe-area-inset-bottom));${side}:max(16px,env(safe-area-inset-${side}));min-width:72px;min-height:72px;border-radius:50%;` +
      `border:2px solid ${color};background:rgba(11,23,38,0.55);color:${color};font:700 14px system-ui,sans-serif;` +
      `touch-action:none;opacity:${disabled ? 0.35 : 1};`
    return b
  }
  const brakeBtn = mkBtn('BRAKE', 'left', '#D96A5A', false)
  const itemBtn = mkBtn('ITEM', 'right', '#F2B705', true)
  root.append(brakeBtn, itemBtn)

  const zoneOf = (t: EventTarget | null): Zone | undefined =>
    t === brakeBtn ? 'brake' : t === itemBtn ? 'item' : undefined

  const onStart = (e: TouchEvent) => {
    e.preventDefault()
    touchSeen = true
    for (const t of Array.from(e.changedTouches)) tracker.start(t.identifier, t.clientX, t.clientY, zoneOf(t.target))
  }
  const onMove = (e: TouchEvent) => {
    e.preventDefault()
    for (const t of Array.from(e.changedTouches)) tracker.move(t.identifier, t.clientX, t.clientY)
  }
  const onEnd = (e: TouchEvent) => {
    e.preventDefault()
    for (const t of Array.from(e.changedTouches)) tracker.end(t.identifier)
  }
  const onCancel = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) tracker.cancel(t.identifier)
  }
  const opt = { passive: false } as const
  root.addEventListener('touchstart', onStart, opt)
  root.addEventListener('touchmove', onMove, opt)
  root.addEventListener('touchend', onEnd, opt)
  root.addEventListener('touchcancel', onCancel, opt)

  // --- keyboard ---
  const isTyping = (t: EventTarget | null) => {
    const el = t as HTMLElement | null
    return !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (isTyping(e.target)) return
    if (e.code === 'KeyC' && !e.repeat) camToggle = true
    keys.add(e.code)
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  }
  const onKeyUp = (e: KeyboardEvent) => { keys.delete(e.code) }
  const onBlur = () => { keys.clear(); tracker.clear() }
  const onVis = () => { if (document.visibilityState === 'hidden') onBlur() }
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)
  window.addEventListener('pagehide', onBlur)
  document.addEventListener('visibilitychange', onVis)

  // --- tilt ---
  const onOrient = (e: DeviceOrientationEvent) => {
    gamma = e.gamma ?? 0
    beta = e.beta ?? 0
  }
  window.addEventListener('deviceorientation', onOrient)

  const requestTilt = () => {
    const DOE = (window as unknown as {
      DeviceOrientationEvent?: { requestPermission?: () => Promise<'granted' | 'denied'> }
    }).DeviceOrientationEvent
    const reqPerm = DOE?.requestPermission
    return requestTiltWith(
      {
        requestPermission: typeof reqPerm === 'function' ? () => reqPerm.call(DOE) : undefined,
        waitForOrientation,
      },
      () => {
        setSettings({ steerMode: 'touch' })
        notify(TILT_FALLBACK_NOTICE)
      },
    )
  }

  // At boot with Tilt saved: only the wait part of requestTilt (a permission prompt needs a gesture).
  // No orientation events within 1 s means no working tilt here, so fall back to touch.
  const verifyTilt = (): void => {
    if (getSettings().steerMode !== 'tilt') return
    void waitForOrientation(1000).then((ok) => {
      if (ok || getSettings().steerMode !== 'tilt') return
      setSettings({ steerMode: 'touch' })
      notify(TILT_FALLBACK_NOTICE)
    })
  }

  const activePad = (): Gamepad | null => {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []
    for (const p of pads) if (p) return p
    return null
  }

  // scratch objects reused every tick (read() runs at 120 Hz)
  const srcTouch: Source = { steer: 0, brake: false }
  const srcTilt: Source = { steer: 0, brake: false }
  const srcKb: Source = { steer: 0, brake: false, throttle: 0 }
  const srcPad: Source = { steer: 0, brake: false, throttle: 0 }
  const sources: Source[] = [srcTouch, srcTilt, srcKb, srcPad]
  const out = { steer: 0, throttle: 0, brake: false, camToggle: false }

  const read = (): InputState & { camToggle: boolean } => {
    const settings = getSettings()
    const kb = keyboardSteer(keys)
    const pad = activePad()
    const gp = pad ? gamepadSteer(pad.axes, pad.buttons) : { steer: 0, brake: false, throttle: 0 }

    // touch always steers, in tilt mode too; the largest |steer| wins in the merge
    srcTouch.steer = touchSteer(tracker.points(), root.clientWidth || window.innerWidth, tracker.buttons())
    srcTouch.brake = tracker.braking()
    srcTilt.steer = settings.steerMode === 'tilt' ? tiltSteer(gamma, beta, screenAngle()) : 0
    srcKb.steer = kb.steer; srcKb.brake = kb.brake; srcKb.throttle = kb.throttle
    srcPad.steer = gp.steer; srcPad.brake = gp.brake; srcPad.throttle = gp.throttle

    mergeInputs(sources, settings.autoThrottle, touchSeen, out)

    let cam = camToggle
    camToggle = false
    const yNow = !!pad?.buttons[3]?.pressed
    if (yNow && !padYDown) cam = true
    padYDown = yNow

    out.camToggle = cam
    return out
  }

  const dispose = () => {
    root.removeEventListener('touchstart', onStart)
    root.removeEventListener('touchmove', onMove)
    root.removeEventListener('touchend', onEnd)
    root.removeEventListener('touchcancel', onCancel)
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', onBlur)
    window.removeEventListener('pagehide', onBlur)
    document.removeEventListener('visibilitychange', onVis)
    window.removeEventListener('deviceorientation', onOrient)
    tracker.clear()
    keys.clear()
    brakeBtn.remove()
    itemBtn.remove()
  }

  return { read, requestTilt, verifyTilt, dispose }
}
