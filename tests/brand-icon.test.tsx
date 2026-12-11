import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import manifest from '@/app/manifest';
import { Brand } from '@/components/layout/brand';

it('uses the same icon on every brand link without repeating the accessible name', () => {
  for (const variant of ['public', 'app', 'auth'] as const) {
    const html = renderToStaticMarkup(<Brand variant={variant} />);
    expect(html).toContain('src="/icon.svg"');
    expect(html).toContain('alt=""');
    expect(html).toContain('aria-label="DevAtlas"');
  }
});

it('ships the installed app icons at the declared sizes', () => {
  const icons = manifest().icons ?? [];
  expect(icons).toContainEqual({ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' });
  for (const size of [192, 512]) {
    const src = '/icon-' + size + '.png';
    expect(icons).toContainEqual({ src, sizes: size + 'x' + size, type: 'image/png' });
    const png = readFileSync('public' + src);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
  }
});
