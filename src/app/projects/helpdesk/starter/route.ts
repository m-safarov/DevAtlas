import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import JSZip from 'jszip';

export const dynamic = 'force-static';
export const runtime = 'nodejs';

const files = [
  'README.md',
  '.gitignore',
  'package.json',
  'tsconfig.json',
  'next-env.d.ts',
  'app/layout.tsx',
  'app/page.tsx',
  'app/api/tickets/route.ts',
  'lib/tickets.ts',
  'sql/001-tickets.sql',
];

export async function GET() {
  const root = join(process.cwd(), 'public', 'project-starters', 'helpdesk');
  const contents = await Promise.all(
    files.map((file) => {
      const source =
        file === '.gitignore' ? 'gitignore.txt' : /\.tsx?$/.test(file) ? `${file}.txt` : file;
      return readFile(join(root, source));
    }),
  );
  const zip = new JSZip();
  files.forEach((file, index) => zip.file(file, contents[index]));
  const body = await zip.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' });
  return new Response(body, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': 'attachment; filename="helpdesk-starter.zip"',
    },
  });
}
