# RACE TIME Phase 1 "Feel First": final whole-branch review

Branch `phase1-feel-first`, base b0f45a2, head 871467c (25 commits, 12 tasks).
Reviewer: final review seat (read-only). How I reviewed it: I read the spec, the plan (header, Global Constraints, Review Focus, every task's interfaces), the ledger, and every source, test and build file at head, with line numbers. Every hunk in the review diff adds code, so I read the files at head rather than the diff text. I re-ran one headless sim probe (8 seeds, the lane-hold bot as the player, `playerGrid` 11 as in `main.ts`) to check the no-full-stop rule and the grid slot. I did not re-run `npm run verify`.

## Strengths

- **The sim/render boundary is clean.** `src/sim`, `src/track`, `src/race` and `src/core/rng.ts` import nothing from `three`, and nothing in them touches `window` or `document`, `Math.random` or `Date`. `core/loop.ts` touches `document`/rAF only behind `typeof` guards, in `start`/`stop`. Render, audio, fx and HUD only read sim state. Nothing writes back into it except the debug `finishRace` hook.
- **Determinism is well built.** There is one seeded rng per race, used in a fixed car order. R12 moved AI lane state into `World.ai`, so `sim/` and `race/` hold no module-level mutable state. Pair resolution runs in fixed i<j order. The only Map (`contact.ts:44`) is used through get/set and never iterated. Ties sort by id in both `live()` and `leaderId()`. The race test compares full car state at 30 s and at the finish, and it fails across seeds.
- **Floors hold across contact, AI and walls together.** `loseSpeed` (`contact.ts:30`) and the wall/apron floor (`car.ts:80`) never take a car below 40% of top and never raise one that is already under it. Contact penalties are edge-triggered per pair. R4 stops crash chains on a spinning car. My 8-seed probe: the worst time any car spent below 40% of top was 2.05 s, there were 3–11 crashes per race, the player's minimum speed after the start was 54.7 m/s, and every race took about 126 s.
- **Pause is one source of truth** (`loop.paused`). `showPause` is idempotent. Audio follows every pause path through the loop wrapper. The flow test exercises hidden/visible, double-hidden, rotate in countdown/green/results, Escape, the pause button, Restart, settings from pause, five Race-agains with no GPU memory growth, and reload. That is broad coverage of the composition the per-task reviews could not see.
- **Hot render paths are allocation-free.** `frameInto`, typed-array interpolation, pooled fx and guarded HUD writes. Audio params are epsilon-guarded, and one-shots are capped.
- **Portability:** no network APIs anywhere in `src`, `index.html` or `build.mjs`, no web fonts, no manifest. The build fails at 5 MB or more. The standalone test runs offline and fails on any request that is not the file itself, `data:` or `blob:`.

## Issues

### Critical (must fix)

None.

### Important (should fix)

1. **Real driver surnames are painted on every car body, against the Task 9 brief.**
   - Files: `src/race/race.ts:53` (`sponsor: d.short`), `src/render/livery.ts:51-58` (draws `look.sponsor` on both flanks), `src/render/livery.ts:7` (comment: "Real driver names are never drawn"), `src/main.ts:272` (results read the name from `look.sponsor`).
   - What's wrong: Task 7 stored each rival's surname in `CarLook.sponsor`. Task 9 was dispatched with "no real names on bodies", and its implementer honestly reported "number and `look.sponsor` only", not knowing the sponsor is a surname. Task 10 then used `sponsor` as the results name. Neither per-task review could see the chain.
   - Why it matters: every screenshot, screen recording and (in Phase 3) shared Race Card image will show NO. 3, NO. 43 and the rest on the cars. A later "make it public, use fictional names" pass would also have to touch rendering, not just the roster. Spec §3/§5.11 do allow real names in this family build and its hosted copy, so this is a deliberate-intent mismatch, not a leak today.
   - Fix: decide with the maintainer. Either keep names on cars and correct the brief and the `livery.ts:7` comment, or give `CarLook` a neutral sponsor (for example `''`, or one fictional sponsor per roster entry) and carry the HUD/results label separately (for example a `labels: string[]` from `createRace`, or a `label` field on the roster lookup), so `results` no longer reads `sponsor`.

2. **A saved "Tilt" setting can leave a phone with no steering after a reload (Review Focus #4).**
   - Files: `src/input/input.ts:186-188`, `src/core/storage.ts:43`, `src/main.ts` (no tilt check at boot).
   - What's wrong: `steerMode: 'tilt'` is saved and restored. In tilt mode, `read()` uses only `tiltSteer(gamma, beta)` for the primary steer, so the touch halves are ignored. Nothing re-checks tilt at boot. If no `deviceorientation` events arrive, `gamma = beta = 0` and steer stays 0: the car runs straight on auto-throttle into the wall in every turn. Causes include: iOS Safari only delivers events after `DeviceOrientationEvent.requestPermission()` runs in the current page (I'm fairly but not fully sure a reload counts as a new page), the permission was revoked in iOS Settings, or the device has no gyro. Brake still works, so the car isn't fully dead, but it can't steer. The 1 s no-events fallback runs only when Tilt is tapped in Settings.
   - Why it matters: Review Focus #4 says "never a dead car", and the real-phone checklist doesn't test "reload with Tilt saved".
   - Fix (either works; the first is a few lines):
     - Always include `touchSteer(...)` as a merge source in tilt mode. The largest-|steer| merge already handles it, so touching the screen always steers.
     - Or, at boot with tilt saved, run the same `waitForOrientation(1000)` once the race starts. If no events arrive, `setSettings({ steerMode: 'touch' })` and toast the notice. On iOS, where a gesture is needed, fall back to touch and show "Tap Tilt in Settings to re-enable".
   - Add "reload with Tilt saved" to `docs/playtest/phase1.md`.

### Minor (nice to have)

1. **`PLAYER_GRID = 11` starts the player P11, not P12. The Task 10 ruling is off by one.**
   - File: `src/main.ts:35` (the comment says "P12 of 16").
   - `playerGrid` is 1-based (`race.ts:31`, `playerSlot = playerGrid - 1`). My probe: `playerGrid` 11 gives P11 at x = −3 (the inside lane); 12 gives P12 at x = +3, which matches the plan's "Quick Race uses `playerGrid: 12`" and the `P12/16` example. Task 12's report also shows `P11/16`.
   - Fix: set it to 12. Under R10 the inside lane is also the faster lane, so this matters slightly for feel.

2. **Wrong driver in the roster: `name: 'Reserve 9'` should be `'Rival 9'`.**
   - File: `src/race/roster.ts:13`.
   - Spec §5.5 lists Rival 9, #9, legend, "Speed specialist". The colors look like the reserve scheme too.
   - Nothing on screen shows it today (only `short: 'NO. 9'` displays), and the roster test checks numbers only. Phase 2 personalities will key off this table, so fix it now.

3. **The quality governor can only ratchet down on a 60 Hz display (this is an issue in the plan, not the code).**
   - Files: `src/render/quality.ts:47` (`upMs` 12, unreachable when rAF runs at 16.7 ms) and `src/main.ts:214` (samples during first launch, results and shader compiles, any frame under 250 ms).
   - One bad 90-frame window at startup (shader compile, or the castShadow toggle's rebuild) drops the level permanently on a 60 Hz phone. Phone emulation "settled at level 2" from start level 1 is consistent with this.
   - Fix for the gate: measure work time per frame (`performance.now()` around `paint`) rather than the rAF interval, or set `upMs` relative to the measured refresh interval. Sample only while racing and unpaused.

4. **About 30k small allocations per second remain in the 120 Hz sim and input paths.**
   - Files and rates:
     - `src/sim/contact.ts:141` (template-string pair key) and `:157` (new `Seen` object): 120 pairs × 120 Hz each.
     - `src/sim/ai.ts:73`: a new input object per AI car per tick.
     - `src/input/input.ts:180-206`: points/buttons arrays, a sources array and a spread result, per tick.
   - Measured fps is fine, but this is the main GC pressure on a phone.
   - Fix: numeric pair index (`i*16+j`) into flat `Float64Array`/`Uint8Array` gap and touched arrays, preallocated `InputState`s, and reused scratch arrays in `read()`.

5. **Phase 3 determinism caveats (no bug today).**
   - The sim calls `Math.exp` (`car.ts:48`, a per-tick constant that could be precomputed) and `Math.tan` (`car.ts:23`). ECMAScript does not guarantee these are bit-identical across engines, so input replay on desktop Chrome and mobile Safari could drift. Spec §5.10 ghosts are positional, which is safe. Phase 3 should keep ghosts positional, or remove the transcendentals from the sim: precompute `exp`, and use a per-segment `tan(bank)` table plus a linear blend.
   - The contact tracker's memory lives in a closure (`contact.ts:44`, via `world.ts:14`), so a `World` can't be snapshotted or restored mid-race. Move it into plain arrays on `World` if Phase 3 needs snapshots.

6. **`applyCrash` can raise speed.**
   - File: `src/sim/contact.ts:12`.
   - It sets `v = 0.35·top` even when the hit car was slower (for example the player braking hard and rear-ended), so a crash speeds that car up.
   - Fix: `car.v = Math.min(car.v, CRASH_SPEED*top)`. A car already that slow is exempt from the 40% rule.

7. **`isTouch` misfires on touch laptops.**
   - File: `src/main.ts:88`.
   - `isTouch` includes `navigator.maxTouchPoints > 0`, so Windows touch laptops get the touch control card. If the window is taller than wide, they also get "Turn your phone sideways" and the race pauses (`main.ts:92`).
   - Fix: base it on `(pointer: coarse)` only, or `(hover: none) and (pointer: coarse)`.

8. **Debug hooks ship in the production and hosted build.**
   - File: `src/main.ts:347-360`.
   - `finishRace`, `setName` and `setQuality` are exposed on `window`, which lets anyone fake a best. That's harmless for a family game now, but gate it (for example `import.meta.env.DEV || ?debug`) before Phase 3 challenge links carry scores.

9. **Ledger and comment drift.**
   - The Task 7 AI-pace ruling says "still 98.5–100% parity", but `race.ts:58` uses 0.97–1.0 (widened in 363e729). The `ai.ts:30` comment is correct.
   - `livery.ts:7` is false (see Important 1).

10. **Audio keeps running when silent.**
    - Files: `src/audio/audio.ts:174`, `:200-205`.
    - The AudioContext stays running off-race and with sound turned off: two sawtooths and a looping noise source render at gain 0, which drains a phone battery.
    - Fix: suspend the context when sound is disabled, and on results/first launch.

11. **No `noindex` in the hosted page yet.**
    - File: `index.html`.
    - It has no `<meta name="robots" content="noindex">`. The plan adds it only during the held Step 5 copy. Put it in `index.html` now, so the unlisted hosted copy can't ship without it. It's harmless offline.

## Rulings (judged on their merits)

- **R1, R2, R5, R6, R7, R9, R11, R12: sound.**
- **R3** (the hitter is capped at the leader's pre-crash speed): sound. A rammer can drop below 40%, but it's the crash tier and it's back above 40% in about 1.3 s.
- **R4: sound.** The cost is overloading the `sideswipe` event (deferred).
- **R8: correct**, and it must stay held.
- **R10** (path-length `s`): sound and needed, but it makes the inside lane about 7% faster through the turns (`1 + x·κ`: 63.9 vs 68.3 m/s of track progress at ±3 m). My probe: a hands-off inside-lane bot goes from P11 to P2 in 8 of 8 seeds. That makes the high lane and active driving close to pointless, so it's the first thing to tune at the gate (for example more centrifugal push or scrub low, or a mild high-line bonus).
- **Edge-triggered contacts, slingshot latch, chase cam constant distance with 0.6 roll, audio guards and gestures, render interpolation, the input merge rules: all sound.**
- **Task 10 `playerGrid 11` ruling: wrong** (Minor 1).
- **AI pace as a target speed: sound**, but the parity claim in the ledger is stale (Minor 9).

## Deferred-minor triage (35 items)

| Item | Triage | Reason |
|---|---|---|
| T1 standalone settle wait | resolved | T12 waits through 5 s of racing |
| T1 `*.tmp` not ignored | later | the build renames it right away |
| T2 onHidden while paused | resolved | `showPause` is idempotent; flow test covers it |
| T2 `start()` doesn't clear paused | later | `start()` is called once |
| T2 no-catch-up test loose | later | the clamp is covered by another test |
| T3 bank-blend mid-ramp untested | later | visual only |
| T3 +x = outside not pinned | later | indirectly pinned by the car centrifugal test and the flow test's +x steer check |
| T3 `frame()` allocates | resolved | `frameInto` is used everywhere hot |
| T5 side-draft/tandem tests loose | later | tuning |
| T5 `fwd()` d>half branch untested | later | wrap exercised by race tests |
| T6 R4 `sideswipe` overload | later | fix before Phase 3 scoring and the spotter read events |
| T6 bump-draft v > top | gate | feel; bleeds off |
| T7 crash rate 1–15 | gate | probe: 3–11 per race |
| T7 seed 6 2.77 s vs 3 s | gate | probe max 2.05 s; recommend a multi-seed test |
| T7 lane-hold bot 2nd–3rd | **gate, first priority** | now P2 in 8/8 seeds (R10) |
| T7 push reads pre-accel v | later | negligible |
| T8 `touchSeen` sticky | later | hybrid devices only |
| T8 `activePad` = first pad | later | one pad expected |
| T8 tilt axis/sign on a real device | gate | on the checklist |
| T9 castShadow toggle hitch | gate | perf gate; see Minor 3 |
| T9 CarGroup type tidy | later | cosmetic |
| T9 resetCamera on restart | resolved | `newRace` calls it |
| T9 live cars to fx once per frame | resolved | `main.ts:225` |
| T9 spin-smoke saturates at dt > 28 ms | later | only below 36 fps |
| T10 render interpolation | resolved | T12 |
| T10 R6 tie test | resolved | `race.test.mjs:91` |
| T10 `RACE TIME.html` uncommitted | resolved | committed in 372b45c with the last src change |
| T11 loop monkey-patch | later | works; refactor to hooks someday |
| T11 iOS interruption path | gate | real phone only |
| T11 sound tuning | gate | real phone listen |
| T12 fx spawns from raw pose | later | ≤ 1 tick |
| T12 `perf.mjs` silent-pass holes | gate | add 2-line asserts (frames > 0, finite fps, phase green) before the next perf claim |
| T12 perf avg includes settling | gate | same file |
| T12 prevS/prevX sized 16 | later | size from `cars.length` when the field changes |
| T12 `lerpWrap` contract undocumented | later | doc |

Totals: must-fix-before-merge 0; fine-for-gate 10; fine-for-later 17; already resolved 8.

## Recommendations

- Fix Important 2 and Minor 1, 2 and 6 in one small round (each is a few lines). Resolve Important 1 by player feedback, then rebuild and commit `RACE TIME.html`.
- Before the gate: patch the `perf.mjs` asserts and fix the governor (Minor 3), so the phone fps and quality-level evidence is trustworthy. Add a multi-seed (1–12) version of the "no AI below 40% for > 3 s" test.
- At the gate, tune R10's inside-line advantage first. A do-nothing player shouldn't gain nine places.
- Phase 3: keep ghosts positional, or remove the transcendentals from the sim. Move the contact memory onto `World`.

## Declined to judge

- An audible edge "rumble" (spec §5.3 "the rumble sounds"): Task 11's scope is engine, scrape and crash only, and the visual EDGE indicator plus camera shake are present.
- The pause card's "Tap to resume" wording (Review Focus #1) vs a "Paused" card with a Resume button: equivalent behaviour, so I counted it as copy.
- Hosted copy, service worker, home-screen install, near-miss scoring, the spotter, items, personalities: all on the plan's Out list, or held by R8.
- Whether the tilt axis (`beta` in landscape) feels right on a real device: deferred to the device gate by the ledger.
- Absolute physics constants and AI aggression: gate tuning by design (spec §8).

## Assessment

**Ready to merge?** With fixes.

**Reasoning:** The architecture, determinism, floors and lifecycle composition hold up end to end, and nothing is Critical. Two Important integration gaps should close before merge: surnames painted on bodies against the Task 9 brief, and a saved Tilt setting that can leave a phone unable to steer. Both are small.
