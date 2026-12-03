'use client';

import { useState } from 'react';
import type { ActiveInterfaceLocale } from '@/lib/locale';
import { WORKSHOPS } from '@/content/projects/application-finals';
import { applicationLabels } from '@/lib/projects/application-export';
import { runLearnerExample } from '@/lib/labs/run-market-lab';

export function CustomArguments({
  code,
  example,
  locale,
}: {
  code: string;
  example: unknown[];
  locale: ActiveInterfaceLocale;
}) {
  const labels = applicationLabels[locale];
  const [input, setInput] = useState(JSON.stringify(example));
  const [result, setResult] = useState<{ code: string; input: string; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    try {
      let args: unknown;
      try {
        args = JSON.parse(input);
      } catch {
        throw new Error(labels.invalid);
      }
      if (!Array.isArray(args)) throw new Error(labels.invalid);
      const value = await runLearnerExample(code, args);
      setResult({ code, input, text: JSON.stringify(value, null, 2) });
    } catch (e) {
      setResult({ code, input, text: e instanceof Error ? e.message : labels.failed });
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="rounded-lg border border-border p-3">
      <summary className="cursor-pointer font-semibold">{labels.input}</summary>
      <label className="mt-3 block">
        {labels.input}
        <textarea
          rows={3}
          spellCheck={false}
          maxLength={16000}
          dir="ltr"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="mt-1 block w-full rounded border bg-background p-2 font-mono text-sm"
        />
      </label>
      <button className="button subtle mt-2" disabled={busy} type="button" onClick={run}>
        {busy ? labels.pending : labels.runInput}
      </button>
      {result?.code === code && result.input === input && (
        <pre role="status" className="mt-3 max-h-64 overflow-auto">
          {result.text}
        </pre>
      )}
    </details>
  );
}

type Item = { name: string; packed: boolean };
type Reservation = { name: string; seats: number };
type Reply = {
  items?: Item[];
  visible?: string[];
  packed?: number;
  total?: number;
  ready?: boolean;
  names?: string[];
  booked?: number;
  free?: number;
  records?: Reservation[];
  status?: number;
  slugs?: string[];
  workshop?: { title: string; seats: number } | null;
};
const pipelines = {
  mobile: `function solve(items,action,value,packedOnly){if(action==='load')items=one(value);if(action==='toggle')items=two(items,value);return {items,...three(items,packedOnly)};}`,
  backend: `function solve(records,action,name,seats){
 let status=200;
 if(action==='add'){const item=one({name,seats});if(!item)status=400;else{const update=two(records,{...item,type:'add'});status=update.status;records=update.records}}
 if(action==='remove'){const update=two(records,{type:'remove',name:name.trim()});status=update.status;records=update.records}
 return {records,status,...three(records)};}`,
  nextjs: `function solve(events,query,open,slug){const filter=one({q:query,open:open?'1':'0'});const slugs=two(events,filter);return slug?{slugs,...three(events,slug)}:{slugs};}`,
};
function list(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((x) => typeof x === 'string');
}
export function ApplicationPreview({
  app,
  sources,
  locale,
}: {
  app: keyof typeof pipelines;
  sources: string[];
  locale: ActiveInterfaceLocale;
}) {
  const labels = applicationLabels[locale];
  const [value, setValue] = useState(
    app === 'mobile' ? 'Map, Rope, Hat' : app === 'backend' ? 'Ana' : 'studio',
  );
  const [seats, setSeats] = useState(1);
  const [filter, setFilter] = useState(false);
  const [result, setResult] = useState<Reply | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action = 'load', item = '', flag = filter) {
    setBusy(true);
    setError('');
    const source =
      sources
        .map(
          (code, i) =>
            'const ' + ['one', 'two', 'three'][i] + '=(()=>{\n' + code + '\nreturn solve;})();',
        )
        .join('\n') +
      '\n' +
      pipelines[app];
    const args =
      app === 'mobile'
        ? [result?.items ?? [], action, item || value, flag]
        : app === 'backend'
          ? [result?.records ?? [], action, item || value, seats]
          : [WORKSHOPS, value, flag, item];
    try {
      const out = (await runLearnerExample(source, args)) as Reply;
      if (
        !out ||
        typeof out !== 'object' ||
        (app === 'nextjs' &&
          (!list(out.slugs) ||
            (out.workshop != null &&
              (typeof out.workshop.title !== 'string' ||
                typeof out.workshop.seats !== 'number')))) ||
        (app === 'backend' &&
          (!list(out.names) ||
            !Array.isArray(out.records) ||
            !out.records.every(
              (r) => r && typeof r.name === 'string' && typeof r.seats === 'number',
            ) ||
            typeof out.status !== 'number' ||
            typeof out.free !== 'number' ||
            typeof out.booked !== 'number')) ||
        (app === 'mobile' &&
          (!list(out.visible) ||
            !Array.isArray(out.items) ||
            !out.items.every(
              (i) => i && typeof i.name === 'string' && typeof i.packed === 'boolean',
            ) ||
            typeof out.packed !== 'number' ||
            typeof out.total !== 'number' ||
            typeof out.ready !== 'boolean'))
      )
        throw new Error(labels.failed);
      setResult(out);
    } catch (e) {
      setError(e instanceof Error ? e.message : labels.failed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-3 rounded-lg border border-border p-4" aria-label={labels.browser}>
      <h2 className="text-xl font-semibold">{labels.browser}</h2>
      <fieldset disabled={busy} className="m-0 min-w-0 space-y-3 border-0 p-0">
        <label className="block">
          {app === 'backend' ? labels.name : app === 'mobile' ? labels.list : labels.search}
          <input
            className="input mt-1 block w-full"
            maxLength={256}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        {app === 'backend' ? (
          <label className="block">
            {labels.seats}
            <input
              className="input ml-2 w-20"
              type="number"
              min={1}
              max={4}
              value={seats}
              onChange={(e) => setSeats(Number(e.target.value))}
            />
          </label>
        ) : (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={filter}
              onChange={(e) => {
                const next = e.target.checked;
                setFilter(next);
                if (result) void run('filter', '', next);
              }}
            />
            {app === 'mobile' ? labels.packed : labels.open}
          </label>
        )}
        <button
          type="button"
          className="button primary"
          onClick={() => void run(app === 'backend' ? 'add' : 'load')}
        >
          {busy
            ? labels.pending
            : app === 'backend'
              ? labels.add
              : app === 'mobile'
                ? labels.load
                : labels.search}
        </button>
        {result && (
          <div className="space-y-2" aria-live="polite">
            {app === 'nextjs' && (
              <>
                <p>
                  {labels.result} · {result.slugs?.length}
                </p>
                {result.slugs?.map((slug) => (
                  <button
                    type="button"
                    className="button subtle mr-2"
                    key={slug}
                    onClick={() => void run('detail', slug)}
                  >
                    {slug}
                  </button>
                ))}
                {result.workshop && (
                  <p>
                    {result.workshop.title} · {labels.seats}: {result.workshop.seats}
                  </p>
                )}
              </>
            )}
            {app === 'mobile' && (
              <>
                <p>
                  {result.packed} / {result.total} {result.ready ? '✓ ' + labels.ready : ''}
                </p>
                {result.visible?.map((name) => (
                  <button
                    type="button"
                    className="button subtle mr-2"
                    key={name}
                    onClick={() => void run('toggle', name)}
                  >
                    {result.items?.find((i) => i.name === name)?.packed ? '✓' : '○'} {name}
                  </button>
                ))}
              </>
            )}
            {app === 'backend' && (
              <>
                <p>
                  HTTP {result.status} · {labels.seats}: {result.booked} / 6
                </p>
                {result.names?.map((name) => (
                  <button
                    type="button"
                    className="button subtle mr-2"
                    key={name}
                    onClick={() => void run('remove', name)}
                  >
                    {labels.remove} · {name}
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </fieldset>
      {error && (
        <p role="alert" className="whitespace-pre-wrap">
          {error}
        </p>
      )}
    </section>
  );
}
