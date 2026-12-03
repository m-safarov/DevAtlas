import type { NativeFinal } from './native-finals';

const text = (en: string, ru: string, tg: string) => ({ en, ru, tg });

const cpp: NativeFinal = {
  title: text('Dispatch manifest', 'Манифест отправок', 'Рӯйхати борҳо'),
  brief: text(
    'A courier packs parcels into vans of capacity 20 kg. The first line selects count, loads or dispatch. Remaining lines are route and integer weight separated by a space. Route names are uppercase ASCII words. The fixtures supply well-formed rows; ignore weights outside 1–20. Use C++17 and g++.',
    'Курьер грузит посылки в фургоны вместимостью 20 кг. Первая строка задаёт режим count, loads или dispatch. Далее в строках через пробел указаны маршрут (заглавные латинские буквы) и целый вес. Строки корректно сформированы. Пропускайте вес вне 1–20. Нужны C++17 и g++.',
    'Курер борҳоро ба мошинҳои ғунҷоишашон 20 кг ҷой мекунад. Сатри аввал режимро муайян мекунад: count, loads ё dispatch. Сатрҳои дигар номи хатсайр (ҳарфҳои калони лотинӣ) ва вазни бутунро бо фосила медиҳанд. Шакли сатрҳо дуруст аст. Вазни берун аз 1–20-ро нагиред. C++17 ва g++ лозиманд.',
  ),
  stages: [
    text(
      'count: read all rows and print the number of accepted parcels, including zero for an empty manifest.',
      'count: прочитайте строки и выведите число принятых посылок. Для пустого списка это 0.',
      'count: сатрҳоро хонед ва шумораи борҳои қабулшударо чоп кунед. Барои рӯйхати холӣ 0 диҳед.',
    ),
    text(
      'loads: sum accepted weights per route. Print route|kg in ascending route order, or EMPTY when no route qualifies.',
      'loads: сложите допустимый вес по маршрутам. Выведите маршрут|кг в алфавитном порядке или EMPTY, если ни одной посылки нет.',
      'loads: вазни борҳои дурустро аз рӯйи хатсайр ҷамъ кунед. Хатсайр|кг-ро бо тартиби алифбо ё EMPTY чоп кунед.',
    ),
    text(
      'dispatch: keep arrival order within each route. Load only the current van; start a new one when the next parcel does not fit. Never split a parcel. Print route|kg|vans in route order, or EMPTY.',
      'dispatch: соблюдайте порядок поступления внутри маршрута. Загружайте текущий фургон, открывайте следующий, если целая посылка не помещается. Выведите маршрут|кг|фургонов в порядке маршрутов или EMPTY.',
      'dispatch: барои ҳар хатсайр тартиби омадани борҳоро ҳифз кунед. Агар бори нав ба мошини ҷорӣ пурра нағунҷад, мошини дигарро истифода баред. Хатсайр|кг|мошинҳоро бо алифбо ё EMPTY бароред.',
    ),
  ],
  filename: 'dispatch.cpp',
  starter:
    '#include <iostream>\n#include <string>\n\nint main() {\n    std::string mode;\n    std::cin >> mode;\n    // TODO\n}\n',
  commands: [['g++', '-std=c++17', '{source}', '-o', 'dispatch.exe'], ['./dispatch.exe']],
  cases: [
    { input: 'count\nA 0\nA 1\nB 20\nC 21\n', output: '2' },
    { input: 'loads\nW 9\nA 12\nA 5\nW -2\n', output: 'A|17\nW|9' },
    { input: 'dispatch\nB 14\nA 11\nB 7\nA 10\nB 6\nA 9\n', output: 'A|30|2\nB|27|2' },
    { input: 'dispatch\nA 15\nA 7\nA 14\nA 4\n', output: 'A|40|3' },
    { input: 'dispatch\nX 21\n', output: 'EMPTY' },
  ],
};

