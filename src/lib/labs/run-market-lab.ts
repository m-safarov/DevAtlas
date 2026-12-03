type LabTest = { setup?: string; args?: unknown[]; expected: unknown };
type LabResult = { passed: boolean; actual?: unknown; expected: unknown; error?: string };
type Execution = { json: string } | { error: string };

const OUTPUT_BYTES = 16_384;
const RUN_TIMEOUT_MS = 12_000;
const TIMEOUT = { error: 'Execution timed out.' };
const UNAVAILABLE = { error: 'The isolated runner is unavailable.' };

const JAVASCRIPT_WORKER = String.raw`
  self.onmessage = async ({ data, ports }) => {
    const reply = ports[0].postMessage.bind(ports[0]);
    const stringify = JSON.stringify.bind(JSON);
    const isArray = Array.isArray;
    const isFiniteNumber = Number.isFinite;
    const ErrorType = Error;
    const toText = String;
    const clip = Function.call.bind(String.prototype.slice);
    const encoder = new TextEncoder();
    const encode = encoder.encode.bind(encoder);
    self.onmessage = null;
    for (const key of ['postMessage', 'importScripts', 'Worker', 'SharedWorker']) {
      Object.defineProperty(self, key, { value: undefined });
    }

    try {
      const solve = new Function('"use strict";\n' + data.code +
        '\nreturn typeof solve === "function" ? solve : null;')();
      if (!solve) throw new ErrorType('Define a solve(...args) function.');

      let units = 0;
      let values = 0;
      const json = stringify(await solve(...data.args), (key, value) => {
        const type = typeof value;
        units += key.length + (type === 'string' ? value.length : 0);
        if (++values > 2048 || units > ${OUTPUT_BYTES} || (isArray(value) && value.length > 2048)) {
          throw new ErrorType('Result exceeds the output limit.');
        }
        if (type === 'undefined' || type === 'bigint' || type === 'symbol' || type === 'function' ||
          (type === 'number' && !isFiniteNumber(value))) {
          throw new ErrorType('Return a JSON value.');
        }
        return value;
      });
      if (encode(json).byteLength > ${OUTPUT_BYTES}) throw new ErrorType('Result exceeds the output limit.');
      reply({ json });
    } catch (error) {
      reply({ error: clip(toText(error?.message ?? error), 0, 1500) });
    }
  };
`;

function replyValue(value: unknown): Execution {
  if (!value || typeof value !== 'object') return UNAVAILABLE;
  if ('json' in value && typeof value.json === 'string' && value.json.length <= OUTPUT_BYTES) {
    return { json: value.json };
  }
  if ('error' in value && typeof value.error === 'string') {
    return { error: value.error.slice(0, 1500) };
  }
  return UNAVAILABLE;
}

function runJavaScript(code: string, args: unknown[], timeout: number): Promise<Execution> {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Isolated JavaScript lab';
    frame.sandbox.add('allow-scripts');
    frame.referrerPolicy = 'no-referrer';
    const token = crypto.randomUUID();
    let dispatched = false;
    const timer = window.setTimeout(() => finish(TIMEOUT), timeout);

    function finish(result: Execution) {
      window.clearTimeout(timer);
      window.removeEventListener('message', receive);
      frame.remove();
      resolve(result);
    }

    function receive(event: MessageEvent) {
      if (
        event.source !== frame.contentWindow ||
        event.origin !== 'null' ||
        event.data?.token !== token
      )
        return;
      if (event.data.ready === true && !dispatched) {
        dispatched = true;
        frame.contentWindow?.postMessage({ token, code, args }, '*');
      } else if (dispatched) {
        finish(replyValue(event.data.result));
      }
    }

    // The worker can reach its public channel, but only the private port accepts results.
    // The opaque frame gives the worker no DevAtlas origin or network access.
    const script = `
      const token = ${JSON.stringify(token)};
      const send = (data) => parent.postMessage({ token, ...data }, '*');
      let started = false;
      window.addEventListener('message', (event) => {
        if (event.source !== parent || event.data?.token !== token || started) return;
        started = true;
        const url = URL.createObjectURL(new Blob([${JSON.stringify(JAVASCRIPT_WORKER)}], { type: 'text/javascript' }));
        try {
          const worker = new Worker(url);
          const channel = new MessageChannel();
          const finish = (result) => {
            channel.port1.close();
            worker.terminate();
            send({ result });
          };
          channel.port1.onmessage = ({ data }) => finish(data);
          worker.onerror = (error) => {
            error.preventDefault();
            finish({ error: 'JavaScript worker failed.' });
          };
          worker.postMessage({ code: event.data.code, args: event.data.args }, [channel.port2]);
        } catch {
          send({ result: { error: 'JavaScript isolation is unavailable.' } });
        } finally {
          URL.revokeObjectURL(url);
        }
      });
      send({ ready: true });
    `;
    frame.srcdoc =
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none';\"><script>" +
      script.replaceAll('</script', '<\\/script') +
      '</script>';
    window.addEventListener('message', receive);
    document.body.appendChild(frame);
  });
}

