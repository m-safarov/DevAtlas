'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Copy,
  Check,
  Database,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  LayoutGrid,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipForward,
  Zap,
} from 'lucide-react';
import { PageHeading } from '@/components/learning/page-heading';
import type { InterfaceLocale } from '@/lib/locale';
import {
  createInitialGitGraph,
  evaluateSqlJoin,
  EVENT_LOOP_PRESETS,
  generateSortFrames,
  gitCheckoutBranch,
  gitCommit,
  gitMergeIntoMain,
  SAMPLE_SQL_ORDERS,
  SAMPLE_SQL_USERS,
  SORT_COMPLEXITY,
  sqlJoinQuery,
  type JoinType,
  type SortAlgorithm,
} from '@/lib/visualizers/visualizer-engines';
import { useLearningStore } from '@/stores/learning-store';

type VisualizerTab = 'layout' | 'git' | 'sql' | 'event-loop' | 'sorting';

const COPY: Record<
  InterfaceLocale,
  {
    title: string;
    subtitle: string;
    tabs: Record<VisualizerTab, string>;
    copyCss: string;
    copied: string;
    reset: string;
    step: string;
    play: string;
    pause: string;
    shuffle: string;
    gitCommitBtn: string;
    gitFeatureBtn: string;
    gitMainBtn: string;
    gitMergeBtn: string;
    gitHistory: string;
    sqlUsers: string;
    sqlOrders: string;
    sqlResult: string;
    sqlRows: (n: number) => string;
    callStack: string;
    webApis: string;
    microtasks: string;
    macrotasks: string;
    consoleOut: string;
    empty: string;
    stepLabel: (cur: number, total: number) => string;
    timeLabel: string;
    spaceLabel: string;
    itemsLabel: string;
  }
