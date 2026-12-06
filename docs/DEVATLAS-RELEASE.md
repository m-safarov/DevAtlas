# DevAtlas product repair rollout

## Preview

Use an isolated Supabase project and synthetic accounts. Do not put the official bot token or username into Preview. Use mocked Telegram delivery there; verify real updates on the official bot only after the production cutover.
Keep the Supabase service key and all Telegram and referral secrets server-only.
Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the preview project before building.
Check the configured project and presence of required settings in the hosting dashboard without printing values.

Apply the checked-in migrations in order after the existing assessment, moderation and checkout migrations.

| Version | Purpose |
| --- | --- |
| `20261206060000` | Telegram linking and revocation |
| `20261206061000` | Verified checkpoint credits from existing assessment evidence |
| `20261206062000` | Opt-in Telegram preferences and the delivery outbox |
| `20261206063000` | Referral attribution, qualification and earned entitlements |
| `20261206070000` | Showcase, shared chat publication, paging and idempotent chat writes |
| `20261206071000` | Private community profile settings and optional date of birth |
| `20261206072000` | Shared chat replies, own edits and private moderation reports |

Run `node scripts/course-storage-release.mjs --verify`. Publish the verified manifest only to the confirmed preview project.
Set `DEVATLAS_COURSE_RELEASE` at build time and runtime to its verified release ID.
The bundle contains a fallback for starter HTML and CSS. Other disk-backed courses, files and the React practice library still require a working course release on hosted builds configured to omit those files.

Leave the branch-level `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME` blank and keep inherited production Telegram secrets overridden in Preview.
Use a dedicated `TELEGRAM_OUTBOX_SECRET` of at least 32 characters in the preview secret store.
An approved scheduler must call `POST /api/integrations/telegram/outbox` with that bearer secret.
The delivery API exposes aggregate counts. Inspect delivery states in the preview database and exercise opt-out, retry, blocked bot and relink cases before scheduling it in production.
The app does not configure a hosted scheduler or create time-based lesson-reminder events.
Set a separate server-only `DEVATLAS_REFERRAL_SIGNING_KEY` as described in [Referral rewards rollout](REFERRAL-RELEASE.md).
Leave `DEVATLAS_PROFILE_MAX_AGE` unset until the owner supplies a single approved age.

Confirm the preview deployment SHA and READY state. Test real browser and mobile flows from the preview against the preview database.
Cover guest, newly verified Start, existing Start, Pro, Ultra, a second learner and an MFA administrator.
Use two accounts for private bookmarks and profiles. Check that the lesson APIs and the UI agree.
Verify real WebSocket reconnect, Telegram on Android with the system browser fallback, and remote runner isolation.
The first-lesson referral checkpoint currently uses the formal HTML Day 1 assessment.
The checkpoint counter has no Day 21 lock while courses lack ten independently passable assessments.

## Optional practice explanations

The HTML Day 1 result and XP never depend on AI. Preview can expose a separate
Explain control for a signed-in eligible account after a secure operator check.
Set a fresh server-only PRACTICE_AI_API_KEY in Vercel, then run the synthetic
probe (node scripts/practice-ai-preview.mjs with that variable set securely).
No learner code, account data, hidden cases or source lines are sent.
Verify the provider and request cost ceiling before enabling the server switch,
the public UI switch and the shared Supabase-backed AI budget. Keep both
switches off if API access, pricing, credentials or the budget RPC are unverified.

## Production

The existing `vercel.json` ignores one exact historical consolidation subject. Retain the rule.
Check commit statuses and confirm that submitting the candidate will not route traffic to a preview build or to the wrong database.
Before production, rotate the exposed bot token in Telegram and replace it in the production hosting secret store. Verify the token version was consumed by a fresh deployment without printing it.
A Preview READY result and successful GitHub CI are separate conditions. A skipped Supabase provider check is not a pass: record any separately approved isolated database verification explicitly.
Use the tested migration order, publish the verified curriculum release to the production content bucket after preview approval, and check that Vercel reports READY.
Inspect the public alias mapping to the intended commit and smoke-test signed out. With the official credentials in the shell environment, use `npm run telegram:setup -- --check` to verify the bot identity, endpoint and current URL without changing Telegram. Apply webhook changes only with `npm run telegram:setup -- --apply --url=https://react-mentor-opal.vercel.app`, then verify /start and signed-in account linking. Require HTTP 404 on `/admin`, a 200 HTML course index and a working catalog.
Use the approved Preview for signed-in authorization checks.

## Rollback

Restore the previously verified Vercel deployment and its compatible course-release ID if the public smoke check fails.
Keep compatible additive data and recorded rewards. Avoid down migrations that would erase reward history, linked accounts or saved content.
Pause the authorized outbox scheduler if needed and leave unsent rows available for a later retry.
A rollback to code without referral entitlements hides earned access while that code is live. Restore a compatible revision promptly.
Recheck public HTTP responses and effective plans after rollback.
