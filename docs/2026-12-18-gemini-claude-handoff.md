# RACE TIME · Cup Tour | Gemini and Claude review brief

**Review requested · 18 December 2026 · Local only**

This brief describes a playable build for review. No review has been submitted to an external service. The proposed assignments below are open. The maintainer owns creative acceptance. Use [the decisions and final review](2026-12-18-cup-tour-decisions.md) for detailed evidence. The [calendar memo](research/seven-cities.md) links to the 14 official race records.

## Desktop edition

Use the [desktop guide](desktop-review.md) and the assignments below. Both reviewers should return separate reports with the build digest and shared decision columns. The root game file and desktop screenshots reflect this update. The earlier team research and vehicle previews describe design iterations.

## Build under review

| Item | Value |
| --- | --- |
| Artifact | `RACE TIME.html`, 709,921 bytes, self-contained WebGL 2 |
| Baseline | 1e48e90 with local Cup Tour changes |
| SHA-256 | `15B406419AE6B7E9114BD722D9BCF95F4BD519F6AD52CB20EFE2374C5EC6C41A` |
| Verification | 93 tests pass. Production Chrome runs offline. 30-second Daytona averages reached 60.0 fps on desktop and 58.6 fps in 4× CPU-throttled mobile emulation on the same PC. No physical phone result yet. |
| Portable inputs | Game, source, tests, locked build files, four team memos, decision log, screenshots and local checks. User saves are excluded. |

**What to evaluate.** A player should recognize the same driver in the garage and on the track. A skilled pass should feel better than scraping through the field. The faster inside line, outside refill, defensive item and charge should make competitors change their approach. History is a pair of race dates on one city selection, with 2025 and 2026 shown together.

### Five-minute orientation

1. Extract the kit and open the game file. Select Daytona. Check both dates. Visit Garage, rotate Halo and return without equipping. Ember should still be selected.
2. Use left/right and Enter to start a race from P12. On a mouse or trackpad, hold on the road and drag toward either edge. Right-click to brake. P pauses and F toggles fullscreen where supported. Steer with arrows or A/D, brake with Space, use a call with E, change camera with C, pause with Escape. Touch halves, brake and the right call button work in landscape. The controller equivalents are stick, left trigger, right bumper and Y.
3. Spend Surge, then head for the cyan outside gate at 52% of the lap. Brake for 0.35–0.85 s in a bend at speed and release. Watch for a clean pass or draft slingshot. If targeted by a Pulse, change lanes or use Guard within 0.8 s.
4. Finish a city to unlock Reef. Equip Reef and another paint, reload and verify the same character. Career tracks XP, city bests, and 21 possible stars. Finish, complete a local skill and reach a podium for three stars per city. Gold paint unlocks at 14. The five characters share base performance.
5. Compare Bristol’s night bowl, the Las Vegas wheel, the Indianapolis timing tower, the Darlington mills, the Lincoln water tower and the Concord skyline. The tracks are compressed arcade interpretations. The tour is a curated selection of prominent races.

## Gemini · review the next build as a team

Return a ranked list with a proposed owner, dependency, reproduction, evidence, change size, rollback and acceptance test for each issue. Separate observed errors from preferences. Identify three things to retain and at most three next-phase commitments. Report unmeasured device claims explicitly.

| ID | Owner proposed | Question and measurement | Deliverable |
| --- | --- | --- | --- |
| G1 | Playtest + input | Can a first-time driver use the gate, release a boost, dodge a pulse and resume after a call? Run three full races on each available physical iOS and Android device. Log model, version, fps, quality, finish, stops, missed presses and heat. | Device sheet with a verdict per control. Keep unresolved devices open. |
| G2 | Race simulation | Are active choices faster than fixed lanes? Compare identical seeds, throttle and item rules for low, high, no-steer and gate-seeking controllers at every city. Start with seeds 1–12, include 6 and 8, and expand if close to a three-second slow spell. | Per-city medians, slowest recovery, actual pickups, turn boosts, blocks, spins, completed goals and differences between paired runs. |
| G3 | Art + performance | At 667×375 and 844×390, identify each city and driver without reading a name. Inspect phone HUD, roll, warning time, smoke, input reach, low quality and hood view. | Annotated screenshots and measured CPU/GPU bottlenecks. Keep an unambiguous free dodge. |
| G4 | Progression + QA | Is Gold attainable without repeated lucky draws? Check first, third, fifth and seventh distinct finishes, duplicate finishes, locked previews, malformed imports, quota failure and reload. | State transition table and a recommendation on a second-Surge goal versus a deterministic skill. |
| G5 | Producer | Which single feature most improves a second visit after G1–G4? Compare a points season, per-driver presentation, challenge ghosts and pit strategy. | Select one vertical slice with a small test matrix. Include what should wait. |

