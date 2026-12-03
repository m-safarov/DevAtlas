export type JoinType = 'INNER' | 'LEFT' | 'RIGHT' | 'FULL';

export type SqlUserRow = { id: number; name: string; city: string };
export type SqlOrderRow = { orderId: number; userId: number; item: string; amount: number };

export type SqlJoinResultRow = {
  userId: number | null;
  name: string | null;
  city: string | null;
  orderId: number | null;
  item: string | null;
  amount: number | null;
  matched: boolean;
};

export const SAMPLE_SQL_USERS: SqlUserRow[] = [
  { id: 1, name: 'Алишер', city: 'Душанбе' },
  { id: 2, name: 'Мадина', city: 'Хуҷанд' },
  { id: 3, name: 'Фарҳод', city: 'Бохтар' },
  { id: 4, name: 'Зарина', city: 'Кӯлоб' },
];

export const SAMPLE_SQL_ORDERS: SqlOrderRow[] = [
  { orderId: 101, userId: 1, item: 'Ноутбук', amount: 6500 },
  { orderId: 102, userId: 1, item: 'Муш', amount: 180 },
  { orderId: 103, userId: 2, item: 'Монитор', amount: 2400 },
  { orderId: 104, userId: 5, item: 'Клавиатура', amount: 420 },
];

export function evaluateSqlJoin(
  joinType: JoinType,
  users: readonly SqlUserRow[] = SAMPLE_SQL_USERS,
  orders: readonly SqlOrderRow[] = SAMPLE_SQL_ORDERS,
): SqlJoinResultRow[] {
  const rows: SqlJoinResultRow[] = [];
  const matchedOrderIds = new Set<number>();

  for (const user of users) {
    const userOrders = orders.filter((order) => order.userId === user.id);
    if (userOrders.length > 0) {
      for (const order of userOrders) {
        matchedOrderIds.add(order.orderId);
        rows.push({
          userId: user.id,
          name: user.name,
          city: user.city,
          orderId: order.orderId,
          item: order.item,
          amount: order.amount,
          matched: true,
        });
      }
    } else if (joinType === 'LEFT' || joinType === 'FULL') {
      rows.push({
        userId: user.id,
        name: user.name,
        city: user.city,
        orderId: null,
        item: null,
        amount: null,
        matched: false,
      });
    }
  }

  if (joinType === 'RIGHT' || joinType === 'FULL') {
    for (const order of orders) {
      if (!matchedOrderIds.has(order.orderId)) {
        rows.push({
          userId: null,
          name: null,
          city: null,
          orderId: order.orderId,
          item: order.item,
          amount: order.amount,
          matched: false,
        });
      }
    }
  }

  return rows;
}

export function sqlJoinQuery(joinType: JoinType): string {
  const clause = joinType === 'FULL' ? 'FULL OUTER JOIN' : `${joinType} JOIN`;
  return `SELECT u.id, u.name, o.order_id, o.item, o.amount\nFROM users u\n${clause} orders o ON u.id = o.user_id;`;
}

export type GitCommit = {
  id: string;
  label: string;
  branch: string;
  parents: string[];
  lane: number;
};

export type GitGraphState = {
  commits: GitCommit[];
  branches: Record<string, string>;
  head: string;
  log: string[];
};

export function createInitialGitGraph(): GitGraphState {
  return {
    commits: [
      { id: 'c1', label: 'init project', branch: 'main', parents: [], lane: 0 },
      { id: 'c2', label: 'add header', branch: 'main', parents: ['c1'], lane: 0 },
    ],
    branches: { main: 'c2' },
    head: 'main',
    log: ['git init', 'git commit -m "init project"', 'git commit -m "add header"'],
  };
}

export function gitCommit(state: GitGraphState, message?: string): GitGraphState {
  const nextNum = state.commits.length + 1;
  const id = `c${nextNum}`;
  const parentId = state.branches[state.head];
  const lane = state.head === 'main' ? 0 : 1;
  const label = message?.trim() || `${state.head} change #${nextNum}`;
  return {
    commits: [...state.commits, { id, label, branch: state.head, parents: parentId ? [parentId] : [], lane }],
    branches: { ...state.branches, [state.head]: id },
    head: state.head,
    log: [...state.log, `git commit -m "${label}"`],
  };
}

