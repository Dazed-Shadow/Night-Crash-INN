# Night Crash Inn

Read [PLAN.md](PLAN.md) and the relevant entries in [_ledgers](_ledgers/README.md) before changing the game. Use [spec.md](spec.md) for the current design. Earlier briefs preserve history.

## At each development checkpoint

1. Log observations and proposals in the backlog. Append accepted decisions with their rationale. Update the affected registries, playtest evidence and project status alongside the change. Keep the same IDs across sessions.
2. Run `npm run ledgers` and the tests relevant to the change. Label browser emulation separately from real phone results.
3. Follow the [Notion workflow](_ledgers/README.md). Verify the NIGHT CRASH INN workspace and project home before writing. Use the plugin to reconcile only the affected fields by ID. Preserve player notes and verify the saved results. If access fails, record pending IDs under ignored `reports/` and keep working locally. Never fall back to a different workspace or repeat the ZIP import.
4. Summarize what changed locally, what was verified in Notion, and what remains pending. Keep workspace identifiers, private links, personal notes, saves, raw audio and reports out of public files. Publishing to GitHub and hosting a build are separate actions that require authorization.
