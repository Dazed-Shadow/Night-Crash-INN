# RACE TIME — Phase 1 ("Feel First") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A phone-first, hosted, playable 10-lap Quick Race on the Short Track against a 15-car pack, where steering, banking, drafting and contact feel good, ending at the Phase 1 playtest gate.

**Architecture:** The simulation runs in *track space* (distance along the track `s`, lateral offset `x`) on a fixed 1/120 s timestep, fully deterministic from a seed and an input sequence (ghosts in Phase 3 rely on this). Pure sim modules (`src/core`, `src/track`, `src/sim`, `src/race`) never touch the DOM or Three.js and are unit-tested with `node --test`. Three.js rendering, input and UI sit on top and are verified with Playwright.

**Tech Stack:** TypeScript 7 (erasable syntax), Vite 8, Three.js r187, Web Audio, Node 26 `node --test` (native `.ts` imports), Playwright (`playwright-core` + system Chrome), npm.

**Spec:** `docs/superpowers/specs/2026-12-17-race-time-cycle1-design.md` (Cycle 1 "Green Flag"). This plan covers **Build Phase 1 only** (spec §6.1). Phases 2–4 get their own plans after the Phase 1 playtest gate, because the gate's tuning results shape them.

**Scope of this plan vs. the spec:**
- In: project scaffold and single-file build (§3), Short Track (§5.2), driving feel (§5.3), drafting (§5.4), contact tiers, spins and damage (§5.7), a 15-car pack with roster names/numbers but no personalities (§5.5 table only), touch/tilt/keyboard/gamepad input and auto-throttle (§3, §5.1), chase/hood camera (§5.1), first-launch-to-green-flag path and control card (§5.1), rotate card (§3), quality steps (§3), minimal engine/scrape/crash audio (§5.14 subset), hosted copy on a real phone (§6.1).
- Out (later plans): Superspeedway, personalities and signature moves, items, the Big One, cautions, stages, pit stop, scoring/end card, ghosts, challenge links, Race of the Week, Family Standings, garage, spotter, main menu, home-screen install/service worker, Export/Import UI.

## Global Constraints

- Run commands from the repository root. All paths below are relative to it.
- Offline build output: `RACE TIME.html`, must open via `file://` with **zero network requests and zero console errors**, size **under 5,000,000 bytes**.
- **Playable within 10 seconds** of opening (first launch: name entry → green flag).
- **60 fps with the full 16-car field on a mid-range phone about three years old**; quality steps drop before frame rate does.
- Landscape only on phones; a "rotate your phone" card shows in portrait.
- Touch is primary; keyboard and standard gamepad also supported. Auto-throttle **on** by default.
- Storage: one localStorage key **`race_time_save_v1`** with a **`schemaVersion`** field (value `1`).
- No single incident short of a crash drops a car below **40% of top speed**; after a crash the car is controllable and at or above 40% of top speed within **3 seconds**.
- Every car has the same top speed (`track.topSpeed`); passing comes from drafting, lines and mistakes.
- Palette: ink `#0B1726`, Ocean `#4A7BAA`, Ember `#C97B4A`, mint `#7FD1AE`, alert `#D96A5A`, gold `#F2B705`.
- TypeScript must be **erasable syntax only** (no `enum`, no `namespace`, no constructor parameter properties) and relative imports use the **`.ts` extension**, so `node --test` can import sources directly.
- Sim modules (`src/core`, `src/track`, `src/sim`, `src/race`) must not import `three` or touch `window`/`document`.
- Real driver names stay in this private family build (spec §3 privacy line).
- Pushing to any remote or deploying the hosted copy is outward-facing: **ask the maintainer before every push/deploy.**

## Review Focus

1. **Phone interrupted mid-race** (incoming call, text, app switch, screen lock): the sim must pause, not jump forward by the hidden time; on return a "Tap to resume" card shows. → test in Task 2 (`loop clamps a long frame and pauses on hide`) and Task 10.
2. **Rotating to portrait mid-race:** race pauses, rotate card shows, renderer resizes, and rotating back resumes cleanly. → test in Task 10.
3. **Stuck touches:** a `touchcancel` (notification banner, palm, gesture) must release steering/brake; two thumbs plus the brake button at once must not confuse steering. → test in Task 8.
4. **Tilt permission denied or unavailable** (iPhone "Don't Allow", desktop): fall back to touch steering with a short notice, never a dead car. → test in Task 8.
5. **localStorage unavailable or throwing** (Safari private mode, quota): the game still plays with in-memory settings. → test in Task 2.

---

## File Structure

```
RACE TIME/
  package.json, tsconfig.json, index.html, build.mjs, .gitignore
  race-time.svg                 icon (simple checkered-flag + number mark)
  src/
    main.ts                     boot: load save → first launch or race; wires loop, input, render, UI, audio
    style.css                   UI styling (HUD, cards, buttons), palette tokens
    debug.ts                    window.__RACE_DEBUG__ hooks for Playwright
    core/rng.ts                 seeded PRNG
    core/loop.ts                fixed-timestep loop with pause/visibility
    core/storage.ts             SaveData v1 load/write with fallback
    track/track.ts              TrackDef → Track (sampling, curvature, bank)
    track/shortTrack.ts         SHORT_TRACK definition
    sim/types.ts                CarState, InputState, SimEvent, CarLook
    sim/tuning.ts               all feel constants in one object
    sim/car.ts                  per-car physics step
    sim/draft.ts                draft meter, slingshot, tandem, side draft
    sim/contact.ts              contact classification and resolution
    sim/world.ts                World + stepWorld (orders the systems)
    sim/ai.ts                   pack AI (lane holding, draft seeking, passing)
    race/roster.ts              15 rivals: name, number, colors (no personalities yet)
    race/race.ts                grid, countdown, laps, standings, results
    input/steer.ts              pure mapping functions (keyboard/touch/tilt/gamepad → steer)
    input/input.ts              DOM/Gamepad/DeviceOrientation listeners → InputState
    render/scene.ts             renderer, lights, night sky, resize
    render/trackMesh.ts         banked ribbon, walls, apron, infield, simple grandstands, lights
    render/livery.ts            CanvasTexture livery (number, colors, sponsor)
    render/carMesh.ts           low-poly stock car + livery
    render/camera.ts            chase / hood camera
    render/fx.ts                screen shake, spark pool, tire smoke pool
    render/quality.ts           quality governor (frame-time driven levels)
    ui/firstLaunch.ts           driver-name entry
    ui/hud.ts                   position, lap, mph, draft meter, damage
    ui/controlCard.ts           3-line control card during countdown
    ui/overlays.ts              rotate card, pause/resume card, notices
    ui/results.ts               finish order + Race Again
    ui/settings.ts              auto-throttle, steer mode, camera, sound
    audio/audio.ts              engine drone, scrape, crash
  tests/
    *.test.mjs                  node --test unit tests (one per pure module)
    standalone.mjs              Playwright: file:// build, no network, no errors, size
    flow.mjs                    Playwright: first launch → green flag ≤ 10 s, HUD, results, rotate, pause
    perf.mjs                    Playwright: fps on desktop and phone emulation
  docs/superpowers/...          spec and plans
  docs/playtest/phase1.md       real-phone checklist and gate record
```

---

### Task 1: Project scaffold and single-file build

**Files:**
- Create: `package.json`, `tsconfig.json`, `index.html`, `build.mjs`, `.gitignore`, `race-time.svg`, `src/main.ts`, `src/style.css`, `src/debug.ts`, `tests/standalone.mjs`

**Interfaces:**
- Produces: `npm run dev` (Vite at `http://127.0.0.1:5175/`), `npm run build` (`tsc --noEmit && node build.mjs` → `dist/` + `RACE TIME.html`), `npm test` (`node --test tests/*.test.mjs`), `npm run verify` (`node tests/standalone.mjs && node tests/flow.mjs && node tests/perf.mjs`). `window.__RACE_DEBUG__: Record<string, (...a: any[]) => any>` registered by `src/debug.ts` via `registerDebug(name: string, fn: (...a: any[]) => any): void`.

