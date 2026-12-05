// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { TYPESCRIPT_ADVANCED_PROJECT } from '@/content/projects/typescript-advanced';
import { loadCourseContent } from '@/lib/courses/content';
import { courseMonthPlan } from '@/lib/courses/plan';

vi.mock('@/lib/courses/course-storage', () => ({
  getCourseRelease: async () => null,
  downloadCourseObject: () => {
    throw new Error('Local TypeScript validation requires no remote storage');
  },
}));

const prefix = '.devatlas-typescript-check-';
const dependencies = realpathSync(join(process.cwd(), 'node_modules'));
const compiler = join(dependencies, 'typescript', 'bin', 'tsc');

async function inWorkspace(run: (cwd: string) => Promise<void> | void) {
  const cwd = mkdtempSync(join(dependencies, prefix));
  try {
    await run(cwd);
  } finally {
    const target = realpathSync(cwd);
    if (dirname(target) !== dependencies || !basename(target).startsWith(prefix))
      throw new Error('Unexpected TypeScript test workspace');
    rmSync(target, { recursive: true, force: true });
  }
}

function node(cwd: string, args: string[], input?: string) {
  // The archive uses a fresh TypeScript process on Windows and CI workers.
  return execFileSync(process.execPath, args, { cwd, input, encoding: 'utf8', timeout: 60_000 });
}

const practiceChecks = [
  'const assert = require("node:assert/strict");',
  'async function main() {',
  '  const job = require("./day-15").getJobSummary;',
  '  assert.equal(job({ status: "queued", position: 2 }), "Queued at position #2");',
  '  assert.equal(job({ status: "running", startedAt: 0, progressPct: 120 }), "Running (100%)");',
  '  const metrics = require("./day-16").extractValidMetrics;',
  '  assert.deepEqual(metrics([{ metric: "hits", value: 3 }, null, { metric: "hits", value: NaN }], "edge"),',
  '    { source: "edge", events: [{ metric: "hits", value: 3 }] });',
  '  assert.throws(() => metrics([], " "));',
  '  const priority = require("./day-17").pickHighestPriority;',
  '  assert.equal(priority([{ priority: 2 }, { priority: 5, id: "top" }]).id, "top");',
  '  assert.equal(priority([{ priority: Infinity }]), undefined);',
  '  const { pluckColumn, groupByKey } = require("./day-18");',
  '  const rows = [{ color: "red", units: 2 }, { color: "red", units: 3 }];',
  '  assert.deepEqual(pluckColumn(rows, "units"), [2, 3]);',
  '  assert.deepEqual(groupByKey(rows, "color").get("red"), rows);',
  '  assert.throws(() => pluckColumn([{}, ...rows], "units"));',
  '  const { resolveConfig, toPublicConfig } = require("./day-19");',
  '  const config = toPublicConfig(resolveConfig("synthetic", { timeoutMs: 20, maxRetries: -1 }));',
  '  assert.deepEqual(config, { apiBaseUrl: "https://api.example.com", timeoutMs: 100, maxRetries: 0 });',
  '  const { validateCheckout, formatFieldEvent } = require("./day-20");',
  '  assert.equal(formatFieldEvent("email", "blur"), "field:email:blur");',
  '  assert.deepEqual(Object.keys(validateCheckout({ email: "demo", cardLast4: "12" })), ["email", "cardLast4"]);',
  '  assert.equal(require("./day-21").buildRouteValues({ orgId: "a b", orderId: "x/y" }), "/orgs/a%20b/orders/x%2Fy");',
  '  const { loadCityWeather } = require("./day-22");',
  '  globalThis.fetch = async () => Response.json({ city: "Dushanbe", tempC: 18 });',
  '  assert.equal((await loadCityWeather("Dushanbe")).ok, true);',
  '  globalThis.fetch = async () => new Response("not JSON");',
  '  assert.equal((await loadCityWeather("Dushanbe")).kind, "invalid");',
  '  globalThis.fetch = async () => new Response(null, { status: 404 });',
  '  assert.equal((await loadCityWeather("Dushanbe")).kind, "http");',
  '  globalThis.fetch = async () => { throw new DOMException("Cancelled", "AbortError"); };',
  '  assert.equal((await loadCityWeather("Dushanbe")).kind, "aborted");',
  '  const { loadRuntimeEnv } = require("./day-23");',
  '  const env = { DATABASE_URL: "postgresql://localhost:5432/dev" };',
  '  assert.equal(loadRuntimeEnv({ ...env, PORT: "8080" }).PORT, 8080);',
  '  assert.throws(() => loadRuntimeEnv({ ...env, PORT: "99999" }), /PORT/);',
  '  const groups = require("./day-25").groupLatenciesByHost(["alpha,0", "alpha,12", "bad", "beta,-1", "gamma,3,4"]);',
  '  assert.deepEqual(groups, { alpha: [0, 12] });',
  '  assert.equal(groups.missing, undefined);',
  '  const { loadServerConfig } = require("./day-27");',
  '  assert.deepEqual(loadServerConfig({ PORT: "8080", API_ORIGIN: "https://example.test/path" }),',
  '    { ok: true, value: { port: 8080, apiOrigin: "https://example.test" } });',
  '  assert.equal(loadServerConfig({ PORT: "8080", API_ORIGIN: "mailto:a@example.test" }).error.code, "INVALID_URL");',
  '  const invite = require("./day-28").parseInvitePayload;',
  '  const request = { workspaceId: " team ", email: " Demo@Example.test ", role: "admin", expiresInDays: 7 };',
  '  assert.equal(invite(request).value.email, "demo@example.test");',
  '  assert.equal(invite({ ...request, expiresInDays: 8 }).error.details[0].path, "expiresInDays");',
  '  const { MemoryRepo, InventoryService } = require("./day-29");',
  '  const repo = new MemoryRepo();',
  '  const inventory = new InventoryService(repo);',
  '  await repo.put({ id: "product-1", sku: "A", available: 5, reserved: 0 });',
  '  assert.equal((await inventory.reserve("product-1", 2)).value.available, 3);',
  '  assert.equal((await inventory.reserve("product-1", 4)).error.code, "OUT_OF_STOCK");',
  '  assert.equal((await repo.get("product-1")).reserved, 2);',
  '}',
  'main().catch(error => { console.error(error); process.exitCode = 1; });',
].join('\n');

