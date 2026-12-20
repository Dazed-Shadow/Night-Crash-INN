// Pure mapping functions: device input -> steer/brake/throttle. No DOM.

export type PadResult = { steer: number; brake: boolean; throttle: number }

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function touchSteer(
  points: { x: number; y: number; id: number }[],
  width: number,
  buttons: { id: number }[],
): number {
  let left = 0
  let right = 0
  if(width<=0)return 0
  for (const p of points) {
    let onButton = false
    for (let i = 0; i < buttons.length; i++) if (buttons[i].id === p.id) { onButton = true; break }
    if (onButton) continue
    // The inner road is a fine adjustment zone. Slide outward to commit
    // to a lane change without lifting a thumb.
    const x=p.x/width-.5
    const amount=clamp((Math.abs(x)-.025)/.275,0,1)
    if (x < 0) left = Math.max(left,amount)
    else right = Math.max(right,amount)
  }
  return left && right ? 0 : right-left
}

export function keyboardSteer(keys: ReadonlySet<string>): PadResult {
  const left = keys.has('ArrowLeft') || keys.has('KeyA')
  const right = keys.has('ArrowRight') || keys.has('KeyD')
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    brake: keys.has('ArrowDown') || keys.has('KeyS') || keys.has('Space'),
    throttle: keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0,
  }
}

const DEADZONE = 0.15

export function gamepadSteer(
  axes: readonly number[],
  buttons: readonly { pressed: boolean; value: number }[],
): PadResult {
  const a = axes[0] ?? 0
  const mag = Math.abs(a)
  const steer = buttons[14]?.pressed ? -1 : buttons[15]?.pressed ? 1 : mag <= DEADZONE ? 0 : Math.sign(a) * Math.min(1, (mag - DEADZONE) / (1 - DEADZONE))
  return {
    steer,
    brake: !!(buttons[6]?.pressed || buttons[0]?.pressed),
    throttle: clamp(buttons[7]?.value ?? 0, 0, 1),
  }
}

export function tiltSteer(gamma: number, beta: number, angle: 0 | 90 | -90 | 180): number {
  const landscape = angle === 90 || angle === -90
  const raw = landscape ? beta : gamma
  const sign = angle === -90 || angle === 180 ? -1 : 1
  return clamp((sign * raw) / 25, -1, 1)
}

// Cars run counter-clockwise: screen-left is track steer -1. Single place to flip for a clockwise track.
export function toTrackSteer(screen: number): number {
  return screen
}

export type Source = { steer: number; brake: boolean; throttle?: number }

// Merge rule: largest |steer| wins; brake from any source; throttle per auto-throttle setting.
export function mergeInputs(
  sources: readonly Source[],
  autoThrottle: boolean,
  touchSeen: boolean,
  out: { steer: number; throttle: number; brake: boolean } = { steer: 0, throttle: 0, brake: false },
): { steer: number; throttle: number; brake: boolean } {
  let steer = 0
  let brake = false
  let srcThrottle = 0
  for (let i = 0; i < sources.length; i++) {
    const s = sources[i]
    if (Math.abs(s.steer) > Math.abs(steer)) steer = s.steer
    if (s.brake) brake = true
    srcThrottle = Math.max(srcThrottle, s.throttle ?? 0)
  }
  const throttle = brake ? 0 : autoThrottle ? 1 : Math.max(srcThrottle, touchSeen ? 1 : 0)
  out.steer = toTrackSteer(steer)
  out.throttle = throttle
  out.brake = brake
  return out
}
