# RACE TIME · Cup Tour decisions

**18 December 2026 · Local playable iteration · Baseline 1e48e90**

The brief requested a modern stock-car racer with connected progression, seven city backdrops, an annual race comparison, persistent drivers and mechanics informed by four arcade series. This document records the team proposals, integration decisions and final review. The companion [Gemini and Claude handoff](2026-12-18-gemini-claude-handoff.md) tracks future work. No publishing, external messaging or third-party review took place.

## Review before implementation

The three workstreams were mechanics, environments and game design. Mechanics ran two independent studies. A member of the second study subsequently led the character design review. After comparing their recommendations, I assigned the racing simulation, city environments and vehicle models to three build specialists. I integrated the menu, camera, race flow, progression, effects, audio cues, offline package and acceptance tests.

| Record | Proposal and evidence | Review decision |
| --- | --- | --- |
| M1 · [Pack combat study](research/pack-combat.md) | Burnout rewards risk. Twisted Metal ties scarce attacks to recognizable vehicles. Repeated contact had previously kept AI below the speed floor. | Reward close passes, keep impacts costly, cap speed loss and protect recovery. Use one clearly warned attack. Defer unique pilot attacks until we can measure fairness. |
| M2 · [Flow and progression study](research/flow-progression.md) | Mario Kart provides item timing and defensive choices. Kirby Air Ride pairs automatic propulsion with a charge action. The low lane dominated the old oval. | Share the brake for turn charge. Put a refill on the wider line. Use a real speed impulse. An immediate reward for a close pass is easier to see than a discount on the next brake hold. |
| E1 · [Seven cities, dates and 14 result links](research/seven-cities.md) | Four Grand Slam venues plus a desert race, a draft-heavy superspeedway and a short night race. | Use NASCAR's official result day for each year. Display both years under the selected event. Use fictionalized, compressed ovals and local landmarks. Drop street courses until the physics supports right turns. |
| D1 · [Driver and fidelity study](research/driver-studio.md) | An earlier prototype puts the live player in the studio. Stock-car proportions, a short rear deck and a visible helmet can read at phone size. | Build a sculpted open cockpit, wheel arches and a moving head. Keep a single model from garage to track. A closed roof, separate portrait art and full reflections lose readability or spend too much GPU time. |

The four linked team records preserve the proposals, research links, rejected ideas, hypotheses and tests. The decisions below take precedence where those exploratory notes differ.

## D2 · One continuous format

Start 12th against 15 cars. All drivers start with Surge. Follow a rival to fill draft, pull out to slingshot, charge on a bend and decide whether to cross the outside gate. Finishing order at the leader's flag decides position. A city goal can still pay out during a difficult race. There is no elimination, free-roaming arena, remote service or permanent horsepower upgrade.

| Interaction | Implemented rule | Trade-off |
| --- | --- | --- |
| Steering and charge | Automatic throttle by default. Brake above 60% of base speed in a bend. Release at 0.35 or 0.75 s for +2.5 or +5 m/s. Holding beyond 0.85 s returns to hard braking. | Two controls stay reachable on a phone. Emergency AI braking bypasses charge. A cancelled gesture must never release a boost. |
| Clean pass | Pass within the near-miss band at racing speed. The passer earns +1.5 m/s with 0.6 s of boost once per rival per lap. | Exclude spinning cars and incident ticks. Re-check farming during multiplayer design. |
| Radio gate | Each car can refill an empty slot at 52% lap distance, 3 m outside center, with 2 m tolerance. The HUD announces it within 140 m. A separate seed combines race, driver and lap. | Deterministic independent draws. A missed gate leaves the current item intact. |
| Draw odds | Surge / Guard / Pulse percentages are 20 / 60 / 20 in P1–4, 35 / 35 / 30 in P5–12 and 60 / 25 / 15 in P13–16. | A modest catch-up tool preserves the value of a lead. |
| Speed and defense | Surge grants +5 m/s and a 1.2 s boost. Guard can cover one pulse or spin for up to 3 s. Positive top-speed bonuses cap at 16%. | No stackable inventory. Separate steering from the crew trigger. |
| Pulse | Aim 6–35 m ahead within 1.8 m of the launch lane. The attacker retains a missed activation. After 0.8 s a valid hit costs 8% speed. Moving out of the lane, leaving range or guarding defeats it. | A pulse cannot spin or immobilize. A hit or block gives 2 s of immunity. |
| Contact and lanes | Preserve real path-length differences. Add curvature-dependent tire load below the high lane with coefficient 1.06. Allow recovery for 2 s from a crash, including the 1.2 s spin. | A calibration on the original Short Track cannot establish fairness on every new venue. |

