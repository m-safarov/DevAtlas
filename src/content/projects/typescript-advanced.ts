import type { NativeFinal } from './native-finals';

const text = (en: string, ru: string, tg: string) => ({ en, ru, tg });

const contract = `declare const brand: unique symbol;
type Id<Tag extends string> = string & { readonly [brand]: Tag };

export type TaskId = Id<"TaskId">;
export type ProjectId = Id<"ProjectId">;

export type Task = Readonly<{
  id: TaskId;
  projectId: ProjectId;
  title: string;
  status: "open" | "done";
}>;

export type ApiResponse =
  | { status: 200 | 201; body: Task }
  | { status: 400; body: { error: "INVALID_REQUEST" } }
  | { status: 404; body: { error: "TASK_NOT_FOUND" } }
  | { status: 409; body: { error: "DUPLICATE_TASK" | "INVALID_TRANSITION" } };

export type HandleRequest = (request: unknown) => ApiResponse;
`;

const typeChecks = `import type { ApiResponse, ProjectId, TaskId } from "./contract";

export function checkIds(taskId: TaskId, projectId: ProjectId): void {
  // @ts-expect-error A project ID cannot stand in for a task ID.
  const wrongId: TaskId = projectId;
  // @ts-expect-error A plain string needs validation before branding.
  const unvalidated: TaskId = "task-1";
  void [taskId, wrongId, unvalidated];
}

export function checkResponseKinds(): void {
  // @ts-expect-error A not found response carries the matching error.
  const wrong: ApiResponse = { status: 404, body: { error: "INVALID_REQUEST" } };
  void wrong;
}
`;

// Sort keys so only the response structure and values affect local checks.
function orderedJson(value: unknown) {
  return JSON.stringify(value, (_key, entry: unknown) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry;
    return Object.fromEntries(Object.keys(entry).sort().map((key) => [key, Reflect.get(entry, key)]));
  });
}

const run = `const fs = require('node:fs');
const { createTaskApi } = require('./api.js');
const requests = JSON.parse(fs.readFileSync(0, 'utf8'));
const handle = createTaskApi();
const responses = requests.map((request) => handle(request));
const ordered = (_key, value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map((key) => [key, value[key]]));
};
console.log(JSON.stringify(responses, ordered));
`;

const body = { id: 'task-1', projectId: 'project-7', title: '  Write tests  ' };
const task = { ...body, title: body.title.trim(), status: 'open' };
const create = { method: 'POST', path: '/tasks', body };
const view = { method: 'GET', path: '/tasks/task-1' };
const complete = { ...view, method: 'PATCH', body: { status: 'done' } };
const invalid = { status: 400, body: { error: 'INVALID_REQUEST' } };
const missing = { status: 404, body: { error: 'TASK_NOT_FOUND' } };
const caseOf = (requests: unknown[], responses: unknown[]) => ({
  input: JSON.stringify(requests),
  output: orderedJson(responses),
});

export const TYPESCRIPT_ADVANCED_PROJECT_ID = 'typescript-advanced-api';

