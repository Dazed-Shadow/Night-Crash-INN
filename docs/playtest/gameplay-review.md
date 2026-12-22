# NCI-30 · Three reasons to come back to each mode

21 December 2026 · Generation II at `acc5003` · [DEC-062](../../_ledgers/decision-log.md) · [Work IDs](../../_ledgers/backlog.md)

**Review only.** The session set a direction for testing. All nine changes below are proposals. The game, race balance, saves and seven approved speedways remain as they were. The first question for each drive is what the player noticed without a prompt.

## Midnight Brawl · PLAY-02

Brawl needs a decision at the wheel that is worth taking even when the driver already has an item.

1. **Use a hazard to take the fast line.** Compare one Funeral Mile corner against Daytona. Ahead of a bend, the lamps on a funeral convoy light in order. The last hearse crosses from high to low. Hold the outside bypass, or lift, cut behind its rear bumper and climb the bank through the two fading lanterns. Open the throttle as the second lantern breaks. A clean exit gives a brief surge. A late cut loses the chain and leaves a way out. The procession always clears a lane, even in traffic.
2. **Choose a build before green and evolve it by driving.** For example, take a draft build with a short tow from the start. Complete the crossing to bank a slingshot. Repeat it while alongside a rival to let the next clean pass recharge the tow. A contact build could turn that same exit into a charged shunt. The reward changes the next move, expires with the Brawl and never requires a mid-corner menu. Make the ability available on lap one so a new driver can feel the difference.
3. **Show who fired and what happened in both race modes.** Show the source car and number at launch, carry one recognizable shape along the path, then mark the actual outcome on the recipient. A Hook should snap taut on a catch, glance off a shield or fall slack on a miss. A reflected Pulse reverses its trail. Keep the existing rear marker visible through the exchange for an unseen shooter. Keep nearby attacks on the player brighter than background fire. For a magnet, keep the pull visible until the chip reaches the car. Test with sound off, then on, in Chase and Hood with reduced motion too. A proposed target for FX-01 is correct shooter **and** result on eight of ten crowded exchanges.

### Is a separate set of five worth it?

**One comparison is worth doing. Four more tracks depend on what it proves.** A second roster buys the freedom to place bends and sightlines around the hazard. It also needs AI routes, recovery space, distinct staging, music, goals and testing at each venue. Start with a simple loop that fits the existing track system. Defer jumps, crossing traffic at physical intersections and split roads.

| Candidate only | What the driver has to learn |
|---|---|
| Funeral Mile | Judge a moving gap, then cross the banking behind the last hearse. |
| Drowned Causeway | Feather the throttle along a strip of exposed road between waves. |
| Bell Foundry | Brake under the backswing of one bell and release into the next opening. |
| Blackout Mine | Read a brief sequence of work lamps and hold the indicated line through the dark. Keep the edges visible. |
| Harvest Fair | Change lanes in rhythm with rotating midway gates while defending the inside from a rival. |

**Proposed comparison after the pause.** First drive current Daytona. Then alternate which version of the procession comes first on Daytona and a bare Funeral Mile loop. Match car, ability, field, seed, warning time, reward and run duration. Only the corner and approach should differ between those two trials. Ask for the safe route, the reason for the surge and the line the driver would choose next. Log an unprompted second attempt, contact, blocked exits, pass success and the version chosen for a replay. If the same maneuver is just as legible and appealing on Daytona, keep the event on existing tracks. Expand only if the new geometry earns a different deliberate input and a repeat preference without trapping the pack. No Funeral Mile lap has been run yet.

Keep the original seven IDs, selected stop, music slots, Studio unlocks and 21-star history available. A separate Brawl selector and record keys could coexist with the original tour. Appending five entries to [TRACKS](../../src/data/tracks.ts) would also affect [the menu](../../src/ui/tourMenu.ts), [Studio](../../src/data/studio.ts) and [save handling](../../src/core/storage.ts). Preserve the [five-heat route](../../src/meta/run.ts).

