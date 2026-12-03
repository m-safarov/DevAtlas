'use client';

import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, RotateCcw, Smartphone, Sparkles } from 'lucide-react';
import type { InterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';

export type FlashcardItem = {
  id: string;
  track: 'frontend' | 'backend' | 'ai' | 'career';
  front: Record<InterfaceLocale, string>;
  back: Record<InterfaceLocale, string>;
};

const T = (tg: string, ru: string, en: string, es: string): Record<InterfaceLocale, string> => ({
  tg,
  ru,
  en,
  es,
});

export const QUICK_FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-js-event-loop',
    track: 'frontend',
    front: T(
      'Дар JavaScript аввал Promise.then иҷро мешавад ё setTimeout(..., 0)?',
      'Что выполнится раньше в JavaScript: Promise.then или setTimeout(..., 0)?',
      'In JavaScript, which runs first: Promise.then or setTimeout(..., 0)?',
      'En JavaScript, ¿qué se ejecuta primero: Promise.then o setTimeout(..., 0)?',
    ),
    back: T(
      'Promise.then (Microtask Queue) ҳамеша пеш аз setTimeout (Macrotask Queue) иҷро мешавад.',
      'Promise.then (очередь Microtask) всегда выполняется раньше setTimeout (Macrotask).',
      'Promise.then (Microtask queue) always drains before setTimeout (Macrotask queue).',
      'Promise.then (cola Microtask) siempre se vacía antes que setTimeout (Macrotask).',
    ),
  },
  {
    id: 'fc-css-flex-grid',
    track: 'frontend',
    front: T(
      'Фарқи асосии CSS Flexbox ва CSS Grid дар чист?',
      'В чём главное отличие CSS Flexbox от CSS Grid?',
      'What is the core difference between CSS Flexbox and CSS Grid?',
      '¿Cuál es la diferencia principal entre CSS Flexbox y CSS Grid?',
    ),
    back: T(
      'Flexbox барои як самт (сатр ё сутун) аст; Grid барои ҷадвали дученака (ҳам сатр, ҳам сутун) дар як вақт.',
      'Flexbox работает в одном измерении (строка или колонка), а Grid управляет сеткой в двух измерениях сразу.',
      'Flexbox is one-dimensional (row OR column); Grid is two-dimensional (rows AND columns together).',
      'Flexbox es unidimensional (fila o columna) y Grid es bidimensional (filas y columnas a la vez).',
    ),
  },
  {
    id: 'fc-react-key',
    track: 'frontend',
    front: T(
      'Чаро дар рӯйхати React истифодаи index ҳамчун key хатарнок аст?',
      'Почему использовать index массива как key в списках React рискованно?',
      'Why is using the array index as a React list key risky?',
      '¿Por qué es riesgoso usar el índice del array como key en React?',
    ),
    back: T(
      'Ҳангоми тағйир ё ҳазфи элемент index иваз мешавад ва state-и компонентҳо ба элементи нодуруст мечаспад.',
      'При вставке, сортировке или удалении индексы сдвигаются, и локальный state привязывается не к тому элементу.',
      'When items are inserted, sorted, or removed, indices shift and React reuses state on the wrong item.',
      'Al insertar, ordenar o borrar elementos, los índices cambian y el estado se asocia al elemento incorrecto.',
    ),
  },
  {
    id: 'fc-sql-left-join',
    track: 'backend',
    front: T(
      'LEFT JOIN аз INNER JOIN чӣ фарқ дорад?',
      'Чем LEFT JOIN отличается от INNER JOIN?',
      'How does LEFT JOIN differ from INNER JOIN?',
      '¿En qué se diferencia LEFT JOIN de INNER JOIN?',
    ),
    back: T(
      'INNER JOIN фақат сатрҳои мувофиқро мебарорад; LEFT JOIN ҳамаи сатрҳои ҷадвали чапро нигоҳ медорад (ҷои холӣ = NULL).',
      'INNER JOIN возвращает только совпадения; LEFT JOIN сохраняет все строки левой таблицы (без пары — NULL).',
      'INNER JOIN returns only matching rows; LEFT JOIN keeps all rows from the left table, filling unmatched right columns with NULL.',
      'INNER JOIN devuelve solo coincidencias; LEFT JOIN conserva todas las filas izquierdas con NULL si no hay pareja.',
    ),
  },
  {
    id: 'fc-http-status',
    track: 'backend',
    front: T(
      'Фарқи HTTP 401 ва HTTP 403 чист?',
      'В чём разница между HTTP 401 и HTTP 403?',
      'What is the difference between HTTP 401 and HTTP 403?',
      '¿Cuál es la diferencia entre HTTP 401 y HTTP 403?',
    ),
    back: T(
      '401 = корбар ворид нашудааст (Unauthorized); 403 = ворид шудааст, вале ҳуқуқи дастрасӣ надорад (Forbidden).',
      '401 — пользователь не аутентифицирован; 403 — личность известна, но прав на ресурс нет.',
      '401 means unauthenticated (not signed in); 403 means authenticated but lacking permission (Forbidden).',
      '401 indica falta de autenticación; 403 indica que el usuario está autenticado pero sin permisos.',
    ),
  },
  {
    id: 'fc-git-merge-rebase',
    track: 'backend',
    front: T(
      'Кай git merge аз git rebase бехатартар аст?',
      'Когда git merge безопаснее, чем git rebase?',
      'When is git merge safer than git rebase?',
      '¿Cuándo es más seguro git merge que git rebase?',
    ),
    back: T(
      'Дар шохаҳои умумӣ (shared branch), чунки merge таърихи коммитҳои аллакай push-шударо дубора наменависад.',
      'На общих ветках команды, потому что merge не переписывает историю уже опубликованных коммитов.',
      'On shared branches, because merge preserves published commit history without rewriting SHAs.',
      'En ramas compartidas, porque merge no reescribe el historial de commits ya publicados.',
    ),
  },
  {
    id: 'fc-ai-rag',
    track: 'ai',
    front: T(
      'RAG (Retrieval-Augmented Generation) чист ва кадом мушкилро ҳал мекунад?',
      'Что такое RAG и какую проблему LLM он решает?',
      'What is RAG and what LLM limitation does it solve?',
      '¿Qué es RAG y qué problema de los LLM resuelve?',
    ),
    back: T(
      'Пеш аз ҷавоб додан ҳуҷҷатҳои дақиқро ҷустуҷӯ карда ба контекст мегузорад, то галлютсинатсия кам шавад ва дониши нав истифода гардад.',
      'Подгружает релевантные фрагменты актуальных документов в контекст до генерации, снижая галлюцинации.',
      'It retrieves relevant up-to-date source snippets into context before generation, grounding answers and reducing hallucinations.',
      'Recupera fragmentos actuales y relevantes en el contexto antes de generar, reduciendo alucinaciones.',
    ),
  },
  {
    id: 'fc-ai-prompt-verify',
    track: 'ai',
    front: T(
      'Пеш аз қабули коди навиштаи AI чӣ кор кардан ҳатмист?',
      'Что обязательно сделать перед принятием кода, написанного ИИ?',
      'What must you always verify before accepting AI-generated code?',
      '¿Qué debes comprobar siempre antes de aceptar código generado por IA?',
    ),
    back: T(
      'Diff-ро хондан, тест/typecheck/build иҷро кардан ва санҷидан, ки сиррҳо ё файлҳои бегона тағйир наёфтаанд.',
      'Проверить git diff, прогнать тесты/typecheck/build и убедиться, что не затронуты лишние файлы и секреты.',
      'Review the diff, run typecheck/tests/build, and confirm no unintended files or secrets were touched.',
      'Revisar el diff, ejecutar tests/typecheck/build y verificar que no se tocaron archivos ni secretos ajenos.',
    ),
  },
  {
    id: 'fc-career-star',
    track: 'career',
    front: T(
      'Усули STAR дар мусоҳибаи корӣ чӣ маъно дорад?',
      'Что означает метод STAR на собеседовании?',
      'What does the STAR method stand for in job interviews?',
      '¿Qué significa el método STAR en entrevistas?',
    ),
    back: T(
      'Situation (Вазъият) → Task (Вазифа) → Action (Амали ту) → Result (Натиҷаи андозашаванда).',
      'Situation (Ситуация) → Task (Задача) → Action (Твои действия) → Result (Измеримый результат).',
      'Situation → Task → Action → Result (with concrete measurable impact).',
      'Situación → Tarea → Acción → Resultado medible.',
    ),
  },
  {
    id: 'fc-career-scope',
    track: 'career',
    front: T(
      'Чӣ тавр дар фриланс аз «тағйирҳои беохири ройгон» (scope creep) муҳофизат кунӣ?',
      'Как защититься от бесконечных бесплатных правок (scope creep) на фрилансе?',
      'How do you prevent scope creep in freelance projects?',
      '¿Cómo evitar el scope creep en proyectos freelance?',
    ),
    back: T(
      'Пеш аз кор рӯйхати хаттии натиҷаҳо (ТЗ), шумораи правкаҳо ва нархи корҳои иловагиро мувофиқа кунед.',
      'Фиксируйте письменный объём работ (ТЗ), число включённых итераций и оценку допзадач до старта.',
      'Agree in writing on deliverables, included revision rounds, and a change-request rate before starting.',
      'Define por escrito entregables, rondas de revisión incluidas y tarifa de cambios antes de empezar.',
    ),
  },
];

