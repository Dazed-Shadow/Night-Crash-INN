# Welcome and loading screen review

NCI-33 · 22 December 2026 · DEC-065 · FAMILY-03

## Read the letter

Open the Generation II study without a verification query. The welcome waits for the reader. The envelope in the upper left of the lobby reopens it. Start your engines leads to the existing menu and gives a brief engine rev through the game's sound mix. Driving Practice opens directly to its drills.

The letter is a draft. Review the wording and the separate racing remembrance on the actual screen. Check that the note feels personal and that the engine stays quiet until the button is pressed. Verify the sound level with the game muted and at a comfortable volume. The racing tribute follows the [joint statement from the Busch family, Richard Childress Racing and NASCAR](https://media.nascar.com/press-releases/joint-statement-from-the-busch-family-richard-childress-racing-and-nascar-regarding-the-passing-of-kyle-busch/).

## Watch a poster

The three posters use the game's cast, original dialogue and illustrated stock cars. The visual direction combines vintage print textures, oversized comedy props and an ensemble portrait. No supplied movie poster files or family photographs ship with the game.

| Route | Artwork | What to try |
|---|---|---|
| Midnight Brawl | Pit Grim and the banana peel in The Last Slip | Wait for the normal countdown. Change speedway, then try Continue. |
| Cursed Circuit | Carrie Clutch, the key to room 13 and two startled rivals | Hold the poster past three seconds. Confirm the correct heat appears when you continue. |
| Night Inn | Jack O’Apex and the haunted service bell | Hold and resume, then visit the Grounds. Check that returning from the garage does not replay the poster. |

Each arrival shows the destination and starts a three-second timer. Hold poster pauses that timer. Resume timer continues the remaining time. Continue, Escape and gamepad Start can advance immediately. These controls have no effect on the meter or saved career. No collectible is awarded.

## Evidence

Run `npm run study`, `node tests/welcome-offline.mjs`, `npm test` and `npm run ledgers`. Use the unmodified local game file for the opening. The existing verification query goes straight to the lobby for isolated race checks.

- Offline Chrome checks cover the opening, replay from the lobby, route selection, automatic entry and skip, pausing and resuming a poster, and unchanged save data across the letter. The large viewports are 1366 × 768 and 1912 × 867. Touch emulation uses 844 × 390 and 667 × 375 with reduced motion on the smaller screen.
- The study packages its images locally. The family addressee stays in the personalized study. Generic builds fall back to “For Dad.” There is no account link, image upload, photo drawer or family media in the save. See the [Inn proposal](../../_ledgers/inn-ledger.md).
- Physical phone checks, listening and approval of the draft and art remain open. The [Bristol follow-up](bristol-contact.md) is still awaiting player review.
