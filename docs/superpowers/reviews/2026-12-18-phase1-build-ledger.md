# SDD ledger — plan: docs/superpowers/plans/2026-12-17-race-time-phase1-feel-first.md
Spec: docs/superpowers/specs/2026-12-17-race-time-cycle1-design.md (reachable)
Branch: phase1-feel-first (base b0f45a2 = docs commit on main)

## Setup rulings
Ruling: Repo did not exist; controller ran Task 1 Step 1 (git init -b main, docs commit b0f45a2 on main) then branched phase1-feel-first — main needs one root commit to branch from; plan mandates the docs commit — cost if wrong: trivial (one docs commit on main).

## Pre-flight scan
| Pair / Task | Produces vs consumes | Finding |
|---|---|---|
| T1 self | standalone waits for ready; build fails >=5MB | consistent |
| T1→T12 | standalone.mjs ready-wait → T12 switches to green-wait | consistent |
| T2 self | Loop interface mentions onHidden but type omits it | R1 |
| T2→T10 | loop pause/onHidden used by pause card | consistent w/ R1 |
| T3 self | tests vs TrackDef/shortTrack values | consistent (805.49 m) |
| T3→T4 | curvature(s), bank(s) in degrees, def.topSpeed/halfWidth/apronWidth | consistent; bank deg→rad in car.ts |
| T3→T9 | frame(s,x) for render | consistent |
| T4 self | "lateral push" unit ambiguous (velocity vs accel) | R2 |
| T4 self | accel test margin thin (59.8 vs 59.4 needed) | accept; ACCEL may rise if Euler falls short (tuning) |
| T4→T5 | draft/draftBonus/slingshot fields written by T5, read by effectiveTop | consistent |
| T5 self | tests vs constants | consistent |
| T4/T5→T6 | stepWorld order draft→car→contact | consistent |
| T6 self | rear crash leaves hitter unaffected; per-tick crash re-trigger | R3, R4 (needed so T7 "no AI stuck >3s" can hold) |
| T6→T7 | applyCrash, createWorld/stepWorld | consistent |
| T7 self | grid behind line: first crossing would count a lap; side-by-side ties in standings | R5, R6 |
| T7→T10 | Race phase/standings/results used by HUD/results | consistent |
| T8 self | tests vs mappings | consistent |
| T8→T10 | createInput read()/requestTilt for settings | consistent |
| T9 self | governor test uses startLevel, interface omits it | R7 |
| T9→T10 | main.ts debug route ?view=track replaced by flow | consistent (T10 rewrites main) |
| T10 self | flow test needs dev server on 5175 | implementer starts dev server in background |
| T11 self | consistent | — |
| T12 self | Step 5 pushes to a public site | R8 (stop condition) |
| T1 | CRLF warnings on Windows | R9 |

R1 Ruling: Loop type includes `onHidden?: () => void` — plan text describes it — cost if wrong: none.
R2 Ruling: centrifugal push is a lateral VELOCITY (m/s) added in the x integration (x += (vx + push)·dt), separate from steering's vx — matches plan self-review note "~2.6 m/s up-track drift" and makes the turn-hold test pass with hold() gain — cost if wrong: retune in gate.
R3 Ruling: on a rear crash the hitter also loses speed (v = min(own v, leader pre-crash v)) and takes damage += 0.05 — spec §5.7 crash tier shouldn't let a rammer bulldoze; needed for no-stuck rule — cost if wrong: small tuning.
R4 Ruling: a car with spin > 0 cannot receive another crash; contacts with it resolve as separation + sideswipe loss for the other car — prevents per-tick crash spam pinning a car below 40% — cost if wrong: Phase 2 Big One may revisit chains.
R5 Ruling: grid cars start with lap = -1 so the green-flag line crossing makes lap 0; race finishes when leader lap reaches def.laps; HUD shows LAP = clamp(lap+1, 1, laps) — cost if wrong: off-by-one lap.
R6 Ruling: standings sort by distance desc, ties broken by grid slot asc (inside car of a row ahead) — cost if wrong: none.
R7 Ruling: createQualityGovernor opts include `startLevel?: number` (default: 1 if touch device detectable via opts, else 0; in tests explicit) — cost if wrong: none.
R8 Ruling: Task 12 implementer does Steps 1–4, 6–7 only; Step 5 (copy to separate site repository + push) is held for the maintainer's explicit yes after final review — outward-facing publish — cost: hosting happens after this run.
R9 Ruling: Task 1 adds `.gitattributes` with `* text=auto eol=lf` — avoids CRLF churn in diffs/tests on Windows — cost: none.

