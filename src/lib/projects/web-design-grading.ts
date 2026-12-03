import type { WebStageId } from '@/content/projects/web-design-finals';

function drawn(element: Element | null): element is Element {
  if (!element) return false;
  const rect = element.getBoundingClientRect();
  const view = element.ownerDocument.defaultView;
  if (!view || !rect.width || !rect.height) return false;
  for (let current: Element | null = element; current; current = current.parentElement) {
    const style = view.getComputedStyle(current);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)
      return false;
  }
  return true;
}

function hasText(element: Element | null) {
  return drawn(element) && Boolean((element as HTMLElement).innerText.trim());
}

function hasHeadedRoute(main: Element | null, id: string) {
  const target = main?.querySelector('section#' + id);
  const links = main?.querySelectorAll('nav a[href="#' + id + '"]') ?? [];
  return Boolean(target && hasText(target.querySelector('h2')) && [...links].some(hasText));
}

function fits(document: Document) {
  return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
}

function htmlChecks(document: Document, stage: WebStageId) {
  const main = document.querySelector('main');
  const h1 = main?.querySelector('h1') ?? null;
  const heading = hasText(h1) && document.querySelectorAll('h1').length === 1;
  if (stage === 'directory') {
    const ids = ['visit', 'hours'];
    return [
      heading,
      ids.every((id) => hasHeadedRoute(main, id)),
      ids.every((id) => hasText(main?.querySelector('section#' + id + ' p') ?? null)),
    ];
  }
  const root = stage === 'portfolio' ? main?.querySelector('#work') : main;
  const items = [...(root?.querySelectorAll('article') ?? [])];
  const titleTag = stage === 'portfolio' ? 'h3' : 'h2';
  const good = items.filter(
    (item) => hasText(item.querySelector(titleTag)) && hasText(item.querySelector('p')),
  );
  const twoWorks =
    new Set(
      good.map((item) =>
        (item.querySelector(titleTag) as HTMLElement).innerText.trim().toLocaleLowerCase(),
      ),
    ).size >= 2;
  if (stage === 'exhibit') {
    return [
      heading,
      twoWorks,
      items.length >= 2 &&
        items.every(
          (item) => [...item.querySelectorAll('ul > li, ol > li')].filter(hasText).length >= 2,
        ),
    ];
  }
  const work = main?.querySelector('section#work');
  const intro = Boolean(
    work &&
    [...(main?.querySelectorAll('p') ?? [])].some(
      (p) =>
        hasText(p) &&
        !p.closest('section,article,nav') &&
        p.compareDocumentPosition(work) & Node.DOCUMENT_POSITION_FOLLOWING,
    ),
  );
  const contact = main?.querySelector('section#contact address') as HTMLElement | null;
  const address = hasText(contact) ? contact!.innerText : '';
  const email = /[^\s@]+@[^\s@]+\.[^\s@]+/;
  return [
    heading,
    intro,
    hasHeadedRoute(main, 'work') && hasHeadedRoute(main, 'contact'),
    twoWorks,
    email.test(address) && /\p{L}{2}/u.test(address.replace(email, '')),
    fits(document),
  ];
}

function cssChecks(document: Document, stage: WebStageId, size: number) {
  const view = document.defaultView!;
  const cards = [...document.querySelectorAll('.workshop')];
  const actionLinks = [...document.querySelectorAll('.action')];
  const allDrawn = cards.length > 0 && cards.every(drawn);
  const padded =
    allDrawn &&
    cards.every((card) => {
      const css = view.getComputedStyle(card);
      return [css.paddingLeft, css.paddingTop, css.paddingRight, css.paddingBottom].every(
        (value) => parseFloat(value) >= 16,
      );
    });
  const links =
    actionLinks.length === cards.length &&
    actionLinks.every((a) => drawn(a) && a.getBoundingClientRect().height >= 43.9);
  if (stage === 'notice') {
    const h1 = document.querySelector('h1');
    return [drawn(h1) && parseFloat(view.getComputedStyle(h1).fontSize) >= 36, padded, links];
  }
  const rects = cards.map((card) => card.getBoundingClientRect());
  const total = rects.length === 3 && allDrawn;
  const column =
    total &&
    rects.every(
      (r, i) => !i || (Math.abs(r.left - rects[0].left) < 2 && r.top >= rects[i - 1].bottom - 0.5),
    );
  const sameRow = (a: DOMRect, b: DOMRect) =>
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const pairs = rects.flatMap((a, i) => rects.slice(i + 1).map((b) => [a, b] as const));
  const row =
    total &&
    pairs.some(([a, b]) => sameRow(a, b) && (a.right <= b.left + 0.5 || b.right <= a.left + 0.5));
  const gap =
    total &&
    pairs.every(
      ([a, b]) =>
        Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom) >= 11.9,
    );
  const layout = [size !== 360 || column, size !== 800 || row, gap];
  if (stage === 'cards') return [...layout, fits(document)];
  const bg = (selector: string) => {
    const element = document.querySelector(selector);
    if (!drawn(element)) return '';
    const color = view.getComputedStyle(element).backgroundColor;
    // CSSOM returns rgb() for opaque sRGB and rgba() for translucent backgrounds.
    return color === 'transparent' || /^rgba\(/.test(color) || /\//.test(color) ? '' : color;
  };
  const open = bg('.status.open'),
    full = bg('.status.full');
  return [...layout, padded, Boolean(open && full && open !== full), links, fits(document)];
}

/** Each position maps to a localized, learner-visible criterion in the authored stage. */
export function gradeWebDocument(document: Document, stage: WebStageId, width: number) {
  return ['directory', 'exhibit', 'portfolio'].includes(stage)
    ? htmlChecks(document, stage)
    : cssChecks(document, stage, width);
}