const COPY: Record<
  InterfaceLocale,
  {
    badge: string;
    title: string;
    subtitle: string;
    all: string;
    frontend: string;
    backend: string;
    ai: string;
    career: string;
    reveal: string;
    repeat: string;
    known: string;
    doneTitle: string;
    doneBody: (known: number, total: number) => string;
    restart: string;
    cardOf: (cur: number, total: number) => string;
  }
> = {
  tg: {
    badge: 'РЕЖИМИ 5-ДАҚИҚАӢ ДАР ТЕЛЕФОН',
    title: 'Карточкаҳои тез барои такрор (Spaced Repetition)',
    subtitle: 'Дар роҳ ё танаффус дар 5 дақиқа дониши калидиро мустаҳкам кунед.',
    all: 'Ҳама',
    frontend: 'Frontend',
    backend: 'Backend & SQL',
    ai: 'AI',
    career: 'Касб & Фриланс',
    reveal: 'Дидани ҷавоб',
    repeat: 'Боз такрор',
    known: 'Ёд гирифтам ✓',
    doneTitle: 'Сессияи 5-дақиқаӣ анҷом ёфт!',
    doneBody: (k, total) => `Шумо ${k} аз ${total} карточкаро бо боварӣ ҷавоб додед.`,
    restart: 'Аз нав сар кардан',
    cardOf: (cur, total) => `Карточка ${cur} / ${total}`,
  },
  ru: {
    badge: 'РЕЖИМ «5 МИНУТ В ТЕЛЕФОНЕ»',
    title: 'Быстрые флеш-карточки для повторения',
    subtitle: 'Закрепляйте ключевые концепции в дороге за 5 минут по принципу интервального повторения.',
    all: 'Все темы',
    frontend: 'Frontend',
    backend: 'Backend & SQL',
    ai: 'ИИ',
    career: 'Карьера и фриланс',
    reveal: 'Показать ответ',
    repeat: 'Повторить ещё',
    known: 'Знаю ✓',
    doneTitle: '5-минутная тренировка завершена!',
    doneBody: (k, total) => `Уверенных ответов: ${k} из ${total}.`,
    restart: 'Пройти ещё раз',
    cardOf: (cur, total) => `Карточка ${cur} / ${total}`,
  },
  en: {
    badge: '5-MINUTE MOBILE QUICK DRILL',
    title: 'Spaced-Repetition Flashcards',
    subtitle: 'Review core concepts anywhere in 5 minutes with active recall.',
    all: 'All topics',
    frontend: 'Frontend',
    backend: 'Backend & SQL',
    ai: 'AI',
    career: 'Career & Freelance',
    reveal: 'Reveal answer',
    repeat: 'Review again',
    known: 'Got it ✓',
    doneTitle: '5-Minute Drill Complete!',
    doneBody: (k, total) => `You confidently recalled ${k} of ${total} flashcards.`,
    restart: 'Restart drill',
    cardOf: (cur, total) => `Card ${cur} / ${total}`,
  },
  es: {
    badge: 'MODO 5 MINUTOS EN MÓVIL',
    title: 'Tarjetas de repaso rápido',
    subtitle: 'Refuerza conceptos clave en 5 minutos con recuerdo activo.',
    all: 'Todos',
    frontend: 'Frontend',
    backend: 'Backend y SQL',
    ai: 'IA',
    career: 'Carrera',
    reveal: 'Ver respuesta',
    repeat: 'Repetir',
    known: 'Lo sé ✓',
    doneTitle: '¡Sesión de 5 minutos completada!',
    doneBody: (k, total) => `Dominaste ${k} de ${total} tarjetas.`,
    restart: 'Reiniciar',
    cardOf: (cur, total) => `Tarjeta ${cur} / ${total}`,
  },
};