- [ ] **Step 1: Initialize the repo and commit the existing docs**

```bash
# Start in the project root.
git init -b main
git add -- docs
git commit -m "docs: add RACE TIME Cycle 1 design and Phase 1 plan" -- docs
```

- [ ] **Step 2: Create `package.json`** with name `race-time`, `"type": "module"`, `"private": true`, the four scripts above, dependencies `three@^0.187.0`, devDependencies `@types/three@^0.187.0`, `typescript@^7.0.2`, `vite@^8.4.3`, `playwright-core@^1.66.0`. Copy `tsconfig.json` from the original scaffold. `.gitignore`: the scaffold’s list minus the audio lines, plus `RACE TIME.html` is **tracked** (not ignored).

- [ ] **Step 3: Create `index.html`** with `<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">`, `theme-color` `#0B1726`, title `RACE TIME`, icon `/race-time.svg`, and these elements: `<canvas id="track">`, `<main id="hud" hidden>`, `<div id="card" hidden>` (control/rotate/pause cards), `<div id="touch" hidden>` (touch zones and buttons), `<div id="screen" hidden>` (first launch, results, settings), `<div id="notice" role="status">`, `<script type="module" src="/src/main.ts">`. `src/main.ts` for now only registers `__RACE_DEBUG__.ready = () => true`.

- [ ] **Step 4: Create `build.mjs`** by adapting the existing scaffold: same Vite options and script/style inlining; output `RACE TIME.html`; inline `race-time.svg` as a data URI; licenses for `three` only; no audio accounting; **fail the build** (`process.exit(1)`) if the output is ≥ 5,000,000 bytes, and warn above 3,000,000.

- [ ] **Step 5: Write `tests/standalone.mjs`** (adapt the existing scaffold): assert `RACE TIME.html` size < 5,000,000; open it via `pathToFileURL` in headless Chrome (`--enable-unsafe-swiftshader`); collect `pageerror`, console errors, and any request whose URL is not the file itself, `data:` or `blob:`; wait for `window.__RACE_DEBUG__?.ready()`; assert the error list is empty.

- [ ] **Step 6: Install, build and verify**

Run: `npm install && npm run build && node tests/standalone.mjs`
Expected: build prints the output size; standalone exits 0 with no assertion errors.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json tsconfig.json index.html build.mjs .gitignore race-time.svg src tests "RACE TIME.html"
git commit -m "chore: scaffold RACE TIME with single-file offline build"
```

---

### Task 2: Core: seeded RNG, fixed-step loop, save data

**Files:**
- Create: `src/core/rng.ts`, `src/core/loop.ts`, `src/core/storage.ts`
- Test: `tests/core.test.mjs`

**Interfaces:**
- Produces:
  - `makeRng(seed: number): () => number` (mulberry32, returns [0,1)); `rngRange(rng: () => number, lo: number, hi: number): number`.
  - `createLoop(opts: { step: (dt: number) => void; render: (alpha: number) => void; dt?: number /* default 1/120 */; maxFrame?: number /* default 0.25 s */ }): Loop` where `Loop = { tick(nowMs: number): void; start(): void; stop(): void; pause(): void; resume(): void; readonly paused: boolean }`. `start()` drives `tick` from `requestAnimationFrame`; when `document.visibilityState` becomes `hidden`, the loop calls `pause()` and fires `onHidden` (a `Loop` property `onHidden?: () => void` the UI sets). `resume()` resets the frame clock so no catch-up happens.
  - `SaveData = { schemaVersion: 1; driverName: string; settings: Settings; bests: Record<string, number> }`, `Settings = { autoThrottle: boolean; steerMode: 'touch' | 'tilt'; camera: 'chase' | 'hood'; sound: boolean }`; `SAVE_KEY = 'race_time_save_v1'`; `defaultSave(): SaveData` (`driverName: ''`, `autoThrottle: true`, `steerMode: 'touch'`, `camera: 'chase'`, `sound: true`, `bests: {}`); `loadSave(store?: Pick<Storage,'getItem'> | null): SaveData`; `writeSave(data: SaveData, store?: Pick<Storage,'setItem'> | null): boolean`. Default `store` is `globalThis.localStorage` accessed inside a try/catch.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { makeRng, rngRange } from '../src/core/rng.ts'
import { createLoop } from '../src/core/loop.ts'
import { defaultSave, loadSave, writeSave, SAVE_KEY } from '../src/core/storage.ts'

test('same seed gives the same sequence, different seeds differ', () => {
  const a = makeRng(42), b = makeRng(42), c = makeRng(43)
  const sa = Array.from({ length: 5 }, a), sb = Array.from({ length: 5 }, b)
  assert.deepEqual(sa, sb)
  assert.notDeepEqual(sa, Array.from({ length: 5 }, c))
  for (let i = 0; i < 1000; i++) { const v = rngRange(a, 2, 3); assert(v >= 2 && v < 3) }
})

test('loop runs fixed steps and clamps a long frame (phone backgrounded)', () => {
  let steps = 0
  const loop = createLoop({ step: () => steps++, render: () => {} })
  loop.tick(0); loop.tick(1000 / 60)
  assert.equal(steps, 2)                 // 1/60 s = two 1/120 s steps
  steps = 0
  loop.tick(1000 / 60 + 30_000)          // 30 s hidden
  assert(steps <= 30, `ran ${steps} steps`) // capped at maxFrame 0.25 s
})

test('loop does no catch-up after pause/resume', () => {
  let steps = 0
  const loop = createLoop({ step: () => steps++, render: () => {} })
  loop.tick(0); loop.pause(); loop.tick(5000)
  assert.equal(steps, 0)
  loop.resume(); loop.tick(5000 + 1000 / 60); loop.tick(5000 + 2000 / 60)
  assert(steps <= 4)
})

test('save round-trips under race_time_save_v1 with schemaVersion 1', () => {
  const mem = new Map()
  const store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
  const s = defaultSave(); s.driverName = 'Ace'
  assert.equal(writeSave(s, store), true)
  assert.equal(JSON.parse(mem.get(SAVE_KEY)).schemaVersion, 1)
  assert.equal(loadSave(store).driverName, 'Ace')
  assert.equal(defaultSave().settings.autoThrottle, true)
})

test('corrupt or unavailable storage never breaks play', () => {
  assert.deepEqual(loadSave({ getItem: () => '{not json' }), defaultSave())
  assert.deepEqual(loadSave({ getItem: () => { throw new Error('denied') } }), defaultSave())
  assert.deepEqual(loadSave(null), defaultSave())
  assert.equal(writeSave(defaultSave(), { setItem: () => { throw new Error('quota') } }), false)
  const partial = { getItem: () => JSON.stringify({ schemaVersion: 1, driverName: 'Dad' }) }
  assert.equal(loadSave(partial).settings.steerMode, 'touch')   // missing fields filled from defaults
})
```

- [ ] **Step 2: Run to verify failure**

Run: `node --test tests/core.test.mjs`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement the three modules** with the signatures above. `loadSave` merges a parsed object over `defaultSave()` field by field, keeping only fields of the right type; `driverName` trimmed and cut to 16 characters.

- [ ] **Step 4: Run to verify pass**

