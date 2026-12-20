# Night Crash Inn — After Hours reviews

**2026-12-20** · Automated verification record · Human listening pending

The [renamed build](../docs/playtest/night-crash-inn.md) passed all seven suites. This table records the latest run from `reports/night-crash-inn.log`. The optional After Hours edition used temporary recordings. The [earlier driving review](../docs/playtest/midnight-circuit.md) preserves the previous measurements.

## Recorded checks

| ID | Suite | Check | Result | Evidence |
|---|---|---|---|---|
| radio-lean | radio-offline | Portable edition | Passed | Live synth produced a signal. Adding the test pack left the lean HTML unchanged. |
| radio-layout | radio-offline | Landscape controls | Passed | Checked deck overflow and control sizes at 667×375, 844×390 and 1366×768. |
| radio-transport | radio-offline | Cue and playback controls | Passed | Selected cue 7, paused and resumed. A preview returned to the queued track. |
| radio-import | radio-offline | Folder import and reload | Passed | Imported audio, playlist mode, queue and music volume 31 survived reload. |
| radio-override | radio-offline | Embedded playback and override | Passed | The embedded track produced a signal. Importing the same ID switched the source to Imported. |
| radio-mix | radio-offline | Effects and suspension | Passed | Pulse and takedown triggered music ducking. Audio suspended and resumed at energy 3. |
| radio-fallback | radio-offline | Corrupt file | Passed | Invalid Indy audio fell back to synth at energy 2. Returning to the menu restored embedded audio. |
| game-import | radio-offline | Imported audio in the game | Passed | After reload the menu used the import. Daytona used the imported race track at energy 2 after green. |
| game-embedded | radio-offline | Embedded audio in the game | Passed | The menu and Daytona used embedded tracks. The paused radio showed energy 2 after green and the race resumed. |
| game-standalone | standalone | Offline start | Passed | The 984684-byte game reached green in 6165 ms and raced for 5 seconds with zero external requests or errors. |
| game-desktop | desktop | Restarts and Brawl | Passed | Five restarts held geometry and texture counts steady. Daytona finished P12 in Boss Ambush. |
| game-flow | flow | Touch controls and pause | Passed | Covered 30 part swaps and orbits, multi-touch shunt, held corner charge, rotation, background pause and explicit resume. |
| game-portrait | portrait-offline | Driver portrait | Passed | Covered locked previews, pose and scene saves, GIF frames, the live tower and animation. |
| game-circuit | tour-offline | Circuit progression | Passed | Five simulated heats covered Pit Road reload, boss clear, shop purchase and backup restoration. |
| game-perf | perf | Green-flag performance | Passed | Averaged 60.0 fps at 1440×900 and 59.5 fps at 844×390 with 4× CPU throttling on the smaller viewport. |

## What the harness measured

The [verification runner](../tests/verify.mjs) includes the [offline radio harness](../tests/radio-offline.mjs). In headless Chrome the harness generated a short oscillator tone and encoded it as WebM/Opus. The three entries in the first temporary pack were two copies of that tone and a deliberately invalid MP3. The two entries in the temporary game pack reused the tone for `menu` and `track_daytona`. No real recordings were supplied.

The isolated checks used a signal meter and gain values. The game checks inspected the displayed source, title and energy after starting a Daytona Brawl, then resumed the race. The log records both imported and embedded playback. It provides no listening verdict on the [14 synth themes](audio-ledger.md), real song transitions or the balance of music and warnings on physical speakers.

## Listening queue

No human listening review or track approval is on record. For a future session, log the date, reviewer, device, track ID, scene, cue and decision. Check the menu-to-race transition, warning audibility during boost, Showdown and boss changes, and the return to results. Audition `synth-brawl` directly from the library.
