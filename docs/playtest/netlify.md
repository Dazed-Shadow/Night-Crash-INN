# Generation II web builds

22 December 2026 · NCI-37 · REPO-02 · DEC-069

The GitHub branch is `codex/generation-ii`. Keep `main` as the production branch. A source push and a site release are separate decisions. These commands build local files. Neither command deploys.

| Audience | Command with Node 26 | Output | Included |
|---|---|---|---|
| Playtest | `npm run build:playtest` | `dist/` | Game, standard dedication and empty local notebook |
| Family | `npm run build:family` | A new `reports/family-edition/site-…/` directory printed by the command | Personal dedication, portrait, three Double Features and local notebook |

Run `npm ci` for a new checkout. Both packages restore the 26 approved tracks from the portable edition already in the repository. Neither needs a local recording pack. The existing download files remain unchanged. Notes and saves stay in the current browser origin. Export a copy before switching sites.

## Branch playtest

The [branch configuration](../../netlify.toml) applies to the Generation II branch only. Use the repository root, Node 26 and the playtest command. Keep the publication directory at `dist`. Do not publish the repository root or any review folder.

When hosting is approved, check [Netlify branch deploy settings](https://docs.netlify.com/deploy/deploy-types/branch-deploys/) for the specific branch. Preserve all other selections. The build also requires `NCI_PLAYTEST=enabled` in the branch deploy build environment. This opt-in keeps a source push from starting a public playtest on projects that already build every branch. The build refuses a production context. Verify the resulting branch URL and confirm production still serves its prior commit.

## Family Edition

Use a separate Netlify project with no Git integration. Check [Project visibility](https://docs.netlify.com/manage/security/secure-access-to-sites/project-visibility/) for private access across all deploys. Confirm that the people who should see the game can sign in under the project’s plan. Test protection with a harmless page and a signed-out browser before sending family material.

Build locally with the four ignored inputs described in the [first reel](double-feature.md) and [portrait](keepsakes.md) guides. The build stops on missing inputs or in CI. Treat the output as private. It embeds the personal images in the page. The no-store headers limit caching. Only the hosting service’s access control restricts viewing.

For a separately approved upload, use only the newly generated site directory on the protected project. Never upload the containing reports directory. Check a signed-out visit to the site and deploy-specific URL and verify the cinema after signing in. Stop if either anonymous visit reveals the game.

## Verification

- Run `npm test` and `npm run ledgers`. The unit checks cover edition selection, the branch and opt-in rules, and missing personal metadata.
- Run `npm run verify:netlify` after the playtest build. For a local check of both packages, append `--` and the exact family output directory printed by the build.
- The browser test uses local file responses on two isolated test origins. At 1366 × 768 and in touch emulation at 667 × 375 it checked navigation, per-origin notes, export and reload, the absence of family art in the playtest, race entry and the three private frames and shorts. The clean checkout built the playtest and refused to package a missing family set. Netlify’s configuration resolver selected the playtest only for the requested branch.
- Live access, physical handset and listening checks are separate from local browser tests. Keep private links and captures out of this record.