Run: `node --test tests/core.test.mjs`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/core tests/core.test.mjs
git commit -m "feat: add seeded rng, fixed-step loop and save data v1"
```

---

### Task 3: Track model and the Short Track

**Files:**
- Create: `src/track/track.ts`, `src/track/shortTrack.ts`
- Test: `tests/track.test.mjs`

**Interfaces:**
- Produces:
  - `Segment = { kind: 'straight'; length: number; bank: number } | { kind: 'arc'; radius: number; angle: number; bank: number }` (metres; `angle` in radians, left-hand turns positive; `bank` in degrees).
  - `TrackDef = { id: string; name: string; topSpeed: number; halfWidth: number; apronWidth: number; lanes: number[]; laps: number; segments: Segment[] }`.
  - `TrackFrame = { pos: Vec3; tangent: Vec3; right: Vec3; up: Vec3; bank: number; curvature: number }` with `Vec3 = [number, number, number]`, world Y up; `right` points toward the outside wall (positive `x`) and is tilted by the bank.
  - `Track = { def: TrackDef; length: number; wrap(s: number): number; curvature(s: number): number; bank(s: number): number; frame(s: number, x?: number): TrackFrame }` where `frame(s, x)` returns the position offset laterally by `x` along the banked `right` vector.
  - `buildTrack(def: TrackDef): Track`.
  - `SHORT_TRACK: TrackDef` = `{ id: 'short', name: 'Short Track', topSpeed: 66, halfWidth: 8, apronWidth: 4, lanes: [-3, 3], laps: 10, segments: [straight 120 bank 6, arc r 90 angle π bank 26, straight 120 bank 6, arc r 90 angle π bank 26] }`.
- Lateral convention used by every later task: `x = 0` is the centreline, `x > 0` is up the track toward the outside wall at `x = +halfWidth`, the racing surface ends at `x = -halfWidth`, the apron runs from `-halfWidth` to `-(halfWidth + apronWidth)`, and nothing goes below that.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'

const t = buildTrack(SHORT_TRACK)
const near = (a, b, eps) => Math.abs(a - b) <= eps

test('Short Track is a closed half-mile', () => {
  assert(near(t.length, 240 + 2 * Math.PI * 90, 0.01))          // ≈ 805.49 m
  const a = t.frame(0).pos, b = t.frame(t.length - 1e-6).pos
  assert(near(a[0], b[0], 0.05) && near(a[2], b[2], 0.05))
  assert(near(t.wrap(t.length + 10), 10, 1e-9) && near(t.wrap(-10), t.length - 10, 1e-9))
})

test('curvature and banking follow the segments', () => {
  assert.equal(t.curvature(60), 0)
  assert(near(t.curvature(120 + 100), 1 / 90, 1e-9))
  assert(near(t.bank(120 + 140), 26, 1e-9))                     // mid-turn
  assert(near(t.bank(60), 6, 1e-9))                             // mid-straight
  const b = t.bank(119.9); assert(b >= 6 && b <= 26)            // smooth transition, no jump
})

test('lateral offset follows the banked right vector', () => {
  const f0 = t.frame(220, 0), f8 = t.frame(220, 8)
  const dy = f8.pos[1] - f0.pos[1]
  assert(near(dy, 8 * Math.sin(26 * Math.PI / 180), 0.05))     // the high lane is higher in the turn
})
```

- [ ] **Step 2: Run to verify failure**

Run: `node --test tests/track.test.mjs`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `buildTrack`** by walking the segments once to precompute each segment's start `s`, start position and heading in the XZ plane; `frame(s)` finds the segment by binary search and evaluates analytically (straight: linear; arc: rotate about the arc centre). Bank blends linearly over the first and last **20 m** of each arc between the neighbouring segment's bank and the arc's bank.

- [ ] **Step 4: Run to verify pass**

Run: `node --test tests/track.test.mjs`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/track tests/track.test.mjs
git commit -m "feat: add segment track model and Short Track"
```

---

### Task 4: Car physics and driving feel

**Files:**
- Create: `src/sim/types.ts`, `src/sim/tuning.ts`, `src/sim/car.ts`
- Test: `tests/car.test.mjs`

**Interfaces:**
- Consumes: `Track` (Task 3).
- Produces:
  - `InputState = { steer: number /* -1 down … +1 up */; throttle: number /* 0..1 */; brake: boolean }`.
  - `CarLook = { number: number; primary: string; secondary: string; sponsor: string }`.
  - `CarState = { id: number; s: number; x: number; v: number; vx: number; lap: number; draft: number; draftBonus: number; slingshot: number; spin: number; damage: number; onWall: boolean; onApron: boolean; edgeWarn: boolean; look: CarLook }` (`s` wraps to `[0, length)` and increments `lap` when it crosses 0 forward; `draft`, `draftBonus`, `slingshot` are written by Task 5; `spin` seconds remaining of lost control, written by Task 6).
  - `SimEvent = { kind: 'nearMiss' | 'sideswipe' | 'crash' | 'bumpDraft' | 'slingshot' | 'wall'; a: number; b?: number }`.
  - `TUNING` (initial values; the Phase 1 gate tunes them):

    | key | value | meaning |
    |---|---|---|
    | `ACCEL` | 26 | m/s² at zero speed, scaled by `(1 - v/top)` (90% of top in about 5.9 s) |
    | `BRAKE` | 20 | m/s² |
    | `STEER_MAX` | 9 | m/s lateral at full steer |
    | `STEER_RESPONSE` | 0.15 | s to reach target lateral speed |
    | `CENTRIFUGAL_K` | 0.06 | lateral push = `K * max(0, v²·κ − g·tan(bank))` up the track |
    | `SCRUB` | 0.05 | per-second fractional speed loss at full steer |
    | `WALL_DRAG` | 0.6 | per-second fractional loss while on the wall |
    | `WALL_DAMAGE` | 0.03 | damage per second on the wall |
    | `APRON_DRAG` | 0.5 | per-second fractional loss on the apron |
    | `FLOOR` | 0.4 | fraction of top speed that wall/apron never go below |
    | `EDGE_WARN` | 0.6 | m from wall or apron line that sets `edgeWarn` |
    | `CAR_LEN` / `CAR_W` | 5.2 / 2.0 | m |
    | `DAMAGE_TOP_LOSS` | 0.05 | top speed × `(1 − 0.05·damage)` |
  - `newCar(id: number, s: number, x: number, look: CarLook): CarState`; `effectiveTop(car: CarState, track: Track): number` = `track.def.topSpeed * (1 - DAMAGE_TOP_LOSS * car.damage) * (1 + car.draftBonus)`; `stepCar(car: CarState, input: InputState, track: Track, dt: number, events: SimEvent[]): void` (mutates). While `car.spin > 0` the input is ignored and steer is 0.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'
import { newCar, stepCar } from '../src/sim/car.ts'

const t = buildTrack(SHORT_TRACK), DT = 1 / 120, TOP = 66
const look = { number: 1, primary: '#C97B4A', secondary: '#0B1726', sponsor: 'FAMILY' }
const run = (car, secs, input, ev = []) => { for (let i = 0; i < secs / DT; i++) stepCar(car, typeof input === 'function' ? input(car) : input, t, DT, ev) }
const GAS = { steer: 0, throttle: 1, brake: false }
// simple line-holding driver used by several tests: steer toward target lane
const hold = target => car => ({ steer: Math.max(-1, Math.min(1, (target - car.x) * 0.8 - car.vx * 0.1)), throttle: 1, brake: false })

test('auto-throttle reaches 90% of top speed within 6 s from a standing start', () => {
  // a test-only drag strip so no turn interferes
  const strip = buildTrack({ ...SHORT_TRACK, segments: [
    { kind: 'straight', length: 2000, bank: 0 }, { kind: 'arc', radius: 300, angle: Math.PI, bank: 0 },
    { kind: 'straight', length: 2000, bank: 0 }, { kind: 'arc', radius: 300, angle: Math.PI, bank: 0 }] })
  const c = newCar(0, 0, 0, look)
  for (let i = 0; i < 6 / DT; i++) stepCar(c, GAS, strip, DT, [])
  assert(c.v >= 0.9 * TOP, `v=${c.v}`)
})

test('with no steering the car drifts up the track in a turn (centrifugal)', () => {
  const c = newCar(0, 120, -3, look); c.v = TOP
  run(c, 1.5, GAS)
  assert(c.x > -3 + 1.5, `x=${c.x}`)
})

test('steering down holds the lane through a full turn at speed', () => {
  const c = newCar(0, 120, -3, look); c.v = TOP
  let worst = 0; run(c, 4.3, car => { worst = Math.max(worst, Math.abs(car.x + 3)); return hold(-3)(car) })
  assert(worst < 1.0, `strayed ${worst} m`)
})

test('wall and apron scrub speed but never below 40% of top', () => {
  const ev = []
  const w = newCar(0, 0, 7, look); w.v = TOP; run(w, 10, { steer: 1, throttle: 0, brake: false }, ev)
  assert(w.onWall && w.v >= 0.4 * TOP - 1e-6 && w.damage > 0)
  assert(ev.some(e => e.kind === 'wall'))
  const a = newCar(0, 0, -10, look); a.v = TOP; run(a, 10, { steer: -1, throttle: 0, brake: false })
  assert(a.onApron && a.v >= 0.4 * TOP - 1e-6)
  assert(a.x >= -(8 + 4) + 1.0 - 1e-6)            // car edge stops at the apron's inner limit
})

test('edge warning fires before the wall', () => {
  const c = newCar(0, 0, 8 - 1.0 - 0.5, look)      // car edge 0.5 m from the wall
  stepCar(c, GAS, t, DT, [])
  assert.equal(c.edgeWarn, true); assert.equal(c.onWall, false)
})

test('a line-holding bot laps the Short Track in 12–14 s', () => {
  const c = newCar(0, 0, -3, look); c.v = TOP
  let time = 0; while (c.lap < 1 && time < 30) { stepCar(c, hold(-3)(c), t, DT, []); time += DT }
  assert(time >= 12 && time <= 14, `lap ${time.toFixed(2)} s`)
})

test('the step is deterministic', () => {
  const a = newCar(0, 0, 0, look), b = newCar(0, 0, 0, look)
  run(a, 5, hold(2)); run(b, 5, hold(2))
  assert.deepEqual(a, b)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `node --test tests/car.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `types.ts`, `tuning.ts`, `car.ts`** with the signatures and constants above. Order inside `stepCar`: spin timer → throttle/brake/scrub → lateral target (`steer * STEER_MAX`, first-order response) → centrifugal push → integrate `s`, `x` (advance `s` by `v·dt`) → wall/apron clamp and drag with floor → edge warning → lap wrap. `v` never goes negative. Emit one `wall` event when `onWall` turns true.

