# Dad’s Double Feature · The key and the bell

22 December 2026 · NCI-36 · FAMILY-06 · DEC-068 · INN-10

In the full private Generation II study, enter Night Inn and choose Crypt. If you already have a memento, choose Inn cinema and use the selector under the frame. The Crypt at Bone Orchard also opens the collection. Any order works.

| Choose | Try it before keeping it | Projector | Arrival after keeping it |
|---|---|---|---|
| Film tin | Inspect the two sides of the ticket | The Last Slip | The Naked Gun and Midnight Brawl |
| Ignition key | Turn the No. 13 key and watch the garage lights | Last One Out | Christine and Cursed Circuit |
| Desk bell | Ring for the night clerk and watch for a light | Room for Two | Psycho and Night Inn |

## Player review

1. Try the key or bell, then leave without keeping it. Does the response make you want to stay? Return and keep just that object. The other finds should remain available.
2. Visit Inn cinema. Select the frame to compare both prints. Run the projector. Pause, drag the slider and end the show. Check that you return to the same frame. With reduced motion selected, press Play to begin.
3. Return to the race lobby, enter the matching mode and hold the posters. Check that the heat and track are easy to read. On smaller screens the second poster replaces the first halfway through the three seconds. Selecting the visible print pauses the timer and lets you see its partner.
4. Repeat for the other find. Close and reopen the study. Verify each kept item is marked, including an earlier film tin. Compare the two new shorts with the first one and check that each returns to the matching frame.

## Local checks

- Build with `npm run study`. The two new posters are original tributes. The private edition includes the full set when the local first reel is present. A generic build without the family materials retains single arrivals. The standard game and Driving Practice exclude the four new illustrations. The full file must remain below 4,500,000 bytes. Re-encoding the existing film tin from its source helped both new pairs fit.
- `node --test tests/grounds.test.mjs` covers the older first-reel backup, new flags and profile boundaries. The three finds are separate from weapons, eight caches, active heats and currencies.
- `node tests/second-bill-offline.mjs` exercises both discovery orders, projector controls, framed posters, held arrivals, reload and the start of a race without network access. The first 1024 × 768 run caught a clipped ignition key target. The new crop keeps the whole target on screen. Browser coverage includes 1440 × 810 and 1024 × 768, plus touch emulation at 667 × 375 and 844 × 390. The smaller size uses reduced motion.
- Repeat `tests/double-feature-offline.mjs`, `tests/keepsakes-offline.mjs` and `tests/welcome-offline.mjs` for the original reel and opening. Keep captures, local names, family media and personal feedback private.

The creator approved both Double Features and the interactive keepsakes together on 22 December 2026. Physical phone play and listening remain open. Race balance and release plans are unchanged.