Use the [physical phone checklist](playtest/cup-tour.md) to capture driver feedback. Start with [the pack study](research/pack-combat.md), [the flow study](research/flow-progression.md) and [the studio memo](research/driver-studio.md). Inspect `src/sim/arcade.ts`, `src/sim/tuning.ts`, `src/track/tour.ts`, `src/core/career.ts` and `src/ui/tourMenu.ts` before recommending a new subsystem. Preserve deterministic 120 Hz input replay within a runtime. No game logic may depend on the music clock.

## Claude · music strategy and containment

Return a score map, two original motif sketches in notes or step sequences, a voice and byte budget, and a transition test plan. The current build has synthesized engine, scrape, crash, pickup and combat cues. It has no background score. Keep all proposed music original. The references inform pacing and player decisions. Do not sample their recordings or reproduce recognizable melodies.

**Opening experiment.** Use one shared original four-bar rhythmic motif and a seven-stop orchestration table. Try a quiet hub version and a race version on Daytona and Bristol first. Test whether players can still hear a Pulse during a full pack at speed before scoring the remaining cities. These tempo and color choices are proposals.

| Cue | BPM | Musical direction |
| --- | ---: | --- |
| Hub / garage | 96 | Soft tom pattern, dry bass and filtered chord stabs. Thin out while changing paint. |
| Daytona | 128 | Syncopated clean guitar-like plucks, airy backbeat and sustained low notes on the straight. |
| Las Vegas | 136 | Bright arpeggio, short gated snare and restrained sub. Leave room for item cues. |
| Lincoln | 124 | Long bass phrases, muted electric twang and spare kick for sustained drafting. |
| Concord | 130 | Tight rhythm guitar, tom answers and a warmer chord change at the flag. |
| Speedway | 132 | Brass-like stabs and a rim rhythm that marks four corners. |
| Darlington | 126 | Dry slide-like glides, brush noise and syncopation for changing radii. |
| Bristol | 144 | Compact industrial percussion and half-time bass. Keep the high register clear. |

**Integration contract.** Extend the gesture-unlocked context in `src/audio/audio.ts`. Use a dedicated music gain feeding the existing master and an independent saved music toggle. Define when music starts for saved profiles. Avoid a second AudioContext or a network request. Keep music scheduling in the presentation layer. A short look-ahead against `AudioContext.currentTime` can follow a shared bar counter. Pause and hide should freeze scheduling and resume without replaying old cues. Dispose scheduled voices on restart and track switch.

| Game signal | Music response to prototype | Priority |
| --- | --- | --- |
| First gesture, track selection | Start the hub motif and crossfade the selected palette over a bar. | Low |
| Countdown to green | Thin the bed for three beats and hit a downbeat at green without delaying the simulation. | Medium |
| Draft crosses 80%, slingshot, kick | Add a rhythmic layer, release it once. Debounce repeated threshold crossings. | Medium |
| Incoming pulse and crash | Immediately duck the music, preserve the existing warning pitch and allow a clean recovery. Never delay warnings to a beat. | Highest |
| Final lap, flag, unlock | One final-lap layer, a short finish cadence and a separate reward tag. Do not repeat at every render. | Medium |

Keep the first prototype under 100 KB of additional HTML and try at most six simultaneous music voices. These are working budgets, subject to measurement. Preserve the four transient SFX slots. Compare frame intervals and audible clipping with music on and off, at normal and throttled CPU, muted, after an interruption and across five restarts. Provide a cue manifest with event, key, BPM, bars, voice count, bytes, author, origin, license, revision and approval. A generated score should use auditable source patterns. Retain the 5 MB ceiling for the full offline build.

## One shared review record

Append one row per finding to a copy of this table. Use **open**, **proposed**, **accepted**, **built**, **verified** or **deferred**. A reviewer should cite the build digest and evidence before closing a row. The maintainer resolves trade-offs after Gemini and Claude have compared scope, input timing and budget.

| ID | Status | Owner | Evidence or dependency | Next checkpoint |
| --- | --- | --- | --- | --- |
| B1 | Verified locally | Build | `tests/tour.test.mjs`, `tests/arcade.test.mjs`, `tests/verify.mjs` | Repeat after each gameplay or music change. |
| G1–G4 | Open | Gemini + human testers | Hardware and seed comparisons | Rank defects and comfort issues. |
| C1 | Open | Claude | Cue map, adaptive timing and original motifs | Return costed two-city experiment. |
| G5 | Open | Gemini + the maintainer | G1–G4 and C1 | Choose one next feature and a rollback plan. |
| R1 | Open | the maintainer | Real-device verdict, audio comparison and delivery review | Keep the reviewed file local until an explicit release decision. |

For a fresh source checkout use Node 26, Chrome and `npm ci`. Run `npm test`, `npm run build`, then `npm run verify`. The verifier launches its own local preview. Capture commands, build hash, exact device and configuration, raw results, owner and date in the next decision record. Keep source changes separate from review suggestions until accepted.
