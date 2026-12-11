# DevAtlas delivery status (generated)

Regenerate: `node scripts/delivery-report.mjs`. CI checks `--check`. Inventory comes from every real catalog/content loader, including React and Next.js. Checkpoint metadata comes from [delivery-state.json](delivery-state.json); it is a recorded checkpoint, not a live deployment assertion.

Recorded main checkpoint: `e87fac9d81b9c859ff1b385c9197f19cdf7a6a29` (recorded 2026-10-31; historical audit baseline `d5ed179175d3f524ec1d14956ff44ff98164467e`). 84 course IDs, 57 tracks, 114 stage requirements and 2572 scheduled days (2572 free, 0 membership-restricted). The curriculum includes 60 Beginner and 24 Advanced course IDs.

81 stages have published curricula. 33 stages are missing (0 Beginner, 33 Advanced). 24 tracks have both stages published. Published status records course availability. JavaScript 1 and 2 are two IDs in one Beginner stage.

Current P0/P1/P2 tasks, acceptance criteria and blockers: [full audit register](audits/2026-10-26-tasks.md). Historical checklists are dated evidence, not today’s completion status.

## Published inventory

| Course ID | Curriculum level | Current access | Actual days |
|---|---|---|---:|
| html | beginner | free | 30 |
| css | beginner | free | 30 |
| javascript-1 | beginner | free | 30 |
| javascript-2 | beginner | free | 30 |
| react | beginner | free | 60 |
| nextjs | beginner | free | 20 |
| git | beginner | free | 30 |
| typescript | beginner | free | 30 |
| algorithms | beginner | free | 30 |
| python | beginner | free | 30 |
| backend | beginner | free | 44 |
| mobile | beginner | free | 44 |
| cpp | beginner | free | 30 |
| java | beginner | free | 30 |
| csharp | beginner | free | 30 |
| go | beginner | free | 30 |
| rust | beginner | free | 30 |
| php | beginner | free | 30 |
| ruby | beginner | free | 30 |
| sql | beginner | free | 30 |
| bash | beginner | free | 30 |
| nodejs | beginner | free | 30 |
| mongodb | beginner | free | 30 |
| swift | beginner | free | 30 |
| kotlin | beginner | free | 30 |
| telegram-bots | beginner | free | 30 |
| architecture-foundations | beginner | free | 30 |
| qa-testing | beginner | free | 30 |
| devops-docker | beginner | free | 30 |
| supabase-saas | beginner | free | 30 |
| cybersecurity | beginner | free | 30 |
| ux-design | beginner | free | 30 |
| ai-fundamentals | beginner | free | 30 |
| ai-coding-tools | beginner | free | 30 |
| ai-cartoon-shorts | beginner | free | 30 |
| ai-business-automation | beginner | free | 30 |
| python-data-science | beginner | free | 30 |
| context-engineering | beginner | free | 30 |
| agent-harness | beginner | free | 30 |
| digital-marketing | beginner | free | 30 |
| data-analytics | beginner | free | 30 |
| business-foundations | beginner | free | 30 |
| communication | beginner | free | 30 |
| content-creation | beginner | free | 30 |
| english-foundations | beginner | free | 42 |
| digital-literacy | beginner | free | 30 |
| personal-productivity | beginner | free | 22 |
| management-foundations | beginner | free | 30 |
| figma-ui-design | beginner | free | 30 |
| smm-targeting | beginner | free | 30 |
| video-editing | beginner | free | 30 |
| excel-sheets-ai | beginner | free | 30 |
| freelance-career | beginner | free | 30 |
| ecommerce-marketplaces | beginner | free | 30 |
| personal-finance | beginner | free | 30 |
| office-productivity | beginner | free | 30 |
| english-for-it | beginner | free | 30 |
| ielts-prep | beginner | free | 30 |
| russian-business | beginner | free | 30 |
| kids-game-dev | beginner | free | 30 |
| javascript-pro | advanced | free | 30 |
| backend-pro | advanced | free | 30 |
| architecture-expert | advanced | free | 30 |
| ux-pro | advanced | free | 30 |
| business-pro | advanced | free | 30 |
| react-advanced | advanced | free | 30 |
| nextjs-advanced | advanced | free | 30 |
| python-advanced | advanced | free | 30 |
| nodejs-advanced | advanced | free | 30 |
| sql-advanced | advanced | free | 30 |
| typescript-advanced | advanced | free | 30 |
| css-advanced | advanced | free | 30 |
| html-advanced | advanced | free | 30 |
| git-advanced | advanced | free | 30 |
| algorithms-advanced | advanced | free | 30 |
| cpp-advanced | advanced | free | 30 |
| java-advanced | advanced | free | 30 |
| csharp-advanced | advanced | free | 30 |
| go-advanced | advanced | free | 30 |
| rust-advanced | advanced | free | 30 |
| php-advanced | advanced | free | 30 |
| ruby-advanced | advanced | free | 30 |
| swift-advanced | advanced | free | 30 |
| bash-advanced | advanced | free | 30 |

## Implemented and bounded

