import { expect, it } from 'vitest';
import { fromBase64Url, toBase64Url } from '@/lib/base64-url';

it.each(['', 'a', 'ab', 'abc', 'Душанбе · Ҳуҷҷат 🚀'])('preserves existing UTF-8 share tokens for "%s"', (text) => {
  const token = Buffer.from(text, 'utf8').toString('base64url');
  expect(toBase64Url(text)).toBe(token);
  expect(fromBase64Url(token)).toBe(text);
});

it('returns null for a malformed share token', () => {
  expect(fromBase64Url('%invalid%')).toBeNull();
});
