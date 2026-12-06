import type { HTML_CHECK_IDS } from '@/lib/grading/html-grader';
import type { InterfaceLocale } from '@/lib/locale';

export type HtmlExplanationCheckId = typeof HTML_CHECK_IDS[number];
export type HtmlExplanationFocus = 'location' | 'example';
export type HtmlExplanationInput = { checkId: HtmlExplanationCheckId; locale: InterfaceLocale };

const examples: Record<HtmlExplanationCheckId, string> = {
  doctype: '<!doctype html>',
  language: '<html lang="en">',
  encoding: '<meta charset="utf-8">',
  viewport: '<meta name="viewport" content="width=device-width, initial-scale=1">',
  title: '<title>My page</title>',
  heading: '<main><h1>My page</h1></main>',
  paragraph: '<main><p>My first page.</p></main>',
  link: '<main><a href="https://developer.mozilla.org/">HTML documentation</a></main>',
};

const locations: Record<InterfaceLocale, Record<HtmlExplanationCheckId, string>> = {
  tg: {
    doctype: 'Эъломияи навъи ҳуҷҷатро дар сатри аввал, пеш аз <html>, навис.',
    language: 'Атрибути lang-ро дар теги кушояндаи <html> мон. Барои матни тоҷикӣ lang="tg" навис.',
    encoding: 'Теги meta барои UTF-8-ро дар аввали <head> гузор.',
    viewport: 'Теги meta бо name="viewport"-ро дар дохили <head> мон ва width=device-width-ро ба content илова кун.',
    title: 'Дар <head> теги <title> гузор ва байни тегҳои кушояндаву пӯшанда номи саҳифаро навис.',
    heading: 'Сарлавҳаи дорои матнро дар <h1> ва худи <h1>-ро дар дохили <main> гузор.',
    paragraph: 'Дар дохили <main> матнатро байни <p> ва </p> навис.',
    link: 'Дар дохили <main> теги <a> мон. Дар href суроғаи HTTPS ва байни тегҳо матни пайвандро навис.',
  },
  ru: {
    doctype: 'Объявление типа документа ставится первой строкой, перед <html>.',
    language: 'Атрибут lang ставится в открывающем теге <html>. Для русского текста используйте lang="ru".',
    encoding: 'Поместите тег meta для UTF-8 в начало <head>.',
    viewport: 'Добавьте в <head> тег meta с name="viewport". В атрибуте content укажите width=device-width.',
    title: 'В <head> добавьте тег <title> и впишите название страницы между открывающим и закрывающим тегами.',
    heading: 'Поместите <h1> внутрь <main> и добавьте в заголовок текст.',
    paragraph: 'Внутри <main> поставьте теги <p> и </p>, а между ними впишите свой текст.',
    link: 'Поместите <a> внутрь <main>. Укажите HTTPS-адрес в href и добавьте текст ссылки между тегами.',
  },
  en: {
    doctype: 'Put the document type declaration on the first line, before <html>.',
    language: 'Put the lang attribute on the opening <html> tag. For English content, use lang="en".',
    encoding: 'Put the meta tag that declares UTF-8 near the start of <head>.',
    viewport: 'Put the meta tag with name="viewport" inside <head> and include width=device-width in content.',
    title: 'Add a <title> inside <head> and write the page title between the two title tags.',
    heading: 'Put the <h1> inside <main> and make sure the heading contains text.',
    paragraph: 'Inside <main>, put your text between <p> and </p>.',
    link: 'Inside <main>, add an <a> tag with an HTTPS address in href and visible link text between the tags.',
  },
  es: {
    doctype: 'Coloca la declaración del tipo de documento en la primera línea, antes de <html>.',
    language: 'Pon el atributo lang en la etiqueta de apertura <html>. Para contenido en español, usa lang="es".',
    encoding: 'Pon la etiqueta meta que declara UTF-8 al principio de <head>.',
    viewport: 'Añade en <head> una etiqueta meta con name="viewport". Incluye width=device-width en content.',
    title: 'Añade un <title> en <head> y escribe el título de la página entre las dos etiquetas.',
    heading: 'Coloca el <h1> dentro de <main> y escribe texto en el encabezado.',
    paragraph: 'Dentro de <main>, escribe tu texto entre <p> y </p>.',
    link: 'En <main>, añade un <a> con una dirección HTTPS en href y texto visible entre las etiquetas.',
  },
};

export const EXPLANATION_COPY = {
  tg: { explain: 'Шарҳи AI барои хатои аввал', unavailable: 'Шарҳи AI ҳоло дастрас нест. Аз дастури боло истифода бар.', example: 'Мисол:' },
  ru: { explain: 'Объяснить первую ошибку с ИИ', unavailable: 'Объяснение ИИ сейчас недоступно. Следуйте подсказке выше.', example: 'Например:' },
  en: { explain: 'Explain the first issue with AI', unavailable: 'AI guidance is unavailable. Use the fix above.', example: 'For example:' },
  es: { explain: 'Explicar el primer error con IA', unavailable: 'La explicación de IA no está disponible. Usa la corrección de arriba.', example: 'Por ejemplo:' },
} satisfies Record<InterfaceLocale, { explain: string; unavailable: string; example: string }>;

export function rubricLocation(locale: InterfaceLocale, checkId: HtmlExplanationCheckId) {
  return locations[locale][checkId];
}

export function rubricExample(locale: InterfaceLocale, checkId: HtmlExplanationCheckId) {
  if (checkId === 'language') return '<html lang="' + locale + '">';
  return examples[checkId];
}
