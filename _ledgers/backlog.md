# Night Crash Inn · Backlog

December 20, 2026 · G1–G5, C1 and R1 retain the [original handoff IDs](../docs/2026-12-18-gemini-claude-handoff.md). The current tests below account for changes since Cup Tour. See the [decision log](decision-log.md) for the reason behind each item. Priorities are a working order for review.

| ID | Priority | Area | Work | Status | Done when | Decision |
|---|---|---|---|---|---|---|
| G1 | P0 | Phone | Play three complete races per available physical iOS and Android phone. Include a gate, boost, dodge, tilt, interruption and resume. | Needs device | Log model, OS, frame rate, quality, heat, finish and missed inputs. Record separate verdicts per device. | DEC-001 |
| DRIVE-01 | P0 | Steering | Repeat a Daytona pass in the Hearse and Phantom Coupe. Try a small line correction, an early turn release and a door rub. | Needs player | Describe overshoot, grip and the return to center. Record whether each chassis feels distinct and the car stays controllable. | DEC-025 |
| DRIVE-02 | P1 | Combat | Trade a glancing hit, a square hit and a counter-shunt at Bristol. Test the four alternate actions in traffic. | Needs player | Confirm each impact reads differently, rear locks select the intended car and failed locks keep the item. | DEC-027 |
| G2 | P1 | Balance | Compare low, high, no-steer and gate-seeking runs over seeds 1–12 on each speedway with matched throttle and item rules. | Open | Report paired time, spins, slowest recovery, gates, boosts and skill goals. Investigate stalls near three seconds. | DEC-004 |
| G3 | P1 | Readability | Inspect tracks, drivers, warnings, timing tower, power-ups and portrait at 667×375 and 844×390 in both cameras and at low quality. | Partial | Record identification without labels, warning time, clear dodge space, thumb reach and any view obstruction. | DEC-028 |
| G4 | P1 | Progression | Revisit the old Gold goal under the current star system. Test repeat finishes, locked previews, bad imports and blocked storage. | Partial | Record unlock changes after distinct finishes 1, 3, 5 and 7. Verify no loss after reload and identify goals that depend on luck. | DEC-020 |
| C1 | P1 | Audio | Listen to Daytona and Bristol on speakers and headphones. Compare the radio with warnings during boost and the final lap. | Needs listener | Record device, cue, audibility and transition verdicts. Distinguish synth from any supplied recording. | DEC-022 |
| SAVE-01 | P1 | Compatibility | Check a family profile at both HTML paths after exporting a backup. | Needs existing profile | Confirm records, Studio choices and Circuit checkpoint survive import. Check local music separately. | DEC-030 |
| G5 | P2 | Next feature | Compare one porch change with a same-seed family race after reviewing G1–G4 and C1. | Decision pending | Choose one experiment, write a success check and document how to undo it. | DEC-032 |
| INN-01 | P2 | Home | Decide whether to prototype the garage porch lamp in the inn ledger. | Proposed | Pick the room, reward rule and save behavior. Test whether the returning driver notices the change and can race immediately. | DEC-032 |
| FAMILY-01 | P2 | Challenge | Define an equal-rules seed and results exchange for separate devices. | Deferred | Two local runs reproduce the starting conditions and reject mismatched versions. | DEC-002 |
| FAMILY-02 | P2 | Ghost | Try a replay of a family rival without contact or item effects. | Deferred | A second device can compare a saved run fairly. Decide weekly rollover and standings before adding them. | DEC-002 |
| REPO-01 | P0 | Distribution | Review the public history, author metadata, files and clean build for the first push. | Approved | The remote main commit matches the locally verified public commit. | DEC-034 |
| DOC-01 | P1 | Planning | Import the local snapshot into the maintainer’s Notion space when ready. | Waiting for space | Check IDs, decisions, track slots and record counts against the snapshot. Record the import date. | DEC-031 |
| R1 | Later | Release | Decide separately whether to host a phone build after device and audio review. | On hold | Record explicit approval, host, audience, approved files and rollback before deploying. | DEC-007 |

For each playtest, record the date, build identifier, device, track, car, expected behavior, observed behavior and next decision. Keep evidence in [playtest notes](../docs/playtest/night-crash-inn.md). Move finished work to a dated entry with a reference. Retain its ID so earlier handoffs still make sense.