- The interface supports English, Russian and Tajik. New lessons require RU/TG/EN, and older incomplete translations show a fallback.
- HTML day 1 has a compatible Learn → Understand → Watch → Try → Practice → Test → Review → Master pilot, real sandboxed HTML exploration and two authored eight-question assessment forms. Quiz result badges are distinct from full mastery. Wider lesson-flow rollout remains unfinished.
- Mastered requires successful assessed practice, ≥80% and every critical question. Self review allows study continuation but cannot mint protected mastery. Late account results are isolated; legacy progress/XP is preserved. Readiness never grants or revokes paid content access.
- The protected assessment ledger has server-derived grading, own-account/MFA reads and service-only idempotent writes. Its migration has PostgreSQL-compatible tests; live Supabase application is not verified. Missing configuration does not fabricate persistence.
- The SQLite pilot checks day 1 in a disposable browser worker with real WASM SQLite, changed datasets, constraints, expected/actual output and execution/output limits. It is local assessment, not server attestation. Other SQL days remain local CLI exercises. See [SQLITE-PRACTICE.md](SQLITE-PRACTICE.md) and the recorded publication status in delivery-state.json.
- Communication day 1 has a versioned written rubric with three-language performance descriptors and required reflection. Reviews bind to the exact answer hash and existing account-scoped drafts. Self Reviewed remains separate from Auto Verified, AI Feedback and Human Reviewed; it never mints verified Mastered. Wider written-rubric rollout and authorized human review remain pending.
- Backend currently has 44 authored days with RU/TG/EN explanations and five checks per day, including its 44-day capstone sequence. Supported function tasks reuse the isolated browser runner; code traces are explanatory and local Node.js project tests are separate. Daily CLI graders exercise learner files against actual Node/SQLite cases; capstone gates load the supplied project modules and reject broken ownership. Reference success does not establish learner authorship or server attestation.
- React function labs retain their existing isolated browser runner. Other native languages are not advertised as browser-compiled merely because an editor exists. Provision and test isolated trusted runners before enabling them.
- Existing TutorDrawer and Floating Site Agent remain the two assistants. Owner-scoped local Agent history, cancellation and mandatory persistent AI budget reservations are implemented; live budget migration/configuration and shared persistent multi-chat remain pending. Do not represent local chat history as complete server history.
- Current course access comes from `courseAccessTier` in src/lib/courses/access.ts. 84 courses are free and 0 require membership. Beginner and Advanced describe curriculum levels. The independent billing feature uses verified Dodo membership webhooks when configured.

## Required remaining work

All twelve short-course blueprints now have their planned scheduled lessons in the local loaders. Independent content review, assessment variants and verified learner outcomes remain separate requirements.

All 0 fourteen-day programs still require a reviewed continuation: .

Complete the 33 missing programs in the track/stage matrix, deepen HTML/JS1/JS2/Git/C++ and other thin explanations, and roll out meaningful assessments/projects across full curricula. Do not publish a plan as a lesson or duplicate days to reach a number.

Subject visualizers, complete AI Mentor history and live quota activation, the full platform design update, personalized roadmap/placement/repetition, project portfolios and remaining product functions still require implementation and verification. Human review authority cannot come from learner-editable metadata. Subjective mastery needs actual authorized human review.

## Validation and deployment evidence

Current source audit finds 0 stale duration claims. This measures wording, not overall teaching quality; thin-theory and quiz-density findings remain in [SELF_LEARNING_CONTENT_AUDIT.md](SELF_LEARNING_CONTENT_AUDIT.md).

Recorded local validation checkpoint: 452 tests passed, 7 skipped; 120 targeted desktop/mobile cases passed (Recorded full local108 desktop/mobile +12 mock-auth; final source-attribution/Light-Dark contrast follow-up2 passed; consult exact-head CI); dependency audit 0 known vulnerabilities. Typecheck, lint and production build passed at the recorded checkpoint. Skipped runtimes are not executed proof; consult current CI for the exact head.

PRs, merge SHAs and pending work are recorded in delivery-state.json. Vercel success metadata is separate from live HTTP/browser proof. Direct deployment HTTP was blocked by this workspace CONNECT proxy (403); live database, payment and online-AI configuration are not inferred from successful builds.

## Local setup and trust boundaries

Use the repository lockfile and Node 24 in this workspace: `npm ci --cache /workspace/.npm-cache`, then `npm run dev`. Predev/prebuild package ignored same-origin Monaco and SQLite assets with license notices. Run `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e` and `npm run test:auth` as appropriate. Playwright owns port 3100; stop owned dev servers before rebuilding production outputs.

Kotlin example execution uses the separately installed local KOTLINC path when available. SDK paths are machine-specific; missing compilers must be reported as skipped, not simulated.

Follow [accounts-setup.md](accounts-setup.md) and [LAUNCH-STEPS-RU.md](LAUNCH-STEPS-RU.md). Review migrations in order in a test database, including 20261026000000_assessment_evidence.sql and 20261026010000_tutor_budgets.sql after account/session migrations. Never expose SUPABASE_SERVICE_ROLE_KEY or provider secrets to the browser. No live migration is claimed here. Payments require a real provider, agreed prices/currencies and verified lifecycle webhooks; online AI requires approved provider configuration and durable cost controls.

Repository changes, environment configuration drafts and production publication are separate operations. Preserve existing useful work; correct factual errors without regenerating completed courses. Do not force-push or bypass failed CI.