const go: NativeFinal = {
  title: text(
    'Museum pickup queue',
    'Очередь выдачи заказов музея',
    'Навбати супоридани фармоишҳои осорхона',
  ),
  brief: text(
    'Read a mode on the first line and commands until EOF. join ID places a unique ID in arrival order; a duplicate join is ignored even after collection. collect ID marks a waiting order collected. An unknown or already collected ID changes nothing. IDs contain ASCII letters. Build with Go.',
    'Первая строка содержит режим, дальше до конца файла идут команды. join ID ставит новый заказ в очередь. Повторный join игнорируется даже после выдачи. collect ID отмечает ожидающий заказ выданным. Неизвестный или уже выданный ID ничего не меняет. ID из латинских букв. Нужен Go.',
    'Сатри аввал режим аст. Фармонҳоро то охири файл хонед. join ID фармоиши навро ба охири навбат мебарад. ID-и такрорӣ ҳатто баъди супоридан қабул намешавад. collect ID фармоиши дар навбатбударо супоридашуда мекунад. ID-и номаълум ё аллакай супоридашуда таъсир надорад. ID аз ҳарфҳои лотинӣ аст. Go лозим аст.',
  ),
  stages: [
    text(
      'intake: print all accepted IDs in first-arrival order separated by commas. Print - if empty.',
      'intake: напечатайте все принятые ID через запятую в порядке первого появления. Для пустой очереди напечатайте -.',
      'intake: ҳамаи ID-ҳои қабулшударо бо вергул тибқи тартиби аввалин воридшавӣ нависед. Барои рӯйхати холӣ - диҳед.',
    ),
    text(
      'waiting: apply both commands. Print just the IDs still waiting in arrival order, or -.',
      'waiting: примените обе команды. Выведите оставшиеся ID в порядке прихода через запятую или -.',
      'waiting: ҳар ду фармонро иҷро кунед. Фақат ID-ҳои дар навбатбударо бо тартиби пешина ва вергул ё - бароред.',
    ),
    text(
      'report: print accepted|N, collected|N and waiting|LIST on three lines. Check an empty queue, a repeated join after collection and a collect sent before join.',
      'report: выведите три строки accepted|N, collected|N и waiting|СПИСОК. Проверьте пустую очередь, повтор join после выдачи и collect до join.',
      'report: се сатр чоп кунед: accepted|N, collected|N ва waiting|РӮЙХАТ. Навбати холӣ, join баъди супоридан ва collect пеш аз join-ро санҷед.',
    ),
  ],
  filename: 'pickup.go',
  starter:
    'package main\n\nimport (\n  "bufio"\n  "os"\n)\n\nfunc main() {\n  lines := bufio.NewScanner(os.Stdin)\n  if !lines.Scan() { return }\n  mode := lines.Text()\n  _ = mode\n  // TODO\n}\n',
  commands: [['go', 'build', '-o', 'pickup.exe', '{source}'], ['./pickup.exe']],
  cases: [
    { input: 'intake\njoin B\njoin A\njoin B\n', output: 'B,A' },
    { input: 'waiting\ncollect Z\njoin D\njoin B\ncollect D\njoin D\n', output: 'B' },
    {
      input: 'report\ncollect B\njoin B\njoin C\ncollect B\njoin A\ncollect B\njoin B\n',
      output: 'accepted|3\ncollected|1\nwaiting|C,A',
    },
    { input: 'report\n', output: 'accepted|0\ncollected|0\nwaiting|-' },
    { input: 'report\njoin Z\ncollect Z\n', output: 'accepted|1\ncollected|1\nwaiting|-' },
  ],
};

