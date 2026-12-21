# NCI-29 · Pickup visibility and playtest notes

21 December 2026 · Generation II · DEC-061 · G3 and PLAY-01

The creator approved Brickyard Banshee, Darlington Dread, pocket powers and all transformation visuals. New section design is paused. The remaining questions concern driving, including whether a player can read the pickup lane early enough to act on it.

## First drive

1. Run `npm run study` and open **Night Crash Inn - Generation II.html**. Use a landscape screen. Pick a familiar car and race normally before opening **Review prompts**. There is no requirement to win or unlock the Phantom Coupe.
2. At the first surprise, choose **Pause → Notes**. Write what you tried and what happened. Choose **Keep**, **Adjust** or **Retest**. Add the device or input method if helpful. Save, go **Back** and resume. Results and the main menu also have **Notes**.
3. Check **My notes** and correct any detail with **Edit**. **Export .txt** downloads the saved observations. Recording the first impression before reading the prompts helps separate what the driver noticed from what the reviewer expected.

Race entries capture the selected topic, time, venue, lap, station, camera, chassis, seed, race position, speed, quality profile and viewport. A nearby gate, active form or pocket item appears where applicable. The snapshot is taken when Notes opens. For the most accurate location, pause promptly. Menu notes describe the selected venue. Results describe the finish. Describe any earlier incident in your own words.

The [study notebook](../../src/study/playtest.html) saves notes in separate browser storage, outside career data. Use the same file and browser profile to revisit them. If storage fails, export before closing. Notes have no automatic upload or Notion sync. Keep personal details and save files out of feedback. The release editions do not include the notebook.

## Compare after the drive

| Work ID | Evidence from the build review | What to listen for |
|---|---|---|
| G3 · Darlington | Near Gate 1 in Chase, loose chips and Scrap covered cars and the road. Smaller badges now leave room between the cars. | Could the driver identify the chips and the outside lane in time? |
| G3 · Brickyard | A rival partly covered Gate 2 in the earlier Hood capture. The matched run had a clearer lane. | When did the driver decide to move? Check whether the direction is useful in traffic. |
| G3 · Talladega | Car 71 still completely blocks Gate 3 in Hood. The sign remains visible above it. | Does the driver recognise that straight ahead means aligned, even if the route itself is blocked? |
| G3 · Vegas | The two choices share one station. The sign shows both Safe and Risk. | Which choice did the driver intend to take? |
| G3 · Charlotte | An earlier crowd animation check failed once and passed four repeats. The cause remains unknown. | If movement stalls or flickers, record the view and lap. |
| FX-01 / FORM-01 | Automated firing and shift checks cover timing and outcomes. | Could the driver identify the attacker and outcome, choose a form deliberately and predict its expiry? |
| G1 / PERF-01 | Browser checks cover short runs. | On a real phone, record the first missed control, any heat or slowdown over three races and the result after resume. |

These are test prompts. Player verdicts remain open. Compare each note with its work ID before choosing further fixes.

## What changed in the race

The [lane cue](../../src/ui/gateCue.ts) tracks the next available gate and its distance each frame. It appears at 1.65 seconds of current speed, bounded between 96 and 155 metres. The arrow indicates the side of the opening. Straight ahead means the car is within the existing 2.1 m lateral tolerance. It does not guarantee a clear path, an empty pocket or a reward. The prompt yields during a spin, respawn, elimination, aftertouch or incoming Pulse. It accounts for paired Vegas gates, extra Drag Shootout stations and the final lap.

The [pickup renderer](../../src/render/loot.ts) limits projected height to 9.8% of the viewport for loose collectibles, 12.3% for a row choice and 18% for a gate. A distant gate rises two metres above its former position, returning to collection height over the last 40 m. Trap footprints and weapon trajectories are unchanged. The [simulation](../../src/sim/arsenal.ts) and sign share the same original reach constant.

## Reproduce the checks

- `node --test --test-reporter=spec tests/*.test.mjs` passed **280 tests**. The [new cases](../../tests/gate-cue.test.mjs) cover all seven layouts, late lap visits, Drag Shootout, both Vegas choices, tolerance boundaries, suppression during hazards and perspective at different fields of view.
- For an optional before comparison, keep a copy of the prior study from commit `69e0ba3` as **before.html** beside the new build. Run `node tests/pickup-offline.mjs` and repeat with `--compact`. Add `--before` to each for the old preview. The [capture script](../../tests/pickup-offline.mjs) uses offline Chrome touch emulation, a 16-car field, Phantom Coupe and seed 417. Circuit fixtures start from an isolated test route. No live profile was read.
- The 844×390 run covered Brickyard in Circuit Hood, Darlington in Brawl Chase, Talladega in Brawl Hood, Vegas in Circuit Chase, Bristol in Brawl Chase, Charlotte in Circuit Hood and Daytona in Brawl Hood. At 667×375 the script reversed each camera, enabled reduced motion and used slow frames to reach Minimum quality. Each pass used one selected gate per track with samples near 160, 90, 45 and 16 m before and 8 m past. All 70 before/after pairs matched on race time, lap, station, lateral position, camera and mode. Other gates still need player coverage.
- [Notebook checks](../../tests/playtest-offline.mjs) with `node tests/playtest-offline.mjs` covered pause, entry, editing, export, career isolation, results and reload at 667×375 touch emulation and 1366×768 keyboard. A separate 844×390 touch run verified export when storage writes were blocked. The smaller layout initially required scrolling to reach the entire observation box. The three setup fields now share one row.
- With `GAME_URL` set to the offline game URL ending in `?verify=1`, `node tests/forms-offline.mjs` checked keyboard and emulated touch activation, CPU shifts and expiry. The approximately 1,088 kB JavaScript bundle still triggers the 900 kB warning.

## Frame budget

Set `PHANTOM_STUDY=1` with the same game URL and run `node tests/perf.mjs` once with `STUDY_STOP=indy` and once with `STUDY_STOP=darlington`. Each profile covers 30 seconds of moving 16-car play. The desktop target is 58 fps and the emulated target is 55 fps.

| Speedway | Browser profile | Average | p95 | Final detail |
|---|---|---:|---:|---|
| Brickyard | Desktop 1440×900 | 59.9 fps | 16.8 ms | High |
| Brickyard | Emulated 844×390 | 57.7 fps | 16.8 ms | Minimum |
| Darlington | Desktop 1440×900 | 59.8 fps | 16.8 ms | High |
| Darlington | Emulated 844×390 | 58.1 fps | 16.8 ms | Balanced |

The emulated profile uses 2× density and 4× CPU throttling. Physical phone results and unassisted player observations are still pending.
