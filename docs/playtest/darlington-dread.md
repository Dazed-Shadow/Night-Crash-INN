# NCI-26 · Darlington Dread

21 December 2026 · Generation II · DEC-059 · VIS-13

[Darlington Raceway describes its distinctive egg shape](https://www.darlingtonraceway.com/host-your-event/). In the game the two ends have radii of 164 m and 218 m. The lap keeps its 2,352.27 m length, 24° banking and five Midnight Brawl laps. The [new scenery](../../src/render/darlington.ts) follows the local tangent around both ends. A four-stack mill overlooks the start. Across the marsh a wreck swings from a crane.

## Count the stripe lamps

Run `npm run study:darlington` and open **Darlington Dread.html** offline. Select **Harvest**, freeze the scene and move from **Stripe · 0 s** to **Stripe · 5 s** one second at a time. Count the lights on the scarecrow's coat. Switch to **Grandstand** to compare progress on the roofline and look toward Dread Mill. Repeat with reduced motion to separate earned progress from animation.

For a live race, run `npm run study`, open the offline game and choose **Brawl Track → Darlington Dread → Midnight Brawl**. Stay within 0.7 m of the outer wall in the turns without touching it. Each accumulated whole second lights one orange marker, up to five. The existing boost benefit and progress rules still apply.

## Around the lap

Compare Inside and Outside in Chase and Hood at 61 m/s. Each gate shortcut starts 40 m before the pickup. Drag to orbit the six animated landmarks and compare Night and Clay. The study includes 27 stepped seating sections and 39,328 clay triangles.

| Station | Landmark | Check on approach |
|---|---|---|
| 0 m | Dread Mill | Follow the lamps across the home straight. |
| 254 m | Loom | The wheel turns between spools ahead of the first bend. |
| 447 m | Gate 1 | Distinguish the gate from the speed chips and the cars ahead. |
| 648 m | Jaws | Watch the lake monster rise against the disc at the tighter end. |
| 995 m | House | Look for the apparition on the porch under the willows. |
| 1,176 m | Gate 2 | Choose a lane on the backstretch. |
| 1,420 m | Queen | The Black Water paddle steamer marks the approach to the wider end. |
| 1,760 m | Crane | Check the inverted wreck above the wall. |
| 1,882 m | Gate 3 | Look for the pickup while riding the stripe. |
| 2,112 m | Harvest | Count the lit buttons as the scarecrow comes into view. |

The clearance test led to moving lamp posts 2.5 m farther from the track. In Brawl near 401 m the speed chips and traffic compete with Gate 1. Review how early a player can choose a lane while watching the outside edge.

## Reproduce the checks

- `node --test tests/*.test.mjs` passed 275 tests. The [venue suite](../../tests/venues.test.mjs) covers geometry clearance, projection, stripe thresholds, reduced motion, crowd selection, venue isolation and resource disposal.
- `node tests/daytona-offline.mjs --darlington` completed one 16-car lap each in Midnight Brawl and Circuit. The isolated seed 417 fixture places Darlington in heat four. Two Chrome touch profiles alternated opposite cameras at 12 stations. A separate fresh profile selected Darlington from the menu.
- The [viewer check](../../scripts/daytona.mjs) sampled 96 approaches at 12 distances with both cameras, two lanes and 844×390 and 667×375 viewports. It exercised all six stripe states, the gate shortcuts, animation, freeze and reduced motion.
- `node scripts/daytona-film.mjs --darlington` makes a silent 36-second tour. The Harvest shot shows all six states. Add `--lap` for the 39-second single-car Chase lap. Both played offline at 1280×720 and 24 fps.
- The same 1,269,255-byte game includes [Brickyard](brickyard-banshee.md) and [the new power and form visuals](arsenal.md). The JavaScript bundle still exceeds the 900 kB warning threshold.

## Frame budget

Set `GAME_URL` to the offline game URL with `?verify=1`, `PHANTOM_STUDY=1` and `STUDY_STOP=darlington`. Run [`node tests/perf.mjs`](../../tests/perf.mjs). Each sample covers 30 seconds of moving play with 16 cars.

| Browser | Target | Average | p95 | Final profile |
|---|---:|---:|---:|---|
| Desktop 1440×900 | 58 fps | 59.7 fps | 16.8 ms | High |
| Emulated 844×390 at 2× density and 4× CPU throttle | 55 fps | 58.7 fps | 16.8 ms | Balanced |

Both browser checks passed. An earlier emulated run reached Minimum detail. Check the wall, lamps and gate visibility at that setting during the physical phone test under G1. Darlington remains in visual review.
