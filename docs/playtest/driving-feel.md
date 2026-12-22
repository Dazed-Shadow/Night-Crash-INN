# NCI-31 · Driving feel and Aftertouch

21 December 2026 · Generation II · [DEC-063](../../_ledgers/decision-log.md) · [PLAY-03](../../_ledgers/backlog.md) · [Previous comparison](gameplay-review.md)

## Player session

Start with **Driving Practice.html** in the local Generation II study. The practice file uses a temporary profile. It leaves the race save, Pit Road stop and rewards alone.

1. **Aftertouch.** Pick a lane before impact. When the car spins, hold A or D, an arrow key or the corresponding side of the road. Try the other side, then let go for a neutral run. Repeat with **Compare at real speed** and the same target. A down arrow means the rival is approaching from behind. Try **Steady camera** if the pullback is uncomfortable.
2. **Blind speed test.** Watch two automatic passes through the same Daytona approach. The order changes at random and the gauges stay hidden. Choose A, B or **Couldn’t tell**. Note which cue helped before checking the reveal. Try again muted to isolate the motion.
3. **Free drive.** Open **Night Crash Inn - Generation II.html**. Try a Brawl, then a Circuit heat, using the camera you normally choose. On a straight, build speed and lift. On the bank, make one small correction, then compare a boost and a hard brake. During a wreck, aim for one rival and watch the return to racing. Use **Pause → Notes → Speed feel and Aftertouch** or the results notebook to capture the first moment that felt right or wrong.

Record the intended and actual rival, whether the recovery was deliberate, speed-test choice and confidence, camera comfort, body response and whether the next gate stayed legible. Note the device and any distracting sound. Review steering separately under DRIVE-01 and listen on speakers and headphones under SOUND-03. The next decision is whether to keep or adjust this pass before touching perks or competition.

## What changed

- [Player car](../../src/render/carMesh.ts) · Existing lateral and longitudinal suspension loads now move the chassis and driver independently of the wheel assembly and contact shadow. Spring travel is bounded. The hero keeps its instanced wheels. Handling and tire forces are unchanged.
- [View](../../src/render/camera.ts) · Chase displacement due to acceleration is bounded at 42 cm. A slight lowering of the camera, a lens that continues responding up to 1.55× base pace, [fifth gear](../../src/sim/handling.ts) and [wind](../../src/audio/motor.ts) carry the extra speed. The wider, raised shot is reserved for a player wreck. Hood temporarily uses Chase on a wreck as before. Reduced motion keeps the ordinary chase distance, fixed lens and the same time to react.
- [Clock](../../src/core/recoveryClock.ts) · Each step still advances the whole race by 1/120 s. The first 0.30 simulated seconds of Aftertouch take about 0.86 real seconds at 35% speed. The rate eases up through 0.60 simulated seconds, with a short release after an early recovery. The bar reports remaining **simulation** time. CPU-only wrecks leave the clock alone.
- [Guidance](../../src/ui/hud.ts) · A timer and steering options replace the ordinary dashboard. The display estimates an intercept on each available side, marks visible cars, excludes protected cars and clears on recovery. It does not steer. Nearby spilled-loot badges disappear for the wreck while pickups remain in the simulation. No changes to collision distance, item reach, driver abilities, transformation rules, Pit Road cards or AI pace.

## Repeatable evidence

Use `npm run study` to build both review files. Run `node tests/aftertouch-offline.mjs` with Chrome installed, `npm test` for the suite, and `node scripts/gameplay-review.mjs wreck` for the previous neutral control. Keep raw captures local.

| Check | Observation |
|---|---|
| Fixed clock and controlled wreck | At 30, 60 and 120 display ticks per second, delaying steering for 0.36 real seconds still allowed a left hit on #04 or a right hit on #83. Neutral missed both. The neutral spin lasted 1.2 simulation seconds. |
| Baseline control | The 24 Daytona and Bristol Pure Arcade runs with neutral steering during wrecks reproduced the prior output exactly. There were 129 player wrecks and 103 Aftertouch takedowns. |
| Time available | For each hit, sum 1/120 divided by the clock rate for every simulation tick since the wreck. The median modeled wall time rose from 0.217 s to 0.619 s. The count at or below 0.30 s fell from 61 to 16, including three same-tick contacts. These are timing projections from matched inputs, excluding display and input latency. |
| Car and camera | A transform test verifies that wheel and shadow orientation remain grounded while the cockpit rotates. In the blind passes Classic Stock starts at base pace or with twelve existing speed chips. Each follows the same scripted correction for 5.5 s without a wall hit, spin or pickup. The test compares speed cues with the current handling. |
| Offline Chrome touch emulation | At 844 × 390 both steering targets, pause and resume, normal-speed comparison and neutral control worked. At 667 × 375 the steady view kept the narrower camera. Both blind passes ran with the gauge hidden and revealed 188 and 236 mph in randomized order. The check selected the faster pass from instrumentation. It did not measure human recognition. A stored sentinel was unchanged across practice and reload. |
| Full study | Offline Chrome at 844 × 390 reached results in Brawl with Chase and Circuit with Hood. The test used a brief live steering input, opened the PLAY-03 note option and used accelerated simulation for the rest of each race. |

**Limits.** Time dilation gives the player a longer opportunity to respond. It cannot change the outcome of the same inputs or rescue a collision that resolves on the very first tick. Check how often a human can direct a recovery in traffic before considering any rule change. Human speed recognition, comfort, listening and physical phone results are pending. No balance, track or arcade work was started.