**Design references.** [Nintendo’s riding guide](https://www.nintendo.com/us/gaming-systems/switch-2/featured-games/kirby-air-riders/basics/) connects braking and corner control to the next acceleration. [Director Nick Baynes on Split/Second](https://www.vgchartz.com/article/80058/splitsecond-developer-interview-nick-baynes-director/) describes how risk and changing scenery can affect a race. Here the crossing itself sets up the maneuver. [Riot’s clarity guide](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) informed the choice to prioritize the attack that threatens the player. These are design precedents. The test below measures only the current game.

## Cursed Circuit · PLAY-03

The pack needs to remain competitive, and each specialty should feel powerful on the first lap. Keep the late-game risk attached to the way the player drives. The same car and recovery cues should work in Brawl.

1. **Let the car communicate load, speed and loss of control.** On acceleration, compress the rear suspension over planted wheels, let the driver settle into the seat and let the chase camera catch up gently. On lift and turn-in, load the front and then the outside tires. Let engine load and air noise continue to change through the upgraded speed range. Keep the horizon steady. Test the first perk with the speedometer hidden. Can the driver distinguish stock, upgraded and boosting on the same straight and tell when to lift? Reserve a large pullback and wider angle for the player’s own wreck.
2. **Preserve the appeal of a build and put a cost on stacking benefits.** Show the first perk working on the next draft, launch or clean exit. For example, let the first clean exit trigger a clearly felt surge for Fast Lane. Keep the stronger straight-line pace and existing extra damage for Redline Greed. Preserve pickup reach. Test tapering sustained speed sooner when a player already has a high speed stack. Separately, test whether excess pickups that charge a shift should also increase lasting stats at full value. Keep a full-strength transformation available. Compare each change by itself, including on a build that never takes Magnet. A better draft should shine in traffic and a boost build should reward a well-timed release.
3. **Raise the pack baseline at each green flag.** Estimate ordinary pace from the current heat, chassis, garage, carried chips, perks and likely boost and shift use. Give the whole field a bounded share of the expected advantage and preserve the existing spread of driver ability. Lock that baseline before each heat. Do not match a temporary surge, erase a clean pass or assign a bespoke counter. Compare against the existing 80 m catch-up rule separately to avoid paying for the same gap twice. Track the nearest rival, pack spread, contested passes and qualifications by heat for weak, mixed and specialized builds. A clean boost must still buy daylight, and a missed exit must give someone a realistic chance to pass.

### First test after the pause · Make Aftertouch a choice

Use a matched wreck with an open lane and one rival closing from each side. Compare the current camera against a smooth pullback with a short, player-only crash presentation. A first timing trial could run the **whole local simulation** at 35% speed for the opening 0.30 seconds of simulated wreck time. That gives about 0.86 real seconds for that opening, with steering sampled throughout. Restore normal time smoothly on contact, recovery or expiry. Keep the same collision distances, steering authority, relative motion and fuse timing in simulation time. Leave unrelated CPU wrecks alone. Offer a steady camera with the same decision time for reduced motion. Check Hood entry and return separately.

Bring the existing direction and number hint onto the reachable rival immediately. Test steering left, right and staying neutral from the same starting positions. Record the intended target before the replay, first input, collision time and actual recovery. Count incidental hits separately. Slowing time cannot create a choice on a same-tick impact. Review those in isolation before changing collision rules. Pass when a driver can choose either reachable car and explain a miss without losing sight of the road. Avoid automatic steering.

## Night Inn · PLAY-04

The **Arcade of Haunts** can give exploration, high scores and optional racing challenges one purpose. A first mystery to try is **Who checked into Room 13?** The lobby has twelve keys. A thirteenth name appears in the guest book only in the reflection of a dark cabinet.

1. **Make the walk reveal the next clue.** A bell at the front desk and a reflection point toward a cabinet. The player follows the sound or a visible flicker, finds a torn score slip and can return by map. After a discovery the space changes, such as a formerly blank key hook casting a shadow. Keep a direct route back to racing and the current Pit Road checkpoint.
2. **Begin with 13, then teach suits and hands.** Slide falling cards into columns. Drop a 4 onto a 9 to clear 13. Let an ace count as one and show the running sum. A locked door rattles as the board fills. Later challenges turn the same placement into a choice between matching suits and building a hand. Keep separate local high scores and award illustrated trophy cards for milestones. A missed round leaves the clue available for a retry. Keep the math readable during a haunting.
3. **Let a cabinet mystery follow the driver onto the track.** The first clear reveals half a room key and an optional card asking for a clean pass under the lights. A return visit after completing it reveals the missing guest’s room, a matching vehicle or driver accent and a trophy card with the next clue. Give arcade-only players a cabinet route to the same story clue. Let high-score chasers pursue a rarer trophy border. Keep rewards cosmetic and clues replayable so the arcade never becomes a required speed upgrade.

Test one complete mystery before adding more rooms. Can a first-time visitor find the cabinet unaided, explain 9 + 4, spot a changed landmark, choose a challenge, return for the reveal and resume the same heat? Repeat with a skipped challenge, a loss and a reload. Keep the existing eight caches, well and garage progression intact. The room, score rules, clues and rewards are examples for review.

## Current build evidence

Use [the comparison script](../../scripts/gameplay-review.mjs) with Node 26.15.0. Run `node --no-experimental-webstorage scripts/gameplay-review.mjs brawl`, then repeat with `wreck`, `circuit`, `pocket` and `run`. Each line is a synthetic race result. These five sets contain **775 races or heats**. Repeat checks and browser runs are excluded from that count. Use the same seed within a condition. Different driving decisions and pickup rolls can change subsequent events.

All profiles use Camp Vance in Classic Stock from grid slot 12 with 15 opponents. The script drives at 120 Hz, full throttle, item and shift attempts every half second, boost held for 100 of every 360 ticks, no shunt or braking. These are comparisons of rules under fixed inputs. They cannot measure enjoyment, human reaction or the cause of a particular player’s result.

### G2 · Midnight Brawl control

Pure Arcade on all seven venues, seeds 1–12 per line, 84 races per row. The low and high lines aim at −3 m and +3 m. Straight applies zero steering. Seek aims at the nearest initial non-risk gate within 155 m and otherwise aims low. Times end when standings settle, including the Showdown. A boost start is a transition into a boost or burn. A spin is a new spin state.

| Line | Race seconds | Spins | Gates | Boost starts | Skill goals | Mean place | Mean points |
|---|---:|---:|---:|---:|---:|---:|---:|
| Low | 180.05 | 5.33 | 4.85 | 45.49 | 64/84 | 5.75 | 8,923 |
| High | 179.79 | 6.58 | 5.61 | 43.29 | 68/84 | 6.70 | 7,257 |
| Straight | 180.16 | 6.56 | 1.79 | 14.70 | 34/84 | 15.04 | 2,100 |
| Seek | 180.35 | 6.13 | 12.30 | 50.48 | 69/84 | 6.18 | 10,954 |

Paired seek minus low averages were +0.30 s, +0.80 spins, +7.45 gates and +4.99 boosts. Six goal gains and one loss. Seek gained 22.8% in mean points, placed better 33 times, tied 18 and placed worse 33. The 12 Vegas pairs use the same low target for cyan and were identical. No continuous period below 5 m/s occurred after three seconds outside regrouping. This screen does not cover every kind of recovery. Seek averaged 110 power launches across the field per race. [Power feedback](../../src/ui/powerFx.ts) already includes a rear marker and short outcome cues. Counting launches cannot establish that players read them.

### Aftertouch · No steering during the wreck

The [wreck logic](../../src/sim/takedown.ts) allows 1.2 s normally or 1.8 s on a hull break before upgrades. The original attacker has a 0.2 s exclusion, other rivals can connect immediately. There is already a [recovery hint](../../src/ui/hud.ts). In 24 additional Brawls on Daytona and Bristol, aim low until a wreck, then hold steering neutral throughout Aftertouch. Of 129 player wrecks, 103 triggered Aftertouch KOs without steering during the wreck (47/64 Daytona, 56/65 Bristol). **61 of those 103 occurred by 0.30 s, including three on the same simulation tick.** Median time among hits was 26 ticks, or 0.217 s. Earlier positioning still matters. This is a test of incidental contact in two busy fields.

### Cursed Circuit · Isolate the cards

Force heat four at Charlotte with no carried patches, no garage ranks, full hull and a low line. Each row uses seeds 1–24. The actual draft does not guarantee a given combination. Count a top-four place only if the car survives. Pickups count chip events including rows and drops, even when a stat has reached its limit. Shifts count activated forms.

| Controlled build | Wins | Top four | Mean pickups | Mean shifts |
|---|---:|---:|---:|---:|
| No perks | 0 | 2 | 25.17 | 3.21 |
| Fast Lane | 0 | 3 | 23.58 | 3.46 |
| Redline Greed | 8 | 13 | 27.92 | 3.88 |
| Fast Lane + Redline Greed | 11 | 13 | 30.58 | 4.04 |
| Scavenger Magnet | 12 | 17 | 67.21 | 5.71 |
| Fast Lane + Scavenger Magnet | 15 | 21 | 68.92 | 5.92 |
| Redline Greed + Scavenger Magnet | 23 | 24 | 73.25 | 6.25 |
| Both speed perks + Scavenger Magnet | 21 | 24 | 71.63 | 6.21 |
| Both speed perks + Slipstream Demon | 6 | 11 | 24.67 | 3.63 |
| Both speed perks + Full Tank | 11 | 16 | 28.67 | 3.71 |
| Redline Greed + Slipstream Demon + Full Tank | 4 | 11 | 25.29 | 3.58 |
| Fast Lane + Slipstream Demon + Full Tank | 2 | 4 | 25.79 | 3.67 |

Redline Greed with Scavenger Magnet led the best live rival by a median 97 m at the first lap crossing and 451 m at the second. All 24 reached both. The three-card combination rose from 219 m to 608 m. A low-line script wastes draft opportunities. Do not rank every perk from this one venue or treat 23 versus 21 wins as proof that adding Fast Lane hurts.

The two speed perks multiply to 1.1124× before other effects. [Stat resolution](../../src/sim/modulators.ts) adds 2.5% per speed chip for the first six, tapers up to twelve, and caps sustained and burst speed at 1.42× and 1.55× base. Redline Greed also increases damage taken by 15%. [Pit Road](../../src/meta/run.ts) carries half the total patch stack rounded down. [Collection](../../src/sim/patches.ts) can increase stats even while the [form bank](../../src/sim/forms.ts) pauses during a shift. Charlotte also adds loose patches each lap. The [field](../../src/sim/world.ts) gains 2.5 percentage points of pace per heat after the first, with [3% help](../../src/sim/ai.ts) beyond 80 m. These systems can compound into a large lead within fixed limits.

### Separate the two magnets and the sense of speed

Repeat with Magnet Vortex unlocked for **every** profile. Start with Nitro Skull or Magnet Vortex and fire at 0.5 s. The changed item pool can also affect later gate rolls. All rows include both speed perks. Compare only within this table. Each row uses the same 24 seeds.

| Scavenger Magnet perk | Opening pocket | Mean chips by 5.5 s | Mean chips overall | Wins | Mean share of time at or above base speed |
|---|---|---:|---:|---:|---:|
| Off | Nitro | 3.92 | 25.00 | 8 | 83% |
| Off | Vortex | 10.58 | 36.29 | 12 | 85% |
| On | Nitro | 12.29 | 70.25 | 22 | 90% |
| On | Vortex | 10.71 | 74.50 | 23 | 89% |

The five-second item and the passive perk have different effects. The strongest repeatable signal here is the sustained access to chips and forms. Nothing in this test establishes that pickup radius itself feels wrong.

[Chase](../../src/render/camera.ts) sits 9 m back and 3.2 m up. The [speed term in the camera](../../src/main.ts) stops widening at Charlotte’s base 78 m/s (about 174 mph). Boost and wreck effects can still alter the angle. [Suspension](../../src/sim/handling.ts) already responds to acceleration and corner load, and the engine rev input flattens at 1.32× base. With both magnets and speed perks, that input was at maximum for a mean 58% of race ticks after countdown. These are code and simulation observations. The hidden-speedometer comparison remains a player test. [Racing design notes on camera and audio](https://overtimearena.blog/featured-blog-getting-under-the-hood-of-racing-games/) informed the joint check.

### Circuit continuity and Night Inn

**Actual drafts in simulation.** Sixteen synthetic starts with prior race counts 0–15 varied the draw. Steer toward speed and boost rows, take offered speed, draft or boost perks in the script’s order, choose Steady Engine and repair when possible. Eight cleared the first heat, four the second, two the third and one the fourth and fifth, for 31 heats in total. The one full clear entered Charlotte with six speed and six boost patches, Hair-Trigger Charge, Redline Greed and Overclocked Crate. It entered with neither magnet equipped and led by 262 m after lap one and 734 m after lap two. That one example supports checking carryover separately. It cannot establish frequency across player profiles.

**Offline Chrome, 844 × 390 touch emulation.** A separate disposable profile completed a Brawl, qualified from Circuit heat one, opened the porch cache, claimed the Wisp Well, fitted Magnet Vortex at the Scrap Yard, upgraded the garage, used Magnet in another Brawl and reloaded. The two finds, level-two garage, equipped item and untouched heat-two Pit Road checkpoint persisted. The well was playable again. The [Grounds](../../src/meta/grounds.ts) have eight one-time caches and one repeatable trial. The test used scripted input, map travel and accelerated race simulation. It establishes continuity only. Unassisted navigation, perceived speed, weapon recognition, deliberate recovery, replay preference and physical phones remain open.