> = {
  tg: {
    title: 'Визуализаторҳои интерактивӣ',
    subtitle:
      'Мавзӯъҳои душворро бо чашм бинед ва дастӣ санҷед: CSS Flexbox/Grid, Git branches, SQL JOIN, JavaScript Event Loop ва алгоритмҳои сорткунӣ.',
    tabs: {
      layout: 'Flexbox & Grid',
      git: 'Git Branches',
      sql: 'SQL JOIN',
      'event-loop': 'JS Event Loop',
      sorting: 'Алгоритмҳо',
    },
    copyCss: 'Нусхаи CSS',
    copied: 'Нусха шуд!',
    reset: 'Аз нав',
    step: 'Қадами навбатӣ',
    play: 'Иҷро',
    pause: 'Таваққуф',
    shuffle: 'Омехта кардан',
    gitCommitBtn: '+ Commit',
    gitFeatureBtn: 'Шохаи feature',
    gitMainBtn: 'Ба main гузаштан',
    gitMergeBtn: 'Merge ба main',
    gitHistory: 'Фармонҳои иҷрошуда',
    sqlUsers: 'Ҷадвали users',
    sqlOrders: 'Ҷадвали orders',
    sqlResult: 'Натиҷаи дархост',
    sqlRows: (n) => `${n} сатр`,
    callStack: 'Call Stack',
    webApis: 'Web APIs',
    microtasks: 'Microtask Queue (Promise)',
    macrotasks: 'Macrotask Queue (setTimeout)',
    consoleOut: 'Консол (Output)',
    empty: 'Холӣ',
    stepLabel: (cur, total) => `Қадами ${cur} аз ${total}`,
    timeLabel: 'Вақт',
    spaceLabel: 'Хотира',
    itemsLabel: 'Шумораи блокҳо',
  },
  ru: {
    title: 'Интерактивные визуализаторы',
    subtitle:
      'Разбирайте сложные темы наглядно: CSS Flexbox/Grid, ветки Git, SQL JOIN, JavaScript Event Loop и алгоритмы сортировки.',
    tabs: {
      layout: 'Flexbox & Grid',
      git: 'Git Ветки',
      sql: 'SQL JOIN',
      'event-loop': 'JS Event Loop',
      sorting: 'Сортировки',
    },
    copyCss: 'Копировать CSS',
    copied: 'Скопировано!',
    reset: 'Сброс',
    step: 'Следующий шаг',
    play: 'Старт',
    pause: 'Пауза',
    shuffle: 'Перемешать',
    gitCommitBtn: '+ Коммит',
    gitFeatureBtn: 'Ветка feature',
    gitMainBtn: 'Перейти в main',
    gitMergeBtn: 'Merge в main',
    gitHistory: 'История команд',
    sqlUsers: 'Таблица users',
    sqlOrders: 'Таблица orders',
    sqlResult: 'Результат запроса',
    sqlRows: (n) => `Строк: ${n}`,
    callStack: 'Call Stack',
    webApis: 'Web APIs',
    microtasks: 'Microtask Queue (Promise)',
    macrotasks: 'Macrotask Queue (setTimeout)',
    consoleOut: 'Консоль (Output)',
    empty: 'Пусто',
    stepLabel: (cur, total) => `Шаг ${cur} из ${total}`,
    timeLabel: 'Время',
    spaceLabel: 'Память',
    itemsLabel: 'Количество блоков',
  },
  en: {
    title: 'Interactive Visualizers',
    subtitle:
      'See complex CS and web concepts come alive: CSS Flexbox/Grid, Git branches, SQL JOINs, JavaScript Event Loop, and sorting algorithms.',
    tabs: {
      layout: 'Flexbox & Grid',
      git: 'Git Branches',
      sql: 'SQL JOIN',
      'event-loop': 'JS Event Loop',
      sorting: 'Sorting',
    },
    copyCss: 'Copy CSS',
    copied: 'Copied!',
    reset: 'Reset',
    step: 'Next step',
    play: 'Play',
    pause: 'Pause',
    shuffle: 'Shuffle',
    gitCommitBtn: '+ Commit',
    gitFeatureBtn: 'Switch / create feature',
    gitMainBtn: 'Switch to main',
    gitMergeBtn: 'Merge into main',
    gitHistory: 'Executed Git commands',
    sqlUsers: 'Table: users',
    sqlOrders: 'Table: orders',
    sqlResult: 'Query Result',
    sqlRows: (n) => `${n} rows`,
    callStack: 'Call Stack',
    webApis: 'Web APIs',
    microtasks: 'Microtask Queue (Promise)',
    macrotasks: 'Macrotask Queue (setTimeout)',
    consoleOut: 'Console Output',
    empty: 'Empty',
    stepLabel: (cur, total) => `Step ${cur} of ${total}`,
    timeLabel: 'Time',
    spaceLabel: 'Space',
    itemsLabel: 'Blocks',
  },
  es: {
    title: 'Visualizadores Interactivos',
    subtitle:
      'Explora conceptos complejos de forma visual: CSS Flexbox/Grid, ramas de Git, SQL JOIN, JavaScript Event Loop y algoritmos de ordenamiento.',
    tabs: {
      layout: 'Flexbox y Grid',
      git: 'Ramas Git',
      sql: 'SQL JOIN',
      'event-loop': 'JS Event Loop',
      sorting: 'Ordenamiento',
    },
    copyCss: 'Copiar CSS',
    copied: '¡Copiado!',
    reset: 'Reiniciar',
    step: 'Siguiente paso',
    play: 'Reproducir',
    pause: 'Pausar',
    shuffle: 'Mezclar',
    gitCommitBtn: '+ Commit',
    gitFeatureBtn: 'Rama feature',
    gitMainBtn: 'Ir a main',
    gitMergeBtn: 'Merge en main',
    gitHistory: 'Comandos ejecutados',
    sqlUsers: 'Tabla users',
    sqlOrders: 'Tabla orders',
    sqlResult: 'Resultado',
    sqlRows: (n) => `${n} filas`,
    callStack: 'Call Stack',
    webApis: 'Web APIs',
    microtasks: 'Cola Microtask (Promise)',
    macrotasks: 'Cola Macrotask (setTimeout)',
    consoleOut: 'Consola',
    empty: 'Vacío',
    stepLabel: (cur, total) => `Paso ${cur} de ${total}`,
    timeLabel: 'Tiempo',
    spaceLabel: 'Memoria',
    itemsLabel: 'Bloques',
  },
};