export function QuickFlashcardsDrill() {
  const language = useLearningStore((s) => s.language);
  const copy = COPY[language];
  const [track, setTrack] = useState<'all' | FlashcardItem['track']>('all');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [knownCount, setKnownCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(300);

  const cards = useMemo(
    () => (track === 'all' ? QUICK_FLASHCARDS : QUICK_FLASHCARDS.filter((c) => c.track === track)),
    [track],
  );
  const finished = index >= cards.length;
  const activeCard = cards[index];

  useEffect(() => {
    if (finished || secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [finished, secondsLeft]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  function reset(nextTrack = track) {
    setTrack(nextTrack);
    setIndex(0);
    setRevealed(false);
    setKnownCount(0);
    setSecondsLeft(300);
  }

  function advance(known: boolean) {
    if (known) setKnownCount((c) => c + 1);
    setRevealed(false);
    setIndex((i) => i + 1);
  }

  return (
    <section
      aria-label={copy.title}
      className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--depth-1)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="mb-1 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-primary">
            <Smartphone size={14} aria-hidden="true" />
            {copy.badge}
          </p>
          <h2 className="m-0 text-lg font-semibold text-foreground">{copy.title}</h2>
          <p className="m-0 mt-0.5 text-xs text-muted-foreground">{copy.subtitle}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/50 px-3 py-1.5 font-mono text-xs font-bold tabular-nums">
          <Clock size={14} aria-hidden="true" />
          {mm}:{ss}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['all', 'frontend', 'backend', 'ai', 'career'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => reset(t)}
            className={
              'rounded-xl border px-3 py-1.5 text-xs font-semibold transition ' +
              (track === t
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-muted/40 text-foreground hover:bg-muted')
            }
          >
            {copy[t]}
          </button>
        ))}
      </div>

      {finished ? (
        <div className="space-y-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-5 text-center">
          <CheckCircle2 size={28} className="mx-auto text-emerald-600" aria-hidden="true" />
          <h3 className="m-0 text-base font-bold text-foreground">{copy.doneTitle}</h3>
          <p className="m-0 text-sm text-muted-foreground">{copy.doneBody(knownCount, cards.length)}</p>
          <button
            type="button"
            onClick={() => reset(track)}
            className="button primary inline-flex items-center gap-1.5 text-xs"
          >
            <RotateCcw size={14} aria-hidden="true" />
            {copy.restart}
          </button>
        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-border bg-muted/25 p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>{copy.cardOf(index + 1, cards.length)}</span>
            <span className="inline-flex items-center gap-1 text-primary">
              <Sparkles size={13} aria-hidden="true" />
              {knownCount} ✓
            </span>
          </div>

          <p className="m-0 text-base font-semibold leading-relaxed text-foreground">
            {activeCard.front[language]}
          </p>

          {revealed ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-primary/30 bg-primary/10 p-3.5 text-sm leading-relaxed text-foreground">
                {activeCard.back[language]}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => advance(false)}
                  className="button subtle flex-1 text-xs"
                >
                  {copy.repeat}
                </button>
                <button
                  type="button"
                  onClick={() => advance(true)}
                  className="button primary flex-1 text-xs"
                >
                  {copy.known}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="button primary w-full text-sm"
            >
              {copy.reveal}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