## Tasks
Task 1: dispatched (BASE b0f45a2, model sonnet)
Task 1: complete (commits b0f45a2..c90468b, review clean) — ⚠️ verified by controller: tsconfig matches the earlier scaffold, standalone re-run passes.
Deferred minor (T1): standalone checks errors right after ready() — add a short settle wait when real boot exists (Task 12 updates standalone.mjs). *.tmp not ignored.
Task 2: dispatched (BASE c90468b, sonnet)
Task 2: complete (commits c90468b..7dbc4e2, review clean) — ⚠️ defaultStore() real-localStorage path: covered by Task 10 flow test (name persists across reload) in a real browser; controller re-ran npm test.
Deferred minors (T2): onHidden fires even if already paused (UI must be idempotent — note for T10); start() doesn't clear paused; no-catch-up test loose (<=4).
Task 3: dispatched (BASE 7dbc4e2, sonnet). Clarified: CCW, right=outside tilted by bank, curvature unsigned.
Task 3: complete (commits 7dbc4e2..fafe17b, review clean; no Crit/Important; reviewer omitted Assessment header — findings all Minor).
Deferred minors (T3): bank-blend mid-ramp untested (bankIn/bankOut swap undetected); no test pins +x = outside of turn; frame() allocates per call (sim must not call it per tick — use curvature/bank).
Task 4: dispatched (BASE fafe17b, sonnet). Given R2 + edge/clamp definitions + spin coast + no frame() in step.
Task 4: complete (commits fafe17b..a18362c, review clean). Margins: 59.81 m/s @6s, lap 12.43 s; tuning unchanged.
Ruling: T4 minors "v clamped after s integration → s can go negative when braking at standstill" and "damage unbounded" are carried into Task 6's dispatch (Task 6 owns damage caps and touches car state) — cheaper than a separate fix round — cost if wrong: Task 6 scope grows by 2 lines + tests.
Task 5: dispatched (BASE a18362c, sonnet).
Ruling: add CarState.draftLeader (id or -1) for slingshot pull-out detection — keeps updateDraft pure/deterministic — cost if wrong: one extra field.
Task 5: review 1 → Needs fixes (Important: slingshot dead zone between DRAFT_LANE 1.2 and PULLOUT 2.0; my ruling's literal condition + drain made it unreachable).
Ruling: slingshot uses a pull-out latch (hold meter=1 + draftLeader while L within DRAFT_RANGE and 1.2≤|Δx|≤PULLOUT; fire when |Δx|>PULLOUT; no '!leader' requirement) — spec §5.4 intent "pulling out of line with full meter gives a burst" — cost if wrong: tuning.
Task 5: fix round 1 dispatched (FIX_BASE f6f8b23); minors folded: SIDE_DRAFT_MAX_DX to TUNING, wrap test.
Task 5: fix round 1/5 (1 addressed, 0 open — slingshot dead zone; commits f6f8b23..a2045e3)
Task 5: complete (commits a18362c..a2045e3, review clean after 1 fix round)
Task 5: minor (deferred): side-draft max dx and tandem tests loose; fwd() d>half branch untested.
Task 6: dispatched (BASE a2045e3, sonnet) with R3, R4, T4 carried minors (v clamp before s; damage cap 1) + tests.
Task 6: review 1 → Needs fixes (Important: contact effects re-applied every tick of overlap → pinning below 40%; no multi-tick contact test).
Ruling: contact effects/events edge-triggered per pair; sustained contact = separation + remove closing velocity (side: zero closing vx; rear: follower.v=min(follower,leader)); non-crash contact speed loss floored at 0.4·top (crash 0.35 is the only exception) — spec anti-goal "no full stop" + global 40% rule — cost if wrong: feel tuning.
Task 6: fix round 1 dispatched (FIX_BASE 849c2ef).
Task 6: minor (deferred): R4 'sideswipe' event without damage overloads the kind; bump-draft can push leader v > top (stepCar's (1-v/top) decel bleeds it).
Task 6: fix round 1/5 (2 addressed, 0 open — edge-trigger contact, multi-tick tests; commits 849c2ef..708c4e3)
Task 6: complete (commits a2045e3..708c4e3, review clean after 1 fix round). Added TUNING.CONTACT_MARGIN 0.05 (hysteresis).
Task 7: dispatched (BASE 708c4e3, sonnet) with R5, R6.
Ruling: AI pace is a target speed (throttle 1 below pace·effectiveTop, 0 above), not a throttle scale — throttle scaling doesn't change top speed under (1-v/top) accel — cost if wrong: none (still 98.5–100% parity).
Task 7: review 1 → Needs fixes (Important: pack never races — locked 2-wide train, grid order = finish order; determinism test can't fail; AI lane state in module WeakMap).
Ruling R10: stepCar advances s by line path length (s += v·dt/(1 + x·κ)) so the inside line is shorter — spec §1/§5.3 "passing comes from drafting, lines..." (lines currently don't matter) — cost if wrong: retune lap time / feel; touches reviewed car.ts.
Ruling R11: export centrifugalPush(car, track) from car.ts; AI lane-hold adds feedforward −push/STEER_MAX — fixes ~1 m up-track offset — cost: none.
Ruling R12: World.ai[{lane,nextChange}] by car id; no module-level mutable state in sim/race — replay/snapshot safety for Phase 3 ghosts — cost: none.
Task 7: fix round 1 dispatched (FIX_BASE 2ad4c50).
Task 7: fix round 1/5 (3 addressed, 0 open — pack races, determinism test real, AI state in world; commits 2ad4c50..363e729)
Task 7: complete (commits 708c4e3..363e729, review clean after 1 fix round)
Task 7: minor (deferred): crash rate 1–15/race (feel; gate); seed 6 worst AI slow 2.77 s vs 3 s (only seed 3 tested); lane-hold player bot finishes 2nd–3rd (AI pace ceiling vs player, tune at gate); centrifugalPush reads pre-accel v (negligible).
Task 8: dispatched (BASE 363e729, sonnet).
Ruling: input.ts exposes createTouchTracker() and requestTiltWith(deps, onFallback) so Review Focus #3/#4 are unit-testable in Node; createInput signature gains setSettings(patch) for tilt fallback — cost: Task 10 calls the 4-arg form.
Ruling: throttle = brake ? 0 : 1 under auto-throttle; merged steer = largest |steer| source; brake = any source.
Task 8: review 1 → Needs fixes (Important: no visibilitychange/pagehide clear → stuck brake/steer; global key handler breaks text fields).
Task 8: fix round 1 dispatched (FIX_BASE d955b59); minors folded: aria-disabled item button, pure mergeInputs + tests, tiltSteer portrait/180 tests.
Task 8: minor (deferred): touchSeen sticky on hybrid devices (per ruling); activePad = first pad; real-device tilt axis/sign + window.orientation sign → Task 10/12 device check.
Task 8: fix round 1/5 (2 addressed + 3 folded minors, 0 open; commits d955b59..a6de905)
Task 8: complete (commits 363e729..a6de905, review clean after 1 fix round)
Task 9: dispatched (BASE a6de905, sonnet) with R7 (startLevel; default by pointer:coarse), no external assets, no real names on bodies, frame() alloc note, playwright channel chrome.
Task 9: review 1 → Needs fixes (Important: chase cam world-space lerp lags v/k → ~16 m at top speed; level-3 LOD only in temp trackView, no hysteresis).
Ruling: chase cam exact 9 m back / 3.2 up at any speed, smoothing only lateral/vertical/roll; CHASE_ROLL 0.6 (phone readability; full 26° bank roll is a comfort risk) — cost if wrong: one constant at playtest.
Ruling: applyCarLod in carMesh.ts with 115/125 m hysteresis; spin smoke moves to fx.update(dt); Task 10 calls fx.onEvents once per rendered frame.
Task 9: fix round 1 dispatched (FIX_BASE c081299).
Task 9: minor (deferred): castShadow toggle → shader rebuild hitch on level change (accept; note for perf gate); activePad etc.; CarGroup type tidy.
Task 9: fix round 1/5 (2 addressed + 2 folded, 0 open; commits c081299..ef7238c)
Task 9: complete (commits a6de905..ef7238c, review clean after 1 fix round)
Task 9: minor (deferred → Task 10 carry): call resetCamera on any teleport/restart; pass live cars array to fx.onEvents once per rendered frame; spin-smoke prob saturates at dt>28 ms.
Task 10: dispatched (BASE ef7238c, sonnet) with R5 HUD lap clamp, idempotent pause (T2 minor), resetCamera on restart, per-frame event accumulation → fx.onEvents(live cars), createInput 4-arg.
Ruling: playerGrid 11 (P12/16 per brief example); seed per race from Date.now^random, kept in state — cost: none.
Ruling: state().phase ∈ firstLaunch|countdown|green|results.
Task 10: review 1 → Needs fixes (Important: brake/item ignore safe-area insets; stale HUD under results; flow test misses leak/restart/rotate-other-phases/trigger-stacking/touch-effect).
Task 10: fix round 1 dispatched (FIX_BASE b8d79d2); minors folded: decalGeo dispose, settings opacity, isTouch guard, HUD force on newRace, 120 Hz per-tick allocs in race.ts/input.ts.
Task 10: minor (deferred → Task 12 perf gate): render interpolation (alpha ignored; 120 Hz sim on 60 Hz display may micro-stutter).
Task 10: fix round 1/5 (3 addressed + 5 folded, 0 open; commits b8d79d2..f7965bc)
Task 10: complete (commits ef7238c..f7965bc, review clean after 1 fix round)
Task 10: minor (deferred): no unit test pins R6 exact-distance tie in standings(); RACE TIME.html rebuilt but uncommitted (Task 12 rebuilds+commits).
Task 11: dispatched (BASE f7965bc, sonnet).
Ruling: audio.onEvents(events, playerId, cars, track) for the 30 m rule; setScrape(on) per frame from player.onWall; ≤4 concurrent one-shots; setTargetAtTime only — cost: signature differs from plan (only main.ts consumes it).
Task 11: review 1 → Needs fixes (Important: unguarded 300/s setTargetAtTime automation (Safari growth); iOS unlock relies on pointerdown, not an activation event).
Ruling: epsilon guards (0.5 Hz / 20 Hz / 0.005 gain, forced refresh after 0.5 s); unlock on pointerup/touchend/click/keydown, removed once running; idle gain 0 off-race; one-shot cap per node; injectable makeContext for onEvents gating test.
Task 11: fix round 1 dispatched (FIX_BASE 737ccca).
Task 11: minor (deferred): loop monkey-patch vs onPause/onResume hooks (acceptable).
Task 11: fix round 1/5 (2 addressed + 3 folded, 0 open; commits 737ccca..55a9c50)
Task 11: complete (commits f7965bc..55a9c50, review clean after 1 fix round)
Task 11: minor (deferred): iOS interruption (call) after unlock listeners removed relies on resume() path; sound tuning needs a real-phone listen at the gate.
Task 12: dispatched (BASE 55a9c50, sonnet). R8 held: Steps 1-4, 6 (checklist unfilled), 7 only; no hosting/push.
Ruling: render interpolation (wrap-aware prev/cur lerp by alpha, typed arrays) lands here (deferred from Task 10); R6 tie unit test pinned here; perf thresholds reported honestly, never lowered — cost: none.
Task 12: complete (commits 55a9c50..871467c, review clean — Approved, 0 fix rounds). Step 5 held per R8.
Task 12: minor (deferred): fx spawn points read raw pose (≤1 tick lead); perf.mjs silent-pass holes (empty frames → NaN passes; phase not asserted green at end); perf avg includes settling; prevS/prevX sized 16 hard-coded; lerpWrap out-of-range contract undocumented.
Final review: dispatched (opus; package review-final-b0f45a2..871467c-src.diff, excludes RACE TIME.html + lockfile).
Final review: Needs fixes (0 Critical, 2 Important, 11 Minor; 35 deferred triaged: 0 must-fix, 10 gate, 17 later, 8 resolved). Rulings all sound except playerGrid 11.
Ruling: car bodies show number + invented sponsor; surname moves to a new CarLook.label for results/HUD — spec keeps real names private-build-only and a hosted copy is public at an unlisted path — cost if wrong: one line to paint surnames back if a private edition needs them.
Ruling: tilt mode always merges touch halves; boot-time 1 s orientation check falls back to touch — cost: none.
Ruling: playerGrid 12 (fixes my off-by-one); Rival 9 #9 per spec; governor samples green only, steps up at ≤17.5 ms ×3 windows with 30 s backoff after a bounced step-up — cost: possible quality oscillation, tune at gate.
Final fix wave dispatched (fresh sonnet; FIX_BASE 871467c): I1, I2, M1, M2, M3, M4, M6, M11, perf asserts, multi-seed 40% test.
Deferred to gate (from final review): R10 inside-line ~7% faster in turns — hands-off inside bot P11→P2 in 8/8 seeds; tune first.
Final fix wave: re-review clean (all addressed; commits 871467c..4258bd8). Residual minors: governor backoff non-escalating (bounded flapping ≤1 pair/20–45 s on edge devices; watch at gate); goodWindows not reset on block expiry; ASHGROVE/KESTREL near real names (common words); iOS saved Tilt falls back to touch on every reload by design.
