import type { ProjectText } from './browser-finals';

const t = (en: string, ru: string, tg: string): ProjectText => ({ en, ru, tg });

export type WebCourse = 'html' | 'css';
export type WebStageId = 'directory' | 'exhibit' | 'portfolio' | 'notice' | 'cards' | 'board';
export type WebStage = {
  id: WebStageId;
  title: ProjectText;
  task: ProjectText;
  checks: ProjectText[];
};
export type WebDesignProject = { title: ProjectText; brief: ProjectText; steps: WebStage[] };

const heading = t(
  'One visible h1 identifies the page.',
  'Один видимый h1 называет страницу.',
  'Як h1-и намоён номи саҳифаро нишон медиҳад.',
);
const navigation = t(
  'Both navigation links open the matching, headed sections.',
  'Обе ссылки в nav ведут к нужным разделам с заголовками.',
  'Ҳар ду пайванди nav ба бахши мувофиқи дорои сарлавҳа мебарад.',
);
const articles = t(
  'Two visible articles have different headings and their own paragraphs.',
  'Две видимые работы имеют разные заголовки и собственные абзацы.',
  'Ду кори намоён сарлавҳаҳои гуногун ва параграфҳои худро доранд.',
);
const noOverflow = t(
  'The content fits both widths without horizontal scrolling.',
  'На обеих ширинах содержимое помещается без горизонтальной прокрутки.',
  'Муҳтаво дар ҳар ду паҳно бе ҳаракати уфуқӣ ҷой мегирад.',
);
const mobile = t(
  'At 360 px, all three cards are stacked without overlapping.',
  'При 360 px три карточки расположены в одной колонке без перекрытия.',
  'Дар паҳнои 360 px се корт дар як сутун бе болои ҳам омадан ҷой мегирад.',
);
const desktop = t(
  'At 800 px, at least two cards are side by side.',
  'При 800 px хотя бы две карточки стоят рядом.',
  'Дар паҳнои 800 px ҳадди ақал ду корт паҳлу ба паҳлу меистад.',
);
const inset = t(
  'Each card has at least 16 px of padding on all four sides.',
  'В каждой карточке внутренние отступы со всех сторон не менее 16 px.',
  'Дар ҳар корт фосилаи дохилии чор тараф ҳадди ақал 16 px аст.',
);