- [ ] **Step 4: Run to verify pass; if the lap-time test misses, tune only `SCRUB` or `CENTRIFUGAL_K` and record the new values in `tuning.ts`**

Run: `node --test tests/car.test.mjs`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/sim/types.ts src/sim/tuning.ts src/sim/car.ts tests/car.test.mjs
git commit -m "feat: add track-space car physics with banking, wall and apron floors"
```

---

### Task 5: Drafting

**Files:**
- Create: `src/sim/draft.ts`
- Modify: `src/sim/tuning.ts` (add draft constants)
- Test: `tests/draft.test.mjs`

**Interfaces:**
- Consumes: `CarState`, `Track`, `SimEvent`, `TUNING` (Task 4).
- Produces: `updateDraft(cars: CarState[], track: Track, dt: number, events: SimEvent[]): void`, run **before** each car's `stepCar`. It sets each car's `draft` (0..1), `slingshot` (seconds left) and `draftBonus` (the fraction `effectiveTop` adds). New `TUNING` keys:

  | key | value | meaning |
  |---|---|---|
  | `DRAFT_RANGE` | 20 | m behind the leader's tail where the meter fills |
  | `DRAFT_LANE` | 1.2 | m max lateral offset to count as "in line" |
  | `DRAFT_FILL` / `DRAFT_DRAIN` | 0.8 / 0.5 | per second |
  | `DRAFT_MAX_BONUS` | 0.06 | bonus at a full meter (spec: up to about +6%) |
  | `SLINGSHOT_BONUS` / `SLINGSHOT_TIME` | 0.08 / 1.5 | burst when pulling out with a full meter |
  | `SLINGSHOT_PULLOUT` | 2.0 | m lateral move out of line that triggers it |
  | `TANDEM_RANGE` / `TANDEM_BONUS` | 6 / 0.02 | a leader with a follower this close goes faster too |
  | `SIDE_DRAFT_RANGE` / `SIDE_DRAFT_PENALTY` | 5 / 0.015 | alongside (`|Δs|` < 5, `CAR_W` < `|Δx|` < 3.5) slows the other car |

  `draftBonus = DRAFT_MAX_BONUS·draft + (slingshot > 0 ? SLINGSHOT_BONUS : 0) + (tandem ? TANDEM_BONUS : 0) − (sideDrafted ? SIDE_DRAFT_PENALTY : 0)`. Distances along the track use the wrapped forward gap.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'
import { newCar } from '../src/sim/car.ts'
import { updateDraft } from '../src/sim/draft.ts'

const t = buildTrack(SHORT_TRACK), DT = 1 / 120
const look = { number: 1, primary: '#fff', secondary: '#000', sponsor: '' }
const pair = (gap, dx) => { const lead = newCar(0, 100, 0, look), f = newCar(1, 100 - 5.2 - gap, dx, look); lead.v = f.v = 60; return [lead, f] }
const tick = (cars, secs, ev = []) => { for (let i = 0; i < secs / DT; i++) updateDraft(cars, t, DT, ev) }

test('meter fills when tucked in line and the bonus caps at +6%', () => {
  const [l, f] = pair(8, 0.5); tick([l, f], 3)          // 8 m gap: in draft range, outside tandem range
  assert.equal(f.draft, 1)
  assert(Math.abs(f.draftBonus - 0.06) < 1e-9, `bonus=${f.draftBonus}`)
  assert.equal(l.draft, 0); assert.equal(l.draftBonus, 0)
})

test('no draft when out of line or too far back', () => {
  const [l1, f1] = pair(8, 2.5); tick([l1, f1], 3); assert.equal(f1.draft, 0)
  const [l2, f2] = pair(25, 0); tick([l2, f2], 3); assert.equal(f2.draft, 0)
})

test('pulling out with a full meter fires a slingshot', () => {
  const ev = []; const [l, f] = pair(8, 0); tick([l, f], 3)
  f.x = 3; tick([l, f], DT, ev)
  assert(f.slingshot > 0 && f.draftBonus >= 0.08 - 1e-9)
  assert(ev.some(e => e.kind === 'slingshot' && e.a === 1))
})

test('a close follower pushes the leader (tandem) and alongside slows (side draft)', () => {
  const [l, f] = pair(3, 0); tick([l, f], 0.5); assert(l.draftBonus >= 0.02 - 1e-9)
  const a = newCar(0, 100, -1.5, look), b = newCar(1, 101, 1.5, look); tick([a, b], 0.5)
  assert(a.draftBonus < 0 && b.draftBonus < 0)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `node --test tests/draft.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `updateDraft`**: for each car, find the nearest car ahead within `DRAFT_RANGE` and `DRAFT_LANE`; fill or drain the meter; detect pull-out (was in line with `draft === 1` last tick, now `|Δx|` > `SLINGSHOT_PULLOUT`) to start the slingshot and emit the event; apply tandem and side-draft terms. Pairs are found by sorting cars by `s` once per call (16 cars, no spatial index needed).

- [ ] **Step 4: Run to verify pass**

