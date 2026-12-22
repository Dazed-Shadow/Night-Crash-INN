# Night Crash Inn — After Hours reviews

**2026-12-20** · Automated verification record · Human listening pending

The effects rows cover the [NCI-14 sound review](../docs/playtest/sound-effects.md) with the Treblo soundtrack. The remaining rows cover the [earlier build](../docs/playtest/night-crash-inn.md) and its temporary recordings. The [driving review](../docs/playtest/midnight-circuit.md) preserves the earlier measurements.

## Recorded checks

| ID | Suite | Check | Result | Evidence |
|---|---|---|---|---|
| effects-catalog | Unit tests | Sound bank | Passed | 61 distinct mono cues with bounded peaks, silent endpoints and 2.88 MiB of PCM if all are cached. |
| effects-mix | verify:sound | Offline Web Audio | Passed | Rendered the same sequence dry, over Infused Racer at 70% and over Streets of Shakes at 100%. No clipped samples in the three renders. |
| effects-shift | verify:forms | Portable lean edition | Passed | Matched the activated form to the waveform started in Chrome on touch and keyboard. |
| effects-pocket | verify:inn | Portable After Hours | Passed | The Magnet launch in Brawl started the expected waveform. The song continued through green. |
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
| grounds-audio | verify:inn | Creator recordings | Passed | All 26 files decoded separately. The full game started embedded music and continued the same song across green. Queue and next controls passed. |
| grounds-play | verify:inn | First visit | Passed | Walk, two caches, well, Motor Lodge upgrade, garage, photo, weapon use, Brawl result and reload in offline Chrome. |
| grounds-perf | perf | After Hours file | Passed | Averaged 59.9 fps at 1440×900 and 59.4 fps at 844×390 with 4× CPU throttling. Physical phone check pending. |

## What the harness measured

The [verification runner](../tests/verify.mjs) includes the [offline radio harness](../tests/radio-offline.mjs). In headless Chrome the harness generated a short oscillator tone and encoded it as WebM/Opus. The three entries in the first temporary pack were two copies of that tone and a deliberately invalid MP3. The two entries in the temporary game pack reused the tone for `menu` and `track_daytona`. Those temporary fixtures still exercise the fallback paths independently of private audio.

The isolated checks used a signal meter and gain values. The game checks inspected the displayed source, title and energy after starting a Daytona Brawl, then resumed the race. The log records both imported and embedded playback. It provides no listening verdict on the [14 synth themes](audio-ledger.md), real song transitions or the balance of music and warnings on physical speakers.

## Treblo intake · 2026-12-20

The local edition contains 26 MP3s. Browser and FFmpeg checks decoded all files. The [full offline test](../tests/inn-offline.mjs) checked the embedded source, lobby and Grounds selections, signal in decoded buffers, one song start across countdown and green, the 25-song queue and next-track control. It also tested the well, two cache finds, a garage expansion, a custom car, photo export, a race and reload. These checks establish playback behavior. Listening and physical-device checks are still open.

## Transition review · 2026-12-20

The two playback decks use equal-power fades. A measured transition between two Treblo MP3s reached approximately 0.707 gain per deck halfway through the 2.5-second overlap. Both embedded and imported games preserved playback through the green flag, results and lobby. The radio test also covered delayed decoding, manual skips and rapid changes. The full edition now shows the [Treblo catalog](treblo.md). It remaps saved synth picks where the recording slot exists. The earlier synth remains available to the lean edition.

## Effects review · 2026-12-20

The [sound review](../docs/playtest/sound-effects.md) records the initial gaps, cue design, corrections and mix checks. Local transformations dip the music by about 2 dB for 320 ms. Warnings still use 8 dB, and wrecks muffle the music through recovery. Rival effects have lower priority. Audio tests now identify the two radio deck outputs directly.

## Listening queue

[NCI-32 · Bristol](../docs/playtest/bristol-contact.md) uses the existing scrape channel at a lower level for loaded doors. Check if the sound releases with the pressure and whether it masks nearby weapons. Speaker and headphone checks remain open.

[NCI-31 · Driving feel](../docs/playtest/driving-feel.md) extends fifth-gear pitch through the upgraded range. Filtered wind follows road speed, falls in a draft and fades during a wreck. Under SOUND-03, listen for a rising engine above base pace and check whether the wind masks a threat. No speaker or headphone verdict has been recorded.

No human listening review or track approval is on record. For a future session, log the date, reviewer, device, track ID, scene, cue and decision. During the next drive, compare phone speakers with headphones for engine fatigue and threat clarity. Keep the device verdict under SOUND-03.