const kotlin: NativeFinal = {
  title: text('Bicycle service board', 'Журнал веломастерской', 'Дафтари таъмири дучархаҳо'),
  brief: text(
    'Process workshop requests in order. After the mode, each line is OPEN id cost, FIX id, or VOID id. IDs are positive integers and costs are integers 1–1000. OPEN only a never-used ID with a valid cost. FIX changes an open job to fixed. VOID removes an open job and permanently retires its ID. Other operations have no effect. Use Kotlin/JVM and a JDK.',
    'После режима идут команды OPEN id цена, FIX id и VOID id. ID — положительные целые, цена — целое 1–1000. OPEN принимает только новый ID и допустимую цену. FIX завершает открытый ремонт. VOID убирает открытый ремонт, его ID больше нельзя использовать. Остальные операции ничего не меняют. Нужны Kotlin/JVM и JDK.',
    'Баъди режим фармонҳои OPEN id нарх, FIX id ва VOID id меоянд. ID адади бутуни мусбат ва нарх адади бутуни 1–1000 аст. OPEN танҳо ID-и нав ва нархи дурустро қабул мекунад. FIX таъмири кушодаро анҷом медиҳад. VOID таъмири кушодаро бекор мекунад ва ID-и он дигар истифода намешавад. Амалҳои дигар таъсир надоранд. Kotlin/JVM ва JDK лозиманд.',
  ),
  stages: [
    text(
      'opened: count accepted OPEN operations and print the count. An invalid cost does not reserve the ID.',
      'opened: выведите число принятых OPEN. Недопустимая цена не занимает ID.',
      'opened: шумораи OPEN-и қабулшударо бароред. Нархи нодуруст ID-ро банд намекунад.',
    ),
    text(
      'rows: print surviving jobs sorted by numeric ID as id|open or id|fixed. Print EMPTY if none survive.',
      'rows: выведите оставшиеся ремонты по возрастанию числового ID как id|open или id|fixed. Для пустого списка — EMPTY.',
      'rows: таъмирҳои боқимондаро бо тартиби рақамии ID ҳамчун id|open ё id|fixed бароред. Агар ягонто набошад, EMPTY диҳед.',
    ),
    text(
      'close: print open|count and earned|sum on two lines. Sum only the cost of fixed jobs. Check a duplicate FIX, a VOID after FIX, and reuse of a retired ID.',
      'close: выведите open|количество и earned|сумма. Суммируйте стоимость только завершённых работ. Проверьте повтор FIX, VOID после FIX и попытку повторного открытия удалённого ID.',
      'close: open|шумора ва earned|маблағро дар ду сатр диҳед. Танҳо нархи таъмирҳои анҷомёфтаро ҷамъ кунед. FIX-и такрорӣ, VOID баъди FIX ва истифодаи дубораи ID-и бекоршударо санҷед.',
    ),
  ],
  filename: 'Workshop.kt',
  starter:
    'fun main() {\n    val mode = readlnOrNull() ?: return\n    val lines = generateSequence(::readlnOrNull)\n    // TODO\n}\n',
  commands: [
    ['kotlinc', '{source}', '-include-runtime', '-d', 'workshop.jar'],
    ['java', '-jar', 'workshop.jar'],
  ],
  cases: [
    { input: 'opened\nOPEN 8 0\nOPEN 8 70\nOPEN 8 60\nOPEN 2 1000\n', output: '2' },
    {
      input: 'rows\nOPEN 15 120\nOPEN 2 50\nFIX 15\nOPEN 4 10\nVOID 4\n',
      output: '2|open\n15|fixed',
    },
    {
      input: 'close\nOPEN 1 25\nOPEN 3 40\nVOID 3\nOPEN 3 500\nOPEN 2 55\nFIX 1\nFIX 1\nVOID 1\n',
      output: 'open|1\nearned|25',
    },
    { input: 'close\nFIX 4\nVOID 8\nOPEN 4 1001\n', output: 'open|0\nearned|0' },
    { input: 'rows\nOPEN 2 16\nVOID 2\n', output: 'EMPTY' },
  ],
};

const contract = `export type Delivery =
  | { kind: 'queued'; id: string; zone: string }
  | { kind: 'delivered'; id: string; minutes: number };

export type View = 'ids' | 'zones' | 'report';
export type Summarize = (view: View, rows: readonly Delivery[]) => string;
`;