function runSql(code: string, setup: string, timeout: number): Promise<Execution> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker('/labs/market-sql.worker.js');
    } catch {
      resolve(UNAVAILABLE);
      return;
    }
    const timer = window.setTimeout(() => finish(TIMEOUT), timeout);

    function finish(result: Execution) {
      window.clearTimeout(timer);
      worker.terminate();
      resolve(result);
    }

    worker.onmessage = ({ data }) => finish(replyValue(data));
    worker.onerror = (event) => {
      event.preventDefault();
      finish({ error: 'SQLite could not initialize.' });
    };
    worker.postMessage({ code, setup });
  });
}

/** Execute one learner-supplied example in the same isolated worker as the checks. */
export async function runLearnerExample(code: string, args: unknown[]) {
  const encode = new TextEncoder();
  if (encode.encode(code).length > 60000 || encode.encode(JSON.stringify(args)).length > 32000)
    throw new Error('Input is too large.');
  const run = await runJavaScript(code, args, 3000);
  if ('error' in run) throw new Error(run.error);
  return JSON.parse(run.json) as unknown;
}

function sameJson(first: unknown, second: unknown): boolean {
  if (first === second) return true;
  if (!first || !second || typeof first !== 'object' || typeof second !== 'object') return false;
  if (Array.isArray(first) !== Array.isArray(second)) return false;
  const a = first as Record<string, unknown>;
  const b = second as Record<string, unknown>;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && sameJson(a[key], b[key]))
  );
}

export async function runMarketLab(
  kind: 'sql' | 'js',
  code: string,
  tests: readonly LabTest[],
): Promise<{ passed: boolean; results: LabResult[] }> {
  const fail = (error: string) => ({
    passed: false,
    results: tests.slice(0, 8).map(({ expected }) => ({ passed: false, expected, error })),
  });
  if (typeof window === 'undefined' || typeof document === 'undefined')
    return fail(UNAVAILABLE.error);
  const encoder = new TextEncoder();
  if (!code.trim() || encoder.encode(code).byteLength > 24_576) {
    return fail('Use between 1 and 24,576 bytes of code.');
  }
  if (tests.length < 1 || tests.length > 8) return fail('Use 1 to 8 test cases.');
  try {
    if (encoder.encode(JSON.stringify(tests)).byteLength > 131_072)
      return fail('Test fixtures exceed the size limit.');
  } catch {
    return fail('Test fixtures must be JSON values.');
  }

  const results: LabResult[] = [];
  const deadline = performance.now() + RUN_TIMEOUT_MS;
  for (const { setup, args, expected } of tests) {
    const remaining = deadline - performance.now();
    try {
      const value =
        remaining <= 0
          ? TIMEOUT
          : kind === 'sql'
            ? await runSql(code, setup ?? '', Math.min(6000, remaining))
            : await runJavaScript(code, args ?? [], Math.min(2600, remaining));
      if ('error' in value) results.push({ passed: false, expected, error: value.error });
      else {
        const actual: unknown = JSON.parse(value.json);
        results.push({ passed: sameJson(actual, expected), actual, expected });
      }
    } catch {
      results.push({ passed: false, expected, error: UNAVAILABLE.error });
    }
  }
  return { passed: results.every((result) => result.passed), results };
}