Run: `node --test tests/draft.test.mjs`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/sim/draft.ts src/sim/tuning.ts tests/draft.test.mjs
git commit -m "feat: add draft meter, slingshot, tandem push and side draft"
```

---

### Task 6: Contact tiers, spins and damage

**Files:**
- Create: `src/sim/contact.ts`, `src/sim/world.ts`
- Modify: `src/sim/tuning.ts` (contact constants)
- Test: `tests/contact.test.mjs`

**Interfaces:**
- Consumes: Tasks 4–5.
- Produces:
  - `createContactTracker(): { resolve(cars: CarState[], track: Track, events: SimEvent[]): void }` (keeps last tick's signed gaps per pair for near-miss detection).
  - `World = { track: Track; cars: CarState[]; time: number; events: SimEvent[] }`; `createWorld(track: Track, cars: CarState[]): World`; `stepWorld(world: World, inputs: InputState[], dt: number): void` that clears `events`, then runs `updateDraft` → `stepCar` per car → `resolve`, and advances `time`. `inputs[i]` belongs to `cars[i]`.
  - Classification for an overlapping pair (`|Δs| < CAR_LEN` and `|Δx| < CAR_W`): **rear contact** when `|Δs|/CAR_LEN > |Δx|/CAR_W`, else **side contact**.
    - Rear, closing speed `< BUMP_DV` (3 m/s) on a straight (`|κ| < 0.002`): **bumpDraft**: leader `v += 0.5·Δv`, follower `v −= 0.5·Δv`, cars separated, no damage.
    - Rear, closing speed `≥ CRASH_DV` (6 m/s), or `≥ BUMP_DV` in a turn: **crash**: the leader spins.
    - Rear otherwise: **sideswipe** for both.
    - Side, lateral closing speed `≥ SIDE_CRASH_DVX` (4 m/s): **crash**: the car with the smaller `|vx|` toward the other spins.
    - Side otherwise: **sideswipe**: both lose 3% speed, pushed apart laterally, `damage += 0.05`.
  - **Crash** effect on the spinning car, exported as `applyCrash(car: CarState, track: Track): void`: `spin = 1.2`, `v = 0.35·top`, `damage += 0.2` (capped at 1). While spinning the car coasts (no throttle, no brake, no steer).
  - **nearMiss**: the passing car's signed gap to another car changes sign this tick while `CAR_W ≤ |Δx| ≤ CAR_W + 1.0` and they did not overlap; event `{ kind: 'nearMiss', a: passer, b: passed }`.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildTrack } from '../src/track/track.ts'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'
import { newCar } from '../src/sim/car.ts'
import { createWorld, stepWorld } from '../src/sim/world.ts'

const t = buildTrack(SHORT_TRACK), DT = 1 / 120, TOP = 66
const look = { number: 1, primary: '#fff', secondary: '#000', sponsor: '' }
const GAS = { steer: 0, throttle: 1, brake: false }
const worldOf = (...specs) => createWorld(t, specs.map(([s, x, v], i) => Object.assign(newCar(i, s, x, look), { v })))

test('a gentle push from behind on a straight is a bump-draft that helps the leader', () => {
  const w = worldOf([50, 0, 55], [50 - 5.1, 0, 57])
  stepWorld(w, [GAS, GAS], DT)
  assert(w.events.some(e => e.kind === 'bumpDraft'))
  assert(w.cars[0].v > 55 && w.cars[0].spin === 0 && w.cars[0].damage === 0)
})

test('a hard hit from behind, or any shove in a turn, spins the leader', () => {
  const w = worldOf([50, 0, 50], [50 - 5.1, 0, 58]); stepWorld(w, [GAS, GAS], DT)
  assert(w.events.some(e => e.kind === 'crash') && w.cars[0].spin > 0)
  const u = worldOf([200, 0, 50], [200 - 5.1, 0, 54]); stepWorld(u, [GAS, GAS], DT)   // s=200 is in turn 1
  assert(u.cars[0].spin > 0)
})

test('side contact: slow is a sideswipe, fast is a crash', () => {
  const a = worldOf([50, -0.9, 60], [50, 0.9, 60]); a.cars[0].vx = 1; a.cars[1].vx = -1
  stepWorld(a, [GAS, GAS], DT)
  assert(a.events.some(e => e.kind === 'sideswipe') && a.cars.every(c => c.spin === 0 && c.damage > 0))
  const b = worldOf([50, -0.9, 60], [50, 0.9, 60]); b.cars[0].vx = 5; b.cars[1].vx = 0
  stepWorld(b, [GAS, GAS], DT)
  assert(b.cars[1].spin > 0 && b.cars[0].spin === 0)
})

test('passing close without touching is a near-miss for the passer', () => {
  const w = worldOf([50, 2.5, 60], [49.9, 0, 66]); const seen = []
  for (let i = 0; i < 60; i++) { stepWorld(w, [GAS, GAS], DT); seen.push(...w.events) }
  assert(seen.some(e => e.kind === 'nearMiss' && e.a === 1 && e.b === 0))
  assert(!seen.some(e => e.kind === 'sideswipe' || e.kind === 'crash'))
})

test('after a crash the car is controllable and back to 40% of top within 3 s', () => {
  const w = worldOf([50, 0, 60]); applyCrash(w.cars[0], t)
  const c = w.cars[0]
  assert(c.spin > 0 && c.v < 0.4 * TOP && c.damage >= 0.2)
  for (let i = 0; i < 3 / DT; i++) stepWorld(w, [GAS], DT)
  assert(c.spin === 0 && c.v >= 0.4 * TOP, `v=${c.v}`)
})
```