const typescript: NativeFinal = {
  title: text(
    'Typed delivery report',
    'Типизированный отчёт доставки',
    'Ҳисоботи типдори расонидан',
  ),
  brief: text(
    'Implement summarize(view, rows) using the tagged union in contract.ts. Rows are chronological snapshots, not increments. Use the last row per ID for current state. Zone names and IDs contain ASCII letters; minutes are nonnegative integers. The driver reads one JSON object from stdin and calls your exported function. Install Node.js and TypeScript (tsc on PATH).',
    'Реализуйте summarize(view, rows) для размеченного объединения из contract.ts. Строки — последовательные снимки состояния. Текущее состояние ID задаёт его последняя строка. Зоны и ID состоят из латинских букв, minutes — неотрицательное целое. Драйвер читает один JSON и вызывает вашу функцию. Нужны Node.js и TypeScript (tsc в PATH).',
    'Функсияи summarize(view, rows)-ро бо типҳои contract.ts нависед. Ҳар сатр ҳолатро дар ҳамон лаҳза нишон медиҳад. Барои ҳолати ҷории ҳар ID сатри охиринашро гиред. Номи минтақа ва ID аз ҳарфҳои лотинӣ аст, minutes адади бутуни ғайриманфӣ. Барномаи санҷиш JSON-ро аз stdin хонда, функсияи шуморо даъват мекунад. Node.js ва TypeScript (tsc дар PATH) лозиманд.',
  ),
  stages: [
    text(
      'ids: return each encountered ID once in first-seen order, joined by commas. Return - for no rows.',
      'ids: верните уникальные ID через запятую в порядке первого появления. Для пустого списка верните -.',
      'ids: ID-ҳои такрорнашударо бо тартиби бори аввал дидашудан ва вергул гардонед. Барои рӯйхати холӣ - диҳед.',
    ),
    text(
      'zones: count only currently queued deliveries grouped by zone. Return alphabetic zone=count pairs joined with commas, or - if none.',
      'zones: посчитайте только текущие queued по зонам. Верните пары зона=число через запятую по алфавиту или -.',
      'zones: танҳо фиристодаҳои ҳоло queued-ро барои ҳар минтақа ҳисоб кунед. Ҷуфтҳои минтақа=шумораро бо тартиби алифбо ва вергул ё - диҳед.',
    ),
    text(
      'report: return queued|N, delivered|N and minutes|SUM on separate lines for current states. Narrow kind before reading zone or minutes. Keep the input readonly; do not use any or cast away the union.',
      'report: верните три строки queued|N, delivered|N и minutes|СУММА по текущим состояниям. Сначала сузьте тип по kind. Сохраните readonly и обойдитесь без any и приведения объединения.',
      'report: аз рӯйи ҳолатҳои ҷорӣ се сатр диҳед: queued|N, delivered|N ва minutes|ҶАМЪ. Пеш аз хондани zone ё minutes типро бо kind санҷед. Вуруд readonly аст. Функсияро бе any ва табдили маҷбурии тип нависед.',
    ),
  ],
  filename: 'delivery.ts',
  starter:
    "import type { Summarize } from './contract';\n\nexport const summarize: Summarize = (view, rows) => {\n  // TODO\n  return '';\n};\n",
  files: {
    'contract.ts': contract,
    'run.cjs': `const fs = require('node:fs');
const { summarize } = require('./delivery.js');
const { view, rows } = JSON.parse(fs.readFileSync(0, 'utf8'));
const frozen = Object.freeze(rows.map((row) => Object.freeze(row)));
const report = summarize(view, frozen);
if (typeof report !== 'string') throw new TypeError('Return a string');
console.log(report);
`,
  },
  commands: [
    ['tsc', '--strict', '--module', 'commonjs', '--target', 'ES2020', '{source}'],
    ['node', 'run.cjs'],
  ],
  cases: [
    {
      input: JSON.stringify({
        view: 'ids',
        rows: [
          { kind: 'queued', id: 'Z', zone: 'east' },
          { kind: 'delivered', id: 'Z', minutes: 8 },
          { kind: 'queued', id: 'A', zone: 'west' },
        ],
      }),
      output: 'Z,A',
    },
    {
      input: JSON.stringify({
        view: 'zones',
        rows: [
          { kind: 'queued', id: 'A', zone: 'west' },
          { kind: 'queued', id: 'B', zone: 'east' },
          { kind: 'queued', id: 'C', zone: 'east' },
          { kind: 'delivered', id: 'B', minutes: 1 },
        ],
      }),
      output: 'east=1,west=1',
    },
    {
      input: JSON.stringify({
        view: 'report',
        rows: [
          { kind: 'queued', id: 'A', zone: 'east' },
          { kind: 'delivered', id: 'A', minutes: 7 },
          { kind: 'delivered', id: 'A', minutes: 9 },
          { kind: 'queued', id: 'C', zone: 'west' },
          { kind: 'delivered', id: 'Z', minutes: 0 },
        ],
      }),
      output: 'queued|1\ndelivered|2\nminutes|9',
    },
    { input: JSON.stringify({ view: 'zones', rows: [] }), output: '-' },
    {
      input: JSON.stringify({ view: 'report', rows: [] }),
      output: 'queued|0\ndelivered|0\nminutes|0',
    },
  ],
};

