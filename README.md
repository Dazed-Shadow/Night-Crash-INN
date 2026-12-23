# Night Crash Inn

**Generation II development** · [Netlify playtest and private Family Edition](docs/playtest/netlify.md) · [Art direction and first playable target](docs/generation-ii/README.md) · [Baseline checks](docs/playtest/generation-ii.md)

Run `npm run study:daytona` with Chrome installed to inspect [Daytona Full Moon](docs/playtest/daytona-full-moon.md). The offline viewer covers the entire oval. Choose a landmark, Crowd or Rooms for a close-up, Drivers for all eight turntables, or Chase and Hood to drive the lap. Freeze holds the activity while you orbit.

Run `npm run study:vegas` for the [Vegas Phantom 400 viewer](docs/playtest/vegas-phantom-400.md). Choose Gate 1 or Gate 2 in the landmark list to inspect both lanes. In the playable Generation II build, use Brawl Track to select Vegas Phantom 400.

Run `npm run study:bristol` for the [Bristol Blood Bowl viewer](docs/playtest/bristol-blood-bowl.md). Orbit the Warden, follow the Phantom Coupe around the banks or jump to any of the three gates. Select Bristol Blood Bowl under Brawl Track to race in traffic.

Run `npm run study` to play the local Generation II preview. Open **Notes** from Pause, results or the main menu. [Playtest instructions](docs/playtest/pickup-visibility.md) cover the gate arrows, private notes and text export.

For the last two speedways, run `npm run study:indy` for [Brickyard Banshee](docs/playtest/brickyard-banshee.md) or `npm run study:darlington` for [Darlington Dread](docs/playtest/darlington-dread.md). Run `npm run study:arsenal` to [inspect all ten powers and fourteen forms](docs/playtest/arsenal.md) and try each fire mode in a controlled three-car run.

Run `npm run study:talladega` for the [Talladega Tombstone viewer](docs/playtest/talladega-tombstone.md). Choose **The Big One ×2** at Grip to preview the chain lights. In the offline game, select Talladega Tombstone under Brawl Track.

Run `npm run study:charlotte` for the [Charlotte Crypt 600 viewer](docs/playtest/charlotte-crypt-600.md). Use Midnight Shift to compare the clock, Queen and vault on each lap. In the offline game, select Charlotte Crypt 600 under Brawl Track.

Run `npm ci` in a fresh checkout. Use `npm run dev` for this branch on port 5176 or `npm run study` for an isolated offline preview with synth audio. Run `npm run study:phantom` with Chrome installed to generate the [gray model, turntable and GLB](docs/playtest/phantom-coupe.md). The download below and the checked-in HTML files remain the NCI-14 release.

A father and son wanted to challenge each other on the speedway between visits. Night Crash Inn grew from that idea into a stock-car racer with haunted ovals, a customizable garage and a five-heat run against a boss.