export function gitCheckoutBranch(state: GitGraphState, branchName: string): GitGraphState {
  if (state.branches[branchName]) {
    return {
      ...state,
      head: branchName,
      log: [...state.log, `git switch ${branchName}`],
    };
  }
  const currentTip = state.branches[state.head];
  return {
    ...state,
    branches: { ...state.branches, [branchName]: currentTip },
    head: branchName,
    log: [...state.log, `git switch -c ${branchName}`],
  };
}

export function gitMergeIntoMain(state: GitGraphState, sourceBranch: string): GitGraphState {
  const sourceTip = state.branches[sourceBranch];
  const mainTip = state.branches.main;
  if (!sourceTip || !mainTip || sourceTip === mainTip) return state;
  const nextNum = state.commits.length + 1;
  const id = `c${nextNum}`;
  return {
    commits: [
      ...state.commits,
      {
        id,
        label: `merge ${sourceBranch}`,
        branch: 'main',
        parents: [mainTip, sourceTip],
        lane: 0,
      },
    ],
    branches: { ...state.branches, main: id },
    head: 'main',
    log: [...state.log, `git switch main`, `git merge ${sourceBranch}`],
  };
}

export type EventLoopStep = {
  line: number;
  callStack: string[];
  webApis: string[];
  microtasks: string[];
  macrotasks: string[];
  consoleOutput: string[];
  note: { tg: string; ru: string; en: string; es: string };
};

export type EventLoopPreset = {
  id: 'promise-timeout' | 'nested-microtask';
  title: { tg: string; ru: string; en: string; es: string };
  code: string[];
  steps: EventLoopStep[];
};

