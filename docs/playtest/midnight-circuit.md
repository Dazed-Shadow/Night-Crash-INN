# Midnight Circuit playtest · December 20, 2026

**Offline build** · The playable file is `RACE TIME.html` in the project root. It is 984,160 bytes, well within the 4,500,000-byte limit. Open the file in a WebGL 2 browser. Local saves live in the browser profile. No server or account is required.

## What ran

- All 210 Node tests passed. The TypeScript check, production build and size check passed.
- Chrome reached the green flag in 4.67 seconds from a fresh offline launch. The game made no external requests and emitted no console errors during the browser checks.
- Five consecutive restarts held at 29 geometries and 19 textures. Thirty alternating car and driver part swaps with camera changes returned to the same GPU counts for matching configurations. The last swap showed 14 geometries and 6 textures. The #52 livery is visible in the front, rear and chase screenshots at 844 × 390.
- The phone check combined steering with a Brake tap, then used a known bend to isolate the hold-and-release charge. Rotating to portrait and returning to landscape required an explicit resume. Simulated browser visibility changes also paused the race until resume. On the 667 × 375 test viewport, the race buttons fit on screen at 48 × 48 CSS pixels or larger.
- After Hours played the menu and Daytona tracks in temporary lean and embedded copies of the game. The lean copy retained the imported tracks through reload. The audio fixture also checked WebM decoding, playlist transport, overriding embedded songs, fallback from corrupt audio, Pulse and takedown ducking, and pause and resume. No soundtrack manifest was supplied, so the delivered game uses 14 synth themes and supports folder import.

## Steering, combat and driver portraits

- Tested steering response, lateral momentum on release, chassis mass, shifts, partial thumb steering, wall rebound and stationary steering. The desktop run also measured the sign of the actual yaw and lateral speed during a mouse turn.
- Collision regressions cover glancing hits, momentum transfer, separation with a blocked lane, shunt counterplay, Shield deflection and attribution of wall impacts.
- The Brawl grid carries a variety of items. The desktop test selected a Bomb and fired a mine with X. The phone test selected the Hook, checked for the front lock marker, fired at a rear target, then checked that the empty item slot pointed to the next gate.
- The phone showed the leader plus four drivers near the player. Tapping the top-left position exposed all 16 rows. The desktop view at 1366 × 768 showed the whole field.
- The Studio test previewed a locked pose, equipped Salute and Sunset, saved a GIF and restored both options after reload. Chrome decoded all 24 GIF frames and detected animation on the in-race canvas. The live portrait reacts to the car while the 224 × 224 download loops the selected pose independently.
- The new screenshots are in `reports/tower844.jpg`, `reports/turn1366.jpg`, `reports/mask844.jpg` and `reports/salute844.jpg`. The example export is `reports/Midnight-13-salute.gif`.

## Race pacing

Seven deterministic Brawls with a line-holding driver took 173, 185, 188, 186, 204, 175 and 172 seconds in track order. These simulation times range from 2:52 to 3:24. Elimination or a boss knockout can shorten a race.

The offline browser suite finished the desktop Daytona Brawl in P5 after 191.4 seconds with a Boss Ambush. The phone Brawl ended P10 after 179.1 seconds with a Drag Shootout. These races use separate seeds and inputs. The phone test includes a deliberate corner setup. For the five-heat Circuit, the test started from a known career counter of three races, without upgrades. It chose Steady Engine and the first offered perk and bought a Quick Patch when available. Accelerated inputs ran the same 120 Hz simulation to classification. No result was injected.

| Heat | Speedway | Race time | Place | Takedowns |
| --- | --- | ---: | ---: | ---: |
| 1 | Daytona Deadlight | 91 s | 1 | 15 |
| 2 | Brickyard Banshee | 139 s | 1 | 7 |
| 3 | Bristol Blood Bowl | 98 s | 1 | 7 |
| 4 | Charlotte Crypt 600 | 107 s | 2 | 11 |
| 5 | Talladega Tombstone | 167 s | 2 | 15 |

Driving took 10 minutes 2 seconds, excluding pit decisions. The browser reloaded at the first Pit Road checkpoint, compared the restored run, beat the boss, bought Starter Tank, reloaded again and checked the purchase. The JSON backup restored the driver profile and the seven-row Speedway records table.

## Performance

The benchmark samples 30 seconds of driving per viewport after a three-second warmup in headless Chrome. It uses the game’s WebGL 2 canvas, checks for context loss and verifies the car is moving under green. The test machine ran Intel integrated graphics through Direct3D 11. Quality level 0 is the highest.

| View | Minimum | Average | 95th percentile frame | Quality |
| --- | ---: | ---: | ---: | ---: |
| Desktop 1440 × 900 | 58 fps | 60.0 fps | 16.8 ms | 0 |
| Phone 844 × 390, DPR 2, 4× CPU slowdown | 55 fps | 59.8 fps | 16.8 ms | 0 |

The full suite passed both thresholds. Chrome recorded 1,802 desktop frames and 1,797 phone frames with the new live timing tower and animated portrait. The benchmark includes the revised driving model and AI. These measurements describe the test machine and browser.

## Reproduction

Run `npm test`, `npm run build` and `npm run verify` from the project root. The local verification log is `reports/driving-verified.log`. Screenshots in `reports/` include `hub844.jpg`, `front844.jpg`, `rear844.jpg`, `race844.jpg`, `pit844.jpg`, `boss844.jpg` and `records844.jpg`.

Phone testing used Chrome emulation. A physical handset still needs a playtest for thumb reach, tilt permission, visibility changes during incoming calls and sustained frame rate at operating temperature. The [README](../../README.md) covers controls, the family challenge, save backups and the recording folder.