**[Download the full game with music](https://github.com/Dazed-Shadow/Night-Crash-INN/raw/refs/heads/main/Night%20Crash%20Inn%20-%20After%20Hours.html)** and open the saved HTML in a WebGL 2 browser. Rotate a phone to landscape and tap a menu control to unlock sound. This single file includes all 26 Treblo recordings and plays offline.

Each chassis has its own exhaust and gear sound. Listen for a double note as a power enters the pocket and a rising three-note signal on the fourth chip. A quick double chime marks an alternate transformation. The [listening notes](docs/playtest/sound-effects.md) cover individual cues and the test mixes.

Tap the waveform for After Hours Radio. Game Default switches music when entering a race or visiting Night Inn, with a 2.5-second crossfade under the loading artwork. Other screens keep the current song. **Play Treblo** queues the 25 songs. The reward cue is available separately. Custom Playlist and Hybrid still follow your queue.

For a smaller download, **Night Crash Inn.html** and **RACE TIME.html** include all seven speedways, both race modes, the Grounds and the garage. They use the earlier synth score when no recordings are available.

To keep progress in an existing file, open it and use **After Hours → Import Folder** with `assets/after-hours`. To change files, export your save from the helmet menu in the old file, then import it in the new one.

Returning from **RACE TIME.html**? Both files contain the same game. Open the old filename first and use the helmet menu to export your save. Browsers can keep separate storage for different file paths. If the new filename opens a fresh profile, import your backup there and reimport any local music folder.

## Project desk

Start with the [current spec](spec.md) and [plan](PLAN.md). The [decision log](_ledgers/decision-log.md) explains earlier choices. The [backlog](_ledgers/backlog.md) lists open work and how to verify it. The [game registry](_ledgers/nci-game-ledger.md), [transformation chart](_ledgers/forms.md), [Treblo catalog](_ledgers/treblo.md) and [listening queue](_ledgers/after-hours-reviews.md) track what is in the build. The [inn ledger](_ledgers/inn-ledger.md) covers the Grounds, garage and ideas for future rooms.

See the [local verification record](docs/playtest/night-crash-inn.md) and [Notion handoff](_ledgers/README.md). The project is playable locally without GitHub, hosting or Notion.

## First night at the drive-in

1. Tap the helmet in the header to name your driver. In **Studio → Car → Number & sponsor**, put your own number and family nickname on the doors. The helmet and paint are cosmetic. The driver and chassis in the bottom left set your racing abilities.
2. Start **Midnight Brawl** at Daytona Deadlight. Stay in a rival’s wake until the bar says *Pull out!* and change lanes for a slingshot. Do it twice for Daytona’s skill goal. The pack regroups for a surprise final showdown.
3. Try **Bristol Blood Bowl** for close combat. A successful takedown fills your tank and adds a boost segment, up to four. If you spin, steer your wreck into another car. Recovering from zero hull this way steals that rival’s power for the rest of the race or until your next hull break.
4. **Cursed Circuit** is a five-heat run. Finish in the top 12, 9, 6 and 4, then beat or wreck the boss. At Pit Road, spend bolts on repairs, take a perk and choose a pact when offered. Checkpoints preserve the current heat and pit choices. Returning mid-heat starts that heat again.
5. For a family challenge, tap the **Brawl Track** name under the car, choose **Pure Arcade**, then pick the same speedway on both devices. Pure Arcade switches off permanent stat ranks and starting bonuses. For even odds, match the driver, chassis, unlocked items and Blood Moon settings too. Each race rolls its own event and showdown. Compare the points on your results screens. The helmet menu’s **Speedway records** shows all-time local bests across races. Runs are local, with no account, ghost exchange or server.

## First walk through Night Inn’s Haunted Grounds

1. Tap the purple **Night Inn** poster. Search the porch trunk and equip the free mask. Walk with the arrows or WASD. Tap a landmark or pick one on **Map** to walk there automatically. On a keyboard use M for the map and E to search.
2. Visit **Wisp Well**. Catch three wisps in the gold band to earn two Embers. Try **Scrap Yard** next. Spend 75 Scrap and one Ember on **Magnet Vortex**, then choose **Start with this** to take it into either race mode.
3. A finish, a successful track skill and three takedowns can earn up to three Embers in a race or Circuit heat. The well refills after each result. Explore all eight caches. If you own a prize already, its discovery is free.
4. Stop at **Motor Lodge** to build your garage from two bays to six. The first expansion costs 75 Scrap after one find. Open **Garage → Design**, paint your car, choose a graphic and decal, then **Save & equip**. A Circuit in progress retains its original driver and chassis. Selecting a Studio paint or livery replaces that part of your design.
5. Open **Photo**, drag to compose the shot, pick lighting, a backdrop and a print style, then download a wide or square PNG. Look over any custom text on your car before sharing the image.

## Transform in traffic

Steer through the colored chips. Four pickups light the transformation control above Brake. Tap it, press **T** or click the right stick to transform for ten seconds. Hold the charge to change the recipe. A new pickup replaces the oldest banked chip. The meter rests while transformed, and you keep earning stats. Rivals follow the same rules.

**Try the inside lane at the first two rows.** Speed and Boost favor Comet. Get a third stack across those two stats with at least one of each and the variant becomes Supernova. Comet turns wider in return for speed. Supernova ignites free boost and takes extra damage.

| Bank combination | Base | Variant | Required Circuit cups |
| --- | --- | --- | --- |
| Speed + Boost | Comet | Supernova | 0 |
| Shunt + Armor | Bastion | Juggernaut | 0 |
| Grip + Speed | Specter | Mirage | 0 |
| Luck + Grip | Oracle | Hex | 0 |
| Boost + Shunt | Tempest | Thunderhead | 1 |
| Armor + Luck | Warden | Revenant | 2 |
| Speed + Shunt | Eclipse | Totality | 3 |

Open **Field Guide → Forms** to compare skills and penalties. Clear a cup by beating the final boss of Cursed Circuit. Existing clears count. Three Crypt parts still unlock a separate legendary ride in that race.

## Driving

| Action | Phone | Desktop | Gamepad |
| --- | --- | --- | --- |
| Steer | Hold either half of the road, or enable tilt | A/D, arrows or mouse drag | Stick or D-pad |
| Slam | Steer and tap Brake, or double tap a side | Steer and press Q, or double tap A/D | LB or X |
| Corner charge | Hold Brake in a turn and release as the gauge fills | Space, S, down or right mouse | LT or A |
| Burnout | Tap or hold Boost | Shift, or tap W with auto-throttle | Y, or RT with auto-throttle |
| Use item | Tap the item | E | RB or B |
| Alternate fire | Tap the action beside the item | X | Click the left stick |
| Swap items | Tap the small rear item | R or Tab | — |
| Transform | Tap the ready form | T | Click the right stick |
| Camera | Camera icon | C | Select |
| Pause | Pause icon | P or Esc | Start |

Auto-throttle starts on. For manual throttle, hold W, the up arrow or RT. F toggles fullscreen where supported. Settings also offers Auto-boost, reduced motion and tilt. The Field Guide explains the ten items. Question marks are item gates. Red Crypt crates contain parts for a legendary ride. Three parts transform your car.

**Hold your line.** Slide a thumb toward the middle of the road for smaller corrections, or toward the edge for full steering. Ease off before you reach your intended lane. The front wheels turn before the body changes direction. Tire slip, engine shifts and body roll help you judge when the chassis has settled. A heavy Hearse takes longer to turn than the Phantom Coupe.

**Use the bumpers.** A light tap from behind pushes the car ahead. A hard square shunt can spin a rival or knock it into the wall. A glancing hit lets you rub doors and keep moving. To counter a shunt, time your own slam toward the attacker or raise a Shield.

## Read the pack and use your power-ups

Watch the symbol fly from a gate into the glowing infinity pocket. Tap to send it back to your car. Follow the effect to the target to see a hit, dodge or block. Rear fire has a separate direction cue. Reduced motion keeps the outcome visible with less movement.

Tap your position in the top left to toggle all 16 places. The compact tower keeps the leader and nearby rivals visible. Each colored symbol shows that driver's held item. The empty item button points to the next gate and shows its distance.

Choose a **Starting power-up** in **Field Guide**, **Brawl Track** or **Cursed Circuit** setup. Your choice persists between races. Blood Draft replaces a starting Shield with Nitro. Midnight Thunder is reserved for comeback rolls at gates. For a family challenge, pick the same starting item.

| Item | Primary | Alternate |
| --- | --- | --- |
| Phantom Pulse | Target a car 6–40 m ahead in your lane | Target a car 6–40 m behind |
| Chain Hook | Pull yourself toward a rival up to 38 m ahead | Snare a chaser within 24 m and cut its boost |
| Pumpkin Bomb | Launch ahead, or brake to drop behind | Drop a mine 4 m behind without slowing down |
| Grave Spikes | Leave a trail | Spread a row across the road |

Look for a car number on the action button before using Pulse or Hook. Missed locks leave your item in place. Match the number above a rival to the timing tower to see if they are carrying a Shield.

## Driver portraits

In **Studio → Driver**, select **HUD pose** or **HUD background**. The animated portrait wears your chosen gear and reacts to steering, impacts, boosts and takedowns. **Wheel**, **Salute**, **Checkers** and **Sunset** are available immediately. Finish three races for **Fist Pump**, earn 15 takedowns for **Rock On**, or cause a three-car pileup for **Graveyard**. Claim earned parts under **Rewards**. More options come from the shop and Crypt crates.

Use **Save GIF** on the pose or background screen to download your equipped portrait as a 224 × 224 loop. Clear or buy any unowned previews first. Presets include your pose and background.

## Saves and music

The helmet button opens **Export save** and **Import save**. Back up before moving the game or clearing browser data. The save lives in the browser under `race_time_save_v2`. An existing Cup Tour profile migrates automatically when the browser can see its old storage. A blocked storage provider only supports the current session.

**After Hours** is accessible from the header, pause menu and settings. Use **Import Folder** to add a matching manifest and local recordings. Audio stays in the browser’s IndexedDB and does not travel inside a save backup.

## Development

The historical design notes use earlier game titles. The public archive uses neutral labels for the private prototype's drivers. The playable game has its own original cast. Keep exported saves, personal music and local test reports outside commits.

Use Node 26, npm and a local installation of Chrome.

- `npm ci` installs the locked dependencies.
- `npm run dev` starts Vite on the loopback interface.
- `npm test` runs the deterministic simulation, controls, storage, progression, rendering and audio tests.
- `npm run build` type-checks and writes the web build in `dist/` plus the portable HTML. The lean file must stay below 4,500,000 bytes.
- `npm run verify` exercises the built file offline in Chrome. It writes screenshots to `reports/`. Run it without other GPU-heavy tasks for representative frame rates.
- `npm run soundtrack` prepares local MP3s from the original 26 WAVs in `assets/creator/` using FFmpeg with libmp3lame. Set `FFMPEG_PATH` if necessary. Run only with that creator pack, since this replaces the generated pack.
- `npm run verify:sound` renders three offline Chrome sound checks in `reports/` after the build. Compare the 32-second WAV files with Infused Racer, Streets of Shakes and effects alone.
- `npm run verify:forms` checks activation, rival forms and expiration on touch and keyboard.
- `npm run verify:inn` checks the After Hours build with the creator pack, a timed Wisp Well run, garage design, PNG download, grid weapon, radio and save reload.
- `npm run ledgers` validates the Markdown tables and exports a local snapshot to `reports/Notion/`.

The full edition is the repository’s single copy of the encoded music. A fresh checkout restores the pack to `assets/after-hours/` before `npm run dev` or `npm run build`. The restore script reads the embedded manifest and audio without running the HTML and preserves an existing pack. Keep WAV masters and personal imports local. Review the full build before publishing after any soundtrack edit.

The simulation advances at 120 Hz. The browser suite uses real-time input plus accelerated ticks for classification and the five-heat run. A verification-only corner setup isolates the brake timing check. Performance samples run in real time for 30 seconds per viewport.
