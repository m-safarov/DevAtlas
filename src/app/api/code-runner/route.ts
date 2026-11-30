import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticatedUser } from '@/lib/account/require-user';
import { checkSubmissionLimit } from '@/lib/security/submission-limit';
import { readBoundedJson, RequestBodyError } from '@/lib/security/request';

export const SANDBOX_LANGUAGES = [
  'python',
  'javascript',
  'typescript',
  'cpp',
  'java',
  'go',
  'rust',
  'csharp',
  'php',
  'ruby',
  'bash',
] as const;

export type SandboxLanguage = (typeof SANDBOX_LANGUAGES)[number];

const PISTON_MAP: Record<SandboxLanguage, { language: string; version: string; filename: string }> = {
  python: { language: 'python', version: '3.10.0', filename: 'main.py' },
  javascript: { language: 'javascript', version: '18.15.0', filename: 'main.js' },
  typescript: { language: 'typescript', version: '5.0.3', filename: 'main.ts' },
  cpp: { language: 'c++', version: '10.2.0', filename: 'main.cpp' },
  java: { language: 'java', version: '15.0.2', filename: 'Main.java' },
  go: { language: 'go', version: '1.16.2', filename: 'main.go' },
  rust: { language: 'rust', version: '1.68.2', filename: 'main.rs' },
  csharp: { language: 'csharp', version: '6.12.0', filename: 'Main.cs' },
  php: { language: 'php', version: '8.2.3', filename: 'main.php' },
  ruby: { language: 'ruby', version: '3.0.1', filename: 'main.rb' },
  bash: { language: 'bash', version: '5.2.0', filename: 'main.sh' },
};

const RunSchema = z.object({
  language: z.enum(SANDBOX_LANGUAGES),
  code: z.string().min(1).max(20_000),
  stdin: z.string().max(4000).optional().default(''),
});

const MAX_RESPONSE_BYTES = 256_000;
const MAX_CONCURRENT_RUNS = 8;
const activeAccounts = new Set<string>();

const runResult = z.object({
  stdout: z.string().nullable().optional(),
  stderr: z.string().nullable().optional(),
  code: z.number().int().nullable().optional(),
});
const runnerResult = z.object({ run: runResult.optional(), compile: runResult.optional() })
  .refine((result) => Boolean(result.run || result.compile));

function configuredRunnerUrl(): string {
  const value = process.env.CODE_RUNNER_API_URL?.trim();
  if (!value) return '';
  try {
    const url = new URL(value);
    const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(isLocal && url.protocol === 'http:')) return '';
    if (url.username || url.password || url.hash) return '';
    return url.href;
  } catch {
    return '';
  }
}

export async function GET() {
  const url = configuredRunnerUrl();
  return NextResponse.json({
    configured: Boolean(url),
    languages: SANDBOX_LANGUAGES,
  });
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await readBoundedJson(request, 32_768);
  } catch (error) {
    const status = error instanceof RequestBodyError ? error.status : 400;
    return NextResponse.json({ error: 'invalid_json' }, { status });
  }

  const parsed = RunSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const runnerUrl = configuredRunnerUrl();
  if (!runnerUrl) {
    return NextResponse.json(
      {
        error: 'runner_not_configured',
        message:
          'Server code runner is not configured yet. Set CODE_RUNNER_API_URL (Piston-compatible execute endpoint) on the server, or run JavaScript directly in the browser tab.',
      },
      { status: 503 },
    );
  }

  const user = await authenticatedUser(request);
  if (!user || user.is_anonymous) return NextResponse.json({ error: 'authentication_required' }, { status: 401 });
  if (activeAccounts.has(user.id) || activeAccounts.size >= MAX_CONCURRENT_RUNS)
    return NextResponse.json({ error: 'runner_busy' }, { status: 429 });

  activeAccounts.add(user.id);
  const spec = PISTON_MAP[parsed.data.language];
  const timeout = AbortSignal.timeout(12_000);
  try {
    const limited = await checkSubmissionLimit(request, 'runner', user.id);
    if (limited) return limited;
    const response = await fetch(runnerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.CODE_RUNNER_API_KEY?.trim()
          ? { Authorization: `Bearer ${process.env.CODE_RUNNER_API_KEY.trim()}` }
          : {}),
      },
      body: JSON.stringify({
        language: spec.language,
        version: spec.version,
        files: [{ name: spec.filename, content: parsed.data.code }],
        stdin: parsed.data.stdin,
        run_timeout: 5000,
        compile_timeout: 8000,
      }),
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.any([timeout, request.signal]),
    });

    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      return NextResponse.json({ error: 'runner_upstream_error' }, { status: 502 });
    }

    const parsedResult = runnerResult.safeParse(await readBoundedJson(response, MAX_RESPONSE_BYTES));
    if (!parsedResult.success)
      return NextResponse.json({ error: 'runner_upstream_error' }, { status: 502 });

    const { run, compile } = parsedResult.data;
    const stdout = (run?.stdout ?? '').slice(0, 16_000);
    const stderr = (compile?.stderr || run?.stderr || '').slice(0, 16_000);
    const exitCode = run?.code ?? compile?.code ?? 1;
    return NextResponse.json({ ok: true, stdout, stderr, exitCode });
  } catch {
    return timeout.aborted
      ? NextResponse.json({ error: 'runner_timeout' }, { status: 504 })
      : NextResponse.json({ error: 'runner_upstream_error' }, { status: 502 });
  } finally {
    activeAccounts.delete(user.id);
  }
}
