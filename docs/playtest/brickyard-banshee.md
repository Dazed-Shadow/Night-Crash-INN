# NCI-25 · Brickyard Banshee

21 December 2026 · Generation II · DEC-059 · VIS-12

[Talladega Tombstone](talladega-tombstone.md) is approved. Brickyard retains its 3,998.65 m rectangle, four 10° corners with a radius of 193 m, two 298 m short chutes and four Midnight Brawl laps. The [Indianapolis Motor Speedway account of the Pagoda and scoring pylon](https://www.indianapolismotorspeedway.com/news-multimedia/news/2015/04/09/ims-panasonic-dial-up-fans-race-day-experience) informed the two landmarks on the home straight. The Banshee, its seal and the bells are original to this version.

## See the Cursed Bricks

Run `npm run study:indy` and open **Brickyard Banshee.html**. From **Banshee**, freeze time and switch between **Before bricks** and **Bricks earned**. Look for the raised arms and the seal. Change to **Grandstand** to compare the five panels, the eight-storey pagoda and the light on the pylon. Try the same change with reduced motion. The progress cue should work with the scene clock stopped.

The viewer simulates the reward. To earn it in a race, run `npm run study`, open the offline game and select **Brawl Track → Brickyard Banshee → Midnight Brawl**. Cross the line under boost or during a shunt at the end of a lap. The first success lights the venue for the rest of the race. Each qualifying crossing still grants 20 Scrap, 150 points and a 25% refill.

## Around the lap

Drag to orbit and switch between Night and Clay. The [Brickyard model](../../src/render/indy.ts) includes 54 stepped seating sections and six animated landmarks. The clay geometry has 60,312 triangles. Compare Inside and Outside in both Chase and Hood. Drive follows the Phantom Coupe at 77 m/s. Each gate shortcut starts 40 m before the pickup.

| Station | Landmark | Check on approach |
|---:|---|---|
| 0 m | Cursed Bricks | Compare the arch and pylon against the lit pagoda. |
| 394 m | Wings | Watch the wheel turn between the wings. |
| 760 m | Gate 1 | Pick a lane before the first corner. |
| 1,055 m | Banshee | Read the crown and moving shroud above the wall. |
| 1,510 m | Airship | Check the silhouette over the short chute. |
| 1,999 m | Gate 2 | Check the approach behind a rival in Hood. |
| 2,270 m | Engine | Follow the five pistons on the backstretch. |
| 2,780 m | Cup | Look for the brass cup and wreath before turn three. |
| 3,199 m | Gate 3 | Check the pickup amid traffic exiting the turn. |
| 3,520 m | Chimes | Three swinging bells lead into the final corner. |

The first render cropped the lettering on a number badge. A dedicated cell in the texture atlas keeps it clear. In the Circuit capture a rival obscured the middle gate in Hood near 1,955 m. A player should check whether the gate becomes visible early enough to choose a lane.

## Reproduce the checks

- `node --test tests/*.test.mjs` passed 275 tests. The [venue suite](../../tests/venues.test.mjs) covers geometry clearance around the lap, camera projection, the brick threshold and reset, reduced motion, spectator selection, venue isolation and disposal.
- `node tests/daytona-offline.mjs --indy` completed a lap with 16 cars in Midnight Brawl and another in Circuit. The isolated seed 417 fixture places Brickyard in heat four. Two Chrome touch profiles used opposite cameras at 12 stations. A separate fresh profile selected the track from the menu.
- The [viewer check](../../scripts/daytona.mjs) sampled 96 approaches across both cameras, two lanes, 12 stations and 844×390 and 667×375 viewports. Both brick states, gate shortcuts, animation, freeze and reduced motion passed.
- `node scripts/daytona-film.mjs --indy` makes a silent 37-second tour including the reward. Add `--lap` for the 52-second single-car Chase lap. Both played offline at 1280×720 and 24 fps.
- Quick checks passed for Daytona, Vegas, Bristol, Charlotte and Talladega. An initial Charlotte run failed the combined crowd stability and motion assertion. After separating the two assertions for diagnosis, four consecutive Charlotte runs passed. The cause is unconfirmed. Both checks remain active.
- The integrated offline game is 1,269,255 bytes. The build warned that the JavaScript bundle of about 1,086 kB exceeds 900 kB.

## Frame budget

Set `GAME_URL` to the offline game URL with `?verify=1`, `PHANTOM_STUDY=1` and `STUDY_STOP=indy`. Run [`node tests/perf.mjs`](../../tests/perf.mjs). Each sample covers 30 seconds of moving play with 16 cars.

| Browser | Target | Average | p95 | Final profile |
|---|---:|---:|---:|---|
| Desktop 1440×900 | 58 fps | 59.7 fps | 16.8 ms | High |
| Emulated 844×390 at 2× density and 4× CPU throttle | 55 fps | 58.2 fps | 16.8 ms | Balanced |

Both browser checks passed. G1 still needs sustained driving on a physical phone. Brickyard and [Darlington](darlington-dread.md) have separate visual reviews.
