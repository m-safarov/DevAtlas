// @vitest-environment node
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';
import { REMAINING_BROWSER } from '@/content/projects/remaining-browser';

// Independently executable reference submissions are test fixtures; the lesson only receives starters and data.
const solutions: Record<string, { solution: string; from: string; to: string }> = {
  'javascript-1/portions': {
    solution: `function solve(recipe, guests) {
  return recipe.map(([name, grams]) => [name, grams * guests]);
}`,
    from: '  return recipe.map(([name, grams]) => [name, grams * guests]);',
    to: '  return recipe.map(([name, grams]) => [name, grams + guests]);',
  },
  'javascript-1/packs': {
    solution: `function solve(needed, stock, pack, price) {
  const count = Math.ceil(Math.max(0, needed - stock) / pack);
  return [count, count * price];
}`,
    from: '  const count = Math.ceil(Math.max(0, needed - stock) / pack);',
    to: '  const count = Math.floor(Math.max(0, needed - stock) / pack);',
  },
  'javascript-1/order': {
    solution: `function solve(rows, guests) {
  const buy = [];
  let cents = 0;
  for (const [name, per, stock, pack, price] of rows) {
    const n = Math.ceil(Math.max(0, per * guests - stock) / pack);
    if (n) {
      buy.push([name, n]);
      cents += n * price;
    }
  }
  return { buy, cents };
}`,
    from: '    const n = Math.ceil(Math.max(0, per * guests - stock) / pack);',
    to: '    const n = Math.floor(Math.max(0, per * guests - stock) / pack);',
  },
  'javascript-2/deduplicate': {
    solution: `function solve(events) {
  const seen = new Set();
  return events.filter(([id]) => {
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}`,
    from: '    if (seen.has(id)) return false;',
    to: '    if (seen.has(id)) return true;',
  },
  'javascript-2/roster': {
    solution: `function solve(actions) {
  const active = new Set();
  for (const [a, p] of actions) {
    if (a === 'join') active.add(p);
    else active.delete(p);
  }
  return [...active];
}`,
    from: '    else active.delete(p);',
    to: '    else active.has(p);',
  },
  'javascript-2/seating': {
    solution: `function solve(events, seats) {
  const seen = new Set(),
    queue = new Set();
  for (const [id, a, p] of events) {
    if (seen.has(id)) continue;
    seen.add(id);
    if (a === 'join') queue.add(p);
    else queue.delete(p);
  }
  const names = [...queue];
  return { admitted: names.slice(0, seats), waiting: names.slice(seats) };
}`,
    from: '    if (seen.has(id)) continue;\n    seen.add(id);',
    to: '    seen.add(id);',
  },
  'algorithms/merge': {
    solution: `function solve(blocked) {
  const out = [];
  for (const [a, b] of [...blocked].sort((x, y) => x[0] - y[0])) {
    const last = out.at(-1);
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}`,
    from: '    if (last && a <= last[1]) last[1] = Math.max(last[1], b);',
    to: '    if (last && a < last[1]) last[1] = Math.max(last[1], b);',
  },
  'algorithms/gap': {
    solution: `function solve(blocked, duration, end) {
  let at = 0;
  for (const [a, b] of blocked) {
    if (a - at >= duration) return at;
    at = b;
  }
  return end - at >= duration ? at : null;
}`,
    from: '  return end - at >= duration ? at : null;',
    to: '  return false ? at : null;',
  },
  'algorithms/allocate': {
    solution: `function solve(blocked, requests, end) {
  const occupied = [...blocked],
    out = [];
  for (const [name, d] of requests) {
    let start = 0;
    for (const [a, b] of occupied.sort((x, y) => x[0] - y[0])) {
      if (a - start >= d) break;
      start = Math.max(start, b);
    }
    if (start + d > end) out.push([name, null]);
    else {
      out.push([name, start]);
      occupied.push([start, start + d]);
    }
  }
  return out;
}`,
    from: '      occupied.push([start, start + d]);\n    }',
    to: '    }',
  },
  'ai-fundamentals/confidence': {
    solution: `function solve(fiction, history, minScore, minGap) {
  if (
    fiction === history ||
    Math.max(fiction, history) < minScore ||
    Math.abs(fiction - history) < minGap
  )
    return 'review';
  return fiction > history ? 'fiction' : 'history';
}`,
    from: "  if (\n    fiction === history ||\n    Math.max(fiction, history) < minScore ||\n    Math.abs(fiction - history) < minGap\n  )\n    return 'review';",
    to: "  if (fiction === history || Math.max(fiction, history) < minScore || false) return 'review';",
  },
  'ai-fundamentals/audit': {
    solution: `function solve(rows) {
  const r = { correct: 0, wrong: 0, deferred: 0 };
  for (const [p, a] of rows) r[p === 'review' ? 'deferred' : p === a ? 'correct' : 'wrong']++;
  return r;
}`,
    from: "  for (const [p, a] of rows) r[p === 'review' ? 'deferred' : p === a ? 'correct' : 'wrong']++;",
    to: "  for (const [p, a] of rows) r[p === 'review' ? 'wrong' : p === a ? 'correct' : 'wrong']++;",
  },
  'ai-fundamentals/report': {
    solution: `function solve(books, minScore, minGap) {
  const review = [];
  let automatic = 0,
    correct = 0;
  for (const [id, f, h, a] of books) {
    if (f === h || Math.max(f, h) < minScore || Math.abs(f - h) < minGap) {
      review.push(id);
      continue;
    }
    automatic++;
    if ((f > h ? 'fiction' : 'history') === a) correct++;
  }
  return {
    review,
    correct,
    automatic,
    accuracyPct: automatic ? Math.round((100 * correct) / automatic) : null,
  };
}`,
    from: '    accuracyPct: automatic ? Math.round((100 * correct) / automatic) : null,',
    to: '    accuracyPct: automatic ? Math.round((100 * correct) / books.length) : null,',
  },
  'context-engineering/rank': {
    solution: `function solve(notes, topic) {
  return notes
    .filter((n) => n[1] === topic && n[4] === true)
    .sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : 1))
    .map((n) => n[0]);
}`,
    from: '    .sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : 1))',
    to: '    .sort((a, b) => a[2] - b[2] || (a[0] < b[0] ? -1 : 1))',
  },
  'context-engineering/fit': {
    solution: `function solve(items, budget) {
  const ids = [];
  let remaining = budget;
  for (const [id, c] of items) {
    if (c <= remaining) {
      ids.push(id);
      remaining -= c;
    }
  }
  return { ids, remaining };
}`,
    from: '    if (c <= remaining) {',
    to: '    if (c < remaining) {',
  },
  'context-engineering/packet': {
    solution: `function solve(notes, topic, total, reserve) {
  const ranked = notes
    .filter((n) => n[1] === topic && n[4] === true)
    .sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : 1));
  const included = [],
    omitted = [];
  let remaining = Math.max(0, total - reserve),
    used = 0;
  for (const [id, , , cost] of ranked) {
    if (cost <= remaining) {
      included.push(id);
      remaining -= cost;
      used += cost;
    } else omitted.push(id);
  }
  return { included, omitted, used };
}`,
    from: '  let remaining = Math.max(0, total - reserve),',
    to: '  let remaining = total,',
  },
  'agent-harness/validate': {
    solution: `function solve(point, count) {
  return (
    !!point &&
    typeof point === 'object' &&
    Number.isInteger(point.cursor) &&
    point.cursor >= 0 &&
    point.cursor <= count &&
    Number.isInteger(point.repeats) &&
    point.repeats >= 0 &&
    point.repeats <= 2 &&
    (point.cursor < count || point.repeats === 0)
  );
}`,
    from: '    (point.cursor < count || point.repeats === 0)',
    to: '    true',
  },
  'agent-harness/step': {
    solution: `function solve(cues, point) {
  const { cursor, repeats } = point;
  if (cursor === cues.length) return { emitted: null, point };
  const [emitted, n] = cues[cursor];
  const left = (repeats || n) - 1;
  return {
    emitted,
    point: left ? { cursor, repeats: left } : { cursor: cursor + 1, repeats: 0 },
  };
}`,
    from: '  const left = (repeats || n) - 1;',
    to: '  const left = n - 1;',
  },
  'agent-harness/resume': {
    solution: `function solve(cues, point, budget) {
  if (
    !point ||
    !Number.isInteger(point.cursor) ||
    point.cursor < 0 ||
    point.cursor > cues.length ||
    !Number.isInteger(point.repeats) ||
    point.repeats < 0 ||
    point.repeats > 2 ||
    (point.cursor === cues.length && point.repeats !== 0)
  )
    return { status: 'invalid', log: [], point: null };
  let { cursor, repeats } = point;
  const log = [];
  while (budget-- > 0 && cursor < cues.length) {
    const [name, n] = cues[cursor];
    log.push(name);
    repeats = (repeats || n) - 1;
    if (!repeats) cursor++;
  }
  return {
    status: cursor === cues.length ? 'done' : 'paused',
    log,
    point: { cursor, repeats },
  };
}`,
    from: '  while (budget-- > 0 && cursor < cues.length) {',
    to: '  while (budget-- >= 0 && cursor < cues.length) {',
  },
  'backend-pro/conditional-read': {
    solution: `function solve(record, knownVersion) {
  return record.version === knownVersion
    ? [304, record.version, null]
    : [200, record.version, record.text];
}`,
    from: '  return record.version === knownVersion\n    ? [304, record.version, null]\n    : [200, record.version, record.text];',
    to: '  return false ? [304, record.version, null] : [200, record.version, record.text];',
  },
  'backend-pro/conditional-write': {
    solution: `function solve(record, base, value) {
  const { version, text } = record;
  if (version !== base) return [412, version, text];
  if (typeof value !== 'string' || !value.trim()) return [422, version, text];
  return [200, version + 1, value.trim()];
}`,
    from: '  if (version !== base) return [412, version, text];',
    to: '  if (false) return [412, version, text];',
  },
  'backend-pro/replay': {
    solution: `function solve(initial, requests) {
  let { version, text } = initial;
  const replies = [];
  for (const [method, base, value] of requests) {
    if (method === 'GET') {
      replies.push(base === version ? [304, version, null] : [200, version, text]);
    } else if (base !== version) {
      replies.push([412, version, text]);
    } else if (typeof value !== 'string' || !value.trim()) {
      replies.push([422, version, text]);
    } else {
      version++;
      text = value.trim();
      replies.push([200, version, text]);
    }
  }
  return { replies, record: { version, text } };
}`,
    from: '      version++;\n      text = value.trim();',
    to: '      text = value.trim();',
  },
};

function submission(source: string): (...args: unknown[]) => unknown {
  return new Function('"use strict";\n' + source + '\nreturn solve;')();
}

for (const [courseId, project] of Object.entries(REMAINING_BROWSER)) {
  describe(courseId + ' project', () => {
    for (const stage of project.steps) {
      it(stage.id + ' compares computed outputs and catches a plausible learner mistake', () => {
        const { solution, from, to } = solutions[courseId + '/' + stage.id];
        const solve = submission(solution);
        const mutant = submission(solution.replace(from, to));
        const start = submission(stage.starter);
        expect(stage.tests.length).toBeGreaterThanOrEqual(3);
        let rejectsWrong = false;
        for (const fixture of stage.tests) {
          const args = () => structuredClone(fixture.args ?? []);
          expect(solve(...args())).toEqual(fixture.expected);
          expect(start(...args())).not.toEqual(fixture.expected);
          if (!isDeepStrictEqual(mutant(...args()), fixture.expected)) rejectsWrong = true;
        }
        expect(rejectsWrong).toBe(true);
      });
    }
  });
}
