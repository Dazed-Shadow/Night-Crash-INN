# NCI-20 · Daytona Full Moon

20 December 2026 · Generation II · DEC-054 · VIS-06 · VIS-07

The [approved Section 17 and Inn](daytona-after-dark.md) sit on the same home straight. The landscape pass covers Daytona's full 4,038.5 metres. No other speedway received new scenery. Drivers are shared by the game, so their model changes follow them to other venues. The race rules, save schema, rewards and illustrated portraits stay the same.

## Review the circuit

Run `npm run study:daytona` with Chrome installed. Open **Daytona Full Moon.html** in the generated lap folder. Select a landmark and drag to orbit. Night switches to the static clay architecture. Freeze stops the performers and the wheel. The viewer starts still when the operating system requests reduced motion. Crowd and Rooms retain the original close views.

Chase and Hood follow the Phantom Coupe. Drive plays the loop at 76 m/s. Scrub to a station and change lanes to check a reveal. For a race with traffic and the HUD, run `npm run study` and launch Brawl or Circuit in the Generation II game.

| Station | Landmark | Check on approach |
|---:|---|---|
| 0 m | Finish | The final bank gives way to the arch and covered home stands. |
| 329 m | Timing tower | The projecting control room breaks the line of grandstands. Its lamps are decorative. |
| 545–672 m | Section 17 and the Inn | The clear gap after the crowd gives the vacancy sign room to separate from the entrance. |
| 1,122 m | Lighthouse | A warm beacon sweeps above the first banked turn. |
| 1,603 m | Wreck | Look for the flags and ragged sails beyond the high outside wall. |
| 2,276 m | Midway | A rotating wheel carries upright cabins above the striped tents. |
| 3,141 m | Chapel | The rose window and twin spires face the approach to the last bend. |
| 3,622 m | Lantern grove | The last low stretch of mist and lanterns gives way to the finish stands. |

The [lap model](../../src/render/daytonaLap.ts) replaces flat Daytona crowd panels with 57 stepped sections. It retains the [Section 17 seat map](../../src/render/daytonaLife.ts) with 435 occupied seats per section. The nearest visible section gets articulated 3D fans, with the most detail at close range. Up to nine more sections share simplified moving silhouettes. Distance and the adaptive profile limit the work. The wheel uses the existing district material. The complete track stays within six mesh batches.

The first hood pass hid the lower landmarks behind the banked wall. Raising the ship and grove on their own shorelines brought the sails and lights into view. Their bases still disappear behind the wall from the outside lane. The lighthouse and wheel are intentionally taller than the surrounding hotels.

## Review the drivers

Choose **Drivers** and switch among the eight names. Drag around the turntable to check the back of the helmet at the angle seen in Chase. The display uses the actual [driver and helmet builders](../../src/render/pilot.ts) with each roster loadout. Equipped Studio parts can change the look in a race.

| Driver | Model details to inspect |
|---|---|
| Camp Vance | Angled brow and cheek intakes |
| Carrie Clutch | Gold crown rails, red shell and vented chin |
| Jack O'Apex | Fluted pumpkin, recessed triangular eyes, curled stem and leaves |
| Count Apex | Tall ear guards, swept brow and folded cape |
| Stitch Rev | Squared jaw with metal stitches and temple rivets |
| Sawtooth Bubba | Projecting welded cage and paired filters |
| Pit Grim | Layered hood, closed nape and pale edge piping |
| Baron Phantom | Turquoise side rails, halo and illuminated slots |

An early highlight projected beyond the pumpkin's far eye. Its new inset follows the lobes. The rear view exposed a gap between the cape panels and another at the hood seam. The finished folds meet across the back. A shaped seat supports the driver, with webbing and a small rear panel on the close model.

## Reproduce the checks

- `node --test tests/*.test.mjs` covers the other six venues, clearance at the new geometry vertices, crowd selection at all 57 sections, projection of each new landmark in both lanes and cameras, Studio parts and resource cleanup.
- `node tests/daytona-offline.mjs` advances the 16-car simulation through a lap of Brawl and a lap of Circuit. The two runs alternate opposite cameras at eleven points, including the approach to the finish. Both passed under touch browser emulation at 844×390.
- The [viewer check](../../scripts/daytona.mjs) captures 80 camera combinations at 667×375 and 844×390, including two lanes, ten distances and both cameras. It compares repeated and advancing timestamps for the crowd, Inn rooms, wheel and a driver. It also checks reduced motion, the driver selector and two review boards.
- Run `node scripts/daytona-film.mjs` for the 31-second highlights, then `node scripts/daytona-film.mjs --lap` for the 54-second chase lap. Both are silent 1280×720 captures at 24 fps. The lap is a camera inspection with a single car. The automated Brawl and Circuit runs supply the traffic check.

## Frame budget

The [performance check](../../tests/perf.mjs) measures a 30-second moving window in a 16-car Brawl with the Phantom and seed 417. This is a separate measurement from the simulated full-lap checks.

| Browser | Target | Average | p95 | Final profile |
|---|---:|---:|---:|---|
| Desktop 1440×900 | 58 fps | 59.8 fps | 16.8 ms | High |
| Emulated 844×390 at 2× density and 4× CPU throttle | 55 fps | 58.5 fps | 16.8 ms | Balanced |

The first run measured 59.9 and 58.6 fps and ended at Reduced in phone emulation. The table records the repeat with the revised cape, hood, seat and ship hull.

G1 remains open for a physical phone test. Check steering, threat recognition and sustained performance through the stand clusters. Review the full lap and driver lineup before starting the next speedway.