export const EVENT_LOOP_PRESETS: EventLoopPreset[] = [
  {
    id: 'promise-timeout',
    title: {
      tg: 'Promise.then бар зидди setTimeout',
      ru: 'Promise.then против setTimeout',
      en: 'Promise.then vs setTimeout',
      es: 'Promise.then vs setTimeout',
    },
    code: [
      "console.log('1: start');",
      "setTimeout(() => console.log('2: timeout'), 0);",
      "Promise.resolve().then(() => console.log('3: promise'));",
      "console.log('4: end');",
    ],
    steps: [
      {
        line: 0,
        callStack: ['main()', "console.log('1: start')"],
        webApis: [],
        microtasks: [],
        macrotasks: [],
        consoleOutput: ['1: start'],
        note: {
          tg: 'Коди синхронӣ дар Call Stack фавран иҷро мешавад.',
          ru: 'Синхронный код сразу выполняется в Call Stack.',
          en: 'Synchronous code executes immediately on the Call Stack.',
          es: 'El código síncrono se ejecuta de inmediato en la Call Stack.',
        },
      },
      {
        line: 1,
        callStack: ['main()', 'setTimeout(..., 0)'],
        webApis: ['Timer (0ms) -> timeout cb'],
        microtasks: [],
        macrotasks: ["() => console.log('2: timeout')"],
        consoleOutput: ['1: start'],
        note: {
          tg: 'setTimeout таймерро ба Web APIs месупорад ва callback ба навбати Macrotask меравад.',
          ru: 'setTimeout передаёт таймер в Web APIs, а колбэк попадает в очередь Macrotask.',
          en: 'setTimeout registers a Web API timer; its callback enters the Macrotask queue.',
          es: 'setTimeout registra el temporizador en Web APIs y el callback pasa a Macrotask.',
        },
      },
      {
        line: 2,
        callStack: ['main()', 'Promise.resolve().then(...)'],
        webApis: [],
        microtasks: ["() => console.log('3: promise')"],
        macrotasks: ["() => console.log('2: timeout')"],
        consoleOutput: ['1: start'],
        note: {
          tg: 'Promise.then ба навбати Microtask меафтад (аввалияти баландтар аз setTimeout).',
          ru: 'Promise.then попадает в очередь Microtask (приоритет выше, чем у setTimeout).',
          en: 'Promise.then schedules its handler in the Microtask queue (higher priority than setTimeout).',
          es: 'Promise.then coloca el callback en la cola Microtask (mayor prioridad que setTimeout).',
        },
      },
      {
        line: 3,
        callStack: ['main()', "console.log('4: end')"],
        webApis: [],
        microtasks: ["() => console.log('3: promise')"],
        macrotasks: ["() => console.log('2: timeout')"],
        consoleOutput: ['1: start', '4: end'],
        note: {
          tg: 'Сатри охирини синхронӣ иҷро мешавад ва Call Stack холӣ мегардад.',
          ru: 'Выполняется последняя синхронная строка, затем Call Stack очищается.',
          en: 'The last synchronous line runs and the Call Stack becomes empty.',
          es: 'Se ejecuta la última línea síncrona y se vacía la Call Stack.',
        },
      },
      {
        line: 2,
        callStack: ["microtask: console.log('3: promise')"],
        webApis: [],
        microtasks: [],
        macrotasks: ["() => console.log('2: timeout')"],
        consoleOutput: ['1: start', '4: end', '3: promise'],
        note: {
          tg: 'Event Loop аввал ҲАМАИ Microtask-ҳоро то охир иҷро мекунад!',
          ru: 'Event Loop сначала полностью очищает очередь Microtask!',
          en: 'The Event Loop drains ALL Microtasks before touching any Macrotask!',
          es: '¡El Event Loop vacía primero TODAS las Microtasks antes de cualquier Macrotask!',
        },
      },
      {
        line: 1,
        callStack: ["macrotask: console.log('2: timeout')"],
        webApis: [],
        microtasks: [],
        macrotasks: [],
        consoleOutput: ['1: start', '4: end', '3: promise', '2: timeout'],
        note: {
          tg: 'Танҳо баъди холӣ шудани Microtask навбат ба Macrotask (setTimeout) мерасад.',
          ru: 'Только после пустой очереди Microtask выполняется Macrotask (setTimeout).',
          en: 'Only after Microtasks are empty does the Macrotask (setTimeout) execute.',
          es: 'Solo después de vaciar las Microtasks se ejecuta la Macrotask (setTimeout).',
        },
      },
    ],
  },
  {
    id: 'nested-microtask',
    title: {
      tg: 'Microtask дохили Microtask',
      ru: 'Вложенный Microtask',
      en: 'Nested Microtask Chain',
      es: 'Cadena de Microtasks',
    },
    code: [
      "setTimeout(() => console.log('T1'), 0);",
      "Promise.resolve().then(() => {",
      "  console.log('P1');",
      "  Promise.resolve().then(() => console.log('P2'));",
      '});',
      "console.log('Sync');",
    ],
    steps: [
      {
        line: 0,
        callStack: ['main()', 'setTimeout(T1, 0)'],
        webApis: ['Timer (0ms) -> T1'],
        microtasks: [],
        macrotasks: ['T1'],
        consoleOutput: [],
        note: {
          tg: 'T1 ба навбати Macrotask фиристода мешавад.',
          ru: 'T1 ставится в очередь Macrotask.',
          en: 'T1 is queued into the Macrotask queue.',
          es: 'T1 entra en la cola Macrotask.',
        },
      },
      {
        line: 1,
        callStack: ['main()', 'Promise.then(P1)'],
        webApis: [],
        microtasks: ['P1'],
        macrotasks: ['T1'],
        consoleOutput: [],
        note: {
          tg: 'P1 ба навбати Microtask илова мешавад.',
          ru: 'P1 добавляется в очередь Microtask.',
          en: 'P1 is added to the Microtask queue.',
          es: 'P1 se agrega a la cola Microtask.',
        },
      },
      {
        line: 5,
        callStack: ['main()', "console.log('Sync')"],
        webApis: [],
        microtasks: ['P1'],
        macrotasks: ['T1'],
        consoleOutput: ['Sync'],
        note: {
          tg: 'Sync аввалин шуда чоп мешавад.',
          ru: 'Sync выводится первым.',
          en: 'Sync logs first.',
          es: 'Sync se imprime primero.',
        },
      },
      {
        line: 2,
        callStack: ['microtask: P1'],
        webApis: [],
        microtasks: ['P2'],
        macrotasks: ['T1'],
        consoleOutput: ['Sync', 'P1'],
        note: {
          tg: 'P1 иҷро шуда, Microtask-и нави P2-ро ба ҳамон навбат илова мекунад.',
          ru: 'P1 выполняется и добавляет новый Microtask P2 в ту же очередь.',
          en: 'P1 runs and queues another Microtask P2 before T1 gets a turn.',
          es: 'P1 se ejecuta y encola otra Microtask P2 antes de T1.',
        },
      },
      {
        line: 3,
        callStack: ['microtask: P2'],
        webApis: [],
        microtasks: [],
        macrotasks: ['T1'],
        consoleOutput: ['Sync', 'P1', 'P2'],
        note: {
          tg: 'P2 низ ПЕШ аз T1 иҷро мешавад, чунки Microtask-ҳо то охир холӣ мешаванд.',
          ru: 'P2 тоже выполняется ДО T1, так как Microtask-очередь дренируется полностью.',
          en: 'P2 also runs BEFORE T1 because newly added microtasks drain in the same turn.',
          es: 'P2 también corre ANTES de T1 porque la cola Microtask se vacía por completo.',
        },
      },
      {
        line: 0,
        callStack: ['macrotask: T1'],
        webApis: [],
        microtasks: [],
        macrotasks: [],
        consoleOutput: ['Sync', 'P1', 'P2', 'T1'],
        note: {
          tg: 'Дар охир T1 иҷро мешавад.',
          ru: 'В самом конце выполняется T1.',
          en: 'Finally, T1 executes.',
          es: 'Al final se ejecuta T1.',
        },
      },
    ],
  },
];

