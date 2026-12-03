import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { build } from 'esbuild';
import JSZip from 'jszip';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = join(root, 'public/project-starters/react-board');
const output = join(root, 'public/react-board');
const read = (path) => readFile(path, 'utf8');

const compilation = await build({
  absWorkingDir: root,
  entryPoints: ['scripts/react-board-runner.mjs'],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2022',
  minify: true,
  legalComments: 'eof',
  define: { 'process.env.NODE_ENV': '"production"' },
  external: ['fs', 'path', 'os', 'crypto', 'buffer', 'source-map-support', 'inspector'],
  write: false,
});

const [frame, offline, starter, readme, copy] = await Promise.all([
  read(join(source, 'preview.html')),
  read(join(source, 'offline.html')),
  read(join(source, 'ticket-board.jsx.txt')),
  read(join(source, 'README.md')),
  read(join(root, 'src/lib/projects/react-final-copy.json')).then(JSON.parse),
]);

const runtime = compilation.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const preview = frame.replace('/* BOARD_RUNTIME */', () => runtime);
const sources = JSON.stringify({ starter, preview, copy }).replaceAll('<', '\\u003c');
const index = offline.replace('/* BOARD_SOURCES */', () => sources);
const zip = new JSZip();
zip.file('index.html', index);
zip.file('ticket-board.jsx', starter);
zip.file('README.md', readme);

const licenses = [
  ['react', 'LICENSE'],
  ['react-dom', 'LICENSE'],
  ['scheduler', 'LICENSE'],
  ['typescript', 'LICENSE.txt'],
  ['typescript', 'ThirdPartyNoticeText.txt'],
];

for (const [name, file] of licenses) {
  zip.file(`licenses/${name}-${file}`, await read(join(root, 'node_modules', name, file)));
}

await mkdir(output, { recursive: true });
await Promise.all([
  writeFile(join(output, 'preview.html'), preview),
  writeFile(
    join(output, 'react-ticket-board.zip'),
    await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
    }),
  ),
]);
