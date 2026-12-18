// Fixed-timestep loop. tick() is pure of the DOM so tests can drive it directly;
// start()/stop() are the only places that touch requestAnimationFrame/document.
export type Loop = {
  tick(nowMs: number): void
  start(): void
  stop(): void
  pause(): void
  resume(): void
  readonly paused: boolean
  onHidden?: () => void
}

export type LoopOptions = {
  step: (dt: number) => void
  render: (alpha: number) => void
  dt?: number
  maxFrame?: number
}

export function createLoop(opts: LoopOptions): Loop {
  const dt = opts.dt ?? 1 / 120
  const maxFrame = opts.maxFrame ?? 0.25
  let last: number | null = null
  let acc = 0
  let paused = false
  let rafId = 0
  let running = false

  const onVisibility = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      loop.pause()
      loop.onHidden?.()
    }
  }

  const frame = (now: number) => {
    if (!running) return
    loop.tick(now)
    rafId = requestAnimationFrame(frame)
  }

  const loop: Loop = {
    onHidden: undefined,
    get paused() { return paused },
    tick(nowMs) {
      if (paused) return
      if (last === null) { last = nowMs; return }
      const frameTime = Math.min(Math.max((nowMs - last) / 1000, 0), maxFrame)
      last = nowMs
      acc += frameTime
      while (acc >= dt - 1e-9) {
        opts.step(dt)
        acc -= dt
      }
      if (acc < 0) acc = 0
      opts.render(acc / dt)
    },
    start() {
      if (running) return
      running = true
      last = null
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
      if (typeof requestAnimationFrame !== 'undefined') rafId = requestAnimationFrame(frame)
    },
    stop() {
      running = false
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      if (typeof cancelAnimationFrame !== 'undefined') cancelAnimationFrame(rafId)
    },
    pause() { paused = true },
    resume() { paused = false; last = null; acc = 0 },
  }
  return loop
}
