import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {loadAuditData} from './lib/load-course-audit.mjs';
import {reportMatches} from './lib/report-text.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const {rows,tracks,matrix}=await loadAuditData();
const state=JSON.parse(await readFile(path.join(root,'docs/delivery-state.json'),'utf8'));
const total=rows.reduce((sum,row)=>sum+row.publishedDays,0),free=rows.filter(row=>row.requiredAccessTier==='starter'),paid=rows.filter(row=>row.requiredAccessTier!=='starter');
const days=items=>items.reduce((sum,row)=>sum+row.publishedDays,0);
const {courses:blueprints}=JSON.parse(await readFile(path.join(root,'docs/curriculum-design/short-courses.draft.json'),'utf8'));
const short=blueprints.flatMap(plan=>{
 const row=rows.find(course=>course.courseId===plan.courseId);
 return row.publishedDays<plan.plannedTotalDays?[{...row,plannedDays:plan.plannedTotalDays}]:[];
});
const continuationCourses=new Set(state.phases.find(phase=>phase.id===5).courses);
const fourteen=rows.filter(row=>row.publishedDays===14&&continuationCourses.has(row.courseId));
const missing=matrix.filter(row=>row.status==='Missing');
const stageCount=stage=>missing.filter(row=>row.stage===stage).length;
const stale=rows.reduce((sum,row)=>sum+row.staleHits.length,0);
const fullyPublished=tracks.filter(track=>matrix.filter(row=>row.trackId===track.id).every(row=>row.courseIds.length>0)).length;
const validation=state.validationCheckpoint??state.activeWork?.sqlRuntime?.validation;
const delivery=[
 '# DevAtlas delivery status (generated)',
 '',
 'Regenerate: `node scripts/delivery-report.mjs`. CI checks `--check`. Inventory comes from every real catalog/content loader, including React and Next.js. Checkpoint metadata comes from [delivery-state.json](delivery-state.json); it is a recorded checkpoint, not a live deployment assertion.',
 '',
 `Recorded main checkpoint: \`${state.currentCheckpoint?.mainSha??state.baselineCommit}\`${state.currentCheckpoint?` (recorded ${state.currentCheckpoint.recordedAt}; historical audit baseline \`${state.baselineCommit}\`)`:''}. ${rows.length} course IDs, ${tracks.length} tracks, ${matrix.length} stage requirements and ${total} scheduled days (${days(free)} free, ${days(paid)} membership-restricted). Curriculum levels include ${rows.filter(row=>row.tier==='starter').length} Starter, ${rows.filter(row=>row.tier==='pro').length} Pro and ${rows.filter(row=>row.tier==='expert').length} Expert course IDs.`,
 '',
 `${matrix.filter(row=>row.status==='Published').length} stages have published curricula; ${missing.length} stages are missing (${stageCount('beginner')} Beginner, ${stageCount('pro')} Pro, ${stageCount('expert')} Expert). ${fullyPublished} tracks have all three stages published. Source availability is not Verified educational completion; the generated matrix grants no Verified status. JavaScript 1 and 2 are two IDs in one Beginner stage.`,
 '',
 'Current P0/P1/P2 tasks, acceptance criteria and blockers: [full audit register](audits/2026-10-26-tasks.md). Historical checklists are dated evidence, not today’s completion status.',
 '',
 '## Published inventory',
 '',
 '| Course ID | Curriculum level | Current access | Actual days |',
 '|---|---|---|---:|',
 ...rows.map(row=>`| ${row.courseId} | ${row.tier} | ${row.requiredAccessTier==='starter'?'free':row.requiredAccessTier} | ${row.publishedDays} |`),
 '',
 '## Implemented and bounded',
 '',
 '- Existing catalog, tracks, accounts, progress, notes, drafts, Monaco, themes, Aurora, sidebar and four UI languages (EN, RU, TG, ES) are retained. Authored new lesson material requires RU/TG/EN. Older incomplete translations keep visible fallback.',
 '- HTML day 1 has a compatible Learn → Understand → Watch → Try → Practice → Test → Review → Master pilot, real sandboxed HTML exploration and two authored eight-question assessment forms. Quiz result badges are distinct from full mastery. Wider lesson-flow rollout remains unfinished.',
 '- Mastered requires successful assessed practice, ≥80% and every critical question. Self review allows study continuation but cannot mint protected mastery. Late account results are isolated; legacy progress/XP is preserved. Readiness never grants or revokes paid content access.',
 '- The protected assessment ledger has server-derived grading, own-account/MFA reads and service-only idempotent writes. Its migration has PostgreSQL-compatible tests; live Supabase application is not verified. Missing configuration does not fabricate persistence.',
 '- The SQLite pilot checks day 1 in a disposable browser worker with real WASM SQLite, changed datasets, constraints, expected/actual output and execution/output limits. It is local assessment, not server attestation. Other SQL days remain local CLI exercises. See [SQLITE-PRACTICE.md](SQLITE-PRACTICE.md) and the recorded publication status in delivery-state.json.',
 '- Communication day 1 has a versioned written rubric with three-language performance descriptors and required reflection. Reviews bind to the exact answer hash and existing account-scoped drafts. Self Reviewed remains separate from Auto Verified, AI Feedback and Human Reviewed; it never mints verified Mastered. Wider written-rubric rollout and authorized human review remain pending.',
 `- Backend currently has ${rows.find(row=>row.courseId==='backend').publishedDays} authored days with RU/TG/EN explanations and five checks per day, including its 44-day capstone sequence. Supported function tasks reuse the isolated browser runner; code traces are explanatory and local Node.js project tests are separate. Daily CLI graders exercise learner files against actual Node/SQLite cases; capstone gates load the supplied project modules and reject broken ownership. Reference success does not establish learner authorship or server attestation.`,
 '- React function labs retain their existing isolated browser runner. Other native languages are not advertised as browser-compiled merely because an editor exists. Provision and test isolated trusted runners before enabling them.',
 '- Existing TutorDrawer and Floating Site Agent remain the two assistants. Owner-scoped local Agent history, cancellation and mandatory persistent AI budget reservations are implemented; live budget migration/configuration and shared persistent multi-chat remain pending. Do not represent local chat history as complete server history.',
 `- Current course access comes from \`courseAccessTier\` in src/lib/courses/access.ts. ${free.length} courses are free and ${paid.length} require membership. Starter, Pro and Expert in the inventory describe curriculum levels. The independent billing feature uses verified Dodo membership webhooks when configured.`,
 '',
 '## Required remaining work',
 '',
 short.length
  ? `The short-course blueprints still have ${short.reduce((sum,row)=>sum+row.plannedDays-row.publishedDays,0)} days to author across ${short.length} courses: ${short.map(row=>`\`${row.courseId}\` (${row.publishedDays}/${row.plannedDays})`).join(', ')}. Counts show authored days in the local catalog against draft targets.`
  : 'All twelve short-course blueprints now have their planned scheduled lessons in the local loaders. Independent content review, assessment variants and verified learner outcomes remain separate requirements.',
 '',
 `All ${fourteen.length} fourteen-day programs still require a reviewed continuation: ${fourteen.map(row=>`\`${row.courseId}\``).join(', ')}.`,
 '',
 `Complete the ${missing.length} missing programs in the track/stage matrix, deepen HTML/JS1/JS2/Git/C++ and other thin explanations, and roll out meaningful assessments/projects across full curricula. Do not publish a plan as a lesson or duplicate days to reach a number.`,
 '',
 'Subject visualizers, complete AI Mentor history and live quota activation, the full platform design update, personalized roadmap/placement/repetition, project portfolios and remaining product functions still require implementation and verification. Human review authority cannot come from learner-editable metadata. Subjective mastery needs actual authorized human review.',
 '',
 '## Validation and deployment evidence',
 '',
 `Current source audit finds ${stale} stale duration claims. This measures wording, not overall teaching quality; thin-theory and quiz-density findings remain in [SELF_LEARNING_CONTENT_AUDIT.md](SELF_LEARNING_CONTENT_AUDIT.md).`,
 '',
 ...(validation?[`Recorded local validation checkpoint: ${validation.unitPassed} tests passed, ${validation.unitSkipped} skipped; ${validation.playwrightPassed} targeted desktop/mobile cases passed (${validation.browserScope??'SQLite'}); dependency audit ${validation.auditVulnerabilities} known vulnerabilities. Typecheck, lint and production build passed at the recorded checkpoint. Skipped runtimes are not executed proof; consult current CI for the exact head.`, '']:[]),
 'PRs, merge SHAs and pending work are recorded in delivery-state.json. Vercel success metadata is separate from live HTTP/browser proof. Direct deployment HTTP was blocked by this workspace CONNECT proxy (403); live database, payment and online-AI configuration are not inferred from successful builds.',
 '',
 '## Local setup and trust boundaries',
 '',
 'Use the repository lockfile and Node 24 in this workspace: `npm ci --cache /workspace/.npm-cache`, then `npm run dev`. Predev/prebuild package ignored same-origin Monaco and SQLite assets with license notices. Run `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e` and `npm run test:auth` as appropriate. Playwright owns port 3100; stop owned dev servers before rebuilding production outputs.',
 '',
 'Kotlin example execution uses the separately installed local KOTLINC path when available. SDK paths are machine-specific; missing compilers must be reported as skipped, not simulated.',
 '',
 'Follow [accounts-setup.md](accounts-setup.md) and [LAUNCH-STEPS-RU.md](LAUNCH-STEPS-RU.md). Review migrations in order in a test database, including 20261026000000_assessment_evidence.sql and 20261026010000_tutor_budgets.sql after account/session migrations. Never expose SUPABASE_SERVICE_ROLE_KEY or provider secrets to the browser. No live migration is claimed here. Payments require a real provider, agreed prices/currencies and verified lifecycle webhooks; online AI requires approved provider configuration and durable cost controls.',
 '',
 'Repository changes, environment configuration drafts and production publication are separate operations. Preserve existing useful work; correct factual errors without regenerating completed courses. Do not force-push or bypass failed CI.',
 '',
];
const relative='docs/DEVATLAS-DELIVERY.md';
const filename=path.join(root,relative),contents=delivery.join('\n');
if(process.argv.includes('--check')){
 if(!reportMatches(await readFile(filename,'utf8'),contents))throw new Error(`Stale delivery report: ${relative}. Run node scripts/delivery-report.mjs.`);
}else await writeFile(filename,contents);
console.log(JSON.stringify({courses:rows.length,tracks:tracks.length,days:total,freeDays:days(free),premiumDays:days(paid),missingStages:missing.length,staleDurationClaims:stale}));
