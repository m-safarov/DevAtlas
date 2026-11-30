import { parse, serialize, type DefaultTreeAdapterTypes } from 'parse5';
import { validateFirstHtmlLesson } from '@/lib/practice/html-validator';
import type { PracticeCheck } from '@/lib/practice/types';

export type HtmlCheck = PracticeCheck;
export const HTML_CHECK_IDS = [
  'doctype',
  'language',
  'encoding',
  'viewport',
  'title',
  'heading',
  'paragraph',
  'link',
] as const;

/** Match server-side semantic grading with a parser that cannot load browser resources. */
export const gradeHtmlDocument = validateFirstHtmlLesson;

const previewPolicy =
  "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none';\">";

/** Use with an opaque sandbox iframe. Preview links stay inside the document. */
export function safeHtmlPreview(code: string) {
  try {
    const document = parse(code);
    type ParentNode = DefaultTreeAdapterTypes.ParentNode;
    const parents: ParentNode[] = [document];
    while (parents.length) {
      const parent = parents.pop()!;
      parent.childNodes = parent.childNodes.filter(
        (node) =>
          !('tagName' in node && node.tagName === 'meta' &&
            node.attrs.some((attribute) => attribute.name === 'http-equiv')),
      );
      for (const child of parent.childNodes) {
        if ('tagName' in child && ['a', 'area'].includes(child.tagName)) {
          for (const attr of child.attrs) {
            if (attr.name === 'href' && !attr.value.startsWith('#')) attr.value = '#';
          }
        }
        if ('childNodes' in child) parents.push(child);
      }
    }
    return previewPolicy + serialize(document);
  } catch {
    return previewPolicy;
  }
}