The fixed 120 Hz simulation owns race state, timers and item outcomes. Presentation uses interpolated poses and transient events. Steering uses touch halves, keyboard arrows or A/D, tilt with fallback, or a controller stick. Space, Down, S, left trigger or pad A brake. E, right bumper or the right crew button spend a call. C or pad Y changes the camera. Pausing, hiding and cancellation clear pending input.

## E2 · Annual track selection

These are seven editorial highlights. The four anchors come from [NASCAR’s Grand Slam overview](https://www.nascar.com/gallery/nascars-grand-slam-whos-done-it-and-whos-close/). All seven 2026 editions had run by the reference date. The two years are historical context for one playable circuit per venue. See the [official results and address notes](research/seven-cities.md) for all dates, including Darlington’s month change.

| Venue address | Event | 2025 | 2026 | Arcade treatment | Goal |
| --- | --- | --- | --- | --- | --- |
| Daytona Beach, FL | Daytona 500 | Feb 16 | Feb 15 | Atlantic Sunset, lake and palms, 5 laps | One clean pass |
| Las Vegas, NV | Pennzoil 400 presented by Jiffy Lube | Mar 16 | Mar 15 | Neon Mirage, observation wheel, 6 laps | Three turn boosts |
| Lincoln, AL | Jack Link’s 500 | Apr 27 | Apr 26 | Pine Horizon, water tower, 5 laps | One slingshot |
| Concord, NC | Coca-Cola 600 | May 25 | May 24 | Piedmont Gold, skyline, 7 laps | Three pickups |
| Speedway, IN | Brickyard 400 presented by PPG | Jul 27 | Jul 26 | Brickline Blue, timing tower and short chutes, 5 laps | Four turn boosts |
| Darlington, SC | Cook Out Southern 500 | Aug 31 | Sep 6 | Copper Dusk, mill district and varying turn radii, 8 laps | Two clean passes |
| Bristol, TN | Bass Pro Shops Night Race | Sep 13 | Sep 19 | Appalachian Midnight, illuminated bowl, 9 laps | Two Surges |

The game compresses each race to roughly two minutes. Real event titles and the earlier family roster are text labels. Bodies use original livery artwork. These are stylized environments without manufacturer or venue certification. A future season should retain the previous result next to a clearly marked scheduled date until the race has an official result.

## D3 · Identity and return loop

An earlier game and its customization tools were design references. The live menu, editable identity, unowned previews, milestone rewards, local collection and save portability translate into a garage, career, and seven venue records. The racing game has its own save and assets. The earlier prototype’s shops, exploration, full wardrobe, radio deck, microgames and publishing systems remain outside this iteration.

- The player name, driver and paint persist independently. Each start opens the track hub, including returning profiles. Players can change venue without starting a race. The track selector also opens from pause or results.
- Ember wears a fox helmet. Finishing in 1, 3, 5 and 7 distinct cities unlocks Reef, Buzz, Vex and Halo. Their silhouettes use a fin, antennae, crest and wings. The garage rotates the real model, and the equipped driver remains selected until explicitly changed.
- Each stop offers a finish star, skill star and podium star. Stars are permanent and can be earned across separate attempts. Signature, Arctic, Midnight and Cherry paint are available immediately. Gold unlocks at 14 of 21 stars.
- Completing a race earns 50 XP plus five per position above last and five per close pass or turn boost, with a 50 XP skill cap. Each 250 XP adds a profile level. Levels carry no speed bonus.
- `race_time_save_v1` retains schema version 1 through additive fields. The old Short Track best remains in Career and earns no city credit. Validate the selected driver and paint against earned milestones. A failed local write retains the session in memory. Career supports local JSON export and confirmed replacement on import.
- A shared rig, merged vertex colors, canvas livery, contact patch, distance-based simplification and per-venue texture disposal keep everything in one file. The chase camera stays 9 m back with a 58° base field of view. A boost widens it to 64°. Hood view uses 68°. The [Three.js geometry guide](https://threejs.org/manual/pages/optimize-lots-of-objects.html) informed batching. Tomorrow and [Barlow Condensed](https://fontsource.org/fonts/barlow-condensed/about) are bundled with their license texts.
- Guard and incoming Pulse use distinct colored rings, warnings and short synthesized cues. Boost jets share one dynamic batch with the rings. The sound effects share the existing Web Audio master and four-node one-shot ceiling. No recorded soundtrack ships in this build.

## Final integration review

**Recommendation — accept this as the local Cup Tour prototype. Keep the real-device playtest and music pass open.** The build is playable from a single file. Its strongest change is continuity between the car in the garage, the close race camera, the finish rewards and the next visit. The original quick-start-only flow now opens into a track hub. The point of reference is the earlier prototype’s structure, with a smaller racing-specific set of systems.

### What changed after inspection

1. The initial showroom camera cropped the front splitter behind the track strip at phone height. Pulled back the preview and shifted the optical center. Changed the display font weight from 900 to 800 and relaxed spacing after reading the race titles on a small screen. Reviewed all seven venue previews, locked driver, career, race, hood and results screens.
2. The first hood test showed smoke covering a nearby rival. Reduced opacity in the smoke pool while retaining sparks and brief shake. Added twin boost jets, a guard ring and an attack marker in one shared draw batch. Warnings have text equivalents.
3. The old automation expected a fixed ten-lap Short Track and an automatic race on refresh. Changed the flow test to verify Daytona’s five laps, return to hub, locked previews, equip, reload and selecting Darlington. Fixed a case-sensitive match for uppercase steering instructions. Kept the original startup, size and performance targets.
4. The local verifier now starts and closes the Vite preview for the production build. The offline tour check covers both date columns at all seven stops twice, active driver preservation, save export and import, and memory stability. Export tests use an isolated browser profile.
5. Kept the two prior outside-line failures as fixed regression seeds. In the mechanics team's 12-seed original Short Track trials the inside/outside median changed from P2/P15 to P11/P14. A scripted switching controller reached median P7.5. Its use of items differs from the fixed controllers, so these samples cannot isolate the effect of tire load or guarantee a human player's finish.
6. The racing team also ran 21 full simulations using seeds 3, 6 and 8 across the seven stops. All finished within 127 s of green. The longest reported AI spell under 40% of top speed was 2.933 s at Talladega. The margin is small. Sample more seeds before extending the recovery claim.

7. After spotting a trailing helmet covering the player in the Bristol chase view, added a narrow visibility corridor between the lens and the driver. Hysteresis reduces flicker at the boundary. This affects only the visualization. The trailing car can briefly disappear, while its simulation and contacts continue. A regression test covers the line crossing and lateral separation.

### Desktop acceptance · 18 December

The new input pass retains phone and controller support. A fine pointer takes precedence over the presence of a touchscreen when deciding whether to show desktop hints and lock orientation. The road surface captures the initial press so a drag crossing a HUD button keeps steering. The middle 8% of the viewport is neutral, with full lock at 15% and 85% of viewport width. The player can hold the left button on the road to accelerate and steer even with automatic throttle off. Right-click brakes. Keyboard controls remain live when the road is active. Pausing clears held inputs and prevents menu keys from queuing racing actions.

The desktop bar provides camera, pause and fullscreen buttons, plus visible steering and throttle hints. The bar compresses on smaller windows. Left and right arrows change the track and Enter starts. Tab, Shift+Tab and Enter operate ordinary controls. P toggles pause, Escape closes settings or pauses the game and F toggles browser fullscreen where supported. Losing desktop window focus pauses the race. Key prompts and the repeatable QA sequence are in the [desktop review guide](desktop-review.md).

On offline Chrome at 1366×660, the browser test simulated a touch-capable laptop with a fine primary pointer. It verified manual and automatic throttle, keyboard and pointer steering, right-click braking, Surge, camera changes, fullscreen, interrupted focus, keyboard-only pause/settings navigation, restart and reload. A 720×900 layout check confirmed no phone rotation prompt. Mouse events exercise the trackpad path. Physical trackpad gestures and touch hardware remain untested.

In a separate full run, a keyboard script reached lap 6 at Las Vegas and was classified P16 after 114.23 s of green, seed 2222639274. The leader triggered the flag. The script never called the debug finish hook. It then activated Race again with Enter, returned to the hub and confirmed profile persistence. This verifies functionality. Human handling still needs a playtest. See the log and results. To repeat it after building, run `$env:FULL_RACE='1'` followed by `node tests/desktop.mjs` in a fresh PowerShell window. The default verifier includes the shorter desktop test.

### Acceptance evidence

| Check | Observation | Scope |
| --- | --- | --- |
| TypeScript, production bundle and license embedding | Passed. 709,921 bytes out of a 5,000,000-byte ceiling. | Standalone SHA-256 `15B406419AE6B7E9114BD722D9BCF95F4BD519F6AD52CB20EFE2374C5EC6C41A` |
| Unit and simulation tests | 93 passed, zero failed. | Includes a real simulated finish at every stop, both old recovery seeds, calendar data, item counters, scoring and save migration. |
| Offline Chrome | 4.782 s to green and five seconds racing with zero external requests or console errors. | One observed production run. Input was automated. |
| Hub and save | At 844×390 and 667×375 each venue preview settled at 15 geometries and 7 textures. JSON round trip and reload passed. | Two circuits of the selector. Counts measure resources, not total GPU memory. |
| Emulated touch flow | 3.808 s to green. Five restarts held 30 geometries and 19 textures. | Browser flow uses the debug finish hook to reach results quickly. |
| Desktop Chrome | 60.0 fps, 16.8 ms p95 frame interval, level 0. | 1440×900, 30 s after settling. |
| Phone emulation | 58.6 fps, 16.8 ms p95 frame interval, level 0. | 844×390, DPR 2, 4× CPU slowdown. Both profiles used the same Intel GPU and Daytona. |

### Remaining review gates

- Real touch feel, screen safe areas, saved Tilt permission after reload, interruptions, speaker balance, thermal performance and sustained 60 fps on physical hardware are unconfirmed. The earlier device checklist remains unsigned.
- The three-second recovery target is an empirical test. Avoid interpreting a finite seed sweep as a proof. AI spends items but does not time voluntary brake charges. Several venues share common oval geometry and a common steering model.
- Reassess reachability of each skill with new players, especially a slingshot and a second Surge. The latter needs a favorable draw. The selected identity is persistent in local browser storage. Moving the file or changing browsers may require save export and import.
- The developer finish hook remains available for local QA. Protect scored challenges from it before implementing competitive sharing. No hosting, public score submission, licensed audio, or Phase 1 real-phone sign-off is implied.

### Reproduce

Use Node 26 and system Chrome with the locked dependencies. Run `npm ci` in a new source checkout, then `npm test`, `npm run build` and `npm run verify` from the project root. The game itself needs only `RACE TIME.html` and a WebGL 2 browser. Keep this record and the handoff together when reviewing a build. Recalculate the digest after any rebuild.
