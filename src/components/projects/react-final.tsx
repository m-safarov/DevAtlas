'use client';

import { Download, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { PageHeading } from '@/components/learning/page-heading';
import COPY from '@/lib/projects/react-final-copy.json';
import { useLearningStore } from '@/stores/learning-store';

const draftKey = 'project/react-ticket-board/v1';
const sourceUrl = '/project-starters/react-board/ticket-board.jsx.txt';
const maxSourceLength = 12_000;

type RunMode = 'preview' | 'check';
type Result = {
  status: 'empty' | 'waiting' | 'timeout' | 'failed' | 'previewReady' | 'codeTooLarge' | 'checked';
  checks?: boolean[];
  error?: string;
};

function downloadSource(source: string) {
  const url = URL.createObjectURL(new Blob([source], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ticket-board.jsx';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function TicketBoardProject() {
  const locale = useLearningStore((state) => state.language);
  const draft = useLearningStore((state) => state.drafts[draftKey]);
  const saveDraft = useLearningStore((state) => state.saveDraft);
  const [starter, setStarter] = useState<string | null>(null);
  const [starterFailed, setStarterFailed] = useState(false);
  const [result, setResult] = useState<Result>({ status: 'empty' });
  const outputRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const active = useRef(false);
  const cancelRun = useRef<(() => void) | null>(null);
  const copy = COPY[locale];
  const source = draft ?? starter;
  const busy = result.status === 'waiting';

  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    fetch(sourceUrl, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Starter failed to load');
        return response.text();
      })
      .then(setStarter)
      .catch(() => {
        if (!controller.signal.aborted) setStarterFailed(true);
      });
    return () => {
      active.current = false;
      controller.abort();
      cancelRun.current?.();
    };
  }, []);

  function editSource(value: string) {
    saveDraft(draftKey, value);
    setResult({ status: 'empty' });
    outputRef.current?.replaceChildren();
  }

  async function openSource(file?: File) {
    if (!file) return;
    let nextSource = '';
    try {
      if (file.size <= maxSourceLength * 4) nextSource = await file.text();
    } catch {
      if (active.current) setResult({ status: 'failed' });
      return;
    }
    if (!active.current) return;
    if (!nextSource || nextSource.length > maxSourceLength) {
      setResult({ status: 'codeTooLarge' });
      return;
    }
    editSource(nextSource);
  }

  function run(mode: RunMode) {
    if (!source?.trim() || !outputRef.current || busy) return;
    cancelRun.current?.();
    setResult({ status: 'waiting' });

    const frame = document.createElement('iframe');
    frame.sandbox.add('allow-scripts');
    frame.referrerPolicy = 'no-referrer';
    frame.title = copy.output;
    frame.src = '/react-board/preview.html';
    frame.className = 'block h-80 w-full rounded-lg border border-border';
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => finish({ status: 'timeout' }), 12_000);

    function close() {
      window.clearTimeout(timer);
      channel.port1.close();
      channel.port2.close();
    }

    function finish(next: Result) {
      close();
      cancelRun.current = null;
      if (next.status === 'timeout' || next.status === 'failed') frame.remove();
      setResult(next);
    }

    cancelRun.current = close;
    channel.port1.onmessage = ({ data }) => {
      if (typeof data?.error === 'string') {
        finish({ status: 'failed', error: data.error.slice(0, 1500) });
      } else if (
        mode === 'check' &&
        Array.isArray(data?.checks) &&
        data.checks.length === copy.checks.length &&
        data.checks.every((value: unknown) => typeof value === 'boolean')
      ) {
        finish({ status: 'checked', checks: data.checks });
      } else {
        finish({ status: mode === 'preview' ? 'previewReady' : 'failed' });
      }
    };
    frame.addEventListener(
      'load',
      () => frame.contentWindow?.postMessage({ source, mode }, '*', [channel.port2]),
      { once: true },
    );
    outputRef.current.replaceChildren(frame);
  }

  return (
    <section className="min-w-0 space-y-5">
      <PageHeading title={copy.title} subtitle={copy.description} back="/courses/react">
        <a
          className="button subtle no-underline"
          href="/react-board/react-ticket-board.zip"
          download
        >
          <Download size={16} className="shrink-0" aria-hidden="true" /> {copy.offline}
        </a>
      </PageHeading>
      <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <ol className="m-0 max-w-prose list-decimal space-y-2 pl-5 text-sm leading-6">
          {copy.requirements.map((requirement) => (
            <li key={requirement}>{requirement}</li>
          ))}
        </ol>
        <p className="mb-0 mt-3 max-w-prose text-sm text-muted-foreground">{copy.hint}</p>
      </div>
      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        <div className="min-w-0 rounded-xl border border-border bg-card p-4">
          <label
            className="mb-2 block font-mono text-sm font-semibold"
            htmlFor="react-ticket-board-code"
          >
            {copy.source}
          </label>
          <textarea
            id="react-ticket-board-code"
            className="block min-h-80 w-full resize-y rounded-lg border border-border bg-background p-3 font-mono text-sm leading-6"
            wrap="off"
            maxLength={maxSourceLength}
            spellCheck={false}
            disabled={source === null || busy}
            value={source ?? ''}
            onChange={(event) => editSource(event.target.value)}
          />
          {starterFailed && source === null && <p role="alert">{copy.starterUnavailable}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              className="button primary"
              type="button"
              onClick={() => run('check')}
              disabled={busy || !source?.trim()}
            >
              <Play size={16} aria-hidden="true" /> {copy.check}
            </button>
            <button
              className="button subtle"
              type="button"
              onClick={() => run('preview')}
              disabled={busy || !source?.trim()}
            >
              {copy.preview}
            </button>
            <button
              className="button subtle"
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
            >
              {copy.open}
            </button>
            <button
              className="button subtle"
              type="button"
              onClick={() => downloadSource(source ?? '')}
              disabled={source === null}
            >
              {copy.download}
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".jsx,.txt,text/plain"
              hidden
              onChange={(event) => {
                void openSource(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-border bg-card p-4">
          <h2 className="mb-3 mt-0 text-lg font-semibold">{copy.output}</h2>
          <div ref={outputRef} />
          <p role="status" className="my-2 text-sm text-muted-foreground">
            {result.status === 'checked'
              ? `${result.checks?.filter(Boolean).length ?? 0}/${copy.checks.length}`
              : copy[result.status]}
          </p>
          {result.checks && (
            <ol className="m-0 list-none space-y-2 p-0 text-sm">
              {result.checks.map((passed, index) => (
                <li key={copy.checks[index]}>
                  <strong className={passed ? 'text-brand' : 'text-warning'}>
                    {passed ? copy.pass : copy.needsWork}
                  </strong>
                  {' · '}
                  {copy.checks[index]}
                </li>
              ))}
            </ol>
          )}
          {result.error && <p className="break-words text-sm text-danger">{result.error}</p>}
        </div>
      </div>
    </section>
  );
}

export function ReactFinal() {
  const { user } = useAccount();
  return <TicketBoardProject key={user?.id ?? 'guest'} />;
}
