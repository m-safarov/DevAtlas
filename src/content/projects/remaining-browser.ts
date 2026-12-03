import { type BrowserFinal, words as t } from './browser-finals';

export const REMAINING_BROWSER: Record<string, BrowserFinal> = {
  'javascript-1': {
    kind: 'js',
    title: t('Soup kitchen shopping list', 'Закупка для учебной кухни', 'Рӯйхати хариди ошхона'),
    brief: t(
      'A cooking club needs to feed a changing number of guests. Work in whole grams, whole packs and integer cents. First calculate portions and purchases separately. Then print the shopping order from the pantry records.',
      'Учебная кухня готовит обед для разного числа гостей. Считайте в целых граммах, упаковках и центах. Сначала рассчитайте порции и упаковки, затем составьте заказ с учётом запасов.',
      'Ошхонаи омӯзишӣ барои шумораи гуногуни меҳмонон хӯрок омода мекунад. Грамм, баста ва сентро бо ададҳои бутун ҳисоб кунед. Аввал порсия ва харидро ҷудо ҳисоб карда, баъд аз рӯйи захира фармоиш созед.',
    ),
    steps: [
      {
        id: 'portions',
        title: t('Weigh the ingredients', 'Взвесьте продукты', 'Вазни маҳсулотро ёбед'),
        task: t(
          'solve(recipe, guests). Each row is [name, gramsPerGuest]. Return [name, requiredGrams] rows in the same order, including zero. All quantities are nonnegative integers.',
          'solve(recipe, guests). Каждая строка — [название, граммыНаГостя]. Верните строки [название, нужныеГраммы] в исходном порядке, включая нули. Количества целые и неотрицательные.',
          'solve(recipe, guests). Ҳар сатр [ном, граммБаЯкМеҳмон] аст. Сатрҳои [ном, граммиЛозим]-ро бо ҳамон тартиб, аз ҷумла сифрҳо, баргардонед. Миқдорҳо ададҳои бутуни ғайриманфӣ ҳастанд.',
        ),
        hint: t(
          'Calculate each ingredient independently of the previous ingredient.',
          'Считайте каждый продукт отдельно от предыдущего.',
          'Ҳар маҳсулотро аз маҳсулоти пешина ҷудо ҳисоб кунед.',
        ),
        starter: 'function solve(recipe, guests) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['rice', 40],
                ['beans', 15],
              ],
              3,
            ],
            expected: [
              ['rice', 120],
              ['beans', 45],
            ],
          },
          { args: [[['salt', 2]], 0], expected: [['salt', 0]] },
          { args: [[], 6], expected: [] },
        ],
      },
      {
        id: 'packs',
        title: t('Buy whole packs', 'Купите целые упаковки', 'Бастаҳои пурра харед'),
        task: t(
          'solve(needed, stock, pack, price). Buy the minimum number of whole packs to cover the missing grams. Return [packs, costInCents]. Inputs are nonnegative integers; pack is positive. Unused stock costs nothing.',
          'solve(needed, stock, pack, price). Купите наименьшее число целых упаковок для покрытия недостающих граммов. Верните [упаковки, стоимостьВЦентах]. Входные числа целые и неотрицательные, размер упаковки положительный.',
          'solve(needed, stock, pack, price). Барои пӯшонидани камбудии граммҳо камтарин бастаҳои пурраро харед. [шумораиБаста, нархБоСент]-ро диҳед. Ҳамаи ададҳо бутуни ғайриманфӣ, андозаи баста мусбат аст.',
        ),
        hint: t(
          'Clamp the shortfall to zero before rounding up.',
          'Сначала ограничьте недостаток снизу нулём, затем округлите вверх.',
          'Аввал камбудиро аз сифр кам нагиред, баъд ба боло яклухт кунед.',
        ),
        starter: 'function solve(needed, stock, pack, price) {\n  // TODO\n}\n',
        tests: [
          { args: [110, 10, 50, 80], expected: [2, 160] },
          { args: [111, 10, 50, 80], expected: [3, 240] },
          { args: [12, 30, 10, 9], expected: [0, 0] },
        ],
      },
      {
        id: 'order',
        title: t('Send the purchase order', 'Соберите заказ', 'Фармоиши харидро созед'),
        task: t(
          'solve(rows, guests). Rows are [name, gramsPerGuest, stockGrams, gramsPerPack, centsPerPack]. Return {buy, cents}, with buy containing only [name, packs] that require purchasing, in input order. Sum the cost of every pack.',
          'solve(rows, guests). Строка — [название, граммыНаГостя, остатокГраммов, граммыВУпаковке, центыЗаУпаковку]. Верните {buy, cents}: в buy только необходимые покупки [название, упаковки] в порядке ввода, в cents их общая стоимость.',
          'solve(rows, guests). Сатр [ном, граммБаМеҳмон, захираБоГрамм, граммДарБаста, сентБароиБаста] аст. Объекти {buy, cents} диҳед: дар buy танҳо харидҳои лозим [ном, шумораиБаста] бо тартиби воридшавӣ ва дар cents маблағи умумӣ.',
        ),
        hint: t(
          'Scale the recipe first; subtract the pantry stock only once for each ingredient.',
          'Сначала умножьте расход на число гостей. Вычитайте запас каждого продукта один раз.',
          'Аввал миқдори ҳар маҳсулотро ба шумораи меҳмонон зарб кунед. Захираи ҳар маҳсулотро танҳо як бор тарҳ кунед.',
        ),
        starter: 'function solve(rows, guests) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['rice', 40, 10, 100, 90],
                ['peas', 10, 30, 50, 40],
                ['oil', 3, 0, 5, 25],
              ],
              3,
            ],
            expected: {
              buy: [
                ['rice', 2],
                ['oil', 2],
              ],
              cents: 230,
            },
          },
          { args: [[['rice', 10, 0, 3, 2]], 0], expected: { buy: [], cents: 0 } },
          {
            args: [
              [
                ['tea', 20, 0, 20, 0],
                ['sugar', 20, 20, 10, 3],
              ],
              2,
            ],
            expected: {
              buy: [
                ['tea', 2],
                ['sugar', 2],
              ],
              cents: 6,
            },
          },
        ],
      },
    ],
  },
  'javascript-2': {
    kind: 'js',
    title: t('Workshop waiting list', 'Лист ожидания мастерской', 'Навбати қабули устохона'),
    brief: t(
      'Turn a stream of registration and cancellation events into a reproducible seating board. Duplicate deliveries and late cancellations are part of the data.',
      'Постройте список участников по потоку записей и отмен. В данных встречаются повторные доставки и отмены после освобождения места.',
      'Аз пайдарпайии сабтҳо ва бекоркуниҳо рӯйхати иштирокчиён созед. Дар додаҳо рӯйдодҳои такрорӣ ва бекоркунии дер низ ҳастанд.',
    ),
    steps: [
      {
        id: 'deduplicate',
        title: t(
          'Process each event once',
          'Учтите событие один раз',
          'Рӯйдодро як бор ҳисоб кунед',
        ),
        task: t(
          'solve(events). Each event is [eventId, action, person]. Return the first row for each eventId in arrival order; later rows with the same ID are ignored even if the payload differs.',
          'solve(events). Событие — [eventId, действие, участник]. Верните первую строку каждого eventId в порядке получения. Последующие строки с тем же ID игнорируйте независимо от их содержимого.',
          'solve(events). Рӯйдод [eventId, амал, шахс] аст. Барои ҳар eventId сатри аввалро бо тартиби омадан диҳед. Рӯйдоди ҳамон ID-ро ҳатто бо маълумоти дигар дубора нагиред.',
        ),
        hint: t(
          'Event IDs identify deliveries; a person can have several different events.',
          'ID относится к событию. У участника может быть несколько разных событий.',
          'ID ба рӯйдод тааллуқ дорад. Як шахс метавонад чанд рӯйдоди гуногун дошта бошад.',
        ),
        starter: 'function solve(events) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['1', 'join', 'A'],
                ['1', 'cancel', 'A'],
                ['2', 'cancel', 'A'],
              ],
            ],
            expected: [
              ['1', 'join', 'A'],
              ['2', 'cancel', 'A'],
            ],
          },
          { args: [[]], expected: [] },
          {
            args: [
              [
                ['b', 'join', 'B'],
                ['a', 'join', 'B'],
              ],
            ],
            expected: [
              ['b', 'join', 'B'],
              ['a', 'join', 'B'],
            ],
          },
        ],
      },
      {
        id: 'roster',
        title: t(
          'Maintain queue order',
          'Восстановите порядок очереди',
          'Тартиби навбатро барқарор кунед',
        ),
        task: t(
          'solve(actions). For ordered [action, person] pairs, join appends an absent person and cancel removes a present one. Otherwise leave the queue as it is. A returning person goes to the end. Return the final array of names.',
          'solve(actions). По очереди обработайте пары [действие, участник]. join добавляет отсутствующего в конец, cancel убирает присутствующего. В остальных случаях очередь прежняя. Верните итоговый массив имён.',
          'solve(actions). Ҷуфтҳои [амал, шахс]-ро бо тартиб кор кунед. join шахси ғоибро ба охир зам мекунад, cancel шахси ҳозирро мебарорад. Дар ҳолатҳои дигар навбат тағйир намеёбад. Массиви номҳои ниҳоиро диҳед.',
        ),
        hint: t(
          'Rejoining after a cancellation is different from joining twice in a row.',
          'Повторная запись после отмены и две записи подряд дают разный порядок.',
          'Сабти дубора баъди бекоркунӣ аз ду сабти пайдарпай фарқ мекунад.',
        ),
        starter: 'function solve(actions) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['join', 'N'],
                ['join', 'M'],
                ['cancel', 'N'],
                ['join', 'N'],
              ],
            ],
            expected: ['M', 'N'],
          },
          {
            args: [
              [
                ['cancel', 'X'],
                ['join', 'A'],
                ['join', 'A'],
              ],
            ],
            expected: ['A'],
          },
          {
            args: [
              [
                ['join', 'K'],
                ['cancel', 'K'],
              ],
            ],
            expected: [],
          },
        ],
      },
      {
        id: 'seating',
        title: t('Publish the seating board', 'Подготовьте список мест', 'Рӯйхати ҷойҳоро созед'),
        task: t(
          'solve(events, seats). Deduplicate by eventId, replay join and cancel, and return {admitted, waiting}. Admit the first seats active people. Everyone else stays in order on the waiting list. seats may be zero.',
          'solve(events, seats). Уберите дубли по eventId, примените join и cancel. Верните {admitted, waiting}: первые seats активных занимают места, остальные остаются в очереди. seats может быть нулём.',
          'solve(events, seats). Такрорҳоро аз рӯйи eventId гузаред ва join ва cancel-ро иҷро кунед. {admitted, waiting} диҳед: аввалин seats нафар ҷой мегиранд, дигарон бо навбат мемонанд. seats метавонад сифр бошад.',
        ),
        hint: t(
          'Split the final active queue after replaying all events.',
          'Разделите очередь только после обработки всех событий.',
          'Фақат баъди иҷрои ҳамаи рӯйдодҳо навбати фаъолро тақсим кунед.',
        ),
        starter: 'function solve(events, seats) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['1', 'join', 'N'],
                ['2', 'join', 'M'],
                ['1', 'cancel', 'N'],
                ['3', 'cancel', 'N'],
                ['4', 'join', 'N'],
              ],
              1,
            ],
            expected: { admitted: ['M'], waiting: ['N'] },
          },
          { args: [[['a', 'join', 'Z']], 0], expected: { admitted: [], waiting: ['Z'] } },
          {
            args: [
              [
                ['b', 'join', 'B'],
                ['a', 'join', 'A'],
                ['c', 'cancel', 'X'],
              ],
              4,
            ],
            expected: { admitted: ['B', 'A'], waiting: [] },
          },
          {
            args: [
              [
                ['1', 'join', 'A'],
                ['2', 'join', 'B'],
                ['1', 'cancel', 'A'],
              ],
              1,
            ],
            expected: { admitted: ['A'], waiting: ['B'] },
          },
        ],
      },
    ],
  },
  algorithms: {
    kind: 'js',
    title: t('Book a rehearsal room', 'Расписание репетиционной комнаты', 'Ҷадвали утоқи тамрин'),
    brief: t(
      'A community room has blocked intervals and booking requests. Merge overlaps, find the earliest contiguous free interval, then allocate requests in arrival order. Intervals are integer minutes [start,end); touching endpoints do not clash. The room opens at 0 and closes at end.',
      'В расписании комнаты есть закрытые интервалы и заявки. Объедините пересечения, найдите первое свободное окно, затем распределите заявки по порядку. Интервалы заданы минутами [start,end); границы могут касаться. Комната открыта с 0 до end.',
      'Утоқ вақтҳои банд ва дархостҳои нав дорад. Аввал фосилаҳои ҳампӯшро якҷо кунед, сипас нахустин вақти холии пайдарпайро ёбед ва дархостҳоро бо навбат ҷойгир кунед. Вақт бо дақиқаҳои бутун [start,end) аст. Ду фосила бо як марзи умумӣ ба ҳам халал намерасонанд. Утоқ аз 0 то end кушода аст.',
    ),
    steps: [
      {
        id: 'merge',
        title: t(
          'Merge blocked intervals',
          'Объедините занятые интервалы',
          'Вақтҳои бандро якҷо кунед',
        ),
        task: t(
          'solve(blocked). Return the sorted union of occupied intervals. Merge overlap and adjacency. All input intervals have start < end, but are unordered and can contain one another.',
          'solve(blocked). Верните объединение занятых интервалов в порядке начала. Сливайте пересекающиеся и соседние интервалы. Во входе start < end; интервалы могут быть вложенными и идут в произвольном порядке.',
          'solve(blocked). Иттиҳоди фосилаҳои бандро бо тартиби оғоз диҳед. Фосилаҳои ҳампӯш ва паҳлуи ҳамро якҷо кунед. Дар вуруд start < end аст. Фосилаҳо метавонанд бетартиб ё яке дар дохили дигар бошанд.',
        ),
        hint: t(
          'Compare the current start to the end of the last merged interval.',
          'Сравнивайте начало очередного интервала с концом последнего объединённого.',
          'Оғози фосилаи ҷориро бо охири фосилаи якҷошуда муқоиса кунед.',
        ),
        starter: 'function solve(blocked) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                [7, 9],
                [1, 5],
                [2, 3],
                [5, 7],
              ],
            ],
            expected: [[1, 9]],
          },
          { args: [[]], expected: [] },
          {
            args: [
              [
                [4, 6],
                [0, 3],
                [8, 11],
                [4, 6],
              ],
            ],
            expected: [
              [0, 3],
              [4, 6],
              [8, 11],
            ],
          },
        ],
      },
      {
        id: 'gap',
        title: t('Find an available interval', 'Найдите свободное окно', 'Фосилаи холиро ёбед'),
        task: t(
          'solve(blocked, duration, end). blocked is already merged and sorted inside [0,end). Return the earliest start that fits the full positive duration, or null. Finishing at end is allowed.',
          'solve(blocked, duration, end). Интервалы внутри [0,end) уже объединены и отсортированы. Верните начало первого окна длиной duration или null. duration положительна. Окончание ровно в end допустимо.',
          'solve(blocked, duration, end). Фосилаҳои банд дар [0,end) аллакай якҷо ва ба тартиб оварда шудаанд. Оғози нахустин фосилаи холии дарозиаш duration ё null диҳед. duration мусбат аст. Анҷом дар худи end мумкин аст.',
        ),
        hint: t(
          'Check the gap before each block and also the tail after the last block.',
          'Смотрите зазор перед каждым блоком и хвост после последнего.',
          'Пеш аз ҳар фосилаи банд ва баъди охирин фосила ҷойро санҷед.',
        ),
        starter: 'function solve(blocked, duration, end) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                [0, 3],
                [6, 8],
              ],
              3,
              10,
            ],
            expected: 3,
          },
          {
            args: [
              [
                [0, 4],
                [5, 7],
              ],
              3,
              10,
            ],
            expected: 7,
          },
          { args: [[[1, 4]], 3, 6], expected: null },
          { args: [[], 5, 5], expected: 0 },
        ],
      },
      {
        id: 'allocate',
        title: t('Publish the room schedule', 'Соберите расписание', 'Ҷадвали утоқро созед'),
        task: t(
          'solve(blocked, requests, end). Start with the unordered blocks. Each [name,duration] requests the earliest available interval. Add a successful reservation to the occupied set before the next request. Return [name,start] for each request; use null when it cannot fit. An unsuccessful request reserves nothing.',
          'solve(blocked, requests, end). Начните с неупорядоченных занятых интервалов. Каждой заявке [имя,длительность] отдайте первое подходящее окно. Удачную бронь сразу добавьте в расписание. Верните по строке [имя,начало] на заявку. Если места нет, запишите null и продолжайте.',
          'solve(blocked, requests, end). Фосилаҳои банд дар оғоз бетартибанд. Барои ҳар [ном,дарозӣ] аввалин вақти мувофиқро банд кунед. Банди нав ба дархости баъдӣ таъсир мекунад. Барои ҳар дархост [ном,оғоз] диҳед. Агар ҷой нест, null нависед ва чизеро банд накунед.',
        ),
        hint: t(
          'Try a request too large for every gap before a short request. The short one must still fit.',
          'Проверьте большую заявку перед короткой. Отказ первой не мешает второй.',
          'Аввал дархости калон ва баъд хурдро санҷед. Рад шудани аввал набояд дуюмро боздорад.',
        ),
        starter: 'function solve(blocked, requests, end) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                [5, 7],
                [1, 3],
              ],
              [
                ['choir', 2],
                ['duo', 3],
                ['solo', 1],
              ],
              10,
            ],
            expected: [
              ['choir', 3],
              ['duo', 7],
              ['solo', 0],
            ],
          },
          {
            args: [
              [],
              [
                ['long', 6],
                ['small', 2],
                ['last', 3],
              ],
              5,
            ],
            expected: [
              ['long', null],
              ['small', 0],
              ['last', 2],
            ],
          },
          {
            args: [
              [
                [2, 5],
                [0, 3],
              ],
              [['x', 1]],
              5,
            ],
            expected: [['x', null]],
          },
        ],
      },
    ],
  },
  'ai-fundamentals': {
    kind: 'js',
    title: t(
      'Library label quality report',
      'Аудит жанровых меток библиотеки',
      'Санҷиши сифати тамғаҳои китобхона',
    ),
    brief: t(
      'Scores are integer percentages from 0 to 100; the two columns are fiction and history. Predictions have already been provided by an imaginary model.',
      'Оценки — целые проценты от 0 до 100 для жанров fiction и history. Прогнозы заранее получены от вымышленной модели.',
      'Баҳоҳо аз 0 то 100 фоизи бутун барои fiction ва history ҳастанд. Пешгӯиҳоро модели хаёлӣ пешакӣ додааст.',
    ),
    steps: [
      {
        id: 'confidence',
        title: t(
          'Decide when to defer',
          'Определите случаи для проверки',
          'Ҳолатҳои шубҳанокро ҷудо кунед',
        ),
        task: t(
          'solve(fiction, history, minScore, minGap). Choose fiction or history only if the higher score reaches minScore and exceeds the other by at least minGap. Equal scores always return review. Return review when either test fails.',
          'solve(fiction, history, minScore, minGap). Выберите fiction или history, если больший балл достигает minScore и опережает другой минимум на minGap. Равенство всегда даёт review. Если какой-либо порог не пройден, верните review.',
          'solve(fiction, history, minScore, minGap). fiction ё history-ро интихоб кунед, агар баҳои калонтар ҳадди ақал minScore бошад ва аз дигаре камаш minGap зиёд бошад. Баҳоҳои баробар ҳамеша review медиҳанд. Агар яке аз ҳаддҳо нагузарад, review диҳед.',
        ),
        hint: t(
          'Test the tie explicitly, including when minGap is zero.',
          'Проверьте равенство явно, в том числе при minGap равном нулю.',
          'Баробариро алоҳида санҷед, ҳатто агар minGap сифр бошад.',
        ),
        starter: 'function solve(fiction, history, minScore, minGap) {\n  // TODO\n}\n',
        tests: [
          { args: [80, 60, 80, 20], expected: 'fiction' },
          { args: [70, 78, 75, 10], expected: 'review' },
          { args: [60, 90, 80, 20], expected: 'history' },
          { args: [80, 80, 70, 0], expected: 'review' },
        ],
      },
      {
        id: 'audit',
        title: t(
          'Count confirmed labels',
          'Подсчитайте проверенные метки',
          'Тамғаҳои санҷидашударо ҳисоб кунед',
        ),
        task: t(
          'solve(rows). Each [predicted,actual] contains fiction or history; predicted may also be review. Return {correct, wrong, deferred}. A review is always deferred, and is excluded from correct and wrong.',
          'solve(rows). Каждая пара [прогноз,ответ] содержит fiction или history; прогноз также бывает review. Верните {correct, wrong, deferred}. review попадает только в deferred.',
          'solve(rows). Ҳар [пешгӯӣ,асл] аз fiction ё history иборат аст; пешгӯӣ инчунин review шуда метавонад. {correct, wrong, deferred} диҳед. review фақат ба deferred ҳисоб мешавад.',
        ),
        hint: t(
          'Review means no automatic label was assigned.',
          'При review автоматическая метка не выдаётся.',
          'review маънои тамғаи автоматӣ нагирифтанро дорад.',
        ),
        starter: 'function solve(rows) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['fiction', 'history'],
                ['history', 'history'],
                ['review', 'fiction'],
              ],
            ],
            expected: { correct: 1, wrong: 1, deferred: 1 },
          },
          { args: [[]], expected: { correct: 0, wrong: 0, deferred: 0 } },
          {
            args: [
              [
                ['review', 'history'],
                ['review', 'fiction'],
              ],
            ],
            expected: { correct: 0, wrong: 0, deferred: 2 },
          },
        ],
      },
      {
        id: 'report',
        title: t(
          'Build the review queue',
          'Подготовьте очередь рецензента',
          'Навбати бозбиниро созед',
        ),
        task: t(
          'solve(books, minScore, minGap). Each book is [id,fictionScore,historyScore,actualLabel]. Apply stage 1, then return {review, correct, automatic, accuracyPct}. review lists deferred IDs in input order, automatic counts nondeferred books, accuracyPct is the percentage correct among automatic labels rounded to the nearest whole percent. Use null when automatic is zero.',
          'solve(books, minScore, minGap). Книга — [id,баллFiction,баллHistory,вернаяМетка]. Примените правило первого этапа. Верните {review, correct, automatic, accuracyPct}. review — ID на проверку в исходном порядке. automatic — число автоматических решений. accuracyPct — процент верных среди автоматических, округлённый до целого; при automatic=0 верните null.',
          'solve(books, minScore, minGap). Китоб [id,баҳоиFiction,баҳоиHistory,тамғаиАслӣ] аст. Қоидаи марҳилаи якумро истифода баред. {review, correct, automatic, accuracyPct} диҳед. review — ID-ҳои бозбинӣ бо тартиби вуруд, automatic — шумораи қарорҳои автоматӣ. accuracyPct — фоизи дуруст дар байни қарорҳои автоматӣ, то адади бутун яклухт карда шавад; агар automatic=0 бошад, null диҳед.',
        ),
        hint: t(
          'A deferred book contributes to neither part of the accuracy fraction.',
          'Отложенная книга не входит ни в числитель, ни в знаменатель точности.',
          'Китоби бозбинӣ ба сурату махраҷи ҳиссаи дақиқӣ дохил намешавад.',
        ),
        starter: 'function solve(books, minScore, minGap) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['a', 90, 10, 'fiction'],
                ['b', 20, 85, 'fiction'],
                ['c', 61, 60, 'history'],
                ['d', 10, 95, 'history'],
              ],
              80,
              10,
            ],
            expected: { review: ['c'], correct: 2, automatic: 3, accuracyPct: 67 },
          },
          {
            args: [
              [
                ['z', 70, 70, 'fiction'],
                ['x', 20, 10, 'history'],
              ],
              75,
              0,
            ],
            expected: { review: ['z', 'x'], correct: 0, automatic: 0, accuracyPct: null },
          },
          {
            args: [[['r', 70, 50, 'history']], 70, 20],
            expected: { review: [], correct: 0, automatic: 1, accuracyPct: 0 },
          },
        ],
      },
    ],
  },
  'context-engineering': {
    kind: 'js',
    title: t(
      'Assemble a museum evidence packet',
      'Соберите подборку материалов для музея',
      'Бастаи манбаъҳои осорхонаро созед',
    ),
    brief: t(
      'A volunteer writes a caption from approved museum notes. Each [id,topic,year,cost,approved] has a unique lowercase ASCII ID and a positive integer token cost. Plan the evidence selection before writing a caption.',
      'Волонтёр готовит подпись к экспонату по одобренным заметкам. Формат [id,тема,год,стоимость,одобрено]. ID уникален и записан строчными латинскими буквами, стоимость — положительное целое число токенов. Подготовьте подборку материалов для автора.',
      'Волонтёр аз қайдҳои тасдиқшудаи осорхона барои нигора шарҳ менависад. Шакли қайд [id,мавзӯъ,сол,харҷ,тасдиқ]. ID ягона ва аз ҳарфҳои хурди лотинӣ, харҷи токенҳо адади бутуни мусбат аст. Пеш аз навиштани шарҳ манбаъҳоро интихоб кунед.',
    ),
    steps: [
      {
        id: 'rank',
        title: t('Rank matching notes', 'Отберите заметки', 'Қайдҳои мувофиқро интихоб кунед'),
        task: t(
          'solve(notes, topic). Keep approved notes with an exact topic match. Return their IDs sorted by year descending, then ID ascending in ASCII order.',
          'solve(notes, topic). Оставьте одобренные заметки с точным совпадением темы. Верните ID по убыванию года, при равном годе — по возрастанию ID в порядке ASCII.',
          'solve(notes, topic). Танҳо қайдҳои тасдиқшударо бо мавзӯи дақиқи додашуда гиред. ID-ҳоро аз соли нав ба кӯҳна диҳед; дар соли баробар бо тартиби афзояндаи ASCII ҷудо кунед.',
        ),
        hint: t(
          'Do not rely on the arrival order for tied years.',
          'При равных годах не полагайтесь на исходный порядок.',
          'Дар соли яксон ба тартиби вуруд такя накунед.',
        ),
        starter: 'function solve(notes, topic) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['map', 'river', 2019, 2, true],
                ['note', 'river', 2022, 1, true],
                ['bus', 'travel', 2024, 1, true],
                ['voice', 'river', 2023, 3, false],
                ['card', 'river', 2022, 4, true],
              ],
              'river',
            ],
            expected: ['card', 'note', 'map'],
          },
          {
            args: [
              [
                ['voice', 'river', 2023, 3, false],
                ['bus', 'travel', 2024, 1, true],
              ],
              'river',
            ],
            expected: [],
          },
          {
            args: [
              [
                ['bus', 'travel', 2024, 1, true],
                ['map', 'river', 2019, 2, true],
              ],
              'travel',
            ],
            expected: ['bus'],
          },
        ],
      },
      {
        id: 'fit',
        title: t('Allocate the available tokens', 'Распределите токены', 'Токенҳоро тақсим кунед'),
        task: t(
          'solve(items, budget). items are already ranked [id,cost] pairs. Consider each in order, take it if its full cost fits and skip it otherwise. Keep looking after a skip. Return {ids, remaining}. budget is nonnegative.',
          'solve(items, budget). Пары [id,стоимость] уже упорядочены. Берите элемент, если он целиком помещается, иначе пропускайте и продолжайте. Верните {ids, remaining}. Бюджет неотрицателен.',
          'solve(items, budget). Ҷуфтҳои [id,харҷ] аллакай бо тартиб ҳастанд. Агар харҷ пурра ғунҷад, онро гиред; вагарна гузаред ва идома диҳед. {ids, remaining} диҳед. Буҷет ғайриманфӣ аст.',
        ),
        hint: t(
          'An expensive note need not block a later small note.',
          'После дорогой заметки может поместиться короткая.',
          'Баъд аз қайди гарон қайди кӯтоҳ метавонад ғунҷад.',
        ),
        starter: 'function solve(items, budget) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['large', 8],
                ['mid', 3],
                ['tiny', 1],
              ],
              4,
            ],
            expected: { ids: ['mid', 'tiny'], remaining: 0 },
          },
          { args: [[['a', 1]], 0], expected: { ids: [], remaining: 0 } },
          {
            args: [
              [
                ['a', 2],
                ['b', 5],
              ],
              4,
            ],
            expected: { ids: ['a'], remaining: 2 },
          },
        ],
      },
      {
        id: 'packet',
        title: t(
          'Produce the evidence manifest',
          'Подготовьте ведомость источников',
          'Рӯйхати манбаъҳоро омода кунед',
        ),
        task: t(
          'solve(notes, topic, total, reserve). Reserve space for the caption first: available=max(0,total-reserve). Apply topic, approval, ordering and budget rules. Return {included, omitted, used}. omitted lists only eligible IDs that did not fit, in priority order. used is the sum of included costs.',
          'solve(notes, topic, total, reserve). Сначала выделите место подписи: доступно max(0,total-reserve). Примените правила темы, одобрения, порядка и бюджета. Верните {included, omitted, used}. В omitted укажите по приоритету только подходящие ID, которые не поместились; used — сумма стоимости взятых заметок.',
          'solve(notes, topic, total, reserve). Аввал барои шарҳ ҷой ҷудо кунед: дастрас=max(0,total-reserve). Қоидаҳои мавзӯъ, тасдиқ, тартиб ва буҷетро истифода баред. {included, omitted, used} диҳед. Дар omitted бо тартиби авлавият фақат ID-ҳои мувофиқи нағунҷида бошанд; used ҷамъбасти харҷи қайдҳои гирифташуда аст.',
        ),
        hint: t(
          'Keep ineligible notes out of both result lists. Track skipped eligible notes separately.',
          'Неподходящие заметки не входят ни в один список. Отдельно записывайте подходящие, не поместившиеся в бюджет.',
          'Қайдҳои номувофиқ ба ҳеҷ рӯйхат дохил намешаванд. Қайдҳои мувофиқи нағунҷидаро ҷудо нависед.',
        ),
        starter: 'function solve(notes, topic, total, reserve) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['map', 'river', 2019, 2, true],
                ['note', 'river', 2022, 1, true],
                ['voice', 'river', 2023, 3, false],
                ['bus', 'travel', 2024, 1, true],
                ['card', 'river', 2022, 4, true],
              ],
              'river',
              5,
              2,
            ],
            expected: { included: ['note', 'map'], omitted: ['card'], used: 3 },
          },
          {
            args: [
              [
                ['map', 'river', 2019, 2, true],
                ['card', 'river', 2022, 4, true],
                ['bus', 'travel', 2024, 1, true],
              ],
              'river',
              2,
              4,
            ],
            expected: { included: [], omitted: ['card', 'map'], used: 0 },
          },
          {
            args: [
              [
                ['note', 'river', 2022, 1, true],
                ['map', 'river', 2019, 2, true],
                ['card', 'river', 2022, 4, true],
              ],
              'river',
              8,
              1,
            ],
            expected: { included: ['card', 'note', 'map'], omitted: [], used: 7 },
          },
        ],
      },
    ],
  },
  'agent-harness': {
    kind: 'js',
    title: t(
      'Resume a rehearsal assistant',
      'Возобновите работу помощника на репетиции',
      'Ёвари тамринро аз нав идома диҳед',
    ),
    brief: t(
      'A rehearsal assistant records cues in a paper log. Model it with plain JSON. A checkpoint stores the cursor (the next cue index) and the number of pending repeats. The instructions never leave this simulated rehearsal.',
      'Помощник записывает ход репетиции в журнал. Смоделируйте его обычным JSON. Контрольная точка хранит cursor (индекс следующей реплики) и число ожидающих повторов. Все действия происходят внутри учебной модели.',
      'Ёвар рафти тамринро дар дафтар сабт мекунад. Онро бо JSON модел кунед. Нуқтаи идома cursor (индекси ишораи навбатӣ) ва шумораи такрорҳои боқимондаро нигоҳ медорад. Ҳамаи амалҳо дар модели омӯзишӣ мемонанд.',
    ),
    steps: [
      {
        id: 'validate',
        title: t('Validate a checkpoint', 'Проверьте контрольную точку', 'Нуқтаи идомаро санҷед'),
        task: t(
          'solve(point, count). Return true only for an object with integer cursor in 0..count and integer repeats in 0..2 (both bounds inclusive). At cursor===count repeats must be zero. Reject null, missing fields and numeric strings. Extra fields may be ignored.',
          'solve(point, count). Верните true только для объекта с целым cursor от 0 до count и целым repeats от 0 до 2 включительно. При cursor===count repeats равен нулю. null, пропущенные поля и числа в строках недопустимы. Лишние поля можно игнорировать.',
          'solve(point, count). true фақат барои объекте диҳед, ки cursor адади бутун аз 0 то count ва repeats адади бутун аз 0 то 2 бошад (бо ҳар ду ҳадд). Ҳангоми cursor===count бояд repeats сифр бошад. null, майдони намерасида ва рақами матниро рад кунед. Майдони иловагиро гузаред.',
        ),
        hint: t(
          'Validate the two numbers before applying the finished-state rule.',
          'Проверьте типы чисел до условия завершённого состояния.',
          'Пеш аз қоидаи анҷом навъи ҳар ду ададро санҷед.',
        ),
        starter: 'function solve(point, count) {\n  // TODO\n}\n',
        tests: [
          { args: [{ cursor: 1, repeats: 2 }, 2], expected: true },
          { args: [{ cursor: 2, repeats: 1 }, 2], expected: false },
          { args: [null, 1], expected: false },
          { args: [{ cursor: '0', repeats: 0 }, 1], expected: false },
          { args: [{ cursor: 0, repeats: 0 }, 0], expected: true },
        ],
      },
      {
        id: 'step',
        title: t('Apply one cue', 'Исполните один шаг', 'Як ишораро иҷро кунед'),
        task: t(
          'solve(cues, point). Each cue is [name, copies], with copies in 1..3. A valid point has repeats=0 on first arrival, or the number of copies left on resumption. Emit the current name once. If copies remain, stay and reduce the remaining count; else advance and reset repeats to 0. Return {emitted, point}; after the last cue emit null and keep the point.',
          'solve(cues, point). Реплика — [имя, copies], copies от 1 до 3. В корректной точке repeats=0 при первом входе или равно числу оставшихся копий при возобновлении. Выдайте имя один раз. Если остались копии, сохраните индекс и их остаток; иначе увеличьте cursor и обнулите repeats. Верните {emitted, point}; после конца выдайте null и сохраните точку.',
          'solve(cues, point). Ишора [ном, copies] аст, copies аз 1 то 3. Дар нуқтаи дуруст repeats=0 дар оғози ишора ва баъди таваққуф шумораи нусхаҳои боқимонда аст. Як бор номро диҳед. Агар нусха монад, индексро нигоҳ дошта repeats-ро кам кунед; вагарна cursor-ро зиёд ва repeats-ро сифр кунед. {emitted, point} диҳед; баъди анҷом emitted=null ва нуқта бетағйир мемонад.',
        ),
        hint: t(
          "Zero on entry means read the cue's original copy count; it is not an extra emitted copy.",
          'При входе с нулём возьмите исходное число копий из реплики.',
          'Ҳангоми оғоз аз сифр шумораи нусхаҳоро аз худи ишора гиред.',
        ),
        starter: 'function solve(cues, point) {\n  // TODO\n}\n',
        tests: [
          {
            args: [[['bell', 3]], { cursor: 0, repeats: 0 }],
            expected: { emitted: 'bell', point: { cursor: 0, repeats: 2 } },
          },
          {
            args: [[['bell', 3]], { cursor: 0, repeats: 1 }],
            expected: { emitted: 'bell', point: { cursor: 1, repeats: 0 } },
          },
          {
            args: [[], { cursor: 0, repeats: 0 }],
            expected: { emitted: null, point: { cursor: 0, repeats: 0 } },
          },
        ],
      },
      {
        id: 'resume',
        title: t(
          'Resume within a beat budget',
          'Возобновите по лимиту шагов',
          'Бо ҳадди қадамҳо идома диҳед',
        ),
        task: t(
          "solve(cues, point, budget). Check the point using stage 1. For an invalid point return {status:'invalid',log:[],point:null}. Otherwise perform at most budget emissions by stage 2 (budget is nonnegative). Return {status,log,point} with the names emitted this run, the new checkpoint and status 'done' at the end or 'paused' otherwise. Never append a terminal null.",
          "solve(cues, point, budget). Проверьте точку по этапу 1. При ошибке верните {status:'invalid',log:[],point:null}. Иначе выдайте не более budget реплик по этапу 2 (budget неотрицателен). Верните {status,log,point}: имена данного запуска, новую точку и 'done' в конце либо 'paused'. Конечный null в журнал не входит.",
          "solve(cues, point, budget). Нуқтаро бо қоидаи якум санҷед. Агар нодуруст бошад, {status:'invalid',log:[],point:null} диҳед. Вагарна бо қоидаи дуюм то budget бор ишора диҳед (budget ғайриманфӣ аст). {status,log,point} бо номҳои ҳамин иҷро, нуқтаи нав ва ҳолати 'done' дар охир ё 'paused' баргардонед. null-ро дар дафтар нанависед.",
        ),
        hint: t(
          'An already finished point stays done, even when the budget is zero.',
          'Завершённая точка остаётся done даже при нулевом лимите.',
          'Нуқтаи анҷомёфта ҳатто бо ҳадди сифр ҳам done мемонад.',
        ),
        starter: 'function solve(cues, point, budget) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              [
                ['bell', 3],
                ['bow', 1],
              ],
              { cursor: 0, repeats: 2 },
              2,
            ],
            expected: { status: 'paused', log: ['bell', 'bell'], point: { cursor: 1, repeats: 0 } },
          },
          {
            args: [
              [
                ['a', 1],
                ['b', 2],
              ],
              { cursor: 0, repeats: 0 },
              9,
            ],
            expected: { status: 'done', log: ['a', 'b', 'b'], point: { cursor: 2, repeats: 0 } },
          },
          {
            args: [[['a', 1]], { cursor: 1, repeats: 2 }, 0],
            expected: { status: 'invalid', log: [], point: null },
          },
          {
            args: [[['a', 1]], { cursor: 0, repeats: 0 }, 0],
            expected: { status: 'paused', log: [], point: { cursor: 0, repeats: 0 } },
          },
        ],
      },
    ],
  },
  'backend-pro': {
    kind: 'js',
    title: t(
      'Simulate a versioned notice API',
      'Смоделируйте API версий объявления',
      'API-и версияҳои эълонро модел кунед',
    ),
    brief: t(
      'Two editors share a notice. Model the HTTP contract in a pure function before implementing a service. The record begins as {text,version}; version is a positive integer. Responses in this exercise are arrays of JSON values.',
      'Два редактора работают с одним объявлением. Смоделируйте контракт HTTP чистой функцией перед разработкой сервиса. Запись имеет вид {text,version}, version — положительное целое. Ответы здесь представлены массивами JSON.',
      'Ду муҳаррир бо як эълон кор мекунанд. Пеш аз сохтани хизматрасонӣ шартҳои HTTP-ро бо функсияи холис модел кунед. Сабт {text,version} аст, version адади бутуни мусбат. Ҷавобҳо дар машқ массивҳои JSON ҳастанд.',
    ),
    steps: [
      {
        id: 'conditional-read',
        title: t('Read the current revision', 'Прочитайте текущую версию', 'Версияи ҷориро хонед'),
        task: t(
          'solve(record, knownVersion). Model a conditional GET. If knownVersion strictly equals record.version, return [304,version,null]. Otherwise return [200,version,text]. null means that the client has no cached copy.',
          'solve(record, knownVersion). Смоделируйте условный GET. При строгом совпадении knownVersion с record.version верните [304,version,null], иначе [200,version,text]. null означает отсутствие копии у клиента.',
          'solve(record, knownVersion). GET-и шартиро модел кунед. Агар knownVersion ба record.version дақиқ баробар бошад, [304,version,null], вагарна [200,version,text] диҳед. null маънои надоштани нусха дар мизоҷро дорад.',
        ),
        hint: t(
          'A 304 has no body; it still identifies the current revision.',
          'У 304 нет тела, но версия остаётся текущей.',
          '304 бадани ҷавоб надорад, вале версияи ҷориро медиҳад.',
        ),
        starter: 'function solve(record, knownVersion) {\n  // TODO\n}\n',
        tests: [
          { args: [{ text: 'Open', version: 2 }, 2], expected: [304, 2, null] },
          { args: [{ text: 'New', version: 3 }, null], expected: [200, 3, 'New'] },
          { args: [{ text: 'Moved', version: 4 }, 3], expected: [200, 4, 'Moved'] },
        ],
      },
      {
        id: 'conditional-write',
        title: t(
          'Prevent a stale edit',
          'Проверьте версию при записи',
          'Пеш аз сабт версияро санҷед',
        ),
        task: t(
          'solve(record, base, value). Model PUT. First compare base with the current version. If different return [412,oldVersion,oldText]. If equal but value is not a string or trims to empty, return [422,oldVersion,oldText]. Otherwise return [200,oldVersion+1,trimmedText], even if the trimmed text is unchanged.',
          'solve(record, base, value). Для PUT сначала сравните base с текущей версией. Если отличаются, верните [412,стараяВерсия,старыйТекст]. При совпадении и нестроковом либо пустом после trim значении верните [422,стараяВерсия,старыйТекст]. Иначе верните [200,стараяВерсия+1,очищенныйТекст], даже если текст прежний.',
          'solve(record, base, value). Барои PUT аввал base-ро бо версияи ҷорӣ муқоиса кунед. Агар фарқ кунанд, [412,версияиПешина,матниПешина] диҳед. Агар баробар ва value ғайриматнӣ ё баъди trim холӣ бошад, [422,версияиПешина,матниПешина] диҳед. Вагарна [200,версияиПешина+1,матниТозашуда] диҳед, ҳатто агар матн яксон монда бошад.',
        ),
        hint: t(
          'A stale version takes precedence over validation in this contract.',
          'По этому контракту устаревшая версия имеет приоритет перед проверкой текста.',
          'Дар ин шарт аввал версияи кӯҳнашуда санҷида мешавад, баъд матн.',
        ),
        starter: 'function solve(record, base, value) {\n  // TODO\n}\n',
        tests: [
          { args: [{ text: 'A', version: 2 }, 2, ' B '], expected: [200, 3, 'B'] },
          { args: [{ text: 'A', version: 2 }, 1, ' '], expected: [412, 2, 'A'] },
          { args: [{ text: 'A', version: 2 }, 2, null], expected: [422, 2, 'A'] },
          { args: [{ text: 'A', version: 2 }, 2, 'A'], expected: [200, 3, 'A'] },
        ],
      },
      {
        id: 'replay',
        title: t(
          "Replay both editors' requests",
          'Воспроизведите работу двух редакторов',
          'Дархостҳои ду муҳаррирро бозсозӣ кунед',
        ),
        task: t(
          "solve(initial, requests). Requests are ['GET',knownVersion] or ['PUT',base,value]. Process them in order with stages 1 and 2. Return {replies, record}. Each reply is the full three-element response from its stage. Only successful PUT changes the record. An empty request list preserves initial.",
          "solve(initial, requests). Запросы имеют вид ['GET',knownVersion] или ['PUT',base,value]. Обрабатывайте их по порядку по правилам этапов 1 и 2. Верните {replies, record}. Каждый ответ — полная тройка своего этапа. Запись изменяется только при успешном PUT. Пустой список сохраняет initial.",
          "solve(initial, requests). Дархостҳо ['GET',knownVersion] ё ['PUT',base,value] ҳастанд. Онҳоро бо тартиб ва қоидаҳои марҳилаҳои 1 ва 2 иҷро кунед. {replies, record} диҳед. Ҳар ҷавоб аз се ҷузъи марҳилаи дахлдор иборат аст. Фақат PUT-и муваффақ сабтро дигар мекунад. Барои рӯйхати холӣ initial бетағйир мемонад.",
        ),
        hint: t(
          'Use the updated record for the next request. A 200 from a GET does not increment its version.',
          'Следующий запрос видит новую запись. Успешный GET не увеличивает версию.',
          'Дархости оянда сабти навро мебинад. GET-и муваффақ версияро зиёд намекунад.',
        ),
        starter: 'function solve(initial, requests) {\n  // TODO\n}\n',
        tests: [
          {
            args: [
              { text: 'Hall', version: 1 },
              [
                ['GET', 1],
                ['PUT', 1, ' Loft '],
                ['PUT', 1, 'Old'],
                ['GET', 1],
              ],
            ],
            expected: {
              replies: [
                [304, 1, null],
                [200, 2, 'Loft'],
                [412, 2, 'Loft'],
                [200, 2, 'Loft'],
              ],
              record: { text: 'Loft', version: 2 },
            },
          },
          {
            args: [
              { text: 'Open', version: 5 },
              [
                ['PUT', 5, ' '],
                ['GET', null],
                ['PUT', 5, 'Late'],
                ['GET', 6],
              ],
            ],
            expected: {
              replies: [
                [422, 5, 'Open'],
                [200, 5, 'Open'],
                [200, 6, 'Late'],
                [304, 6, null],
              ],
              record: { text: 'Late', version: 6 },
            },
          },
          {
            args: [{ text: 'X', version: 7 }, []],
            expected: { replies: [], record: { text: 'X', version: 7 } },
          },
        ],
      },
    ],
  },
};