export const WEB_DESIGN_FINALS: Record<WebCourse, WebDesignProject> = {
  html: {
    title: t(
      'A portfolio people can navigate',
      'Портфолио с понятной навигацией',
      'Портфолио бо роҳнамоии равшан',
    ),
    brief: t(
      'Create a one-page portfolio that someone can browse offline. First practise section navigation and writing up two pieces of work. Then build a fresh portfolio using both skills.',
      'Соберите одностраничное портфолио для просмотра офлайн. Сначала потренируйтесь связывать разделы и представлять две работы. Затем самостоятельно соберите новое портфолио.',
      'Портфолиои яксаҳифагӣ созед, ки кас онро офлайн дида тавонад. Аввал сохтани роҳнамо ва муаррифии ду корро машқ кунед. Баъд портфолиои худро аз аввал созед.',
    ),
    steps: [
      {
        id: 'directory',
        title: t('Visitor directory', 'Справочник посетителя', 'Роҳнамои меҳмон'),
        task: t(
          'Write a main with one h1 for a studio open day. Under main add a nav with two named links to #visit and #hours. Each target is a section with its own h2 and a paragraph giving one practical detail. Try both links in the preview.',
          'Создайте main с одним h1 для дня открытых дверей студии. Внутри main добавьте nav с двумя подписанными ссылками на #visit и #hours. Каждый адрес ведёт к section с h2 и абзацем с полезной деталью. Откройте обе ссылки в предпросмотре.',
          'Барои рӯзи дарҳои кушодаи студия main бо як h1 созед. Дар дохили main як nav бо ду пайванди номдор ба #visit ва #hours гузоред. Ҳар бахши section бояд h2 ва як параграфи маълумот дошта бошад. Ду пайвандро дар пешнамоиш кушоед.',
        ),
        checks: [
          heading,
          navigation,
          t(
            'Each destination has a visible paragraph with useful text.',
            'В каждом разделе есть видимый абзац с текстом.',
            'Дар ҳар бахш параграфи намоён бо матн ҳаст.',
          ),
        ],
      },
      {
        id: 'exhibit',
        title: t('Exhibit two works', 'Представьте две работы', 'Ду коратонро муаррифӣ кунед'),
        task: t(
          'Build a small exhibition in main. Give it one h1. Add two article elements about different works, each with an h2 and a paragraph describing a decision you made. In each article add a list with at least two materials or tools you used.',
          'Соберите небольшую выставку в main с одним h1. Представьте две разные работы в двух article: у каждой h2 и абзац о вашем решении. Добавьте к каждой работе список минимум из двух материалов или инструментов.',
          'Дар main намоишгоҳи хурд бо як h1 созед. Ду кори гуногунро дар ду article ҷойгир кунед: ҳар кор h2 ва параграфе дар бораи қарори шумо дошта бошад. Барои ҳар кор рӯйхати на камтар аз ду мавод ё асбоб нависед.',
        ),
        checks: [
          heading,
          articles,
          t(
            'Each article lists at least two nonempty items.',
            'В списке каждой работы есть хотя бы два непустых пункта.',
            'Рӯйхати ҳар кор ҳадди ақал ду банди ғайрихолӣ дорад.',
          ),
        ],
      },
      {
        id: 'portfolio',
        title: t('Final portfolio', 'Итоговое портфолио', 'Портфолиои ҷамъбастӣ'),
        task: t(
          'Create a new portfolio in main with one h1 and a short introduction. Build a nav to two sections, #work and #contact, each with h2. In #work include two original articles with different h3 titles and a paragraph about the outcome. In #contact give a fictional author and email in an address. Check both viewport widths, then download your page.',
          'Создайте новое портфолио в main с одним h1 и коротким вступлением. Навигация ведёт к двум section с h2: #work и #contact. В #work добавьте два собственных article с разными h3 и абзацами о результате. В #contact поместите в address вымышленное имя автора и email. Проверьте обе ширины и скачайте страницу.',
          'Дар main портфолиои нав бо як h1 ва муқаддимаи кӯтоҳ созед. Дар nav ба ду section-и дорои h2 бо ID-ҳои #work ва #contact пайванд диҳед. Дар #work ду article бо h3-ҳои гуногун ва параграф дар бораи натиҷа нависед. Дар #contact ном ва почтаи хаёлии муаллифро дар address ҷойгир кунед. Ҳар ду паҳноро санҷед ва саҳифаро боргирӣ кунед.',
        ),
        checks: [
          heading,
          t(
            'A visible introductory paragraph precedes the work section.',
            'Перед разделом работ виден абзац-вступление.',
            'Пеш аз бахши корҳо параграфи муқаддима намоён аст.',
          ),
          navigation,
          articles,
          t(
            'The contact address contains a name and an email.',
            'В address указаны имя и электронная почта.',
            'Дар address ном ва почтаи электронӣ ҳаст.',
          ),
          noOverflow,
        ],
      },
    ],
  },
  css: {
    title: t(
      'Responsive workshop board',
      'Адаптивная афиша мастерских',
      'Эълонҳои мутобиқшавандаи маҳфилҳо',
    ),
    brief: t(
      'A community centre has three workshops. Use your own CSS to make a schedule people can scan on phones and desktops. The workshop data is already in the HTML. You control its layout and presentation.',
      'У центра три мастерских. Оформите расписание собственным CSS для телефона и компьютера. Данные уже находятся в HTML. Вы определяете читаемость, компоновку и внешний вид.',
      'Марказ се маҳфил дорад. Бо CSS-и худ ҷадвалеро созед, ки дар телефон ва компютер хонданаш осон бошад. Маълумот дар HTML тайёр аст. Тартиб ва намуди онро худатон месозед.',
    ),
    steps: [
      {
        id: 'notice',
        title: t('A readable notice', 'Читаемое объявление', 'Эълони хонданбоб'),
        task: t(
          'Style the notice: set h1 to at least 36 px, give .workshop at least 16 px of padding on every side and make the .action link a visible target at least 44 px tall. Work with the provided document and inspect it at both widths.',
          'Оформите объявление: h1 не меньше 36 px, у .workshop внутренние отступы от 16 px с каждой стороны, ссылка .action должна быть видимой целью высотой минимум 44 px. Проверьте обе ширины.',
          'Эълонро оро диҳед: андозаи h1 на камтар аз 36 px, фосилаи дохилии чор тарафи .workshop аз 16 px ва баландии пайванди намоёни .action на камтар аз 44 px бошад. Ҳар ду паҳноро санҷед.',
        ),
        checks: [
          t(
            'The heading is at least 36 px at both widths.',
            'При обеих ширинах размер заголовка не меньше 36 px.',
            'Андозаи сарлавҳа дар ҳар ду паҳно на камтар аз 36 px аст.',
          ),
          inset,
          t(
            'The action link has a hit area at least 44 px high.',
            'Высота кликабельной области ссылки не меньше 44 px.',
            'Баландии минтақаи пахшшавандаи пайванд на камтар аз 44 px аст.',
          ),
        ],
      },
      {
        id: 'cards',
        title: t('Arrange the cards', 'Разложите карточки', 'Кортҳоро ҷойгир кунед'),
        task: t(
          'Style .schedule and its three .workshop children. At 360 px use one column. At 800 px place at least two cards in a row. Keep at least 12 px between neighbours. Either grid or flex is welcome. Check that both widths fit.',
          'Оформите .schedule с тремя элементами .workshop. При 360 px нужен один столбец, при 800 px — минимум две карточки в ряд. Между соседями оставьте от 12 px. Можно использовать Grid или Flex. Проверьте отсутствие горизонтальной прокрутки.',
          'Дар .schedule се .workshop ҷойгир кунед. Дар 360 px як сутун, дар 800 px камаш ду корт дар як қатор бошад. Байни ҳамсояҳо ҳадди ақал 12 px монед. Grid ё Flex истифода баред. Боварӣ ҳосил кунед, ки саҳифа дар ҳар ду паҳно ҷой мегирад.',
        ),
        checks: [
          mobile,
          desktop,
          t(
            'Adjacent cards have at least 12 px between them.',
            'Соседние карточки разделены промежутком от 12 px.',
            'Байни кортҳои ҳамсоя ҳадди ақал 12 px фосила ҳаст.',
          ),
          noOverflow,
        ],
      },
      {
        id: 'board',
        title: t('Final workshop board', 'Итоговая афиша', 'Ҷадвали ҷамъбастӣ'),
        task: t(
          'Deliver a fresh stylesheet for the whole board. Stack the workshops at 360 px and show at least two side by side at 800 px, with a 12 px gap. Give every card 16 px of padding on all sides. Distinguish .status.open from .status.full with different opaque background colours. Keep all .action link targets at least 44 px tall. Inspect both layouts and export the working board.',
          'Напишите новую таблицу стилей для всей афиши. При 360 px карточки идут в один столбец, при 800 px минимум две стоят рядом. Отступ между ними от 12 px, внутренние поля каждой от 16 px. Для .status.open и .status.full задайте разные непрозрачные фоны. Высота всех ссылок .action от 44 px. Проверьте оба макета и сохраните рабочую афишу.',
          'Барои тамоми ҷадвал CSS-и нав нависед. Дар 360 px кортҳоро дар як сутун ва дар 800 px камаш дуто паҳлуи ҳам монед. Фосилаи байни онҳо аз 12 px ва фосилаи дохилии ҳар корт аз 16 px бошад. Барои .status.open ва .status.full ду ранги заминаи гуногуни ношаффоф гузоред. Баландии ҳамаи пайвандҳои .action аз 44 px бошад. Ҳар ду тарҳро бинед ва ҷадвали худро боргирӣ кунед.',
        ),
        checks: [
          mobile,
          desktop,
          t(
            'The gaps between neighbouring cards are at least 12 px.',
            'Промежутки между соседними карточками от 12 px.',
            'Фосилаи байни кортҳои ҳамсоя аз 12 px аст.',
          ),
          inset,
          t(
            'Open and full badges have different solid background colours.',
            'У статусов «есть места» и «мест нет» разные непрозрачные фоны.',
            'Нишонаҳои ҷойдор ва пур ду ранги гуногуни ношаффоф доранд.',
          ),
          t(
            'Every action link has a hit area at least 44 px high.',
            'Все ссылки-действия имеют кликабельную область высотой от 44 px.',
            'Ҳар пайванд минтақаи пахшшавандаи на камтар аз 44 px дорад.',
          ),
          noOverflow,
        ],
      },
    ],
  },
};