export type SortAlgorithm = 'bubble' | 'insertion' | 'selection' | 'quick';

export type SortFrame = {
  values: number[];
  comparing: number[];
  swapped: number[];
  sorted: number[];
};

export function generateSortFrames(algorithm: SortAlgorithm, input: readonly number[]): SortFrame[] {
  const arr = [...input];
  const frames: SortFrame[] = [{ values: [...arr], comparing: [], swapped: [], sorted: [] }];
  const sortedSet = new Set<number>();

  const push = (comparing: number[] = [], swapped: number[] = []) => {
    frames.push({
      values: [...arr],
      comparing,
      swapped,
      sorted: [...sortedSet],
    });
  };

  if (algorithm === 'bubble') {
    for (let i = 0; i < arr.length; i++) {
      for (let j = 0; j < arr.length - i - 1; j++) {
        push([j, j + 1]);
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
          push([], [j, j + 1]);
        }
      }
      sortedSet.add(arr.length - i - 1);
      push();
    }
  } else if (algorithm === 'selection') {
    for (let i = 0; i < arr.length; i++) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j++) {
        push([minIdx, j]);
        if (arr[j] < arr[minIdx]) minIdx = j;
      }
      if (minIdx !== i) {
        [arr[i], arr[minIdx]] = [arr[minIdx], arr[i]];
        push([], [i, minIdx]);
      }
      sortedSet.add(i);
      push();
    }
  } else if (algorithm === 'insertion') {
    sortedSet.add(0);
    for (let i = 1; i < arr.length; i++) {
      let j = i;
      while (j > 0) {
        push([j - 1, j]);
        if (arr[j - 1] > arr[j]) {
          [arr[j - 1], arr[j]] = [arr[j], arr[j - 1]];
          push([], [j - 1, j]);
          j--;
        } else {
          break;
        }
      }
      for (let k = 0; k <= i; k++) sortedSet.add(k);
      push();
    }
  } else {
    const quickSort = (low: number, high: number) => {
      if (low >= high) {
        if (low >= 0 && low < arr.length) sortedSet.add(low);
        return;
      }
      const pivot = arr[high];
      let i = low;
      for (let j = low; j < high; j++) {
        push([j, high]);
        if (arr[j] < pivot) {
          if (i !== j) {
            [arr[i], arr[j]] = [arr[j], arr[i]];
            push([], [i, j]);
          }
          i++;
        }
      }
      if (i !== high) {
        [arr[i], arr[high]] = [arr[high], arr[i]];
        push([], [i, high]);
      }
      sortedSet.add(i);
      push();
      quickSort(low, i - 1);
      quickSort(i + 1, high);
    };
    quickSort(0, arr.length - 1);
    for (let k = 0; k < arr.length; k++) sortedSet.add(k);
    push();
  }

  return frames;
}

export const SORT_COMPLEXITY: Record<SortAlgorithm, { time: string; space: string }> = {
  bubble: { time: 'O(n²)', space: 'O(1)' },
  selection: { time: 'O(n²)', space: 'O(1)' },
  insertion: { time: 'O(n²) / O(n) best', space: 'O(1)' },
  quick: { time: 'O(n log n) avg', space: 'O(log n)' },
};
