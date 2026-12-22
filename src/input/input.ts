import type { InputState } from '../sim/types.ts'
import type { Settings } from '../core/storage.ts'
import type { Source } from './steer.ts'
import { attachRoadPointer } from './roadPointer.ts'
import { touchSteer, keyboardSteer, gamepadSteer, tiltSteer, mergeInputs } from './steer.ts'

export const TILT_FALLBACK_NOTICE = "Tilt isn't available, using touch steering."

type Zone = 'shunt-left' | 'shunt-right' | 'brake' | 'item' | 'alt' | 'boost' | 'swap' | 'transform'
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
    boosting():boolean {
      for (const p of pts.values()) if (p.zone==='boost') return true
      return false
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
): { read(): InputState & { camToggle: boolean }; cancel(): void; requestTilt(): Promise<boolean>; verifyTilt(): void; dispose(): void } {
  const tracker = createTouchTracker()
  const keys = new Set<string>()
  let camToggle = false
  let padSelectDown = false, padShuntDown=false
  let shuntDirection=0
  let shunt=false, boost=false, swap=false, pointerBoost=false, brakePress=false
  let tapSide=0, tapTime=-1000
  const tap=(side:number)=>{
    const now=performance.now()
    if(tapSide===side&&now-tapTime<250){shunt=true; tapSide=0}
    else tapSide=side
    tapTime=now
  }
  let padItemDown = false, padAltDown = false
  let itemPressed = false, altPressed = false
  let transformPressed = false, padTransformDown = false
  let pointerBrake = false
  let cancelled = false
  let touchSeen = false
  let gamma = 0
  let beta = 0

  // --- touch layer ---
  root.hidden = false
  root.style.cssText = 'position:fixed;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;'
  const mkBtn = (zone:Zone, label:string, hint:string) => {
    const b=document.createElement('button')
    b.type='button'
    b.dataset.zone=zone
    b.innerHTML='<strong>'+label+'</strong><small>'+hint+'</small>'
    root.append(b)
    return b
  }
  const brakeBtn=mkBtn('brake','Brake','Hold to charge')
  const aim=(dir:number)=>{shuntDirection=dir;shunt=true}
  const shuntButtons=([-1,1] as const).map(dir=>{
    const b=mkBtn(dir<0?'shunt-left':'shunt-right',dir<0?'← Shunt':'Shunt →','Ready')
    b.setAttribute('aria-label',dir<0?'Shunt left':'Shunt right')
    b.onpointerdown=e=>{if(e.pointerType!=='touch'&&e.button===0)aim(dir)}
    b.onclick=e=>{if(e.detail===0)aim(dir)}
    return b
  })
  const itemBtn=mkBtn('item','Item','Find a gate')
  const altBtn=mkBtn('alt','Alt','X')
  altBtn.hidden=true
  const boostBtn=mkBtn('boost','Boost','Shift')
  const swapBtn=mkBtn('swap','Swap','R')
  swapBtn.hidden=true
  const transformBtn=mkBtn('transform','Transform','T · R3')
  transformBtn.setAttribute('aria-keyshortcuts','T')
  transformBtn.onclick=()=>{if(!root.hidden&&!root.inert)transformPressed=true}
  boostBtn.onpointerdown=e=>{
    if(e.pointerType==='touch'||e.button!==0)return
    boostBtn.setPointerCapture(e.pointerId)
    boost=pointerBoost=true
  }
  boostBtn.onlostpointercapture=boostBtn.onpointerup=()=>{pointerBoost=false}
  swapBtn.onclick=()=>{swap=true}
  itemBtn.onclick = () => { itemPressed = true }
  altBtn.onclick = () => { altPressed = true }
  // Touch has its own multi-touch tracker. Capture a mouse or pen even off the button.
  brakeBtn.onpointerdown = e => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    brakeBtn.setPointerCapture(e.pointerId)
    pointerBrake = brakePress = true
  }
  brakeBtn.onpointerup = () => { pointerBrake = false }
  brakeBtn.onlostpointercapture = () => {
    if (pointerBrake) { pointerBrake = false; cancelled = true }
  }

  const road = attachRoadPointer(root, () => { touchSeen = false }, () => { cancelled = true })

  const zoneOf = (t: EventTarget | null): Zone | undefined =>
    (t as HTMLElement)?.closest<HTMLElement>('[data-zone]')?.dataset.zone as Zone|undefined

  const onStart = (e: TouchEvent) => {
    e.preventDefault()
    for (const t of Array.from(e.changedTouches)) {
      const zone = zoneOf(t.target)
      // Keep a transform tap out of road steering, double-tap shunts and manual throttle.
      if (zone === 'transform') transformPressed = true
      else if(zone==='shunt-left'||zone==='shunt-right')aim(zone==='shunt-left'?-1:1)
      else touchSeen = true
      if (zone === 'item') itemPressed = true
      if (zone === 'alt') altPressed = true
      if (zone==='swap') swap=true
      if (zone==='boost') boost=true
      if (zone==='brake') brakePress=true
      if (!zone) tap(t.clientX<innerWidth/2?-1:1)
      tracker.start(t.identifier, t.clientX, t.clientY, zone)
    }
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
    cancelled = true
    itemPressed = altPressed = transformPressed = false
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
    if (root.hidden || root.inert || isTyping(e.target) || e.ctrlKey || e.altKey || e.metaKey) return
    if (/^(Key[WASD]|Arrow)/.test(e.code)) touchSeen = false
    if (e.code === 'KeyE' && !e.repeat) itemPressed = true
    if (e.code === 'KeyX' && !e.repeat) altPressed = true
    if (e.code === 'KeyT' && !e.repeat) transformPressed = true
    if(!e.repeat){
      if(e.code==='KeyQ')shunt=true
      if(e.code==='KeyR'||e.code==='Tab'){e.preventDefault(); swap=true}
      if(['KeyS','Space','ArrowDown'].includes(e.code))brakePress=true
      if(e.code==='KeyW'&&getSettings().autoThrottle||e.code.startsWith('Shift'))boost=true
      if(e.code==='KeyA'||e.code==='KeyD')tap(e.code==='KeyA'?-1:1)
    }
    if (e.code === 'KeyC' && !e.repeat) camToggle = true
    keys.add(e.code)
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  }
  const onKeyUp = (e: KeyboardEvent) => { keys.delete(e.code) }
  const onBlur = () => {
    road.clear()
    keys.clear()
    tracker.clear()
    tapSide=0
    shuntDirection=0
    pointerBoost=shunt=boost=swap=brakePress=false
    camToggle = itemPressed = altPressed = transformPressed = pointerBrake = false
    cancelled = true
  }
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
  const sources: Source[] = [srcTouch, srcTilt, srcKb, srcPad, road.source]
  const out = { steer: 0, throttle: 0, brake: false, shunt:false,shuntDirection:0,boost:false,swap:false,transform:false,camToggle: false, useItem: false, altItem:false, cancelled: false }

  const read = (): InputState & { camToggle: boolean } => {
    const settings = getSettings()
    const kb = keyboardSteer(keys)
    const pad = activePad()
    const gp = pad ? gamepadSteer(pad.axes, pad.buttons) : { steer: 0, brake: false, throttle: 0 }

    // touch always steers, in tilt mode too; the largest |steer| wins in the merge
    srcTouch.steer = touchSteer(tracker.points(), root.clientWidth || window.innerWidth, tracker.buttons())
    srcTouch.brake = brakePress || pointerBrake || tracker.braking()
    srcTilt.steer = settings.steerMode === 'tilt' ? tiltSteer(gamma, beta, screenAngle()) : 0
    srcKb.steer = kb.steer; srcKb.brake = kb.brake; srcKb.throttle = kb.throttle
    srcPad.steer = gp.steer; srcPad.brake = gp.brake; srcPad.throttle = gp.throttle

    mergeInputs(sources, settings.autoThrottle, touchSeen, out)

    let cam = camToggle
    camToggle = false
    const select=!!pad?.buttons[8]?.pressed
    if(select&&!padSelectDown)cam=true
    padSelectDown=select
    const dash=!!(pad?.buttons[4]?.pressed||pad?.buttons[2]?.pressed)
    out.shunt=!cancelled&&(shunt||dash&&!padShuntDown)
    out.shuntDirection=out.shunt?shuntDirection:0
    shuntDirection=0
    padShuntDown=dash
    out.boost=!cancelled&&(boost||pointerBoost||tracker.boosting()||keys.has('ShiftLeft')||keys.has('ShiftRight')||
      !!pad?.buttons[3]?.pressed||settings.autoThrottle&&!!pad?.buttons[7]?.pressed)
    out.swap=!cancelled&&swap
    brakePress=boost=swap=shunt=false
    const rb=!!(pad?.buttons[5]?.pressed||pad?.buttons[1]?.pressed)
    out.useItem = !cancelled && (itemPressed || (rb && !padItemDown))
    const stick=!!pad?.buttons[10]?.pressed
    out.altItem = !cancelled && (altPressed || (stick && !padAltDown))
    padAltDown=stick
    const r3 = !!pad?.buttons[11]?.pressed
    out.transform = !cancelled && (transformPressed || (r3 && !padTransformDown))
    padTransformDown = r3
    out.cancelled = cancelled
    padItemDown = rb
    itemPressed = altPressed = transformPressed = cancelled = false

    out.camToggle = cam
    return out
  }

  const dispose = () => {
    road.dispose()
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
    shuntButtons.forEach(b=>b.remove())
    brakeBtn.remove()
    itemBtn.remove()
    altBtn.remove()
    boostBtn.remove()
    swapBtn.remove()
    transformBtn.remove()
  }

  return { read, cancel: onBlur, requestTilt, verifyTilt, dispose }
}
