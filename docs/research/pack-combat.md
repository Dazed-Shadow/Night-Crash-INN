# Mechanics study A · Racing in traffic

18 December 2026 | Design proposals for the next local build. Numerical values below are starting points for testing.

## Evidence and design choices

| Reference | Useful lesson | Application to RACE TIME |
| --- | --- | --- |
| [Burnout 3 manual, risk and reward section, mirror](https://www.manualzz.com/doc/24888292/electronic-arts-burnout-3--takedown-game-user-manual) | Near misses and aggressive play earn speed. A visible warning signals a rival's intent to retaliate. | Pay for a clean close pass or a well-timed pull out of a draft. Give players an incoming attack cue. Rewarding repeat collisions risks turning a crowded first turn into the best way to win. |
| [Twisted Metal manual, vehicles](https://secure.cdn.us.playstation.com/manuals/classic/games/twisted-metal-manual-en.pdf#page=5) | Vehicle identity comes partly from a distinct attack with limited uses and a recharge. | Pilots have distinctive crew calls, colors, and firing effects. Everyone shares the same cap on power and the same counter windows. Start with one forward attack. |
| [Nintendo's Mario Kart strategy guide](https://www.nintendo.com/jp/ichikara/aabpa/02_en.html) | The timing of defense changes when an attacker should fire. | One visible item slot creates a decision between using a call now and keeping it for a rival. A lane change remains a free defense. |
| [Nintendo's Kirby Air Ride overview](https://www.nintendo.com/en-za/Games/Nintendo-GameCube/Kirby-Air-Ride-268214.html) | Automatic propulsion leaves a button free for charging through a turn and releasing on exit. | Keep auto-throttle. Give a brief corner brake a visible charge and a release kick. Long presses still brake. |

## One race, one set of controls

Start P12 in a 16-car field. Ride a draft into the corner, feather the brake, then release and cross to the high lane for a crew call. An illuminated bracket over the car ahead tells you a pulse can reach it. That rival can move low, giving you the outside lane, or spend a guard and hold position. The first car to the flag wins. Award pilot unlock progress for clean passes, successful counters and completed cities. Keep the player's selected pilot until they change it.

1. **Earn speed.** Reuse the existing slingshot. A clean overtake within the existing one-meter near-miss band earns 0.6 seconds of boost, once per opponent per lap. Ignore separation during contact, spinning cars and passes below half top speed. Show a short pass callout and raise engine pitch. Avoid cinematic cutaways during steering.
2. **Time a turn.** With steering applied on a curve above 60% of top speed, try a 0.25–0.65 s charge. Use gentle scrub during this window. Ordinary braking at the current 20 m/s² would sacrifice 10 m/s in half a second. Return to full braking for longer holds. Give release a short acceleration kick, cancel on spin, pause or touch cancellation, then require a new bend to recharge. Check that braking on straights still works immediately.
3. **Choose a lane.** Place an optional radio gate on a straight after a bend. Favor the outside lane on the first lap. Preview the pickup at least 1.5 s ahead. Cross once per car per lap, with an empty slot. A separate seeded stream keyed by car, lap and gate keeps item draws independent of AI random calls. Favor guard for leaders and speed for trailers. A loaded slot survives a missed gate.
4. **Spend a call.** Use the existing bottom-right button, E on keyboard, or the gamepad's right shoulder. Act once on the press edge. The icon shows the actual call and ready state. A defensive warning uses text and a shape as well as color. AI follows the same range, warning, cooldown and immunity rules.

| Call | Initial effect | Counter or cost |
| --- | --- | --- |
| Surge | Accelerate for 1.2 s with an 8% top-speed bonus. Cap combined positive bonuses at the existing draft, slingshot and tandem maximum of 16%. | Spending early leaves an empty slot. A wall or spin ends the surge. |
| Guard | Block one pulse or soften one crash into a scrape for 2.5 s. | Show a ring while armed. The attacker can wait. Keep physical separation and wall drag. |
| Pulse | Mark the nearest car 6–35 m ahead within 1.8 m of the launch line. Warn for 0.8 s. If still in that strip, trim speed by 8% once. | Dodge, guard or leave range. Never follow a lane change, retarget, add a spin or hit multiple cars. Give a victim 2 s of pulse immunity. Keep the call if there is no target on press. |

## Build sequence and checks

1. **Protect recovery first.** The local race probe found two outside-lane runs over three seconds below the speed floor in seeds 6 and 8. Both involved a second spin. Keep new crashes disabled while spinning and until the car has recovered to 40% of top speed. Retain separation. Limit the wait for recovery to prevent indefinite immunity from intentional braking. Apply the existing speed floor to pulse hits without raising a slow car's speed. Retest across the finish-line wrap.
2. **Measure line balance.** The pre-change 12-seed medians were P2 inside, P15 outside and P16 with no steering. Compare identical full-race seeds and controls after adding the high gate. If the gap persists, test extra low-line scrub in curves separately. Preserve the shorter inside path and the shared base top speed.
3. **Add risk rewards, then calls.** Keep timers and item state on the world or cars at 120 Hz. Add deterministic tests for repeated passes, cooldowns, expiry, full slots, simultaneous attacks and blocked effects. Confirm all three input paths and a touch cancellation. Check full races across all seven venues and compare crash counts, wins, longest recovery and player stops. The baseline logs are local, Git-ignored artifacts.
4. **Add presentation.** Give each pilot a distinct visor, helmet silhouette and radio symbol. Animate cue rings with shared geometry and pooled effects. Pass semantic events for charge, release, incoming pulse, block and clean pass to procedural audio. Keep engine and warning cues legible under music. Measure the single-file budget and phone frame times.

## Alternatives set aside

Elimination, unrestricted homing shots, persistent speed upgrades and automatic catch-up teleports undermine finishing order or remove counterplay. Arena detours and interactive wreck cameras interrupt the racing line. The original Cycle 1 proposal (§5.6 in the project’s December 17 design document) lists six items. This study recommends starting with three easily distinguished effects and evaluating the rest after a real-phone playtest.
