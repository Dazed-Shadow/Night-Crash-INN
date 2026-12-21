# NCI-23 · Charlotte Crypt 600

21 December 2026 · Generation II · DEC-057 · VIS-10

[Bristol Blood Bowl](bristol-blood-bowl.md) is approved. Charlotte keeps the 3,203.6 m oval with 24° banks, its three item gates and the six-patch skill goal. The existing Midnight Shift rules add four loose stat patches per lap and increase the base speed and Scrap multipliers by 0.025 and 0.15 per completed lap. The scenery reads the same lap fraction as the sky.

## Compare the five laps

Run `npm run study:charlotte` with Chrome installed. Open **Charlotte Crypt 600.html** in the generated Charlotte folder. The viewer starts at midnight with the Queen. Choose **Lap 1**, **Lap 3** and **Lap 5** from the Midnight Shift list without moving the camera. Try this at Clock and Vault too. Use Freeze to isolate the changes, drag to orbit or select Night to inspect the static clay geometry.

| Brawl lap | Clock | Crown stones lit | Vault opening |
|---:|---|---:|---|
| 1 | 8 PM | 1 | Closed |
| 2 | 9 PM | 2 | One quarter |
| 3 | 10 PM | 3 | Half |
| 4 | 11 PM | 4 | Three quarters |
| 5 | Midnight | 5 | Fully open |

The Queen spreads her wings as her orb turns red. Windows brighten against the changing sky. The vault doors slide apart to reveal the illuminated passage. Circuit heat four uses three laps and reaches the same endpoints via the middle setting. Reduced motion holds the pendulum, wings’ continuous motion, lights, orrery, locomotive and crowd at a fixed time while the lap still sets the scene.

## Inspect the road

Choose Chase or Hood and switch between Inside and Outside. Gate 1, Gate 2 and Gate 3 stop the camera 40 m before each pickup. Drive follows the Phantom Coupe at 78 m/s, advancing the lighting on each crossing. The viewer loops after the fifth lap. For a full grid, run `npm run study`, open the offline game and select **Brawl Track → Charlotte Crypt 600 → Midnight Brawl**.

| Station | Landmark | Check on approach |
|---:|---|---|
| 0 m | Crown gallery | The race title sits below the five points of the crown. |
| 318 m | Clock | The long pendulum swings below the lap hand. |
| 609 m | Gate 1 | Check the outside gate before the first banking transition. |
| 862 m | Cathedral | A stained-glass rose separates the paired spires. |
| 1,258 m | Ghost train | Steam rises above the moving crank and wheels on the trestle. |
| 1,602 m | Gate 2 | Watch for the middle marker as the backstretch opens. |
| 1,874 m | Queen | Look for the glowing eyes, crown and orb beyond the grandstand roof. |
| 2,312 m | Orrery | Two rings turn around the illuminated globe on different axes. |
| 2,563 m | Gate 3 | Check for the inside marker amid a denser field of patches late in the race. |
| 2,835 m | Vault | The last opening in the stands frames the doors before the finish. |

The [Charlotte model](../../src/render/charlotte.ts) adds 38 stepped seating sections. Each uses the existing 435-person layout, with up to ten visible sections sharing a draw. The clay view has 78,544 triangles including the arch. The first backstretch pass hid most of the Queen behind a roof. Shorter seating clusters reveal her earlier. A drifting translucent plume replaced the train’s solid smoke shapes.

## Reproduce the checks

- `node --test tests/*.test.mjs` passed 263 tests. The [venue tests](../../tests/venues.test.mjs) cover the spectator detail distances, lap and time uniforms, geometry clearance, crowd selection, landmark and pickup projection in both lanes and cameras, resource disposal and venue isolation.
- `node tests/daytona-offline.mjs --charlotte` completed one lap in a 16-car Midnight Brawl and one in Circuit heat four with seed 417. Isolated 844×390 touch browser profiles alternated opposite cameras at 12 stations. A separate fresh profile selected Charlotte from the Brawl menu and reached the backstretch on all five laps.
- The [viewer check](../../scripts/daytona.mjs) captures 96 combinations of 12 distances, two cameras, two lanes and two screen sizes, 844×390 and 667×375. It checks all five lighting states, the three gate shortcuts, reduced motion, animation and repeatable timestamps. The Daytona, Vegas and Bristol viewers also passed their quick checks.
- `node scripts/daytona-film.mjs --charlotte` produces a silent 37-second highlights reel. The clock, Queen and vault shots advance one lap per second to show all five states. Add `--lap` for a 41-second single-car Chase lap at midnight. Both captures are 1280×720 at 24 fps.
- The offline game file is 1,223,456 bytes. The build completed with a size warning for the 1,040 kB JavaScript bundle.

## Frame budget

The [performance check](../../tests/perf.mjs) records 30 seconds of moving play with a 16-car field, the Phantom Coupe and seed 417. Set `GAME_URL` to the offline game with `?verify=1`, `PHANTOM_STUDY=1` and `STUDY_STOP=charlotte` before running `node tests/perf.mjs`.

| Browser | Target | Average | p95 | Final profile |
|---|---:|---:|---:|---|
| Desktop 1440×900 | 58 fps | 59.9 fps | 16.9 ms | High |
| Emulated 844×390 at 2× density and 4× CPU throttle | 55 fps | 59.3 fps | 16.8 ms | Balanced |

On the initial build, desktop averaged 60.0 fps. The emulated phone averaged 58.3 fps and ended on Minimum. The table shows the repeat after reserving spectator facial details and accessories for views within 44 m on High, 23 m on Balanced, 17 m on Reduced and 14 m on Minimum. Farther spectators continue to move. These thresholds apply to Charlotte alone.

In the 16-car Hood captures, the rear of car 91 covered much of Gate 2 in Circuit. A close rival also obscured Gate 3 in Brawl. The scenery clearance tests pass with no traffic. Keep the existing markers pending a player check in a pack.

G1 still needs a physical phone check for steering, threat recognition and sustained performance. Review Charlotte before starting another speedway.
