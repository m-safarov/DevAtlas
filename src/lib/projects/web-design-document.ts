import { parse, serialize } from 'parse5';
import { safeHtmlPreview } from '@/lib/grading/html-grader';
import type { ActiveInterfaceLocale } from '@/lib/locale';
import type { WebCourse, WebStage } from '@/content/projects/web-design-finals';

const board = {
  en: {
    title: 'Community workshops',
    works: ['Bookbinding', 'Woodwork', 'Drawing'],
    time: ['09:00–10:00', '10:30–12:00', '14:00–15:30'],
    open: 'Places available',
    full: 'Fully booked',
    action: 'View details',
    details: 'Workshop information',
    note: 'The workshop desk opens at 08:30. Bring a notebook.',
  },
  ru: {
    title: 'Мастерские района',
    works: ['Переплёт', 'Работа с деревом', 'Рисунок'],
    time: ['09:00–10:00', '10:30–12:00', '14:00–15:30'],
    open: 'Есть места',
    full: 'Мест нет',
    action: 'Подробнее',
    details: 'Информация о занятиях',
    note: 'Стойка регистрации открывается в 08:30. Возьмите блокнот.',
  },
  tg: {
    title: 'Маҳфилҳои маҳалла',
    works: ['Саҳҳофӣ', 'Кор бо чӯб', 'Рассомӣ'],
    time: ['09:00–10:00', '10:30–12:00', '14:00–15:30'],
    open: 'Ҷой ҳаст',
    full: 'Ҷой нест',
    action: 'Маълумоти бештар',
    details: 'Маълумот дар бораи машғулиятҳо',
    note: 'Бақайдгирӣ соати 08:30 оғоз мешавад. Дафтарча биёред.',
  },
};

export function starterFor(course: WebCourse, stage: WebStage, locale: ActiveInterfaceLocale) {
  if (course === 'css') return '/* .schedule  .workshop  .status.open  .status.full  .action */\n';
  return (
    '<!doctype html>\n<html lang="' +
    locale +
    '">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>' +
    stage.title[locale] +
    '</title>\n</head>\n<body>\n\n</body>\n</html>\n'
  );
}

export function workshopMarkup(stage: WebStage, locale: ActiveInterfaceLocale) {
  const copy = board[locale];
  const cards = copy.works
    .slice(0, stage.id === 'notice' ? 1 : 3)
    .map(
      (name, i) =>
        '<article class="workshop">\n  <span class="status ' +
        (i === 1 ? 'full' : 'open') +
        '">' +
        (i === 1 ? copy.full : copy.open) +
        '</span>\n  <h2>' +
        name +
        '</h2>\n  <p>' +
        copy.time[i] +
        '</p>\n  <a class="action" href="#details">' +
        copy.action +
        '</a>\n</article>',
    );
  return (
    '<main>\n<h1>' +
    copy.title +
    '</h1>\n<div class="schedule">\n' +
    cards.join('\n') +
    '\n</div>\n<section id="details"><h2>' +
    copy.details +
    '</h2><p>' +
    copy.note +
    '</p></section>\n</main>'
  );
}

export function webDocument(
  course: WebCourse,
  stage: WebStage,
  locale: ActiveInterfaceLocale,
  code: string,
) {
  const raw =
    course === 'html'
      ? code
      : '<!doctype html><html lang="' +
        locale +
        '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
        stage.title[locale] +
        '</title><style>body{font-family:system-ui,sans-serif}' +
        code.replace(/<\/style/gi, '<\\/style') +
        '</style></head><body>' +
        workshopMarkup(stage, locale) +
        '</body></html>';
  // The shared preview policy permits local inline styles and data images, and keeps links in-page.
  const doc = parse(safeHtmlPreview(raw));
  doc.childNodes = doc.childNodes.filter((node) => node.nodeName !== '#documentType');
  return '<!doctype html>\n' + serialize(doc);
}
