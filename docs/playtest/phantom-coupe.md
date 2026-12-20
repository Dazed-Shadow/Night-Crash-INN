# NCI-17 · Phantom Coupe review

20 December 2026 · Generation II · VIS-02, VIS-03 and PERF-01

The [approved reference](../generation-ii/README.md) guided the [game mesh](../../src/render/phantom.ts). The first review is the unpainted car. Keep Daytona scenery on hold until the silhouette is approved.

## Inspect the car

Run `npm run study:phantom` with Chrome installed. The command generates a self-contained offline viewer, a GLB and stills in the ignored study output. Open **Phantom Coupe.html** and drag to orbit. Switch to Classic Stock without changing the camera. Turn the driver on for the stock helmet scale. Sweep the light to check the reflections over both arches. Select **Plan** and **Accent mounts** to see all six positions.

The viewer uses the game's own geometry, Clean Deck and Star Mags with studio lighting and neutral materials. The GLB contains the shell, cockpit, four separately mounted wheels and six empty nodes. The driver stays out of the export. The playable study uses the regular Garage paints, numbers, equipment, animated wheels and race lighting.

## Shape and fit

- At the driver's elbows the outer shoulder is about 1.74 m across. The rear fenders span about 2.42 m. The open cockpit has a rolled liner, a short screen and a fairing that tapers into the rear deck.
- Inspect the intake in profile. Check the crescent lamps, center number recess, exhausts and diffuser from behind. Compare the oversized game helmet with the reference before adjusting the fairing.
- The first clearance check caught inner edges of the splitter and diffuser approaching the wheels. Shorter returns now clear the sampled tire cylinders at both detail levels through ±0.4 radians of steering. The test checks vertices at five steering angles. A separate test checks the deployed Comet and Supernova light guides against the exhaust tips.
- The local study build passed type checking and 251 tests. The offline viewer exported and reloaded the GLB, checked its bounds and six named mounts, and exercised the driver, light, camera presets and Classic Stock control.

## Earned accents

The cowl can hold a small cracked porcelain medallion. The fairing can carry a stitched crest visible from chase. The two sills can take a thin marionette thread motif, and the rear fenders can carry paired carnival ticket badges. These are proposals for original work. The sockets remain empty. Race numbers, lights and gear take priority. No player inventory, progression or unlock price changed.

## Browser checks

Run `npm run study` followed by `node tests/phantom-offline.mjs`. Chrome opened the offline game with an isolated Phantom profile. At 844×390 and 667×375 with touch emulation the Garage identified the Phantom. The test entered Brawl, switched between chase and hood, triggered a transformation, checked expiry and reported no browser errors. The existing course was used unchanged. The Mirage image shows the deployed wings outside the driver. The hood view leaves a clear lane between the front fenders.

With `PHANTOM_STUDY=1`, run `node tests/perf.mjs` with `GAME_URL` set to the study file URL ending in `?verify=1`. Windows Chrome used Intel Graphics via ANGLE D3D11. The before and after runs used seed 417, Phantom Coupe, Clean Deck, a 16-car Brawl and the same line-holding controller. Each run measured 30 seconds after three seconds of settling.

| Build | Browser profile | Average fps | p95 frame | Final quality | Draws | Triangles |
|---|---|---:|---:|---|---:|---:|
| NCI-16 | Desktop 1440×900 | 59.8 | 16.8 ms | High | 24 | 97,711 |
| NCI-16 | Emulated 844×390 | 58.0 | 16.8 ms | Minimum | 36 | 75,816 |
| NCI-17 first pass | Desktop 1440×900 | 59.9 | 16.8 ms | High | 57 | 223,225 |
| NCI-17 first pass | Emulated 844×390 | 58.4 | 16.8 ms | Minimum | 31 | 88,234 |
| NCI-17 final | Desktop 1440×900 | 59.8 | 16.8 ms | High | 50 | 210,872 |
| NCI-17 final | Emulated 844×390 | 56.6 | 17.2 ms | Reduced | 23 | 93,138 |

The emulated phone used 2× pixel density and 4× CPU throttling. Targets were 58 fps on desktop and 55 fps in emulation. Draws and triangles describe the final visible scene. Traffic and adaptive quality vary during the run, so the difference between snapshots cannot isolate the mesh cost. Real phone testing remains open under G1.
