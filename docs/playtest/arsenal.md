# NCI-27 and NCI-28 · The Arsenal

21 December 2026 · Generation II · DEC-060 · VIS-14 and VIS-15

Run `npm run study:arsenal` and open **The Arsenal.html** offline. Drag to orbit a model, scroll to zoom and use **Reset view** to return to the starting angle. The [viewer](../../src/study/arsenal.ts) exposes locked designs for comparison without changing saves. The two studies have separate review decisions.

## NCI-27 · Pocket powers

Start with **Powers → Phantom Pulse**. Fire ahead with **Hold lane**, then select **Shield** and **Dodge** in turn. Watch which car receives the hit, which one sends it back and how late the target can steer clear. Change from Chase to Hood and Overhead. Try **Fire back** on the pursuing car. Replay starts from the same positions.

The practice scene uses the race simulation at 120 steps per second. Car 13 starts on the Brickyard straight at 61 m/s between two cars 17 m away. The driver fires half a second into a five-second trial. Seeking backward recreates the trial. This is a controlled comparison with scripted inputs. The normal field and pickup distribution are available in Midnight Brawl.

| Inspect | What to compare |
|---|---|
| Nitro Skull, Wraith Shield, Magnet Vortex | Equip each model, then distinguish a ram boost, protection and the pull on four pieces of Scrap. |
| Phantom Pulse, Chain Hook | Compare forward and rear fire. Check the target and the direction of travel. |
| Pumpkin Bomb | Follow the arc to the ground, then switch to the mine. The trail sits below the face. |
| Grave Spikes, Oil & Blood Slick | In Overhead, compare a line of three strips, a wide row and a single slick. |
| Reaper Scythe, Midnight Thunder | Check the side attack against a strike on multiple cars. The practice group has only two opponents. |

[Ten solid models](../../src/render/relics.ts) show the first item in the player's queue. The deck display follows swaps and clears during a spin, elimination, a shift or Hood view. It leaves the six cosmetic sockets available. The [road renderer](../../src/render/loot.ts) draws nearby bombs and spikes in 3D out to 42 m at High and Balanced or 24 m at Reduced and Minimum. Distant marks and contact footprints remain visible. Camera reach behind the driver increases only in the Overhead practice view.

The [flight cues](../../src/ui/powerBrush.ts) use triangular outlines for traps, diamonds for directed attacks and octagons for self effects. The existing symbols and feedback accompany them. Two research references guided the review. [Riot's Clarity in League](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) discusses silhouette, visual priority and the timing of effects. [Xbox Accessibility Guideline 103](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/103) recommends conveying important information through multiple channels. Test recognition with sound off and then check whether audio helps locate the attacker.

## NCI-28 · Transformations

Choose **Forms**. Pause and drag the timeline through the first 0.46 seconds of deployment, the charge strip during the shift and the last 0.34 seconds of retraction. Use **Variant** or **Base** to compare a pair. Read the benefit and cost beside each model. Check the same view with reduced motion enabled. The parts stay open while the shift is active and the remaining charge still changes.

[The form registry](../../_ledgers/forms.md) lists the seven pairs, chip recipes, unlocks and trade-offs. The [shells](../../src/render/formArt.ts) have fixed panels and opposing hinges. The [animation](../../src/render/formFx.ts) uses the existing ten-second timer. During inspection the Bastion front halves moved apart at their join. They now remain fixed to the chassis. Form selection, duration, combat values and CPU eligibility are unchanged.

## Evidence and open tests

- The [art tests](../../tests/arsenal-art.test.mjs) check ten distinct meshes and their indices, queue changes, hiding and disposal, fixed panels, paired motion and the timer across all 14 forms. All 275 project tests passed.
- The [offline Arsenal check](../../scripts/arsenal.mjs) exercised ten primary actions and four alternates, checked Pulse hits, shield reflections and dodges, and captured the models, equipped views and launches. A launch alone does not establish a hit. In the fixed three-car formation the Scythe deployed without an adjacent target.
- Set `GAME_URL` to the offline game URL with `?verify=1` and run `node tests/forms-offline.mjs`. Keyboard and emulated touch runs covered charging, activation, expiry and CPU shifts. See the [Brickyard](brickyard-banshee.md) and [Darlington](darlington-dread.md) measurements for the integrated build.
- `node scripts/daytona-film.mjs --arsenal` makes a silent 43-second film at 1280×720 and 24 fps. It shows each model for 1.5 seconds and the opening two seconds of each form. Use the interactive study for firing trials, the full countdown and expiry.
- **FX-01** stays open until a player can identify the attacker, direction and outcome in a pack. **FORM-01** needs a player to collect a chosen pair, anticipate the variant and time a shift around its cost. G1 still needs a physical phone. The automated checks cannot establish those results.
