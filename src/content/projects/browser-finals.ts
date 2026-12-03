export type ProjectText = { en: string; ru: string; tg: string };
export const words = (en: string, ru: string, tg: string): ProjectText => ({ en, ru, tg });

type Check = { setup?: string; args?: unknown[]; expected: unknown };
export type ProjectStep = {
  id: string;
  title: ProjectText;
  task: ProjectText;
  hint: ProjectText;
  starter: string;
  tests: Check[];
};
export type BrowserFinal = {
  app?: 'nextjs' | 'backend' | 'mobile';
  title: ProjectText;
  brief: ProjectText;
  kind: 'sql' | 'js';
  steps: ProjectStep[];
};

const ledger =
  'CREATE TABLE branches(id TEXT PRIMARY KEY); CREATE TABLE loans(branch TEXT, due TEXT, returned TEXT); ';
const full =
  ledger +
  "INSERT INTO branches VALUES ('A'),('B'),('C'); INSERT INTO loans VALUES ('A','2026-05-01',NULL),('A','2026-05-05','2026-05-06'),('A','2026-05-10',NULL),('B','2026-05-02',NULL),('B','2026-05-01',NULL);";
const empty = ledger + "INSERT INTO branches VALUES ('Z');";
const boundary =
  ledger +
  "INSERT INTO branches VALUES ('R'),('S'); INSERT INTO loans VALUES ('R','2026-05-11',NULL),('S','2026-05-09','2026-05-09'),('S','2026-04-22',NULL);";
const sqlCases = (...expected: unknown[]): Check[] =>
  [full, empty, boundary].map((setup, i) => ({ setup, expected: expected[i] }));
