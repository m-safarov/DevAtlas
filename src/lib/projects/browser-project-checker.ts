/** Runs from an exported JS project using only built-in Node modules. */
export const BROWSER_PROJECT_CHECKER = `import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';

const cases = JSON.parse(await readFile(new URL('./checks.json', import.meta.url), 'utf8'));
if (process.argv[2] === '--case') {
  const item = cases[Number(process.argv[3])];
  const file = new URL('./' + item.step + '/solution.js', import.meta.url);
  const module = item.module ? await import(file) : await import('data:text/javascript;base64,' +
    Buffer.from(await readFile(file,'utf8')+'\\nexport default solve;').toString('base64'));
  const actual = await module.default(...item.args);
  const passed = isDeepStrictEqual(actual,item.expected);
  console.log(JSON.stringify({ actual, expected:item.expected, passed },null,2));
  if (!passed) process.exitCode = 1;
} else {
  let failed = 0;
  for (const [i,item] of cases.entries()) {
    const result = spawnSync(process.execPath,[fileURLToPath(import.meta.url),'--case',String(i)],{encoding:'utf8',timeout:5000,maxBuffer:65536});
    console.log(item.step + ' #' + (i+1) + ' ' + (result.status === 0 ? 'OK' : 'FAIL'));
    console.log(result.stdout || result.stderr || String(result.error));
    if(result.status !== 0) failed++;
  }
  console.log((cases.length-failed) + '/' + cases.length);
  if (failed) process.exitCode = 1;
}
`;