(Add `import { applyCrash } from '../src/sim/contact.ts'` to the test's imports.)

- [ ] **Step 2: Run to verify failure**

Run: `node --test tests/contact.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `contact.ts` and `world.ts`** per the rules above; add `BUMP_DV: 3`, `CRASH_DV: 6`, `SIDE_CRASH_DVX: 4`, `SPIN_TIME: 1.2`, `CRASH_SPEED: 0.35`, `CRASH_DAMAGE: 0.2`, `SWIPE_LOSS: 0.03`, `SWIPE_DAMAGE: 0.05`, `NEAR_MISS_BAND: 1.0` to `TUNING`. Separate overlapping cars by moving each half the overlap along the contact axis. A pair resolves at most once per tick.

- [ ] **Step 4: Run all unit tests**

Run: `npm test`
Expected: PASS (all core, track, car, draft, contact tests).

- [ ] **Step 5: Commit**

```bash
git add src/sim tests/contact.test.mjs
git commit -m "feat: add contact tiers, crash spins, damage and the world step"
```

---

### Task 7: Pack AI, roster and the race

**Files:**
- Create: `src/sim/ai.ts`, `src/race/roster.ts`, `src/race/race.ts`
- Test: `tests/race.test.mjs`

**Interfaces:**
- Consumes: Tasks 2–6.
- Produces:
  - `ROSTER: { name: string; short: string; number: number; primary: string; secondary: string }[]`, exactly the 15 drivers and numbers of spec §5.5 in table order (#3, #43, #24, #88, #48, #17, #9, #14, #5, #20, #11, #12, #45, #19, #22). `short` is the HUD label (e.g. `NO. 3`, `NO. 43`). Colors are the builder's call within each driver's well-known scheme.
  - `PLAYER_LOOK: CarLook = { number: 1, primary: '#C97B4A', secondary: '#0B1726', sponsor: 'FAMILY' }` (placeholder until the Phase 3 garage).
  - `aiInput(car: CarState, world: World, rng: () => number, pace: number): InputState`: hold a target lane from `track.def.lanes`; seek the draft of the nearest car ahead; change lane to pass when the gap ahead is under 12 m and the other lane is clear for ±8 m; brake when closing on the car ahead faster than `BUMP_DV`; `pace` (0.985–1.0, from the seed) scales throttle.
  - `Race = { world: World; phase: 'countdown' | 'green' | 'finished'; countdown: number; playerId: number; step(dt: number, player: InputState): void; standings(): number[] /* car ids, leader first */; results(): { id: number; position: number; laps: number }[] }`.
  - `createRace(opts: { track: TrackDef; seed: number; playerGrid: number /* 1-based */; playerLook: CarLook }): Race`. Grid: two-wide rows, 8 m apart, starting 30 m behind the line, lanes from `track.def.lanes`; `countdown` starts at 3 s; cars hold still until `phase` becomes `green`; the race finishes when the leader completes `track.def.laps`, after which every other car is classified by distance at that moment (no waiting). Quick Race uses `playerGrid: 12`.
  - Standings order by total distance `lap·length + s`.

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { SHORT_TRACK } from '../src/track/shortTrack.ts'
import { ROSTER, PLAYER_LOOK } from '../src/race/roster.ts'
import { createRace } from '../src/race/race.ts'

const DT = 1 / 120
const hold = car => ({ steer: Math.max(-1, Math.min(1, (-3 - car.x) * 0.8 - car.vx * 0.1)), throttle: 1, brake: false })
const runRace = (seed, maxSecs = 400) => {
  const r = createRace({ track: SHORT_TRACK, seed, playerGrid: 12, playerLook: PLAYER_LOOK })
  let t = 0; while (r.phase !== 'finished' && t < maxSecs) { r.step(DT, hold(r.world.cars[r.playerId])); t += DT }
  return { r, t }
}

test('roster is the 15 spec drivers with their numbers', () => {
  assert.deepEqual(ROSTER.map(d => d.number), [3, 43, 24, 88, 48, 17, 9, 14, 5, 20, 11, 12, 45, 19, 22])
})

test('16 cars, player starts 12th, nobody moves during the countdown', () => {
  const r = createRace({ track: SHORT_TRACK, seed: 1, playerGrid: 12, playerLook: PLAYER_LOOK })
  assert.equal(r.world.cars.length, 16)
  assert.equal(r.standings().indexOf(r.playerId), 11)
  const s0 = r.world.cars.map(c => c.s); for (let i = 0; i < 2 / DT; i++) r.step(DT, hold(r.world.cars[r.playerId]))
  assert.deepEqual(r.world.cars.map(c => c.s), s0)
  assert.equal(r.phase, 'countdown')
})

test('a 10-lap race finishes in under 3 minutes and classifies everyone', () => {
  const { r, t } = runRace(7)
  assert.equal(r.phase, 'finished'); assert(t < 3 + 180, `race took ${t.toFixed(1)} s`)
  const res = r.results(); assert.equal(res.length, 16)
  assert.deepEqual(res.map(x => x.position), Array.from({ length: 16 }, (_, i) => i + 1))
})

test('the pack keeps racing: no AI car stays below 40% of top for more than 3 s', () => {
  const r = createRace({ track: SHORT_TRACK, seed: 3, playerGrid: 12, playerLook: PLAYER_LOOK })
  const slow = new Map(); let worst = 0
  for (let i = 0; i < 90 / DT; i++) {
    r.step(DT, hold(r.world.cars[r.playerId]))
    if (r.phase !== 'green') continue
    for (const c of r.world.cars) if (c.id !== r.playerId) {
      const n = c.v < 0.4 * 66 ? (slow.get(c.id) ?? 0) + DT : 0; slow.set(c.id, n); worst = Math.max(worst, n)
    }
  }
  assert(worst <= 3, `an AI car was stuck ${worst.toFixed(2)} s`)
})

test('the same seed and inputs replay identically', () => {
  const a = runRace(11).r.results(), b = runRace(11).r.results()
  assert.deepEqual(a, b)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `node --test tests/race.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `roster.ts`, `ai.ts`, `race.ts`** per the interfaces. `createRace` makes one `makeRng(seed)` and derives each AI car's `pace` and lane preference from it in car order, so seeds stay reproducible. The grid order of AI cars is the roster order shuffled by the seed.

- [ ] **Step 4: Run to verify pass**

Run: `npm test`
Expected: PASS (all unit tests).

- [ ] **Step 5: Commit**

```bash
git add src/sim/ai.ts src/race tests/race.test.mjs
git commit -m "feat: add roster, pack AI and the Quick Race"
```

---

### Task 8: Input: touch, tilt, keyboard, gamepad

**Files:**
- Create: `src/input/steer.ts`, `src/input/input.ts`
- Test: `tests/input.test.mjs`

**Interfaces:**
- Consumes: `InputState` (Task 4), `Settings` (Task 2).
- Produces (pure, in `steer.ts`):
  - `touchSteer(points: { x: number; y: number; id: number }[], width: number, buttons: { id: number }[]): number` → −1 (left half held), +1 (right half), 0 (none or both halves); points whose id is on a button are ignored.
  - `keyboardSteer(keys: ReadonlySet<string>): { steer: number; brake: boolean; throttle: number }`: `ArrowLeft`/`KeyA` → −1, `ArrowRight`/`KeyD` → +1, `ArrowDown`/`KeyS`/`Space` → brake, `ArrowUp`/`KeyW` → throttle 1 (used when auto-throttle is off).
  - `gamepadSteer(axes: readonly number[], buttons: readonly { pressed: boolean; value: number }[]): { steer: number; brake: boolean; throttle: number }`: left stick X with **0.15** deadzone rescaled to ±1, button 7 (RT) throttle value, button 6 (LT) or 0 (A) brake.
  - `tiltSteer(gamma: number, beta: number, angle: 0 | 90 | -90 | 180): number`: uses `beta` in landscape (`angle` ±90, sign flipped for −90), `gamma` in portrait; **±25°** maps to ±1, clamped.
  - Screen-to-track steer mapping: cars run counter-clockwise, so with the chase camera the inside of every turn is screen-left and "down the track" is `x` decreasing. Screen-left (−1) is therefore track steer −1: `toTrackSteer(screen: number): number` is the identity today, kept as the single place to flip if a clockwise track is ever added.
- Produces (DOM, in `input.ts`): `createInput(root: HTMLElement, getSettings: () => Settings, notify: (msg: string) => void): { read(): InputState & { camToggle: boolean }; requestTilt(): Promise<boolean>; dispose(): void }`. It renders into `#touch`: two full-height half-screen zones, a **brake button bottom-left** and a reserved **item button bottom-right** (disabled in Phase 1), both at least 64 px. `touchend` and `touchcancel` both release a point. Throttle is `1` when `autoThrottle` is on, otherwise from keyboard/gamepad/no-brake touch. `requestTilt()` calls `DeviceOrientationEvent.requestPermission()` when it exists; on denial, missing API, or no events within 1 s, it sets `steerMode` back to `'touch'`, calls `notify('Tilt isn't available, using touch steering.')` and resolves `false`. `C` key / gamepad button 3 (Y) toggles the camera (`camToggle` true for one read).

- [ ] **Step 1: Write the failing tests**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { touchSteer, keyboardSteer, gamepadSteer, tiltSteer, toTrackSteer } from '../src/input/steer.ts'

test('touch halves steer, both halves cancel, button touches are ignored', () => {
  assert.equal(touchSteer([{ x: 100, y: 300, id: 1 }], 800, []), -1)
  assert.equal(touchSteer([{ x: 700, y: 300, id: 2 }], 800, []), 1)
  assert.equal(touchSteer([{ x: 100, y: 300, id: 1 }, { x: 700, y: 300, id: 2 }], 800, []), 0)
  assert.equal(touchSteer([{ x: 60, y: 560, id: 3 }, { x: 700, y: 300, id: 2 }], 800, [{ id: 3 }]), 1) // thumb on brake + steer right
  assert.equal(touchSteer([], 800, []), 0)
})

test('keyboard and gamepad mappings', () => {
  assert.deepEqual(keyboardSteer(new Set(['ArrowLeft', 'Space'])), { steer: -1, brake: true, throttle: 0 })
  assert.equal(keyboardSteer(new Set(['KeyD', 'KeyW'])).throttle, 1)
  const btn = (p = false, v = 0) => ({ pressed: p, value: v })
  const pad = gamepadSteer([0.1, 0], Array.from({ length: 8 }, () => btn()))
  assert.equal(pad.steer, 0)                                           // inside deadzone
  assert(Math.abs(gamepadSteer([1, 0], Array.from({ length: 8 }, () => btn())).steer - 1) < 1e-9)
})

test('tilt maps ±25° to full steer in landscape and clamps', () => {
  assert.equal(tiltSteer(0, 25, 90), 1)
  assert.equal(tiltSteer(0, 25, -90), -1)
  assert.equal(tiltSteer(0, 60, 90), 1)
  assert(Math.abs(tiltSteer(0, 12.5, 90) - 0.5) < 1e-9)
})

test('screen-left steers down the track (toward the inside)', () => {
  assert.equal(toTrackSteer(-1), -1)
  assert.equal(toTrackSteer(1), 1)
})
```

- [ ] **Step 2: Run to verify failure**

Run: `node --test tests/input.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `steer.ts` and `input.ts`** per the interfaces. Listeners are `passive: false` on the touch layer only, with `preventDefault` to stop page scroll and zoom.

- [ ] **Step 4: Run to verify pass**

Run: `node --test tests/input.test.mjs`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/input tests/input.test.mjs
git commit -m "feat: add touch, tilt, keyboard and gamepad input"
```

---

### Task 9: Rendering: track, cars, camera, effects, quality steps

**Files:**
- Create: `src/render/scene.ts`, `src/render/trackMesh.ts`, `src/render/livery.ts`, `src/render/carMesh.ts`, `src/render/camera.ts`, `src/render/fx.ts`, `src/render/quality.ts`
- Test: `tests/quality.test.mjs`

**Interfaces:**
- Consumes: `Track` (Task 3), `CarState`, `CarLook`, `SimEvent` (Task 4).
- Produces:
  - `createQualityGovernor(opts?: { levels?: number /* 4 */; downMs?: number /* 18 */; upMs?: number /* 12 */; window?: number /* 90 frames */ }): { sample(frameMs: number): void; readonly level: number /* 0 = best */ }`. Steps **down** one level after a full window whose average exceeds `downMs`, **up** one level after three consecutive windows under `upMs`; starts at level 1 on touch devices and 0 elsewhere (`startLevel` option).
  - Quality levels (applied by `scene.ts`): 0 = pixel ratio `min(devicePixelRatio, 2)`, shadows on, full crowd/particles; 1 = pixel ratio 1.5, shadows on; 2 = pixel ratio 1.0, shadows off, half particles; 3 = pixel ratio 0.75, shadows off, quarter particles, distant cars (> 120 m) as simple boxes.
  - `createScene(canvas: HTMLCanvasElement): { renderer; scene; camera; setQuality(level: number): void; resize(): void; render(): void }`: night sky gradient from ink `#0B1726` to Ocean `#4A7BAA` at the horizon, track lights as a few directional/hemisphere lights (no per-light shadows beyond one).
  - `buildTrackMesh(track: Track): THREE.Group`: banked ribbon sampled every 2 m from `x = −(halfWidth+apronWidth)` to `+halfWidth`, apron tinted darker, start/finish line, SAFER-barrier wall on the outside, lane stripe, infield grass, simple box grandstands with lit-window texture.
  - `drawLivery(look: CarLook, size?: number): HTMLCanvasElement`; `buildCar(look: CarLook): THREE.Group` (low-poly stock car body, wheels, number on door and roof from the livery canvas).
  - `placeCar(group: THREE.Group, frame: TrackFrame, car: CarState): void`: positions on the track frame at `(car.s, car.x)`, yaws by `atan2(car.vx, car.v)`, adds lean (roll) proportional to `vx` and a spin yaw while `car.spin > 0`.
  - `updateCamera(cam: THREE.PerspectiveCamera, track: Track, car: CarState, mode: 'chase' | 'hood', dt: number): void`: chase sits 9 m behind and 3.2 m above along the track frame, smoothed; hood sits at the windshield.
  - `createFx(scene: THREE.Scene): { onEvents(events: SimEvent[], cars: CarState[], playerId: number): void; update(dt: number): void; shakeOffset(): [number, number]; setDensity(f: number): void }`: pooled sparks (sideswipe, wall), tire smoke (crash, spin), screen shake (crash strong, sideswipe light, `edgeWarn` light continuous rumble). Pools are allocated once; nothing is allocated per frame.

- [ ] **Step 1: Write the failing governor test**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { createQualityGovernor } from '../src/render/quality.ts'

test('quality steps down on sustained slow frames and back up slowly', () => {
  const g = createQualityGovernor({ startLevel: 0 })
  for (let i = 0; i < 90; i++) g.sample(25)
  assert.equal(g.level, 1)
  for (let i = 0; i < 90 * 5; i++) g.sample(25)
  assert.equal(g.level, 3)                       // capped at the last level
  for (let i = 0; i < 90 * 2; i++) g.sample(8)
  assert.equal(g.level, 3)                       // two good windows aren't enough
  for (let i = 0; i < 90; i++) g.sample(8)
  assert.equal(g.level, 2)
})

test('a single hitch does not drop quality', () => {
  const g = createQualityGovernor({ startLevel: 0 })
  for (let i = 0; i < 89; i++) g.sample(10); g.sample(200)
  assert.equal(g.level, 0)
})
```

- [ ] **Step 2: Run to verify failure, implement `quality.ts`, run to verify pass**

Run: `node --test tests/quality.test.mjs`
Expected: first FAIL, then PASS (2 tests).

- [ ] **Step 3: Implement the remaining render modules** per the interfaces, and wire them in `src/main.ts` behind a temporary debug route: `?view=track` renders the track with a 16-car static grid from `createRace` and an orbiting camera. Register `__RACE_DEBUG__.renderInfo = () => ({ calls, triangles, level })` from `renderer.info`.

- [ ] **Step 4: Visual check**

Run: `npm run dev`, then in Playwright or the browser open `http://127.0.0.1:5175/?view=track` at 1440×900 and at 844×390 (phone landscape); save screenshots to `reports/track-desktop.jpg` and `reports/track-phone.jpg`.
Expected: banked turns visibly tilt, liveries show numbers readable at chase distance, no console errors, `renderInfo().calls` under 150.

- [ ] **Step 5: Commit**

```bash
git add src/render src/main.ts tests/quality.test.mjs
git commit -m "feat: render banked Short Track, stock cars, camera, fx and quality steps"
```

---

### Task 10: Game flow and UI: first launch, countdown, HUD, pause, rotate, results, settings

**Files:**
- Create: `src/ui/firstLaunch.ts`, `src/ui/hud.ts`, `src/ui/controlCard.ts`, `src/ui/overlays.ts`, `src/ui/results.ts`, `src/ui/settings.ts`
- Modify: `src/main.ts`, `src/style.css`, `src/debug.ts`
- Test: `tests/flow.mjs`

**Interfaces:**
- Consumes: everything above.
- Produces the app flow in `main.ts`:
  1. Load save. If `driverName` is empty, show **first launch** (one text field, max 16 chars, placeholder `Driver name`, button **Start your engines**). Enter/tap saves the name and starts a Quick Race immediately. If the name exists, start a Quick Race immediately.
  2. **Countdown** (3 s, big `3 · 2 · 1 · GREEN`) with the **control card** overlaid. Touch copy, exactly: `Hold left or right side to steer` / `Brake: bottom-left button` / `Hold your lane in the turns`. Keyboard copy: `← → or A D to steer` / `↓ or Space to brake` / `C changes camera`.
  3. **HUD** (top bar, thumbs-clear): position `P12/16`, `LAP 1/10`, speed in mph (`v × 2.23694`, integer), draft meter bar (mint fill, Ember when slingshot is active), damage pips (alert color), edge rumble indicator. Updated at most every 6th frame (the original design’s re-render rule).
  4. **Pause** on `visibilitychange` hidden, on the pause button (top-right), or on `Escape`: card with **Resume**, **Settings**, **Restart**. Returning to the page shows the pause card; it never auto-resumes.
  5. **Rotate card**: when `matchMedia('(orientation: portrait)')` matches on a touch device, pause and show `Turn your phone sideways to race`; when it stops matching, resize the renderer and show the pause card.
  6. **Results** at the checkered flag: finish order with `short` names and numbers, the player's row highlighted in gold; best finish saved in `bests.short` (lower is better); buttons **Race again** and **Settings**.
  7. **Settings**: Auto-throttle (on/off), Steering (Touch / Tilt; choosing Tilt calls `requestTilt()` from the tap), Camera (Chase / Hood), Sound (on/off); every change writes the save.
- `__RACE_DEBUG__` adds: `state() → { phase, playerPos, lap, mph, quality, paused }`, `finishRace()` (jumps the leader to the final lap's last 50 m for tests), `setName(name)`.

- [ ] **Step 1: Write `tests/flow.mjs`** (Playwright, against `npm run dev` at `GAME_URL` or `http://127.0.0.1:5175/`):
  - Fresh context, viewport 844×390, `hasTouch: true`, `isMobile: true`. Start a timer at `goto`. Fill the name field with `Ace`, tap **Start your engines**. Wait for `state().phase === 'green'`. **Assert elapsed < 10,000 ms.**
  - Assert the control card text contains `Hold left or right side to steer`, then is hidden after green.
  - Hold a touch on the right half for 2 s via `page.touchscreen`/CDP `Input.dispatchTouchEvent`; assert `state().mph > 0` and the HUD shows `LAP 1/10`.
  - Dispatch `visibilitychange` with `document.visibilityState` stubbed to `hidden`; assert `state().paused === true` and the pause card is visible; tap **Resume**; assert not paused.
  - Set viewport to 390×844; assert the rotate card is visible and paused; set back to 844×390; assert the pause card shows.
  - Call `finishRace()`; wait for results; assert 16 rows and one highlighted row; tap **Race again**; assert `state().phase === 'countdown'`.
  - Reload: assert no first-launch screen (name persisted) and the countdown starts.
  - Assert no page errors or console errors throughout. Save screenshots `reports/flow-*.jpg`.

- [ ] **Step 2: Run to verify failure**

Run: `npm run dev` (separate terminal) then `node tests/flow.mjs`
Expected: FAIL at the first missing element.

- [ ] **Step 3: Implement the UI modules and flow** per the interfaces, styling with the palette tokens in `style.css` (CSS custom properties `--ink`, `--ocean`, `--ember`, `--mint`, `--alert`, `--gold`). Buttons ≥ 48 px tall; HUD text ≥ 14 px at 390 px height; respect `env(safe-area-inset-*)`.

- [ ] **Step 4: Run to verify pass**

Run: `node tests/flow.mjs`
Expected: exits 0, screenshots written.

- [ ] **Step 5: Commit**

```bash
git add src tests/flow.mjs
git commit -m "feat: add first launch, countdown, HUD, pause, rotate, results and settings"
```

---

### Task 11: Audio: engine, scrape, crash

**Files:**
- Create: `src/audio/audio.ts`
- Modify: `src/main.ts`
- Test: `tests/audio.test.mjs`

**Interfaces:**
- Consumes: `SimEvent`, `Settings.sound`.
- Produces: `engineFreq(speedRatio: number): number` (pure; **55 Hz** at 0 rising to **220 Hz** at 1, with a slight curve `55 + 165·r^0.8`, clamped to [0,1] input); `createAudio(): { unlock(): void; setEngine(speedRatio: number, draft: number): void; onEvents(events: SimEvent[], playerId: number): void; setEnabled(on: boolean): void; suspend(): void; resume(): void }`. One `AudioContext` created lazily on the first user gesture (`unlock`, called from the first tap/keypress: required on iPhone). Engine: two detuned sawtooth oscillators through a low-pass filter; draft opens the filter a little (the "whoosh"). Scrape: filtered noise while the player is `onWall` or in a `sideswipe`. Crash: short noise burst + low thump. Only the player's events and cars within 30 m make sound. `suspend()` on pause/hidden, `resume()` on Resume.

- [ ] **Step 1: Write the failing test**

```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { engineFreq } from '../src/audio/audio.ts'

test('engine pitch rises with speed and clamps', () => {
  assert.equal(engineFreq(0), 55)
  assert(Math.abs(engineFreq(1) - 220) < 1e-9)
  assert(engineFreq(0.5) > 55 && engineFreq(0.5) < 220)
  assert.equal(engineFreq(2), 220); assert.equal(engineFreq(-1), 55)
})
```

- [ ] **Step 2: Run to verify failure, implement, run to verify pass**

Run: `node --test tests/audio.test.mjs`
Expected: first FAIL, then PASS.

- [ ] **Step 3: Wire audio in `main.ts`** (unlock on the first-launch button and on the first touch/keypress; suspend with pause). Re-run `node tests/flow.mjs` and confirm it still passes with no console errors (Chrome may log an autoplay notice; it must not be an error).

- [ ] **Step 4: Commit**

```bash
git add src/audio src/main.ts tests/audio.test.mjs
git commit -m "feat: add procedural engine, scrape and crash audio"
```

---

### Task 12: Verification, hosted copy on a real phone, Phase 1 gate

**Files:**
- Create: `tests/perf.mjs`, `docs/playtest/phase1.md`
- Modify: `tests/standalone.mjs` (wait for the countdown instead of `ready`), `package.json` (`verify` script already defined in Task 1)

**Interfaces:**
- Consumes: the whole app and `__RACE_DEBUG__`.
- Produces: a passing `npm run build && npm run verify`, a hosted copy on a real phone, and the gate record.

- [ ] **Step 1: Write `tests/perf.mjs`**: for two profiles: desktop 1440×900, and phone emulation 844×390 with `isMobile`, `hasTouch`, and CDP `Emulation.setCPUThrottlingRate({ rate: 4 })`: start a Quick Race (debug `setName('Perf')`), hold the throttle with the line-holding input for 30 s of green-flag racing, and measure frame intervals with `requestAnimationFrame` timestamps in the page. Assert desktop average fps ≥ 58; on phone emulation assert average fps ≥ 55 **at whatever quality level the governor settles on**, and record that level. Print both results.

- [ ] **Step 2: Update `tests/standalone.mjs`** to also set a name via the first-launch field, wait until `state().phase === 'green'`, and keep the zero-request/zero-error assertions through 5 s of racing. Assert the time from `goto` to green is under 10,000 ms.

- [ ] **Step 3: Run the full verification**

Run: `npm test && npm run build && npm run verify`
Expected: all unit tests pass; build size printed and under 5,000,000 bytes; standalone, flow and perf all exit 0.

- [ ] **Step 4: Commit**

```bash
git add tests package.json "RACE TIME.html"
git commit -m "test: add perf and offline verification for Phase 1"
```

- [ ] **Step 5: Prepare the hosted copy (ask the maintainer before pushing)**

Prepare the static distribution in `dist/`. Confirm the chosen site, publish directory and audience before a separate deployment. Review the files with the maintainer.

- [ ] **Step 6: Real-phone check and gate record**

Write `docs/playtest/phase1.md` with this checklist, then fill it in with the maintainer during the gate:

```markdown
# Phase 1 Playtest Gate (spec §6.1)
Phone: ______ (model, iOS/Android version)   URL: ______   Date: ______
- [ ] Opens from a texted link; name entry to green flag under 10 s
- [ ] Holds 60 fps through a full race (quality level settled at: __ )
- [ ] Touch steering feels direct; brake button reachable with a thumb
- [ ] Tilt steering: permission prompt appears; steering works / falls back cleanly
- [ ] Rotate to portrait pauses; rotate back resumes from the pause card
- [ ] Incoming text/app switch pauses; no lost race time
- [ ] Race 1 — finish __ /16, full stops: __   Race 2 — __ /16, full stops: __   Race 3 — __ /16, full stops: __
- [ ] Median race has no full stop (anti-goal)
- [ ] Drafting passes feel good (player feedback): yes / no — notes:
- [ ] Turns: holding the lane is a skill, not a fight (player feedback) — notes:
Tuning changes made during the gate (key: old → new):
Verdict: PASS → write Phase 2 plan / ITERATE → list fixes
```

- [ ] **Step 7: Commit the gate record**

```bash
git add docs/playtest/phase1.md
git commit -m "docs: add Phase 1 playtest gate checklist"
```

---

## Self-Review Notes

- **Spec coverage (Phase 1 slice):** §3 constraints → Tasks 1, 8, 9, 10, 12; §5.1 first launch, auto-throttle, camera, control card → Tasks 8, 9, 10; §5.2 Short Track → Task 3; §5.3 feel targets → Task 4; §5.4 drafting incl. tandem and side draft → Task 5; §5.7 contact tiers, spins, damage (Big One deferred) → Task 6; §5.5 roster names/numbers (personalities deferred) → Task 7; §5.14 audio subset → Task 11; §6.1 phone gate → Task 12; §9 automated checks that apply to Phase 1 (file://, size, 10 s, fps, phone emulation, input paths) → Tasks 10, 12.
- **Deferred on purpose:** everything listed under "Out" at the top. The next plan starts from the gate record.
- **Tuning note:** `TUNING` values are starting points chosen to satisfy the tests (90% of top in ~6 s, 12–14 s laps, ~2.6 m/s up-track drift at top speed in the turns). The Phase 1 gate is where they get tuned by feel; record changes in `docs/playtest/phase1.md`.