function LayoutVisualizer({ copy }: { copy: (typeof COPY)[InterfaceLocale] }) {
  const [mode, setMode] = useState<'flex' | 'grid'>('flex');
  const [direction, setDirection] = useState<'row' | 'column'>('row');
  const [justify, setJustify] = useState<'flex-start' | 'center' | 'space-between' | 'space-evenly'>('space-between');
  const [align, setAlign] = useState<'flex-start' | 'center' | 'stretch'>('center');
  const [cols, setCols] = useState<2 | 3 | 4>(3);
  const [gap, setGap] = useState<number>(12);
  const [count, setCount] = useState<number>(4);
  const [copied, setCopied] = useState(false);

  const cssCode =
    mode === 'flex'
      ? `.container {\n  display: flex;\n  flex-direction: ${direction};\n  justify-content: ${justify};\n  align-items: ${align};\n  gap: ${gap}px;\n}`
      : `.container {\n  display: grid;\n  grid-template-columns: repeat(${cols}, minmax(0, 1fr));\n  align-items: ${align};\n  gap: ${gap}px;\n}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cssCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore clipboard denial in headless */
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-4 rounded-2xl border border-border bg-card p-5 lg:col-span-5">
        <div className="flex gap-2">
          {(['flex', 'grid'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={
                'flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ' +
                (mode === m
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-muted/50 text-foreground hover:bg-muted')
              }
            >
              display: {m}
            </button>
          ))}
        </div>

        {mode === 'flex' ? (
          <>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">flex-direction</label>
              <div className="flex gap-2">
                {(['row', 'column'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDirection(d)}
                    className={
                      'flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ' +
                      (direction === d ? 'border-primary bg-primary/15 text-foreground' : 'border-border bg-background')
                    }
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">justify-content</label>
              <div className="grid grid-cols-2 gap-2">
                {(['flex-start', 'center', 'space-between', 'space-evenly'] as const).map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setJustify(j)}
                    className={
                      'rounded-lg border px-2.5 py-1.5 text-xs font-medium ' +
                      (justify === j ? 'border-primary bg-primary/15 text-foreground' : 'border-border bg-background')
                    }
                  >
                    {j}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">grid-template-columns</label>
            <div className="flex gap-2">
              {([2, 3, 4] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCols(c)}
                  className={
                    'flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ' +
                    (cols === c ? 'border-primary bg-primary/15 text-foreground' : 'border-border bg-background')
                  }
                >
                  repeat({c}, 1fr)
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-muted-foreground">align-items</label>
          <div className="flex gap-2">
            {(['flex-start', 'center', 'stretch'] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAlign(a)}
                className={
                  'flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ' +
                  (align === a ? 'border-primary bg-primary/15 text-foreground' : 'border-border bg-background')
                }
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-semibold text-muted-foreground">
            gap: {gap}px
            <input
              type="range"
              min={4}
              max={32}
              value={gap}
              onChange={(e) => setGap(Number(e.target.value))}
              className="mt-1 w-full"
            />
          </label>
          <label className="text-xs font-semibold text-muted-foreground">
            {copy.itemsLabel}: {count}
            <input
              type="range"
              min={2}
              max={6}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="mt-1 w-full"
            />
          </label>
        </div>

        <div className="rounded-xl border border-border bg-muted/40 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">CSS</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-muted"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? copy.copied : copy.copyCss}
            </button>
          </div>
          <pre className="overflow-x-auto text-xs leading-relaxed text-foreground">{cssCode}</pre>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 lg:col-span-7">
        <div
          data-testid="layout-stage"
          className="min-h-[280px] rounded-xl border-2 border-dashed border-primary/40 bg-muted/25 p-4 transition-all"
          style={
            mode === 'flex'
              ? { display: 'flex', flexDirection: direction, justifyContent: justify, alignItems: align, gap }
              : {
                  display: 'grid',
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                  alignItems: align,
                  gap,
                }
          }
        >
          {Array.from({ length: count }, (_, idx) => (
            <div
              key={idx}
              className="flex min-h-[56px] min-w-[64px] items-center justify-center rounded-xl border border-primary/40 bg-primary/15 px-4 py-3 text-sm font-bold text-foreground shadow-xs"
            >
              Item {idx + 1}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function GitVisualizer({ copy }: { copy: (typeof COPY)[InterfaceLocale] }) {
  const [graph, setGraph] = useState(createInitialGitGraph);
  const hasFeature = Boolean(graph.branches.feature);
  const canMerge = hasFeature && graph.branches.feature !== graph.branches.main;

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setGraph((s) => gitCommit(s))}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground"
        >
          <GitCommitHorizontal size={16} />
          {copy.gitCommitBtn} ({graph.head})
        </button>
        <button
          type="button"
          onClick={() => setGraph((s) => gitCheckoutBranch(s, 'feature'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-semibold hover:bg-muted"
        >
          <GitBranch size={16} />
          {copy.gitFeatureBtn}
        </button>
        <button
          type="button"
          onClick={() => setGraph((s) => gitCheckoutBranch(s, 'main'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-semibold hover:bg-muted"
        >
          {copy.gitMainBtn}
        </button>
        <button
          type="button"
          disabled={!canMerge}
          onClick={() => setGraph((s) => gitMergeIntoMain(s, 'feature'))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-sm font-semibold text-emerald-700 disabled:opacity-40 dark:text-emerald-300"
        >
          <GitMerge size={16} />
          {copy.gitMergeBtn}
        </button>
        <button
          type="button"
          onClick={() => setGraph(createInitialGitGraph())}
          className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/60 px-3 py-2 text-xs font-semibold hover:bg-muted"
        >
          <RotateCcw size={14} />
          {copy.reset}
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-muted/25 p-4">
        <svg
          width={Math.max(520, graph.commits.length * 105 + 80)}
          height={180}
          role="img"
          aria-label="Git commit graph"
          className="block"
        >
          {graph.commits.map((commit, index) => {
            const x = 56 + index * 100;
            const y = commit.lane === 0 ? 60 : 132;
            return commit.parents.map((parentId) => {
              const pIndex = graph.commits.findIndex((c) => c.id === parentId);
              if (pIndex < 0) return null;
              const px = 56 + pIndex * 100;
              const py = graph.commits[pIndex].lane === 0 ? 60 : 132;
              return (
                <path
                  key={`${parentId}-${commit.id}`}
                  d={`M ${px} ${py} C ${(px + x) / 2} ${py}, ${(px + x) / 2} ${y}, ${x} ${y}`}
                  fill="none"
                  stroke={commit.lane === 0 ? '#2563eb' : '#9333ea'}
                  strokeWidth={2.5}
                />
              );
            });
          })}

          {graph.commits.map((commit, index) => {
            const x = 56 + index * 100;
            const y = commit.lane === 0 ? 60 : 132;
            const branchTips = Object.entries(graph.branches)
              .filter(([, tip]) => tip === commit.id)
              .map(([name]) => name);
            return (
              <g key={commit.id}>
                <circle
                  cx={x}
                  cy={y}
                  r={15}
                  fill={commit.lane === 0 ? '#2563eb' : '#9333ea'}
                  stroke="#ffffff"
                  strokeWidth={2.5}
                />
                <text x={x} y={y + 4} textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700">
                  {commit.id}
                </text>
                <text x={x} y={y + 30} textAnchor="middle" fill="currentColor" fontSize="10">
                  {commit.label.slice(0, 14)}
                </text>
                {branchTips.map((name, bIdx) => (
                  <g key={name} transform={`translate(${x - 28}, ${y - 40 - bIdx * 20})`}>
                    <rect
                      width={56}
                      height={18}
                      rx={6}
                      fill={graph.head === name ? '#16a34a' : '#475569'}
                    />
                    <text x={28} y={12} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="700">
                      {graph.head === name ? `*${name}` : name}
                    </text>
                  </g>
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="rounded-xl border border-border bg-muted/30 p-3">
        <div className="mb-1.5 text-xs font-semibold text-muted-foreground">{copy.gitHistory}</div>
        <pre className="max-h-36 overflow-y-auto text-xs leading-relaxed text-foreground">
          {graph.log.map((line) => `$ ${line}`).join('\n')}
        </pre>
      </div>
    </div>
  );
}

function SqlJoinVisualizer({ copy }: { copy: (typeof COPY)[InterfaceLocale] }) {
  const [joinType, setJoinType] = useState<JoinType>('INNER');
  const rows = useMemo(() => evaluateSqlJoin(joinType), [joinType]);
  const query = useMemo(() => sqlJoinQuery(joinType), [joinType]);
  const activeUserIds = useMemo(() => new Set(rows.map((r) => r.userId).filter((v): v is number => v !== null)), [rows]);
  const activeOrderIds = useMemo(() => new Set(rows.map((r) => r.orderId).filter((v): v is number => v !== null)), [rows]);

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap gap-2">
        {(['INNER', 'LEFT', 'RIGHT', 'FULL'] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setJoinType(type)}
            className={
              'rounded-xl border px-4 py-2 text-sm font-semibold transition ' +
              (joinType === type
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-muted/40 text-foreground hover:bg-muted')
            }
          >
            {type} JOIN
          </button>
        ))}
      </div>

      <pre className="overflow-x-auto rounded-xl border border-border bg-muted/40 p-3 text-xs font-medium text-foreground">
        {query}
      </pre>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border p-3">
          <div className="mb-2 text-xs font-bold text-muted-foreground">{copy.sqlUsers}</div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-1">id</th>
                <th className="py-1">name</th>
                <th className="py-1">city</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_SQL_USERS.map((u) => (
                <tr
                  key={u.id}
                  className={activeUserIds.has(u.id) ? 'bg-emerald-500/15 font-medium' : 'opacity-45'}
                >
                  <td className="py-1">{u.id}</td>
                  <td className="py-1">{u.name}</td>
                  <td className="py-1">{u.city}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl border border-border p-3">
          <div className="mb-2 text-xs font-bold text-muted-foreground">{copy.sqlOrders}</div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-1">order_id</th>
                <th className="py-1">user_id</th>
                <th className="py-1">item</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_SQL_ORDERS.map((o) => (
                <tr
                  key={o.orderId}
                  className={activeOrderIds.has(o.orderId) ? 'bg-blue-500/15 font-medium' : 'opacity-45'}
                >
                  <td className="py-1">{o.orderId}</td>
                  <td className="py-1">{o.userId}</td>
                  <td className="py-1">{o.item}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-border p-3">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-muted-foreground">
          <span>{copy.sqlResult}</span>
          <span>{copy.sqlRows(rows.length)}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-1.5">u.id</th>
                <th className="py-1.5">u.name</th>
                <th className="py-1.5">o.order_id</th>
                <th className="py-1.5">o.item</th>
                <th className="py-1.5">o.amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={idx} className="border-b border-border/50">
                  <td className="py-1.5">{r.userId ?? <span className="italic text-amber-600">NULL</span>}</td>
                  <td className="py-1.5">{r.name ?? <span className="italic text-amber-600">NULL</span>}</td>
                  <td className="py-1.5">{r.orderId ?? <span className="italic text-amber-600">NULL</span>}</td>
                  <td className="py-1.5">{r.item ?? <span className="italic text-amber-600">NULL</span>}</td>
                  <td className="py-1.5">{r.amount ?? <span className="italic text-amber-600">NULL</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function EventLoopVisualizer({
  copy,
  locale,
}: {
  copy: (typeof COPY)[InterfaceLocale];
  locale: InterfaceLocale;
}) {
  const [presetIdx, setPresetIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const preset = EVENT_LOOP_PRESETS[presetIdx];
  const step = preset.steps[stepIdx];

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setStepIdx((s) => {
        const next = Math.min(s + 1, preset.steps.length - 1);
        if (next >= preset.steps.length - 1) setPlaying(false);
        return next;
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, preset.steps.length]);

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        {EVENT_LOOP_PRESETS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setPresetIdx(idx);
              setStepIdx(0);
              setPlaying(false);
            }}
            className={
              'rounded-xl border px-3 py-1.5 text-xs font-semibold ' +
              (presetIdx === idx ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-muted/40')
            }
          >
            {item.title[locale]}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
            {playing ? copy.pause : copy.play}
          </button>
          <button
            type="button"
            onClick={() => setStepIdx((s) => (s + 1) % preset.steps.length)}
            className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            <SkipForward size={14} />
            {copy.step}
          </button>
          <button
            type="button"
            onClick={() => {
              setStepIdx(0);
              setPlaying(false);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            <RotateCcw size={14} />
            {copy.reset}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-sm font-medium text-foreground">
        <span className="mr-2 font-bold">{copy.stepLabel(stepIdx + 1, preset.steps.length)}:</span>
        {step.note[locale]}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-border bg-muted/30 p-3 font-mono text-xs lg:col-span-5">
          {preset.code.map((line, idx) => (
            <div
              key={idx}
              className={
                'rounded px-2 py-1 ' +
                (step.line === idx ? 'bg-amber-400/25 font-bold text-foreground' : 'text-muted-foreground')
              }
            >
              {idx + 1}. {line}
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
          {(
            [
              [copy.callStack, step.callStack, 'border-blue-500/40 bg-blue-500/10'],
              [copy.webApis, step.webApis, 'border-purple-500/40 bg-purple-500/10'],
              [copy.microtasks, step.microtasks, 'border-emerald-500/40 bg-emerald-500/10'],
              [copy.macrotasks, step.macrotasks, 'border-amber-500/40 bg-amber-500/10'],
            ] as const
          ).map(([label, items, cls]) => (
            <div key={label} className={`rounded-xl border p-3 ${cls}`}>
              <div className="mb-1.5 text-xs font-bold">{label}</div>
              {items.length === 0 ? (
                <div className="text-xs text-muted-foreground">{copy.empty}</div>
              ) : (
                <ul className="space-y-1">
                  {items.map((entry, idx) => (
                    <li key={idx} className="rounded-lg bg-background/80 px-2 py-1 font-mono text-xs">
                      {entry}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-muted/40 p-3">
        <div className="mb-1 text-xs font-bold text-muted-foreground">{copy.consoleOut}</div>
        <div className="flex flex-wrap gap-2 font-mono text-xs">
          {step.consoleOutput.length === 0 ? (
            <span className="text-muted-foreground">{copy.empty}</span>
          ) : (
            step.consoleOutput.map((out, i) => (
              <span key={i} className="rounded-lg border border-border bg-background px-2.5 py-1 font-semibold">
                {out}
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

const DEFAULT_SORT_VALUES = [42, 18, 65, 29, 9, 54, 33, 71, 14, 48];

function SortingVisualizer({ copy }: { copy: (typeof COPY)[InterfaceLocale] }) {
  const [algorithm, setAlgorithm] = useState<SortAlgorithm>('bubble');
  const [seedValues, setSeedValues] = useState<number[]>(DEFAULT_SORT_VALUES);
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const frames = useMemo(() => generateSortFrames(algorithm, seedValues), [algorithm, seedValues]);
  const frame = frames[Math.min(frameIdx, frames.length - 1)];
  const complexity = SORT_COMPLEXITY[algorithm];

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setFrameIdx((i) => {
        const next = Math.min(i + 1, frames.length - 1);
        if (next >= frames.length - 1) setPlaying(false);
        return next;
      });
    }, 220);
    return () => clearTimeout(timer);
  }, [playing, frameIdx, frames.length]);

  const shuffle = () => {
    const next = Array.from({ length: 10 }, (_, idx) => ((idx * 17 + Math.floor(Math.random() * 60)) % 80) + 10);
    setSeedValues(next);
    setFrameIdx(0);
    setPlaying(false);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        {(['bubble', 'selection', 'insertion', 'quick'] as const).map((alg) => (
          <button
            key={alg}
            type="button"
            onClick={() => {
              setAlgorithm(alg);
              setFrameIdx(0);
              setPlaying(false);
            }}
            className={
              'rounded-xl border px-3 py-1.5 text-xs font-semibold capitalize ' +
              (algorithm === alg ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-muted/40')
            }
          >
            {alg} sort
          </button>
        ))}

        <span className="ml-auto rounded-lg bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
          {copy.timeLabel}: {complexity.time} · {copy.spaceLabel}: {complexity.space}
        </span>
      </div>

      <div className="flex h-56 items-end gap-2 rounded-xl border border-border bg-muted/25 p-4">
        {frame.values.map((val, idx) => {
          const isSwapped = frame.swapped.includes(idx);
          const isComparing = frame.comparing.includes(idx);
          const isSorted = frame.sorted.includes(idx);
          const barClass = isSwapped
            ? 'bg-rose-500'
            : isComparing
              ? 'bg-amber-500'
              : isSorted
                ? 'bg-emerald-500'
                : 'bg-primary/75';
          return (
            <div key={idx} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">{val}</span>
              <div
                className={`w-full rounded-t-lg transition-all duration-150 ${barClass}`}
                style={{ height: `${Math.max(18, Math.round((val / 95) * 165))}px` }}
              />
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground"
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {playing ? copy.pause : copy.play}
        </button>
        <button
          type="button"
          onClick={() => setFrameIdx((i) => Math.min(i + 1, frames.length - 1))}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
        >
          <SkipForward size={14} />
          {copy.step}
        </button>
        <button
          type="button"
          onClick={shuffle}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
        >
          <Shuffle size={14} />
          {copy.shuffle}
        </button>
        <button
          type="button"
          onClick={() => {
            setFrameIdx(0);
            setPlaying(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:bg-muted"
        >
          <RotateCcw size={14} />
          {copy.reset}
        </button>
        <span className="ml-auto text-xs font-medium tabular-nums text-muted-foreground">
          {copy.stepLabel(frameIdx + 1, frames.length)}
        </span>
      </div>
    </div>
  );
}

export function VisualizersScreen() {
  const language = useLearningStore((state) => state.language);
  const copy = COPY[language];
  const [activeTab, setActiveTab] = useState<VisualizerTab>('layout');

  const tabs: { id: VisualizerTab; icon: typeof LayoutGrid }[] = [
    { id: 'layout', icon: LayoutGrid },
    { id: 'git', icon: GitBranch },
    { id: 'sql', icon: Database },
    { id: 'event-loop', icon: Zap },
    { id: 'sorting', icon: BarChart3 },
  ];

  return (
    <div className="space-y-6 pb-10">
      <PageHeading title={copy.title} subtitle={copy.subtitle} />

      <div role="tablist" aria-label={copy.title} className="flex flex-wrap gap-2">
        {tabs.map(({ id, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={
              'inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ' +
              (activeTab === id
                ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                : 'border-border bg-card text-foreground hover:bg-muted')
            }
          >
            <Icon size={16} aria-hidden="true" />
            {copy.tabs[id]}
          </button>
        ))}
      </div>

      {activeTab === 'layout' && <LayoutVisualizer copy={copy} />}
      {activeTab === 'git' && <GitVisualizer copy={copy} />}
      {activeTab === 'sql' && <SqlJoinVisualizer copy={copy} />}
      {activeTab === 'event-loop' && <EventLoopVisualizer copy={copy} locale={language} />}
      {activeTab === 'sorting' && <SortingVisualizer copy={copy} />}
    </div>
  );
}
