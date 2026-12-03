import {
  words as t,
  type BrowserFinal,
  type ProjectStep,
  type ProjectText,
} from './browser-finals';

function step(
  id: string,
  title: ProjectText,
  args: string,
  task: ProjectText,
  hint: ProjectText,
  tests: ProjectStep['tests'],
): ProjectStep {
  return {
    id,
    title,
    task,
    hint,
    starter: 'function solve(' + args + ') {\n  // TODO\n}\n',
    tests,
  };
}
const s = (args: unknown[], expected: unknown) => ({ args, expected });
export const WORKSHOPS = [
  { slug: 'clay', title: 'Clay Studio', seats: 0 },
  { slug: 'paper', title: 'Paper Studio', seats: 3 },
  { slug: 'ink', title: 'Ink Lab', seats: 2 },
];
const reservations = [
  { name: 'Ana', seats: 2 },
  { name: 'Bob', seats: 3 },
];
const bag = [
  { name: 'Rope', packed: false },
  { name: 'Map', packed: true },
];

export const APPLICATION_FINALS: Record<string, BrowserFinal> = {
  nextjs: {
    kind: 'js',
    app: 'nextjs',
    title: t(
      'Workshop directory with Next.js',
      'Каталог мастерских на Next.js',
      'Каталоги устохонаҳо бо Next.js',
    ),
    brief: t(
      'Build the three functions behind a real App Router site. The home page reads URL filters, each workshop has a detail page and an API endpoint returns the matching status. Download your code and run the site locally.',
      'Напишите три функции для сайта на App Router. Главная читает фильтры из URL, у мастерской есть своя страница, API возвращает нужный статус. Скачайте свой код и запустите сайт локально.',
      'Се функсияи сайти App Router-ро нависед. Саҳифаи асосӣ филтрҳоро аз URL мегирад, ҳар устохона саҳифаи худ дорад ва API ҳолати дархостро бармегардонад. Кодро боргирӣ карда сайтро дар компютер иҷро кунед.',
    ),
    steps: [
      step(
        'query',
        t('Read search parameters', 'Разобрать параметры поиска', 'Хондани параметрҳои ҷустуҷӯ'),
        'params',
        t(
          'Return {term,open}. For q use the first value if it is an array. Trim and lowercase text; missing or non-string q gives an empty term. open is true only if the first open value is the string "1".',
          'Верните {term,open}. Для массива q берите первое значение. Обрежьте пробелы и приведите текст к нижнему регистру. Без строки term пустой. open истинен, только если первое значение open равно строке "1".',
          '{term,open} диҳед. Агар q массив бошад, қимати якумро гиред. Фосилаҳои канориро тоза ва ҳарфҳоро хурд кунед. Агар q матн набошад, term холӣ аст. open танҳо ҳангоми "1" будани қимати якуми open true аст.',
        ),
        t(
          'Handle strings and arrays before normalizing.',
          'Сначала разделите строки и массивы.',
          'Аввал матн ва массивро фарқ кунед.',
        ),
        [
          s([{ q: [' INK ', 'clay'], open: ['1', '0'] }], { term: 'ink', open: true }),
          s([{}], { term: '', open: false }),
          s([{ q: false, open: 'true' }], { term: '', open: false }),
        ],
      ),
      step(
        'listing',
        t('Build the directory', 'Собрать каталог', 'Сохтани каталог'),
        'events, filter',
        t(
          'Return slugs in input order when title contains filter.term (case-insensitive). With filter.open true keep only seats > 0.',
          'Верните slug в исходном порядке: title содержит filter.term без учёта регистра. При filter.open оставьте только seats > 0.',
          'Slug-ҳоро бо тартиби додаҳо бароред: title бояд filter.term-ро новобаста ба андозаи ҳарф дар бар гирад. Агар filter.open дуруст бошад, танҳо seats > 0-ро гиред.',
        ),
        t(
          'Test a sold-out workshop and an empty search.',
          'Проверьте занятые места и пустой поиск.',
          'Устохонаи пур ва ҷустуҷӯи холиро санҷед.',
        ),
        [
          s([WORKSHOPS, { term: 'studio', open: true }], ['paper']),
          s([WORKSHOPS, { term: '', open: false }], ['clay', 'paper', 'ink']),
          s([WORKSHOPS, { term: 'code', open: true }], []),
        ],
      ),
      step(
        'detail',
        t('Serve a detail page and API', 'Подготовить страницу и API', 'Саҳифаи тафсилот ва API'),
        'events, slug',
        t(
          'Look up an exact slug. Return {status:200,workshop:{slug,title,seats}} or {status:404,workshop:null}. Your Next.js page uses this for notFound() and the API uses the status.',
          'Найдите точный slug. Верните {status:200,workshop:{slug,title,seats}} или {status:404,workshop:null}. Страница вызовет notFound() по этому результату, API применит статус.',
          'Slug-и дақиқро ёбед. {status:200,workshop:{slug,title,seats}} ё {status:404,workshop:null} диҳед. Саҳифа аз рӯйи ин натиҷа notFound()-ро истифода мебарад ва API ҳамон статусро медиҳад.',
        ),
        t(
          'Zero seats still means the workshop exists.',
          'Ноль мест не отменяет существование мастерской.',
          'Устохона бо сифр ҷой ҳам вуҷуд дорад.',
        ),
        [
          s([WORKSHOPS, 'clay'], { status: 200, workshop: WORKSHOPS[0] }),
          s([WORKSHOPS, 'Ink'], { status: 404, workshop: null }),
          s([[], 'paper'], { status: 404, workshop: null }),
        ],
      ),
    ],
  },
  backend: {
    kind: 'js',
    app: 'backend',
    title: t('Community room booking API', 'API бронирования мест', 'API барои банд кардани ҷой'),
    brief: t(
      'Build a six-seat booking service. The ZIP connects your validation, update and reporting functions to a real local Node HTTP server. Reservations last for the server session.',
      'Сделайте сервис бронирования шести мест. ZIP подключает ваши функции к настоящему локальному HTTP-серверу Node. Данные хранятся, пока сервер запущен.',
      'Барои шаш ҷой хидмати бандкунӣ созед. ZIP функсияҳои шуморо ба сервери маҳаллии HTTP бо Node пайваст мекунад. Бандҳо то қатъ кардани сервер нигоҳ дошта мешаванд.',
    ),
    steps: [
      step(
        'validate',
        t('Validate a booking', 'Проверить заявку', 'Санҷидани дархост'),
        'body',
        t(
          'Return {name,seats} after trimming the name. Require a nonempty string and an integer from 1 through 4. Return null for any invalid input, including null.',
          'Верните {name,seats} с обрезанными пробелами имени. Нужно непустое имя и целое количество мест от 1 до 4. Для любого неверного ввода, в том числе null, верните null.',
          '{name,seats} диҳед ва фосилаҳои канории номро гиред. Ном матни ғайрихолӣ ва шумораи ҷойҳо адади бутуни 1–4 бошад. Барои вуруди хато, аз ҷумла null, null диҳед.',
        ),
        t(
          'Avoid numeric coercion.',
          'Проверяйте число без приведения типов.',
          'Навъи ададро бе табдилдиҳӣ санҷед.',
        ),
        [
          s([{ name: ' Ana ', seats: 2 }], { name: 'Ana', seats: 2 }),
          s([{ name: '', seats: 2 }], null),
          s([{ name: 'Bob', seats: '3' }], null),
          s([null], null),
        ],
      ),
      step(
        'change',
        t('Apply a reservation', 'Изменить брони', 'Тағйири бандҳо'),
        'records, action',
        t(
          'Return {status,records}. A validated add action has {type:"add",name,seats}. Reject a duplicate exact name or a total over 6 with 409, else append {name,seats} with 201. For {type:"remove",name} remove the match with 200 or return 404. On rejection keep records unchanged.',
          'Верните {status,records}. У проверенного add есть {type:"add",name,seats}. При дубле имени или сумме больше 6 верните 409, иначе добавьте {name,seats} в конец с 201. Для {type:"remove",name} удалите бронь с 200 либо верните 404. При отказе сохраните записи.',
          '{status,records} диҳед. Add-и санҷидашуда {type:"add",name,seats} дорад. Агар ном такрорӣ ё ҷамъ аз 6 зиёд бошад, 409 диҳед, вагарна {name,seats}-ро ба охир илова карда 201 диҳед. Барои {type:"remove",name} бандро бо 200 гиред ё 404 диҳед. Ҳангоми рад сабтҳо ҳифз шаванд.',
        ),
        t(
          'Check capacity before committing an addition.',
          'Проверьте остаток до добавления.',
          'Пеш аз илова ҷойҳои холиро санҷед.',
        ),
        [
          s([reservations, { type: 'add', name: 'Zar', seats: 1 }], {
            status: 201,
            records: [...reservations, { name: 'Zar', seats: 1 }],
          }),
          s([reservations, { type: 'add', name: 'Zar', seats: 2 }], {
            status: 409,
            records: reservations,
          }),
          s([reservations, { type: 'remove', name: 'Ana' }], {
            status: 200,
            records: [reservations[1]],
          }),
          s([[], { type: 'remove', name: 'Ana' }], { status: 404, records: [] }),
          s([reservations, { type: 'add', name: 'Ana', seats: 1 }], {
            status: 409,
            records: reservations,
          }),
        ],
      ),
      step(
        'summary',
        t('Publish the capacity report', 'Собрать отчёт загрузки', 'Ҳисоботи ҷойҳо'),
        'records',
        t(
          'Return {booked,free,names}. Sum the seats, compute free out of six, and list names in arrival order. The API returns this after every successful operation and on GET.',
          'Верните {booked,free,names}. Сложите места, посчитайте остаток из шести и выведите имена в порядке брони. API отдаёт отчёт при GET и после успешных изменений.',
          '{booked,free,names} диҳед. Ҷойҳои бандро ҷамъ кунед, боқимондаро аз шаш ёбед ва номҳоро бо тартиби бандкунӣ бароред. API инро дар GET ва баъди тағйирот бармегардонад.',
        ),
        t(
          'Count seats, not the number of bookings.',
          'Считайте места по каждой брони.',
          'Ҷойҳоро аз ҳар банд ҷамъ кунед.',
        ),
        [
          s([reservations], { booked: 5, free: 1, names: ['Ana', 'Bob'] }),
          s([[]], { booked: 0, free: 6, names: [] }),
          s(
            [
              [
                { name: 'A', seats: 4 },
                { name: 'B', seats: 2 },
              ],
            ],
            { booked: 6, free: 0, names: ['A', 'B'] },
          ),
        ],
      ),
    ],
  },
  mobile: {
    kind: 'js',
    app: 'mobile',
    title: t('Trip packing checklist', 'Мобильный список вещей', 'Рӯйхати ашёи сафар'),
    brief: t(
      'Build the state logic of a packing checklist. Use the preview or open the exported screen in a blank Expo application. Select items, keep track of progress and show packed items only.',
      'Напишите логику мобильного списка вещей. Используйте предпросмотр или откройте экспортированный экран в пустом приложении Expo. Отмечайте вещи, считайте прогресс и включайте фильтр собранного.',
      'Мантиқи рӯйхати ашёи сафарро созед. Пешнамоишро истифода баред ё экрани гирифтаатонро дар барномаи холии Expo кушоед. Ашёро қайд кунед, пешрафтро бинед ва филтри ашёи ҷамъшударо фаъол кунед.',
    ),
    steps: [
      step(
        'items',
        t('Read a packing list', 'Разобрать список вещей', 'Хондани рӯйхат'),
        'text',
        t(
          'Split comma-separated text; trim names, skip empty entries and duplicate names ignoring case, keep first spelling and order. Return [{name,packed:false}].',
          'Разделите текст по запятым, уберите внешние пробелы, пропустите пустые названия и повторы без учёта регистра. Сохраните первое написание и порядок. Верните [{name,packed:false}].',
          'Матнро бо вергул ҷудо кунед. Фосилаҳои канорӣ, номи холӣ ва такрорро новобаста ба андозаи ҳарф гиред. Номи якум ва тартибро нигоҳ доред. [{name,packed:false}] диҳед.',
        ),
        t(
          'Use the lowercase name as a lookup key.',
          'Для поиска повторов используйте нижний регистр.',
          'Барои ёфтани такрор номи хурдҳарфро истифода баред.',
        ),
        [
          s(
            [' Rope,Map, rope '],
            [
              { name: 'Rope', packed: false },
              { name: 'Map', packed: false },
            ],
          ),
          s([', ,'], []),
          s(['hat'], [{ name: 'hat', packed: false }]),
        ],
      ),
      step(
        'toggle',
        t('Toggle one item', 'Отметить одну вещь', 'Қайд кардани як ашё'),
        'items, name',
        t(
          'Return the same ordered items with packed inverted for the exact matching name. Keep every other item as it was. Unknown name leaves the list unchanged.',
          'Верните вещи в прежнем порядке, переключив packed только для точного имени. Для неизвестного имени оставьте список прежним.',
          'Бо ҳамон тартиб рӯйхат диҳед. Танҳо packed-и ашёи номи дақиқаш мувофиқро чаппа кунед. Барои номи номаълум чизе тағйир надиҳед.',
        ),
        t(
          'A second tap unpacks the item.',
          'Повторное нажатие снимает отметку.',
          'Пахши дуюм қайдро мебардорад.',
        ),
        [
          s([bag, 'Rope'], [{ name: 'Rope', packed: true }, bag[1]]),
          s([bag, 'Map'], [bag[0], { name: 'Map', packed: false }]),
          s([bag, 'rope'], bag),
        ],
      ),
      step(
        'screen',
        t('Render the trip summary', 'Подготовить экран поездки', 'Натиҷаи ҷамъбастии сафар'),
        'items, packedOnly',
        t(
          'Return {visible,packed,total,ready}. visible is the ordered array of names, filtered to packed items only if packedOnly is true. Counts use the full list. ready requires a nonempty list with everything packed.',
          'Верните {visible,packed,total,ready}. visible — имена по порядку с фильтром собранного при packedOnly=true. Счётчики относятся ко всему списку. ready истинно только для непустого полностью собранного списка.',
          '{visible,packed,total,ready} диҳед. visible рӯйхати номҳост: ҳангоми packedOnly=true танҳо ашёи қайдшударо гиред. Шумораҳо барои тамоми рӯйхатанд. ready фақат барои рӯйхати ғайрихолии пурра ҷамъшуда true аст.',
        ),
        t(
          'Compute the totals before filtering the visible rows.',
          'Посчитайте итоги до фильтрации.',
          'Ҷамъро пеш аз филтри сатрҳо ҳисоб кунед.',
        ),
        [
          s([bag, true], { visible: ['Map'], packed: 1, total: 2, ready: false }),
          s([[], false], { visible: [], packed: 0, total: 0, ready: false }),
          s([[{ name: 'Map', packed: true }], false], {
            visible: ['Map'],
            packed: 1,
            total: 1,
            ready: true,
          }),
          s([bag, false], { visible: ['Rope', 'Map'], packed: 1, total: 2, ready: false }),
        ],
      ),
    ],
  },
};
