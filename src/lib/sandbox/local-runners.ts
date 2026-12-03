import { runJavaScriptLocally } from './browser-runner';

export type LocalRunResult = { stdout: string; stderr: string };

declare global {
  interface Window {
    initSqlJs?: (config: { locateFile: (file: string) => string }) => Promise<{
      Database: new () => {
        exec: (sql: string) => { columns: string[]; values: unknown[][] }[];
        close: () => void;
      };
    }>;
  }
}

let sqlJsPromise: ReturnType<NonNullable<Window['initSqlJs']>> | null = null;

async function loadSqlJs() {
  if (typeof window === 'undefined') throw new Error('SQLite WASM requires a browser environment.');
  if (!window.initSqlJs) {
    await new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-devatlas-sqljs="1"]');
      if (existing) {
        if (typeof window.initSqlJs === 'function') {
          resolve();
          return;
        }
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed to load /sqlite/sql-wasm.js')), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = '/sqlite/sql-wasm.js';
      script.async = true;
      script.dataset.devatlasSqljs = '1';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load /sqlite/sql-wasm.js'));
      document.head.appendChild(script);
    });
  }
  if (!window.initSqlJs) throw new Error('SQLite WASM loader unavailable.');
  if (!sqlJsPromise) {
    sqlJsPromise = window.initSqlJs({ locateFile: (file) => `/sqlite/${file}` });
  }
  return sqlJsPromise;
}

const DEFAULT_SQL_SEED = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  role TEXT NOT NULL
);
INSERT INTO users (id, name, city, role) VALUES
  (1, 'Alisher', 'Dushanbe', 'Frontend'),
  (2, 'Madina', 'Khujand', 'Backend'),
  (3, 'Farhod', 'Bokhtar', 'QA'),
  (4, 'Zarina', 'Kulob', 'Design');

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL,
  course TEXT NOT NULL,
  price INTEGER NOT NULL
);
INSERT INTO orders (id, user_id, course, price) VALUES
  (101, 1, 'React', 0),
  (102, 1, 'Next.js', 0),
  (103, 2, 'SQL', 0),
  (104, 5, 'Python', 0);
