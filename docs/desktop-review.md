# RACE TIME · Desktop review kit

**Build 15B40641 · 18 December 2026**
This is the desktop and phone edition of Cup Tour. Use this package for both reviews. The separate earlier Cup Tour ZIP predates the desktop controls.

## Play on a laptop or desktop

Extract the ZIP and open `RACE TIME.html` in a WebGL 2 browser. No installation, server or account is needed to play. Use the same file path and browser to keep local progress. Use **Career → Export save** before switching browsers or file locations, then import in the new copy.

| Action | Keyboard | Mouse or trackpad |
| --- | --- | --- |
| Choose a venue | Left / right arrow, then Enter | Click a venue and Start your engines |
| Steer | A / D or left / right arrow | Press and hold on the road. Drag toward either edge for stronger steering. Center or release to straighten. |
| Accelerate | Automatic by default. Hold W or up arrow in manual mode. | Holding the left button on the road also accelerates. |
| Brake or charge | Space, S or down arrow | Right-click and hold on the road, or press the Brake button |
| Use the held crew call | E | Click the current item at bottom right |
| Change camera | C | Click Camera |
| Pause and resume | P or Escape. Use P while in fullscreen. | Click Pause, then Resume |
| Fullscreen | F in a supported desktop browser | Click Fullscreen on the driving bar |
| Select menu controls | Tab, Shift+Tab, Enter | Click the desired control |
| Results | Enter to race again or Escape for track select | Use the results buttons |

The desktop bar adapts to narrow windows. Shortcuts still work when buttons are hidden. The game pauses when its desktop window loses focus. A keyboard or mouse can be used on a laptop that also has a touchscreen. Touch-first phones keep landscape controls.

### One lap to try

Start with Surge. Spend it on a straight. Take the cyan gate just past halfway in the outside lane for a new call. In a bend at racing speed, hold the brake for 0.35–0.85 seconds and release. If a Pulse warning appears, change lanes or spend Guard. Finish the event to unlock Reef. A browser may use Escape for leaving fullscreen.

## Two independent reviews

Use the same desktop ZIP with each reviewer. Supply only the matching prompt as the message. The two responses should be separate Markdown files or two clearly labeled chat replies.

| Reviewer | Prompt | Requested output |
| --- | --- | --- |
| Gemini | Gameplay and integration | `GEMINI-REVIEW.md` with G-series findings |
| Claude | Music and technical audio | `CLAUDE-AUDIO-REVIEW.md` with C-series findings |

The [decision log](2026-12-18-cup-tour-decisions.md) and [team handoff](2026-12-18-gemini-claude-handoff.md) are the shared background. The [device checklist](playtest/cup-tour.md) is still open. The reports folder includes the laptop selector, race and results screens, browser logs, phone views and art samples. For current desktop evidence prioritize files beginning with `desktop-`. Earlier Phase 1 logs are historical comparisons. The standalone file, source and test inputs are listed in `SHA256SUMS.txt`.

If an assistant cannot read ZIPs, extract the kit and supply the two shared Markdown records, screenshots and logs first. For Gemini add `src/sim`, `src/ui`, `src/input` and `src/core/career.ts`. For Claude add `src/audio/audio.ts`, `src/main.ts`, `src/sim/arcade.ts` and `src/ui/signals.ts`. Ask each to mark the limits of its review.

## Bring both reviews back

Attach the two reports to the same Codex thread and use the following request.

> Compare the Gemini gameplay review and Claude audio review against Cup Tour desktop build 15B40641. Verify the hash and evidence, reproduce the highest-risk findings, merge duplicates and retain both source IDs. For conflicts, explain the player impact and recommend a decision. Give me one ranked next-build plan with no more than three commitments, dependencies, owners, acceptance tests, a size and performance budget and rollback steps. Separate required fixes from experiments, list what should wait, and flag decisions only I can make. Keep everything local. Wait for my build decision after presenting the plan.

| Source IDs | Evidence confirmed | Decision | Gameplay and audio impact | Owner | Test | Status |
| --- | --- | --- | --- | --- | --- | --- |
| G-… / C-… | Pending | Pending | Pending | Pending | Pending | Awaiting review |

No external assistant has received the game or returned feedback as part of this package.