export const TYPESCRIPT_ADVANCED_PROJECT: NativeFinal = {
  title: text('Typed Task API', 'Типизированный API задач', 'API-и типдори вазифаҳо'),
  brief: text(
    'Build a task API with typed responses and runtime validation. The local driver sends JSON requests one by one to the same in-memory API instance. Use Node.js, Python 3 and TypeScript 5 or newer (tsc on PATH).',
    'Соберите API задач с типизированными ответами и проверкой входных данных. Локальный драйвер отправляет JSON-запросы по очереди в один экземпляр API в памяти. Нужны Node.js, Python 3 и TypeScript 5 или новее (tsc в PATH).',
    'API-и вазифаҳоро бо ҷавобҳои типдор ва санҷиши додаҳои воридотӣ созед. Драйвери маҳаллӣ дархостҳои JSON-ро пайдарпай ба як намунаи API дар хотира мефиристад. Node.js, Python 3 ва TypeScript 5 ё навтар (tsc дар PATH) лозиманд.',
  ),
  stages: [
    text(
      'Implement createTaskApi(): HandleRequest. Validate the unknown request at the boundary. POST /tasks takes body { id, projectId, title }. IDs match task-<digits> and project-<digits>. Trim the title and require 1–80 characters. Reject unknown fields and unsupported requests with 400 INVALID_REQUEST.',
      'Реализуйте createTaskApi(): HandleRequest. Проверьте запрос unknown на входе. POST /tasks принимает body { id, projectId, title }. ID соответствуют task-<цифры> и project-<цифры>. Уберите пробелы по краям заголовка и проверьте длину 1–80. Лишние поля и неизвестные запросы дают 400 INVALID_REQUEST.',
      'createTaskApi(): HandleRequest-ро амалӣ кунед. Дархости unknown-ро дар марзи вуруд санҷед. POST /tasks бадани { id, projectId, title } мегирад. ID ба task-<рақамҳо> ва project-<рақамҳо> мувофиқ аст. Фосилаҳои канори сарлавҳаро гиред ва дарозии 1–80-ро санҷед. Майдонҳои изофӣ ва дархостҳои ношинос 400 INVALID_REQUEST медиҳанд.',
    ),
    text(
      'Store each new task as open and return 201 with the task. GET /tasks/<taskId> reads the task without a body. PATCH /tasks/<taskId> accepts exactly { status: "done" } and completes an open task. Both successes return 200 with the task. A missing task returns 404 TASK_NOT_FOUND.',
      'Сохраняйте новую задачу со статусом open и возвращайте 201 с её данными. GET /tasks/<taskId> читает задачу без тела запроса. PATCH /tasks/<taskId> принимает ровно { status: "done" } и завершает открытую задачу. Успешные GET и PATCH возвращают 200 с задачей. Отсутствующая задача даёт 404 TASK_NOT_FOUND.',
      'Вазифаи навро бо ҳолати open нигоҳ доред ва 201 бо додаҳояш баргардонед. GET /tasks/<taskId> вазифаро бе бадани дархост мехонад. PATCH /tasks/<taskId> танҳо { status: "done" } мегирад ва вазифаи кушодаро ба анҷом мерасонад. GET ва PATCH-и муваффақ 200 бо вазифа медиҳанд. Вазифаи набуда 404 TASK_NOT_FOUND медиҳад.',
    ),
    text(
      'A duplicate create returns 409 DUPLICATE_TASK. A repeated completion returns 409 INVALID_TRANSITION. Keep state intact on all failures. Brand IDs only after validation and pass the strict typecheck and local cases.',
      'Повторное создание даёт 409 DUPLICATE_TASK. Повторное завершение даёт 409 INVALID_TRANSITION. При ошибке состояние сохраняется. Присваивайте ID брендированный тип после валидации и запустите строгую проверку типов и локальные тесты.',
      'Сохтани такрорӣ 409 DUPLICATE_TASK медиҳад. Анҷоми такрорӣ 409 INVALID_TRANSITION медиҳад. Дар ҳолати хато додаҳои сабтшударо нигоҳ доред. Ба ID танҳо баъд аз санҷиш типи тамғадор диҳед, сипас санҷиши сахти тип ва санҷишҳои маҳаллиро гузаронед.',
    ),
  ],
  filename: 'api.ts',
  starter: `import type { HandleRequest } from "./contract";

export function createTaskApi(): HandleRequest {
  // TODO: Validate and handle the three request shapes.
  // Keep task storage local to this API instance.
  return () => ({ status: 400, body: { error: "INVALID_REQUEST" } });
}
`,
  files: {
    'contract.ts': contract,
    'type-checks.ts': typeChecks,
    'run.cjs': run,
  },
  commands: [
    [
      'tsc', '--strict', '--noUncheckedIndexedAccess', '--exactOptionalPropertyTypes',
      '--noEmitOnError', '--target', 'ES2020', '--module', 'commonjs', '{source}', 'type-checks.ts',
    ],
    ['node', 'run.cjs'],
  ],
  cases: [
    caseOf(
      [create, view, complete, view],
      [
        { status: 201, body: task },
        { status: 200, body: task },
        { status: 200, body: { ...task, status: 'done' } },
        { status: 200, body: { ...task, status: 'done' } },
      ],
    ),
    caseOf(
      [
        null,
        { ...create, body: { ...body, id: 'project-7' } },
        { ...create, body: { ...body, projectId: 7 } },
        { ...create, body: { ...body, title: '  ' } },
        { ...create, body: { ...body, title: 'x'.repeat(81) } },
        { ...create, body: { ...body, status: 'done' } },
        { method: 'DELETE', path: '/tasks/task-1' },
        { ...complete, body: { status: 'open' } },
        { ...view, path: '/tasks/project-7' },
        view,
      ],
      [invalid, invalid, invalid, invalid, invalid, invalid, invalid, invalid, invalid, missing],
    ),
    caseOf(
      [view, complete, create, { ...create, body: { ...body, title: 'Overwrite' } }, view],
      [
        missing,
        missing,
        { status: 201, body: task },
        { status: 409, body: { error: 'DUPLICATE_TASK' } },
        { status: 200, body: task },
      ],
    ),
    caseOf(
      [create, complete, complete, view],
      [
        { status: 201, body: task },
        { status: 200, body: { ...task, status: 'done' } },
        { status: 409, body: { error: 'INVALID_TRANSITION' } },
        { status: 200, body: { ...task, status: 'done' } },
      ],
    ),
  ],
};
