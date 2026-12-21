# NCI-21 · Vegas Phantom 400

20 December 2026 · Generation II · DEC-055 · VIS-08

The [Daytona lap and eight drivers](daytona-full-moon.md) are approved. Vegas is ready for review. The oval keeps its 3,024.8 m layout, 20° banks, race rules, rewards and save format. The two Roulette Gate pairs still sit at 24% and 71% of the lap. A quieter stretch of skyline behind each pair leaves room for the cyan and crimson choices.

## Review the lap

Run `npm run study:vegas` with Chrome installed and open **Vegas Phantom 400.html** in the generated Vegas folder. Drag around a landmark to inspect its profile. The Night button switches to clay. Freeze pauses the crowd, lighting, wheel and fountains. The viewer starts still with reduced motion enabled.

Choose **Gate 1** or **Gate 2** in the landmark menu to pause 40 m before the pair. Switch between Chase and Hood, then toggle Inside and Outside. Scrub to change the approach distance or choose Drive to follow the Phantom Coupe at 76 m/s. For a race with the HUD and a full grid, run `npm run study`, open the Generation II game and select **Brawl Track → Vegas Phantom 400 → Midnight Brawl**.

| Station | Landmark | Check on approach |
|---:|---|---|
| 0 m | Finish | The race title clears the arch and the roof lights pick out the home crowd. |
| 235 m | Phantom marquee | The winged mask separates from the skyline above the sign. |
| 493 m | High rollers | Tilted dice and stacks of chips give way to a break in the lights. |
| 726 m | Gate 1 | Check both choices in traffic as the casino appears beyond the bend. |
| 1,051 m | Royal Phantom Casino | Look for the illuminated terraces and the mask above the entrance. |
| 1,544 m | Roulette | The wheel and ball move in opposite directions. |
| 1,857 m | Fountain court | The jets rise against the dark towers and drop away before the next choice. |
| 2,148 m | Gate 2 | Compare the separation of the gate markers in both lanes. |
| 2,528 m | The last hand | Four different aces fan out above the wall on the way back to the stands. |

The [Vegas model](../../src/render/vegas.ts) adds six landmarks and 41 sections of stepped seating. Each uses the [435-seat spectator layout](../../src/render/daytonaLife.ts). The nearest visible section gets articulated fans and up to nine more sections share moving silhouettes. The study counts 84,354 triangles in the clay model, including the arch. The wheel, fountain jets, eyes and lights use the race clock. The first pass obscured part of the title and made the infield look like a continuous wall. Moving the lettering forward and staggering the rock formations opened up both views. A final orbit check caught a missing arch in clay and duplicate patterns on opposite dice faces. The clay now includes the arch and neutral lettering. Opposite faces on each die add up to seven.

## Reproduce the checks

- `node --test tests/*.test.mjs` passed all 258 tests. The [venue tests](../../tests/venues.test.mjs) cover geometry clearance, crowd selection in every section, landmark and gate projection in both lanes and cameras, separation between venues and resource cleanup.
- `node tests/daytona-offline.mjs --vegas` completed a 16-car lap in Midnight Brawl and another in Circuit heat two using an isolated test profile. The runs alternate opposite cameras at ten points in 844×390 touch browser emulation. The ordinary Brawl Track selector also opened a 16-car Vegas race in a fresh offline browser.
- The [viewer check](../../scripts/daytona.mjs) captures 88 combinations of 11 distances, two cameras, two lanes and two landscape sizes, 844×390 and 667×375. It checks the gate shortcuts, reduced motion and changes over time in the crowd, marquee, roulette wheel and fountains. The Daytona viewer also passed its quick regression check.
- Run `node scripts/daytona-film.mjs --vegas` for 31 seconds of highlights and add `--lap` for a 41-second single-car Chase lap. Both silent captures use the viewer at 1280×720 and 24 fps. Use the offline race checks above to judge the gates in traffic.

## Frame budget

The [performance check](../../tests/perf.mjs) sampled 30 seconds of moving play in a 16-car Brawl with the Phantom Coupe and seed 417. Set `GAME_URL` to the offline build with `?verify=1`, `PHANTOM_STUDY=1` and `STUDY_STOP=vegas` before running `node tests/perf.mjs`.

| Browser | Target | Average | p95 | Final profile |
|---|---:|---:|---:|---|
| Desktop 1440×900 | 58 fps | 60.0 fps | 16.8 ms | High |
| Emulated 844×390 at 2× density and 4× CPU throttle | 55 fps | 58.5 fps | 16.8 ms | Balanced |

The first pass averaged 60.0 and 58.6 fps. The table records the repeat after correcting the dice and the clay view. The offline game build passed with a size warning for the 1,012 kB JavaScript bundle.

G1 still needs a physical phone test for steering, sustained performance and recognition of threats near the gates. Review the Vegas lap, especially the first cyan marker in a tight pack from Hood, before beginning another speedway.