`;

export function formatSqlTables(results: { columns: string[]; values: unknown[][] }[]): string {
  if (results.length === 0) return 'Query executed successfully (0 rows returned).';
  return results
    .map((table) => {
      const widths = table.columns.map((col, idx) =>
        Math.max(
          col.length,
          ...table.values.map((row) => String(row[idx] ?? 'NULL').length),
        ),
      );
      const header = table.columns.map((col, idx) => col.padEnd(widths[idx])).join(' | ');
      const divider = widths.map((w) => '-'.repeat(w)).join('-+-');
      const rows = table.values.map((row) =>
        row.map((cell, idx) => String(cell ?? 'NULL').padEnd(widths[idx])).join(' | '),
      );
      return [header, divider, ...rows].join('\n');
    })
    .join('\n\n');
}

export async function runSqlLocally(sql: string, seedSampleTables = true): Promise<LocalRunResult> {
  if (!sql.trim()) return { stdout: '', stderr: 'SQL query is empty.' };
  if (sql.length > 32_000) return { stdout: '', stderr: 'SQL input exceeds 32 KB limit.' };
  try {
    const SQL = await loadSqlJs();
    const db = new SQL.Database();
    try {
      if (seedSampleTables && !/\bCREATE\s+TABLE\b/i.test(sql)) {
        db.exec(DEFAULT_SQL_SEED);
      }
      const results = db.exec(sql);
      return { stdout: formatSqlTables(results), stderr: '' };
    } finally {
      db.close();
    }
  } catch (error) {
    return {
      stdout: '',
      stderr: error instanceof Error ? error.message : String(error),
    };
  }
}

export function stripSimpleTypeScript(code: string): string {
  return code
    .replace(/^\s*(?:export\s+)?interface\s+\w+(?:<[^>]+>)?\s*\{[\s\S]*?\}\s*$/gm, '')
    .replace(/^\s*(?:export\s+)?type\s+\w+(?:<[^>]+>)?\s*=\s*[\s\S]*?;\s*$/gm, '')
    .replace(/(\b(?:const|let|var)\s+[A-Za-z_$][\w$]*)\s*:\s*[^=;\n]+(?==)/g, '$1 ')
    .replace(/(\([A-Za-z_$][\w$]*)\s*:\s*[^,)=]+(?=[,)])/g, '$1')
    .replace(/(,\s*[A-Za-z_$][\w$]*)\s*:\s*[^,)=]+(?=[,)])/g, '$1')
    .replace(/\)\s*:\s*[A-Za-z_$][\w$<>\[\]\s|&?]+(?=\s*(?:\{|=>))/g, ')')
    .replace(/\s+as\s+const\b/g, '')
    .replace(/\s+as\s+[A-Za-z_$][\w$<>\[\]]*/g, '');
}

export function runTypeScriptLocally(code: string): Promise<LocalRunResult> {
  return runJavaScriptLocally(stripSimpleTypeScript(code));
}

export function checkPythonLocally(code: string): LocalRunResult {
  const lines = code.split(/\r?\n/);
  const issues: string[] = [];
  let paren = 0;
  let bracket = 0;
  let brace = 0;

  lines.forEach((rawLine, index) => {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) return;
    for (const ch of line) {
      if (ch === '(') paren++;
      else if (ch === ')') paren--;
      else if (ch === '[') bracket++;
      else if (ch === ']') bracket--;
      else if (ch === '{') brace++;
      else if (ch === '}') brace--;
    }
    if (/^(def|class|if|elif|else|for|while|try|except|finally|with)\b/.test(line) && !line.endsWith(':')) {
      issues.push(`Line ${index + 1}: expected ':' at end of block header.`);
    }
  });

  if (paren !== 0) issues.push('Unbalanced parentheses ().');
  if (bracket !== 0) issues.push('Unbalanced square brackets [].');
  if (brace !== 0) issues.push('Unbalanced curly braces {}.');

  if (issues.length > 0) {
    return { stdout: '', stderr: issues.join('\n') };
  }

  return {
    stdout:
      'Local Python syntax pre-check: OK.\nRun locally in your terminal:\n  python3 main.py\n(Or configure CODE_RUNNER_API_URL on the server for live remote Python execution.)',
    stderr: '',
  };
}

export function buildCssPreviewHtml(css: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  body { font-family: system-ui, sans-serif; margin: 16px; color: #0f172a; background: #f8fafc; }
  ${css}
</style>
</head>
<body>
  <header class="header"><h1>DevAtlas Preview</h1><nav class="nav"><a href="#a">Home</a> <a href="#b">Courses</a></nav></header>
  <main class="container grid flex card-list">
    <article class="card box item"><h2>Card 1</h2><p>Live CSS preview card.</p><button class="btn button">Action</button></article>
    <article class="card box item"><h2>Card 2</h2><p>Edit CSS above and preview changes.</p><button class="btn button">Details</button></article>
    <article class="card box item"><h2>Card 3</h2><p>Responsive layout check.</p></article>
  </main>
</body>
</html>`;
}

export const HTML_SANDBOX_STARTER = `<!doctype html>
<html lang="tg">
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; color: #0f172a; }
    .card { max-width: 420px; background: white; border-radius: 16px; padding: 20px; box-shadow: 0 8px 24px rgba(15,23,42,.08); }
    button { margin-top: 12px; padding: 10px 16px; border: 0; border-radius: 10px; background: #2563eb; color: white; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Салом аз DevAtlas Live HTML!</h2>
    <p id="status">Тугмаро пахш кунед / Click the button:</p>
    <button onclick="document.getElementById('status').textContent = 'Кор кард! Live JS + CSS фаъол аст.'">Санҷидан</button>
  </div>
</body>
</html>`;

export const SQL_SANDBOX_STARTER = `-- Runs directly in your browser with SQLite WASM (sql.js)
-- Preloaded tables: users(id, name, city, role) and orders(id, user_id, course, price)
SELECT u.name, u.city, o.course
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
ORDER BY u.id;
`;
