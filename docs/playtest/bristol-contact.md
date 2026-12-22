# Bristol contact and transformations

NCI-32 · 22 December 2026 · DEC-064 · Player review open

The first Bristol review identified four moments worth repeating. This pass keeps the [speed study](driving-feel.md) open. Run one area at a time. The offline study has the full field. Driving Practice uses a disposable race profile. Pause either file to record a moment. Only an explicit note save writes a practice note. Export from the file you used.

## 1. Shunt and door pressure · DRIVE-02 and PLAY-01

Open Driving Practice → Bristol → Shunt. Tap either arrow as the doors align. The stock car should reach #04 on the left or #83 on the right without holding a steering or brake input. For the second run, select Door rub. The cars start 20 cm apart so a held key can load a door before the car builds knockout speed. Hold left or right, release and check the total time under pressure. Try a late attack into empty space in a race, then commit toward the outside wall.

Watch for the nose dip, recoil and speed loss. A 0.22-second lunge adds 8.5 m/s sideways. Committing spends 2% speed. Empty travel costs a further 4% of the remaining speed, subject to the floor. A normal outside rail consumes the lunge and adds impact loss. Opposed shunts and shields spend the attack without charging for a miss. These are initial values shared across racers. Steering plus Q, controller, double-tap and the brake shortcut remain available.

Pressure between doors reduces their forward speed difference by up to 12 m/s per second. The heavier car yields less. Both scrub speed according to load, with brief lean, sparks at the seam and a softer grind. Check for a clear difference between sideswiping, pushing and getting a square hit. Record unexpected repeated hits or a steering input that feels trapped.

## 2. Follow the struck rival · PLAY-03

Choose Daytona Aftertouch. Hold left or right at the spin, then repeat hands off and at real speed. Compare Chase and Hood in a race. On a successful rescue, control returns immediately. Watch the struck car while the entire local simulation stays at 35% for another 0.25 simulated seconds, then eases out over 0.15 seconds. A miss uses the previous recovery curve. Steady camera retains the extra time without the lateral follow.

Record the number of the car you intended to hit, which car spun, and when you could see your next line. The shot does not extend the collision window. An immediate collision can still happen before the driver chooses a lane.

## 3. Identify the transformation · FORM-01

In Bristol practice, select a form and choose Watch. A rival shifts first, followed by the player. The selector seeds the required chips and cup access in the disposable race. The real activation logic drives both cars. Gauges stay out of this preview. Compare the same pair in traffic with gauges visible. Look at the road before reading the announcement.

| Pair | Base pattern | Variant pattern |
|---|---|---|
| Comet and Supernova | Swept tails | Radial flare |
| Bastion and Juggernaut | Shield and raised guards | Paired tread marks |
| Specter and Mirage | Trailing wisps | Staggered echoes |
| Oracle and Hex | Open eye | Six-sided seal |
| Tempest and Thunderhead | Forked bolts | Three storm fronts |
| Warden and Revenant | Ribbed arches | Rising claws |
| Eclipse and Totality | Crescent | Crown of rays |

Each effect follows the banking for the first 1.35 seconds of the existing ten-second shift. Reduced motion uses a fixed pattern. The light adds no damage, pickup or obstacle. Record any form that hides a rival, a gate or the wall.

## Evidence and review limits

- Automated checks exercise both directions, conflict with normal steering, cancellation, empty travel, the rail, pressure, release and single rewards. Ordinary and fatal rescues identify one target and return to normal time. All 14 recipes activate on both cars and produce distinct bounded geometry, including at the lap seam.
- Offline Chrome touch emulation covers the left and right Bristol hits, a held-key rub, paired Oracle, Tempest and Totality activations, the note context and an isolated text export. Check the race controls at 667 × 375, 844 × 390 and 1912 × 867. Daytona comparisons cover aimed and neutral runs, real speed, pause, steady camera and the blind speed passes.
- Repeat with `npm run study`, `npm test`, `node tests/bristol-offline.mjs`, `node tests/aftertouch-offline.mjs`, `node tests/playtest-offline.mjs` and `npm run ledgers`.
- Human review of timing, weight and readability, physical phones, speaker and headphone checks remain open. Check the perk and pack questions only after driving review. No change to perk values, driver strategy, pickup reach, recipes or progression.
