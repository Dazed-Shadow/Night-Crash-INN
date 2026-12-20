# NCI-19 · Daytona After Dark

20 December 2026 · Generation II · DEC-053 · VIS-05

The [approved architecture](daytona-deadlight.md) fixes the location and scale. Only the Section 17 seating banks and the Inn received this pass. The neighboring stands still use the original crowd panels. The racing surface, Phantom, audio, saves and other venues are unchanged.

## Review the motion

Run `npm run study:daytona` with Chrome installed and open **Daytona After Dark.html** in the local study folder. Drag to orbit and scroll to zoom. Freeze holds the action while the camera moves. Animate starts it again. With reduced motion enabled, the viewer starts still. Clay isolates the architecture.

| View | What to look for |
|---|---|
| Grandstand and Crowd | A wave crosses three banks. Checkered flags ripple, arms lift in staggered groups, and a few pairs of eyes glow in the canopy shadows. The seating plan leaves both aisles clear. |
| Inn | A shadow walks across the upstairs glass behind the columns and keyhole. Warm and cold light spills onto the gallery as the rooms change independently. |
| Rooms | Watch Room 23 for at least seven seconds. The figure rises, turns toward the glass, reaches up and recedes. The curtain folds, hand, figure and backlight sit at different depths. |
| Chase and Hood | Try both lanes from 500 to 600 m. Look at the stand, then the opening behind the vacancy sign. Use Drive to move at inspection speed. Pause stops travel. Freeze controls the activity separately. |

For a repeatable silent preview, run `node scripts/daytona-film.mjs` after generating the viewer. The [capture script](../../scripts/daytona-film.mjs) samples the renderer for 19 seconds at 1280×720 and 24 fps. The sequence includes the stand, crowd, Inn, Room 23 and the reveal. Use `npm run study` for the playable 16-car race.

## Construction and limits

- The [section](../../src/render/daytona.ts) contains 15,684 static triangles. Darker tread returns, diagonal truss shade, recessed door panels and deep eaves give the section more contrast. These shadows use authored geometry and shading. The study adds no shadow maps.
- The [animated layer](../../src/render/daytonaLife.ts) adds two draws close up. One shared spectator mesh serves 435 of 532 seats, including eight flag bearers. The other batch layers silhouettes and light in 16 room windows and the central gallery. Five cold rooms carry figures. The Inn remains exterior scenery with no playable interior.
- The race clock drives the effects. Reduced motion fixes that clock input at zero. For distant views the crowd sheds small details before the glass loses its figures. After the first Balanced run, the full window range increased to 192 m on High and at least 124 m on every profile so the figure survives the sign reveal.
- In traffic the mass of raised arms and alternation of window light are easier to read than the individual hands or eyes. Cars can cross the sightline, especially in Hood. Leave time for the player to inspect the scene before extending the treatment around Daytona.

## Checks

- The [venue tests](../../tests/venues.test.mjs) cover seat occupancy, aisle clearance, repeatable placement, flag count, time input, detail restoration, disposal and course isolation. All 255 tests passed.
- The [offline viewer](../../scripts/daytona.mjs) compares identical and advancing timestamps in both close-ups. It captures five architecture views in clay and at night, two night close-ups and 24 approach combinations across two lanes, Chase and Hood, three distances and two viewport sizes. Offline Chrome decoded the 456-frame clip and sought to the crowd, room and reveal.
- The [offline race check](../../tests/daytona-offline.mjs) used browser emulation at 844×390 with the Phantom, a 16-car field and the HUD visible. Brawl reached 512, 549 and 596 m. Circuit reached 514, 550 and 597 m. Each sampled Chase, Hood and Chase on Balanced. Neither mode reported a page or console error.

The [performance check](../../tests/perf.mjs) measures a moving seed 417 Brawl for 30 seconds after settling. Averages cover the run and do not isolate Section 17.

| Browser profile | Target | Average | p95 frame time | Final quality |
|---|---:|---:|---:|---|
| Desktop 1440×900 | 58 fps | 60.0 fps | 16.8 ms | High |
| Emulated 844×390, 2× density, 4× CPU throttle | 55 fps | 59.4 fps | 16.8 ms | High |

The first pass measured 59.2 fps in phone emulation. The table records the repeat after a small change to the shape of the wrist at the glass. The viewer also passed a reduced-motion reload with Animate available on entry.

G1 still requires a physical phone. Check steering and threat recognition in a pack as the stand fills the right edge. The next art decision is whether to extend the treatment beyond this section.
