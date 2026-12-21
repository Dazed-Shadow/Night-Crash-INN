# NCI-24 · Talladega Tombstone

21 December 2026 · Generation II · DEC-058 · VIS-11

[Charlotte Crypt 600](charlotte-crypt-600.md) is approved. Talladega keeps its 4,302.2 m oval, 33° turns, three pickup gates and four Midnight Brawl laps. Spinning wrecks still reach 50% wider here. The first chain of two takedowns changes the backstretch wheel and the lamps above the seating from turquoise to ember red for the rest of the race.

## Try the two lighting states

Run `npm run study:talladega` with Chrome installed. Open **Talladega Tombstone.html** in the generated Talladega folder. Choose **Grip**, then switch from **No chain** to **The Big One ×2** without moving the camera. Try **Grandstand** for the roof lights. Freeze holds the scene clock. Drag to orbit and select Night to see the static clay geometry.

The [Talladega model](../../src/render/talladega.ts) reads the player's best chain in Brawl and Circuit. The viewer simulates the two states. Reduced motion stops the moving signs, wheels, birds, beacon and crowd while retaining the chain cue. The live race owns the score, collisions and skill goal.

## Inspect the road

Choose Chase or Hood, then Inside or Outside. Drive follows the Phantom Coupe at 89 m/s. Each gate shortcut stops 40 m before the pickup. For a race with traffic, run `npm run study`, open the offline game and select **Brawl Track → Talladega Tombstone → Midnight Brawl**.

| Station | Landmark | Check on approach |
|---:|---|---|
| 0 m | Home straight | Look for the skulls over the finish and the water tower across the infield. |
| 388 m | Last Stop | A winged 13 swings over six pumps. |
| 817 m | Gate 1 | Check the outside pickup before the first turn. |
| 1,080 m | Raven | Birds fly past the split gravestone above the banking. |
| 1,650 m | Gristmill | The paddles turn beside the millrace. |
| 2,151 m | Gate 2 | Pick out the centre gate at the start of the backstretch. |
| 2,500 m | Death grip | A skeletal hand holds the tyre while the spokes turn. Check the colour after a chain. |
| 3,000 m | Windmill farm | The rotor marks the approach to the second banked turn. |
| 3,442 m | Gate 3 | Check how early the inside pickup becomes visible in a pack. |
| 3,740 m | Black hound | The amber disc frames the muzzle above the outer wall. |

There are 54 stepped grandstand sections and up to ten sections of animated spectators in one draw. The clay view has 61,356 triangles including the arch. The first cemetery pass made the markers look like pillars. The terrain now follows the foot of the banking. The clearance test caught two underground slopes extending under the apron and track. Pulling both back kept the scenery clear of the racing surface.

## Reproduce the checks

- `node --test tests/*.test.mjs` passed 266 tests. The [venue tests](../../tests/venues.test.mjs) cover geometry clearance, camera projection, active crowd selection, spectator detail distances, the chain threshold and reset, frozen time, venue isolation and resource disposal.
- `node tests/daytona-offline.mjs --talladega` completed a 16-car lap in each of Midnight Brawl and Circuit heat five with the Phantom Coupe and seed 417. The two isolated Chrome touch profiles alternated opposite cameras at 12 stations. A separate fresh profile selected Talladega from the game menu and started Brawl.
- In Circuit, the two-takedown message appeared near 920 m and the wheel showed red near 2,320 m. In Brawl, car 71 obscured Gate 3 in Hood near 3,400 m. The Circuit Chase view showed the pickup. Test whether a driver in close traffic has time to choose a lane before changing the marker.
- The [viewer check](../../scripts/daytona.mjs) captured 96 approaches at 12 distances with two lanes, both cameras and two viewport sizes, 844×390 and 667×375. It also exercised both chain states, all three gate shortcuts, animation, freeze and reduced motion. Quick checks passed for the Daytona, Vegas, Bristol and Charlotte viewers.
- `node scripts/daytona-film.mjs --talladega` makes a silent 36-second tour that switches the lighting during the wheel shot. Add `--lap` for a 49-second single-car Chase lap. Both files played offline at 1280×720 and 24 fps.
- The offline game is 1,238,454 bytes. The build warned that the 1,055 kB JavaScript bundle exceeds 900 kB.

## Frame budget

For the [performance check](../../tests/perf.mjs), set `GAME_URL` to the offline game with `?verify=1`, `PHANTOM_STUDY=1` and `STUDY_STOP=talladega`. Run `node tests/perf.mjs`. Each profile measures 30 seconds of moving play with 16 cars.

| Browser | Target | Average | p95 | Final profile |
|---|---:|---:|---:|---|
| Desktop 1440×900 | 58 fps | 60.0 fps | 16.9 ms | High |
| Emulated 844×390 at 2× density and 4× CPU throttle | 55 fps | 57.7 fps | 16.9 ms | Balanced |

Both browser profiles passed. G1 still needs a physical phone check for sustained performance, steering and threat recognition. Review Talladega before starting another speedway.
