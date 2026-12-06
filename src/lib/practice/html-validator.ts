import { parse, type DefaultTreeAdapterTypes } from 'parse5';
import type { PracticeCheck } from './types';

type Node = DefaultTreeAdapterTypes.Node;
type Element = DefaultTreeAdapterTypes.Element;
const element = (node: Node): node is Element => 'tagName' in node;
const attr = (node: Element | undefined, name: string) =>
  node?.attrs.find((item) => item.name === name)?.value ?? '';

function descendants(root: Node | undefined, tag: string): Element[] {
  if (!root) return [];
  const found: Element[] = [],
    queue: Node[] = [root];
  while (queue.length) {
    const node = queue.pop()!;
    if (
      element(node) &&
      node.tagName === tag &&
      node.namespaceURI === 'http://www.w3.org/1999/xhtml'
    )
      found.push(node);
    if ('childNodes' in node) queue.push(...node.childNodes);
  }
  return found;
}

function hasText(root: Node): boolean {
  const queue: Node[] = [root];
  while (queue.length) {
    const node = queue.pop()!;
    if (node.nodeName === '#text' && 'value' in node && node.value.trim()) return true;
    if (element(node) && ['script', 'style', 'template'].includes(node.tagName)) continue;
    if ('childNodes' in node) queue.push(...node.childNodes);
  }
  return false;
}

/** Visit each body node once. Scanning every nested main separately is quadratic
 * for a malicious document containing thousands of nested main elements.
 */
function mainContent(root: Node | undefined): Element[] {
  if (!root) return [];
  const found: Element[] = [];
  const queue: { node: Node; insideMain: boolean }[] = [{ node: root, insideMain: false }];
  while (queue.length) {
    const { node, insideMain } = queue.pop()!;
    const htmlElement = element(node) && node.namespaceURI === 'http://www.w3.org/1999/xhtml';
    const inMain = insideMain || (htmlElement && node.tagName === 'main');
    if (inMain && htmlElement && ['h1', 'p', 'a'].includes(node.tagName)) found.push(node);
    if ('childNodes' in node) {
      for (const child of node.childNodes) queue.push({ node: child, insideMain: inMain });
    }
  }
  return found;
}

function check(
  id: PracticeCheck['id'],
  passed: boolean,
  candidates: Element[] = [],
): PracticeCheck {
  // A missing or ambiguous tag has no trustworthy line number.
  const line = !passed && candidates.length === 1
    ? candidates[0]?.sourceCodeLocation?.startLine
    : undefined;
  return line === undefined ? { id, passed } : { id, passed, line };
}

/** Server-side HTML5 parsing only. Learner JavaScript is never evaluated. */
export function validateFirstHtmlLesson(code: string): PracticeCheck[] {
  const document = parse(code, { sourceCodeLocationInfo: true });
  const html = descendants(document, 'html')[0];
  const head = descendants(html, 'head')[0];
  const body = descendants(html, 'body')[0];
  const mainElements = mainContent(body);
  const metas = descendants(head, 'meta');
  const encodingTags = metas.filter((meta) => meta.attrs.some(({ name }) => name === 'charset'));
  const viewportTags = metas.filter((meta) => attr(meta, 'name').toLowerCase() === 'viewport');
  const titles = descendants(head, 'title');
  const headings = mainElements.filter((node) => node.tagName === 'h1');
  const paragraphs = mainElements.filter((node) => node.tagName === 'p');
  const links = mainElements.filter((node) => node.tagName === 'a');
  return [
    check('doctype', document.childNodes.some(
      (node) =>
        node.nodeName === '#documentType' && 'name' in node && node.name.toLowerCase() === 'html',
    )),
    check('language', Boolean(attr(html, 'lang').trim()), html ? [html] : []),
    check('encoding', encodingTags.some((meta) => /^utf-?8$/i.test(attr(meta, 'charset').trim())), encodingTags),
    check('viewport', viewportTags.some(
      (meta) => /(?:^|,)\s*width\s*=\s*device-width\s*(?:,|$)/i.test(attr(meta, 'content')),
    ), viewportTags),
    check('title', titles.some(hasText), titles),
    check('heading', headings.some(hasText), headings.length ? headings : descendants(body, 'h1')),
    check('paragraph', paragraphs.some(hasText), paragraphs.length ? paragraphs : descendants(body, 'p')),
    check('link', links.some((link) => {
      if (!hasText(link)) return false;
      try {
        return new URL(attr(link, 'href')).protocol === 'https:';
      } catch {
        return false;
      }
    }), links.length ? links : descendants(body, 'a')),
  ];
}