const jsStarter = 'function solve(jobs) {\n  // TODO\n}\n';
const sqlStarter = '-- SQLite\nSELECT 1;\n';
const a = { id: 'A', outcomes: ['retry', 'ok'] };
const b = { id: 'B', outcomes: ['fail'] };
const c = { id: 'C', outcomes: ['retry', 'retry', 'ok'] };
const t = words;
export const BROWSER_FINALS: Record<string, BrowserFinal> = {
  sql: {
    kind: 'sql',
    title: t(
      'Library lending dashboard',
      'Отчёт по выдаче книг',
      'Ҳисоботи китобҳои ба қарз додашуда',
    ),
    brief: t(
      'A librarian needs three reports for 10 May 2026. Write a separate SELECT for each view. Each check starts with a fresh database. Dates use YYYY-MM-DD.',
      'Библиотекарю нужны три отчёта на 10 мая 2026. Напишите отдельный SELECT для каждого отчёта. Каждый тест создаёт базу заново. Формат дат YYYY-MM-DD.',
      'Китобдор барои 10 майи 2026 се ҳисобот мехоҳад. Барои ҳар ҳисобот SELECT-и алоҳида нависед. Ҳар санҷиш аз базаи нав оғоз мешавад. Шакли сана YYYY-MM-DD аст.',
    ),
    steps: [
      {
        id: 'open',
        title: t('Open loans', 'Незакрытые выдачи', 'Китобҳои барнагашта'),
        task: t(
          'Return branch and due for every loan with returned IS NULL. Sort by branch and then due, ascending.',
          'Выведите branch и due для всех выдач, у которых returned IS NULL. Сортируйте по branch, затем по due, по возрастанию.',
          'Барои ҳар китобе, ки returned IS NULL аст, branch ва due-ро бароред. Аввал аз рӯйи branch ва баъд аз рӯйи due ба тартиби афзоянда ҷудо кунед.',
        ),
        hint: t(
          'The loans table stores one row per loan.',
          'Одна строка loans соответствует одной выдаче.',
          'Ҳар сатри loans як китоби додашуда аст.',
        ),
        starter: sqlStarter,
        tests: sqlCases(
          [
            ['A', '2026-05-01'],
            ['A', '2026-05-10'],
            ['B', '2026-05-01'],
            ['B', '2026-05-02'],
          ],
          [],
          [
            ['R', '2026-05-11'],
            ['S', '2026-04-22'],
          ],
        ),
      },
      {
        id: 'overdue',
        title: t('Overdue count by branch', 'Просрочки по филиалам', 'Шумораи қарзҳои дершуда'),
        task: t(
          'Return every branch id and its count of currently open loans due strictly before 2026-05-10. Include branches with zero. Sort by id.',
          'Для каждого филиала выведите id и число невозвращённых книг со сроком строго до 2026-05-10. Включите нулевые филиалы. Сортируйте по id.',
          'Барои ҳар филиал id ва шумораи китобҳои барнагаштаро, ки муҳлаташон пеш аз 2026-05-10 гузаштааст, бароред. Филиалҳои дорои натиҷаи сифрро ҳам дохил кунед. Аз рӯйи id ҷудо кунед.',
        ),
        hint: t(
          'Start with branches. Applying a filter after a LEFT JOIN can drop an empty branch.',
          'Начните с branches. Условие после LEFT JOIN может удалить пустой филиал.',
          'Аз branches оғоз кунед. Шарт баъди LEFT JOIN метавонад филиали холиро аз натиҷа партояд.',
        ),
        starter: sqlStarter,
        tests: sqlCases(
          [
            ['A', 1],
            ['B', 2],
            ['C', 0],
          ],
          [['Z', 0]],
          [
            ['R', 0],
            ['S', 1],
          ],
        ),
      },
      {
        id: 'priority',
        title: t('Collection priority', 'Приоритет напоминаний', 'Авлавияти ёдрасӣ'),
        task: t(
          'List only branches with open overdue loans. Return branch, overdue count and oldest overdue date. Order by count descending, date ascending, then branch ascending.',
          'Оставьте филиалы с невозвращёнными просроченными книгами. Выведите филиал, число просрочек, самый ранний срок. Сортируйте по числу убывающе, дате и филиалу возрастающе.',
          'Танҳо филиалҳои дорои қарзи дергаштаро гиред. Филиал, шумораи қарз ва қадимтарин муҳлатро бароред. Аз рӯйи шумора камшаванда, сипас сана ва филиал афзоянда ҷудо кунед.',
        ),
        hint: t(
          'Check the date boundary and the grouping before the sort.',
          'Проверьте границу даты и группировку до сортировки.',
          'Пеш аз тартибдиҳӣ ҳадди сана ва гурӯҳбандиро санҷед.',
        ),
        starter: sqlStarter,
        tests: sqlCases(
          [
            ['B', 2, '2026-05-01'],
            ['A', 1, '2026-05-01'],
          ],
          [],
          [['S', 1, '2026-04-22']],
        ),
      },
    ],
  },
  'javascript-pro': {
    kind: 'js',
    title: t('Delivery queue replay', 'Повтор очереди доставок', 'Бозсозии навбати расонидан'),
    brief: t(
      'Reconstruct a delivery service from recorded outcomes. Build three views of the same queue. Use simulated rounds so the report can be reproduced. Every job has at least one outcome.',
      'Восстановите работу службы доставки по записанным исходам. Постройте три представления одной очереди. Время измеряйте раундами. У каждого задания есть хотя бы один исход.',
      'Аз натиҷаҳои сабтшуда кори навбати расониданро барқарор кунед. Барои як навбат се натиҷа созед. Вақтро бо даврҳо ҳисоб кунед. Ҳар кор ҳадди ақал як натиҷа дорад.',
    ),
    steps: [
      {
        id: 'accept',
        title: t('Accept jobs once', 'Принять задания без дублей', 'Қабули корҳои такрорнашуда'),
        task: t(
          'solve(jobs) returns job IDs in arrival order, keeping only the first occurrence of each ID.',
          'solve(jobs) возвращает ID в порядке поступления. При повторе оставьте только первое вхождение.',
          'solve(jobs) бояд ID-ҳоро бо тартиби воридшавӣ диҳад. Ҳар ID-ро танҳо бори аввал гиред.',
        ),
        hint: t(
          'Track seen IDs separately from the ordered output.',
          'Храните просмотренные ID отдельно от результата.',
          'ID-ҳои дидашударо аз натиҷаи тартибдор ҷудо нигоҳ доред.',
        ),
        starter: jsStarter,
        tests: [
          { args: [[b, a, b, c]], expected: ['B', 'A', 'C'] },
          { args: [[]], expected: [] },
          { args: [[a, a]], expected: ['A'] },
        ],
      },
      {
        id: 'attempt',
        title: t('Retry budget', 'Лимит повторов', 'Ҳадди кӯшишҳо'),
        task: t(
          'solve(job) returns [id, status, attempts]. Read up to 3 outcomes in order. ok or fail stops immediately. retry consumes one attempt. If the list or budget ends on retry, use exhausted.',
          'solve(job) возвращает [id, статус, попытки]. Читайте до трёх исходов. ok и fail завершают работу. retry расходует попытку. Если список или лимит закончился на retry, статус exhausted.',
          'solve(job) бояд [id, ҳолат, шумораи кӯшишҳо] диҳад. То се натиҷаро бихонед. ok ё fail корро қатъ мекунад. retry як кӯшишро сарф мекунад. Агар рӯйхат ё ҳадд бо retry тамом шавад, ҳолат exhausted аст.',
        ),
        hint: t(
          'Ignore outcomes after the first terminal result.',
          'Пропустите исходы после первого окончательного.',
          'Натиҷаҳои баъди анҷоми корро нагиред.',
        ),
        starter: jsStarter.replace('jobs', 'job'),
        tests: [
          { args: [a], expected: ['A', 'ok', 2] },
          {
            args: [{ id: 'D', outcomes: ['retry', 'retry', 'retry', 'ok'] }],
            expected: ['D', 'exhausted', 3],
          },
          { args: [{ id: 'E', outcomes: ['fail', 'ok'] }], expected: ['E', 'fail', 1] },
          { args: [{ id: 'F', outcomes: ['retry'] }], expected: ['F', 'exhausted', 1] },
        ],
      },
      {
        id: 'replay',
        title: t('Replay the queue', 'Воспроизвести очередь', 'Иҷрои навбат'),
        task: t(
          'solve(jobs) returns an array of rounds. Keep the first copy of each ID. Each active job gets one attempt per round in arrival order. Emit [id,status] per attempt. Use retry only if another attempt is allowed (maximum 3) and another outcome exists. Otherwise emit exhausted. Finished jobs leave the queue.',
          'solve(jobs) возвращает массив раундов. Дубли ID пропускайте. В каждом раунде активное задание делает одну попытку в порядке поступления. Запишите [id,статус]. retry допустим только когда есть следующий исход и ещё не сделаны три попытки, иначе пишите exhausted. Завершённые задания покидают очередь.',
          'solve(jobs) массиви даврҳоро медиҳад. ID-и такрориро нагиред. Ҳар кори фаъол дар як давр бо тартиби пешина як кӯшиш мекунад. Барои ҳар кӯшиш [id,ҳолат] нависед. retry фақат вақте дуруст аст, ки натиҷаи дигар ҳаст ва се кӯшиш ҳанӯз тамом нашудааст. Дар акси ҳол exhausted нависед. Кори анҷомёфта аз навбат мебарояд.',
        ),
        hint: t(
          'Build the next round from unfinished jobs and keep their order.',
          'Соберите следующий раунд из незавершённых заданий, сохраняя порядок.',
          'Даври дигарро аз корҳои нотамом бо ҳамон тартиб созед.',
        ),
        starter: jsStarter,
        tests: [
          {
            args: [[a, b, c, a]],
            expected: [
              [
                ['A', 'retry'],
                ['B', 'fail'],
                ['C', 'retry'],
              ],
              [
                ['A', 'ok'],
                ['C', 'retry'],
              ],
              [['C', 'ok']],
            ],
          },
          { args: [[]], expected: [] },
          {
            args: [
              [
                { id: 'X', outcomes: ['retry', 'retry', 'retry', 'ok'] },
                { id: 'Y', outcomes: ['retry'] },
              ],
            ],
            expected: [
              [
                ['X', 'retry'],
                ['Y', 'exhausted'],
              ],
              [['X', 'retry']],
              [['X', 'exhausted']],
            ],
          },
        ],
      },
    ],
  },
};