it('strictly compiles the 16 advanced practices and runs their Node-based reference checks', async () => {
  const { lessons } = await loadCourseContent('typescript');
  const advanced = courseMonthPlan(lessons).filter(({ day }) => day >= 15);
  expect(advanced.map(({ day }) => day)).toEqual(Array.from({ length: 16 }, (_, i) => i + 15));
  await inWorkspace((cwd) => {
    const files = advanced.map(({ day, lesson }) => {
      const practice = lesson.practice!;
      expect(practice.criteria).toHaveLength(2);
      for (const locale of ['ru', 'tg', 'en'] as const) {
        expect(practice.task[locale]?.trim()).toBeTruthy();
        for (const criterion of practice.criteria) expect(criterion[locale]?.trim()).toBeTruthy();
      }
      const extension = day === 24 ? '.tsx' : day === 26 ? '.d.ts' : '.ts';
      const filename = 'day-' + day + extension;
      writeFileSync(join(cwd, filename), practice.solution);
      return filename;
    });
    writeFileSync(join(cwd, 'day-26-consumer.ts'), [
      'import { computeChecksum } from "legacy-checksum";',
      'import icon from "./icon.svg?raw";',
      'export const output: string = computeChecksum("demo", "crc32", { encoding: "hex" }) + icon;',
      '// @ts-expect-error Allows only the declared algorithms.',
      'computeChecksum("demo", "md5");',
    ].join('\n'));
    node(cwd, [
      compiler, '--strict', '--noUncheckedIndexedAccess', '--exactOptionalPropertyTypes',
      '--jsx', 'react-jsx', '--target', 'ES2022', '--module', 'commonjs', '--esModuleInterop',
      '--skipLibCheck', ...files, 'day-26-consumer.ts',
    ]);
    writeFileSync(join(cwd, 'practice-checks.cjs'), practiceChecks);
    node(cwd, ['practice-checks.cjs']);
    node(cwd, ['--test', 'day-30.js']);
  });
}, 90_000);

const reference = `import type { ApiResponse, HandleRequest, ProjectId, Task, TaskId } from "./contract";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTaskId(value: unknown): value is TaskId {
  return typeof value === "string" && /^task-\\d+$/.test(value);
}

function isProjectId(value: unknown): value is ProjectId {
  return typeof value === "string" && /^project-\\d+$/.test(value);
}

const bad: ApiResponse = { status: 400, body: { error: "INVALID_REQUEST" } };
const missing: ApiResponse = { status: 404, body: { error: "TASK_NOT_FOUND" } };

export function createTaskApi(): HandleRequest {
  const tasks = new Map<TaskId, Task>();
  return (request) => {
    if (!isObject(request) || typeof request.path !== "string") return bad;
    const { method, path, body } = request;
    if (method === "POST" && path === "/tasks" && Object.keys(request).length === 3) {
      if (!isObject(body) || Object.keys(body).length !== 3 ||
          !isTaskId(body.id) || !isProjectId(body.projectId) || typeof body.title !== "string") return bad;
      const title = body.title.trim();
      if (!title || title.length > 80) return bad;
      if (tasks.has(body.id)) return { status: 409, body: { error: "DUPLICATE_TASK" } };
      const task: Task = { id: body.id, projectId: body.projectId, title, status: "open" };
      tasks.set(task.id, task);
      return { status: 201, body: task };
    }
    if (!path.startsWith("/tasks/")) return bad;
    const id = path.slice("/tasks/".length);
    if (!isTaskId(id)) return bad;
    if (method === "GET" && Object.keys(request).length === 2) {
      const task = tasks.get(id);
      return task ? { status: 200, body: task } : missing;
    }
    if (method !== "PATCH" || Object.keys(request).length !== 3 ||
        !isObject(body) || Object.keys(body).length !== 1 || body.status !== "done") return bad;
    const task = tasks.get(id);
    if (!task) return missing;
    if (task.status === "done") return { status: 409, body: { error: "INVALID_TRANSITION" } };
    const completed: Task = { ...task, status: "done" };
    tasks.set(id, completed);
    return { status: 200, body: completed };
  };
}
`;

it('compiles a reference solution with the archived compiler flags and passes every authored API check', async () => {
  const { files, filename, commands, cases } = TYPESCRIPT_ADVANCED_PROJECT;
  await inWorkspace((cwd) => {
    for (const [name, source] of Object.entries(files ?? {})) writeFileSync(join(cwd, name), source);
    writeFileSync(join(cwd, filename), reference);
    node(cwd, [compiler, ...commands[0].slice(1).map((arg) => arg.replace('{source}', filename))]);
    for (const { input, output } of cases) {
      expect(node(cwd, commands[1].slice(1), input).trimEnd()).toBe(output);
    }
  });
}, 90_000);