const gitDriver = `"""Inspect the history and files in a fresh, local repository after the learner's run."""
from pathlib import Path
import os
import subprocess
import sys

script = Path(__file__).with_name("release.py")
repo = Path.cwd() / "bulletin"
repo.mkdir()
env = dict(os.environ, GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
           GIT_AUTHOR_NAME="Workshop", GIT_AUTHOR_EMAIL="workshop@example.test",
           GIT_COMMITTER_NAME="Workshop", GIT_COMMITTER_EMAIL="workshop@example.test")


def git(*args, required=True):
    p = subprocess.run(["git", *args], cwd=repo, env=env, text=True,
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if required and p.returncode:
        raise RuntimeError(p.stderr)
    return p.stdout.strip() if p.returncode == 0 else None


mode, branch, tag, message = sys.stdin.read().strip().split("|")
git("init", "-q", "-b", "main")
git("config", "commit.gpgsign", "false")
git("config", "tag.gpgsign", "false")
git("config", "core.autocrlf", "false")
(repo / "README.md").write_text("Local bulletin\\n", encoding="utf-8")
git("add", "README.md")
git("commit", "-qm", "Initial bulletin")
base = git("rev-parse", "HEAD")
if mode == "publish":
    git("switch", "-qc", branch)
    (repo / "notice.txt").write_text(message + "\\n", encoding="utf-8")
    git("add", "notice.txt")
    git("commit", "-qm", "Add notice")
    git("switch", "-q", "main")

p = subprocess.run([sys.executable, str(script), mode, branch, tag, message],
                   cwd=repo, env=env, capture_output=True, text=True)
if p.returncode:
    sys.exit(p.stderr or f"release.py exited {p.returncode}")


def report(name, condition):
    print(f"{name}|{'yes' if condition else 'no'}")


tip = git("rev-parse", "--verify", "refs/heads/" + branch, required=False)
feature_text = git("show", branch + ":notice.txt", required=False)
report("branch", tip is not None and feature_text == message and
       git("rev-list", "--count", base + ".." + branch, required=False) == "1")
if mode == "prepare":
    report("main_unchanged", git("rev-parse", "main") == base)
else:
    parents = git("show", "-s", "--format=%P", "main").split()
    report("merge", parents == [base, tip] and git("show", "main:notice.txt", required=False) == message)
    report("tag", git("cat-file", "-t", "refs/tags/" + tag, required=False) == "tag" and
           git("rev-parse", "--verify", "refs/tags/" + tag + "^{commit}", required=False) == git("rev-parse", "main"))
report("clean_main", git("branch", "--show-current") == "main" and git("status", "--porcelain") == "")
`;

