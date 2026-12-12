import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

// Inspect the index, including partially staged files. Never print matched text.
const privateFiles =
  /(?:^|\/)(?:\.env(?:\..+)?|\.envrc|\.npmrc|\.netrc|\.pgpass|\.dev\.vars.*|\.secrets|\.vercel|\.agent|auth\.json|credentials\.json|.*service-account.*\.json|storage-state\.json|id_(?:rsa|ed25519)|.*\.(?:env|pem|key|pfx|p12|ppk|jks|keystore|p8|har|dump))(?:\/|$)/i;
const patterns = [
  /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/,
  /\b(?:AIza[\w-]{35}|gh[pousr]_[\w]{30,}|github_pat_[\w]{50,}|AKIA[A-Z0-9]{16})\b/,
  /\b(?:sk-(?:proj-|ant-)?[\w-]{28,}|(?:sb_secret|sk_live|rk_live|whsec)_[\w-]{20,})/,
  /\b\d{7,12}:[\w-]{35}\b/,
  /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?):\/\/[^\s:/]+:(?![A-Z_]+_PASSWORD@)[^\s@$/{]{8,}@/i,
  /\b(?:AI_(?:CHAT|VOICE)_(?:PRIMARY|SECONDARY)_KEY|[A-Z_]+_(?:API_KEY|SERVICE_ROLE_KEY|BOT_TOKEN|SECRET))[ \t]*[:=][ \t]*['"]?(?=[\w./+-]*\d)[\w./+-]{24,}/,
];

function suspicious(text) {
  if (patterns.some((pattern) => pattern.test(text))) return true;
  for (const [, payload] of text.matchAll(/\beyJ[\w-]{12,}\.(eyJ[\w-]{15,})\.[\w-]{20,}/g)) {
    try {
      // Supabase's legacy public browser key is itself a JWT.
      if (JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')).role !== 'anon') return true;
    } catch {
      return true;
    }
  }
  return false;
}
const privateName = /(?:^|_)(?:KEY|TOKEN|SECRET|PASSWORD|PRIVATE_KEY|DATABASE_URL)(?:_|$)/i;

function privateValues() {
  const values = new Set();
  const collect = (source) => {
    for (const [name, value] of Object.entries(source)) {
      if (!name.startsWith('NEXT_PUBLIC_') && privateName.test(name) && value?.trim().length >= 12)
        values.add(value.trim());
    }
  };
  collect(process.env);
  for (const file of readdirSync('.')) {
    if (/^\.env(?:\.(?:local|development|production|test|preview)(?:\.local)?)?$/.test(file))
      collect(parseEnv(readFileSync(file, 'utf8')));
  }
  return [...values].map((value) => Buffer.from(value));
}

function* indexFiles() {
  const staged = execFileSync('git', ['ls-files', '--stage', '-z'], { encoding: 'utf8' });
  const files = staged.split('\0').filter(Boolean).map((entry) => {
    const tab = entry.indexOf('\t');
    const [mode, hash, stage] = entry.slice(0, tab).split(' ');
    if (stage !== '0' || mode === '160000') throw new Error('Unexpected index entry');
    return { hash, path: entry.slice(tab + 1) };
  });
  // Ask Git for the actual blobs. File paths never enter a shell command.
  for (let i = 0; i < files.length; i += 32) {
    const batch = files.slice(i, i + 32);
    const blobs = execFileSync('git', ['cat-file', '--batch'], {
      input: batch.map(({ hash }) => hash + '\n').join(''),
      maxBuffer: 160 * 1024 * 1024,
    });
    let offset = 0;
    for (const { hash, path } of batch) {
      const end = blobs.indexOf(10, offset);
      const [id, type, size] = blobs.toString('ascii', offset, end).split(' ');
      if (id !== hash || type !== 'blob' || !/^\d+$/.test(size)) throw new Error('Missing blob');
      offset = end + 1;
      yield [path, blobs.subarray(offset, offset + Number(size))];
      offset += Number(size) + 1;
    }
  }
}

function* browserFiles() {
  const dir = '.next/static';
  if (!existsSync(dir)) throw new Error('Build required');
  for (const file of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!file.isFile()) continue;
    const path = join(file.parentPath, file.name);
    yield [path, readFileSync(path)];
  }
}

function check(browser) {
  const known = privateValues();
  const files = browser ? browserFiles() : indexFiles();
  let count = 0;
  for (const [path, bytes] of files) {
    count++;
    const sensitive = path !== '.env.example' && privateFiles.test(path);
    if (sensitive || known.some((value) => bytes.includes(value)) ||
      (!bytes.includes(0) && suspicious(bytes.toString('utf8')))) {
      console.error('Blocked possible private credential in', JSON.stringify(path));
      process.exitCode = 1;
    }
  }
  if (!count) throw new Error('No files found');
  if (!process.exitCode)
    console.log('Credential check passed for', count, browser ? 'browser files' : 'indexed files');
}

try {
  check(process.argv.includes('--browser'));
} catch {
  console.error('Credential check incomplete. Verify the Git index, environment and build output.');
  process.exitCode = 1;
}
