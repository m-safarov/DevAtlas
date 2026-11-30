type LocalRunResult = { stdout: string; stderr: string };

const LOCAL_OUTPUT_LIMIT = 16_000;

export function runJavaScriptLocally(code: string): Promise<LocalRunResult> {
  if (code.length > 50_000) return Promise.resolve({ stdout: '', stderr: 'Code is too long.' });

  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Isolated JavaScript sandbox';
    frame.sandbox.add('allow-scripts');
    frame.referrerPolicy = 'no-referrer';
    const token = crypto.randomUUID();
    let started = false;
    const timer = setTimeout(
      () => finish({ stdout: '', stderr: 'Execution timed out (3s limit).' }),
      3000,
    );

    function finish(result: LocalRunResult) {
      clearTimeout(timer);
      window.removeEventListener('message', receive);
      frame.remove();
      resolve(result);
    }

    function receive(event: MessageEvent) {
      if (event.source !== frame.contentWindow || event.origin !== 'null' || event.data?.token !== token)
        return;
      if (event.data.ready === true) {
        if (started) return;
        started = true;
        frame.contentWindow?.postMessage({ token, code }, '*');
        return;
      }

      const { stdout, stderr } = event.data;
      finish(
        typeof stdout === 'string' && typeof stderr === 'string'
          ? { stdout: stdout.slice(0, LOCAL_OUTPUT_LIMIT), stderr: stderr.slice(0, LOCAL_OUTPUT_LIMIT) }
          : { stdout: '', stderr: 'Runtime error' },
      );
    }

    // An opaque frame is the worker's owner, so it has no access to DevAtlas storage or credentials.
    // The blob worker inherits the frame's CSP, including the network restrictions.
    const workerSource = `
      const reply = self.postMessage.bind(self);
      const limit = ${LOCAL_OUTPUT_LIMIT};
      self.onmessage = ({ data }) => {
        let stdout = '';
        const fmt = (value) => {
          if (typeof value === 'string') return value;
          try { return JSON.stringify(value) ?? String(value); } catch { return String(value); }
        };
        function log(...args) {
          if (stdout.length >= limit) return;
          const line = args.map(fmt).join(' ');
          stdout = (stdout + (stdout ? '\\n' : '') + line).slice(0, limit);
        }
        try {
          const fn = new Function('console', data);
          const result = fn({ log, warn: log, error: log });
          if (result !== undefined) log(result);
          reply({ stdout, stderr: '' });
        } catch (error) {
          reply({ stdout, stderr: String(error?.message ?? error).slice(0, limit) });
        }
      };
    `;
    const frameScript = `
      const token = ${JSON.stringify(token)};
      let worker;
      const send = (data) => parent.postMessage({ token, ...data }, '*');
      window.addEventListener('message', (event) => {
        if (event.source !== parent || event.data?.token !== token || worker) return;
        const url = URL.createObjectURL(new Blob([${JSON.stringify(workerSource)}], { type: 'text/javascript' }));
        try {
          worker = new Worker(url);
          worker.onmessage = ({ data }) => {
            worker.terminate();
            send({ stdout: data?.stdout, stderr: data?.stderr });
          };
          worker.onerror = () => {
            worker.terminate();
            send({ stdout: '', stderr: 'Runtime error' });
          };
          worker.postMessage(event.data.code);
        } catch {
          send({ stdout: '', stderr: 'JavaScript isolation unavailable.' });
        } finally {
          URL.revokeObjectURL(url);
        }
      });
      send({ ready: true });
    `;
    frame.srcdoc =
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none';\"><script>" +
      frameScript.replaceAll('</script', '<\\/script') +
      '</script>';
    window.addEventListener('message', receive);
    document.body.appendChild(frame);
  });
}