const git: NativeFinal = {
  title: text('Local bulletin release', 'Локальный выпуск бюллетеня', 'Нашри маҳаллии хабарнома'),
  brief: text(
    'Automate a real local Git release. Implement release.py in Python using subprocess.run(["git", ...], check=True). The checker creates a fresh repository on main in a temporary directory. Your script runs inside it and receives mode, branch, tag and message as four arguments. No remote or credentials are needed. Requires Git 2.28+ and Python 3.8+.',
    'Автоматизируйте выпуск в настоящем локальном Git. В release.py вызывайте subprocess.run(["git", ...], check=True). Проверка создаёт временный репозиторий на main. Скрипт работает в нём и получает четыре аргумента: режим, ветку, тег, сообщение. Доступ к сети и аккаунт не нужны. Требуются Git 2.28+ и Python 3.8+.',
    'Нашрро дар Git-и воқеии маҳаллӣ худкор кунед. Дар release.py фармонҳоро бо subprocess.run(["git", ...], check=True) иҷро кунед. Санҷиш дар ҷузвдони муваққатӣ репозитории нав бо main месозад. Скрипти шумо дар он ҷузвдон чор аргумент мегирад: режим, шоха, тег ва паём. Шабака ва ҳисоб лозим нестанд. Git 2.28+ ва Python 3.8+ заруранд.',
  ),
  stages: [
    text(
      'prepare: branch from main using the supplied branch name. Add notice.txt containing the supplied message on its own line. Commit exactly once and switch back to unchanged, clean main.',
      'prepare: создайте от main ветку с переданным именем. Добавьте notice.txt с переданным сообщением на отдельной строке. Сделайте ровно один коммит и вернитесь на чистую неизменённую main.',
      'prepare: аз main шохаи бо номи додашуда созед. Ба notice.txt паёмро дар як сатр нависед. Як коммит созед ва ба main-и тоза ва бетағйир баргардед.',
    ),
    text(
      'publish: the checker supplies that feature commit and starts on main. Merge the feature with --no-ff using a commit message; add an annotated tag at the merge commit. Leave main clean and keep the feature branch.',
      'publish: проверка заранее готовит ветку с коммитом. На main слейте её с --no-ff и сообщением. Создайте аннотированный тег на merge-коммите. Оставьте main чистой, ветку сохраните.',
      'publish: санҷиш шоха ва коммити онрo пешакӣ месозад. Дар main шохаро бо --no-ff ва паём якҷо кунед. Барои коммити якҷошуда теги шарҳдор гузоред. main-ро тоза монед ва шохаро нигоҳ доред.',
    ),
    text(
      'release: start from the untouched repository and perform both stages. Use the actual input values. Inspect the two parents, notice contents and annotated tag with git log --graph and git show.',
      'release: из исходного репозитория выполните оба этапа подряд. Используйте реальные аргументы. Проверьте двух родителей merge-коммита, текст notice.txt и тег через git log --graph и git show.',
      'release: аз репозитории аввал ҳар ду марҳиларо иҷро кунед. Қиматҳои воқеии аргументҳоро гиред. Ду волиди коммити якҷошуда, матни notice.txt ва тегро бо git log --graph ва git show тафтиш кунед.',
    ),
  ],
  filename: 'release.py',
  starter:
    'from pathlib import Path\nimport subprocess\nimport sys\n\nmode, branch, tag, message = sys.argv[1:]\n# TODO\n',
  files: { 'inspect_release.py': gitDriver },
  commands: [['{python}', 'inspect_release.py']],
  cases: [
    {
      input: 'prepare|notice-east|v1.0|East gate opens at ten',
      output: 'branch|yes\nmain_unchanged|yes\nclean_main|yes',
    },
    {
      input: 'publish|notice-weekend|v1.1|Weekend timetable',
      output: 'branch|yes\nmerge|yes\ntag|yes\nclean_main|yes',
    },
    {
      input: 'release|notice-evening|v2.0|Evening shift ready',
      output: 'branch|yes\nmerge|yes\ntag|yes\nclean_main|yes',
    },
    {
      input: 'release|notice-west|v2.1|West hall open at 08:30',
      output: 'branch|yes\nmerge|yes\ntag|yes\nclean_main|yes',
    },
  ],
};

export const REMAINING_NATIVE: Record<string, NativeFinal> = { cpp, go, kotlin, typescript, git };
