import type { Locale } from '@/lib/locale';
type Localized = Record<Locale, string>;

type PortfolioBriefField = {
  key: string;
  label: Localized;
  prompt: Localized;
};

export type PortfolioBrief = {
  title: Localized;
  scenario: Localized;
  fields: [PortfolioBriefField, PortfolioBriefField, PortfolioBriefField];
  review: Localized[];
};

export const PORTFOLIO_BRIEFS: Record<string, PortfolioBrief> = {
  'english-foundations': {
    title: {
      en: 'Reserve a place at the repair club',
      ru: 'Уточните запись в клуб ремонта',
      tg: 'Сабт ба маҳфили таъмирро аниқ кунед',
    },
    scenario: {
      en: 'A poster says the English-language repair club meets Friday, 17:30–18:20, in Workshop 2. Bring a pencil. The fee and remaining places are unknown. The visitor can arrive after 17:00 and asks for the workshop number again.',
      ru: 'На объявлении клуба ремонта на английском указано: пятница, 17:30–18:20, мастерская 2. Возьмите карандаш. Цена и свободные места неизвестны. Посетитель может прийти после 17:00 и просит повторить номер мастерской.',
      tg: 'Дар эълони маҳфили таъмир бо забони англисӣ навишта шудааст: ҷумъа, 17:30–18:20, устохонаи 2. Қалам биёред. Нарх ва ҷойҳои холӣ номаълуманд. Меҳмон пас аз 17:00 омада метавонад ва рақами устохонаро дубора мепурсад.',
    },
    fields: [
      {
        key: 'dialogue',
        label: {
          en: 'Visitor and organiser dialogue',
          ru: 'Диалог посетителя и организатора',
          tg: 'Гуфтугӯи меҳмон ва ташкилкунанда',
        },
        prompt: {
          en: 'Write 8–12 turns in English. Include a greeting, a request to repeat the room, the visitor’s confirmation and one unanswered question.',
          ru: 'Напишите 8–12 реплик на английском. Включите приветствие, просьбу повторить номер мастерской, подтверждение и один вопрос без ответа.',
          tg: 'Ба англисӣ 8–12 реплика нависед. Салом, хоҳиши такрори рақами устохона, тасдиқ ва як саволи бе ҷавобро дохил кунед.',
        },
      },
      {
        key: 'cue_card',
        label: {
          en: 'Speaking cue card',
          ru: 'Карточка для устной практики',
          tg: 'Корт барои машқи гуфтор',
        },
        prompt: {
          en: 'Extract practical facts into short English cues. Write one fallback phrase for when the organiser speaks too fast.',
          ru: 'Выпишите практические сведения короткими подсказками на английском. Добавьте одну фразу на случай слишком быстрой речи.',
          tg: 'Маълумоти кориро бо калимаҳои кӯтоҳи англисӣ нависед. Як ибора барои ҳолате гузоред, ки ташкилкунанда тез гап мезанад.',
        },
      },
      {
        key: 'revision',
        label: {
          en: 'Revision and practice log',
          ru: 'Правка и журнал практики',
          tg: 'Ислоҳ ва сабти машқ',
        },
        prompt: {
          en: 'Rewrite one difficult line. Record an oral attempt you actually made or name the two roles and time for a planned attempt.',
          ru: 'Перепишите одну трудную реплику. Запишите проведённую устную попытку или укажите две роли и время запланированной.',
          tg: 'Як репликаи душворро аз нав нависед. Машқи шифоҳии иҷрошударо қайд кунед ё ду нақш ва вақти машқи ба нақша гирифташударо нависед.',
        },
      },
    ],
    review: [
      {
        en: 'The dialogue carries Friday, 17:30–18:20, Workshop 2 and the pencil, and marks fee or availability as unknown.',
        ru: 'В диалоге есть пятница, 17:30–18:20, мастерская 2 и карандаш. Цена или наличие мест обозначены как неизвестные.',
        tg: 'Дар гуфтугӯ ҷумъа, 17:30–18:20, устохонаи 2 ва қалам ҳастанд. Нарх ё ҷойи холӣ ҳамчун номаълум қайд шудааст.',
      },
      {
        en: 'The visitor asks for repetition and confirms a fact, and the log distinguishes performed practice from a plan.',
        ru: 'Посетитель просит повторить и подтверждает факт. Журнал различает проведённую и запланированную практику.',
        tg: 'Меҳмон хоҳиши такрор мекунад ва далелеро тасдиқ мекунад. Сабт машқи иҷрошуда ва нақшаро фарқ мекунад.',
      },
    ],
  },
  'ux-design': {
    title: {
      en: 'Recover a library pickup',
      ru: 'Помогите забрать книгу из библиотеки',
      tg: 'Гирифтани китобро аз китобхона осон кунед',
    },
    scenario: {
      en: 'In a fictional library pilot, note A says a reader checked the email twice because they could not find the hold expiry. Note B says another reader reached the wrong desk. The library can change one mobile screen and its wording this week.',
      ru: 'В учебной библиотеке запись A сообщает, что читатель дважды перечитал письмо в поисках срока брони. По записи B другой читатель пришёл не к той стойке. На этой неделе можно изменить один мобильный экран и его текст.',
      tg: 'Дар китобхонаи омӯзишӣ дар қайди A хонанда барои ёфтани муҳлати банд ду бор паёмро хондааст. Дар қайди B хонандаи дигар ба пештахтаи нодуруст рафтааст. Ин ҳафта танҳо як экрани телефон ва матнашро иваз кардан мумкин.',
    },
    fields: [
      {
        key: 'problem',
        label: {
          en: 'Evidence and problem',
          ru: 'Свидетельства и проблема',
          tg: 'Далел ва мушкил',
        },
        prompt: {
          en: 'Cite note A or B for the problem. Describe the reader’s task and name an assumption you still need to check.',
          ru: 'Сошлитесь на A или B. Опишите задачу читателя и предположение, которое ещё надо проверить.',
          tg: 'Ба A ё B ишора кунед. Вазифаи хонанда ва як фарзияи ҳанӯз санҷиданиро нависед.',
        },
      },
      {
        key: 'flow',
        label: {
          en: 'Screen and recovery flow',
          ru: 'Экран и исправление ошибки',
          tg: 'Экран ва роҳи ислоҳи хато',
        },
        prompt: {
          en: 'Write the screen’s headings and links in reading order. Show the path for an expired hold or wrong desk, with a cue that works without colour.',
          ru: 'Запишите заголовки и ссылки в порядке чтения. Покажите путь при истёкшей брони или неверной стойке и подсказку, понятную без цвета.',
          tg: 'Сарлавҳаҳо ва пайвандҳоро бо тартиби хондан нависед. Роҳро барои муҳлати гузашта ё пештахтаи нодуруст бо ишораи бе ранг нишон диҳед.',
        },
      },
      {
        key: 'test',
        label: {
          en: 'Usability check',
          ru: 'Проверка удобства',
          tg: 'Санҷиши осонии истифода',
        },
        prompt: {
          en: 'Write a neutral test instruction, define success and name one alternative you considered. Say which check still needs a participant.',
          ru: 'Напишите нейтральную инструкцию, критерий успеха и одну рассмотренную альтернативу. Укажите, где ещё нужен участник.',
          tg: 'Дастури бетараф, шарти муваффақият ва як варианти баррасишударо нависед. Бигӯед, ки дар кадом санҷиш иштирокчӣ лозим аст.',
        },
      },
    ],
    review: [
      {
        en: 'One screen decision links to a named observation and respects the one-screen limit.',
        ru: 'Одно решение ссылается на конкретное наблюдение и укладывается в ограничение одного экрана.',
        tg: 'Як қарор ба мушоҳидаи муайян пайваст аст ва аз як экран зиёд намешавад.',
      },
      {
        en: 'The normal and recovery flows show a clear destination. The test tells the reviewer what evidence would count as success.',
        ru: 'В основном и аварийном сценариях есть понятный результат. В тесте указано наблюдение, которое считается успехом.',
        tg: 'Роҳи асосӣ ва роҳи ислоҳ натиҷаи равшан доранд. Санҷиш нишон медиҳад, ки кадом далел муваффақият аст.',
      },
    ],
  },
  'ux-pro': {
    title: {
      en: 'Handoff a workshop waitlist',
      ru: 'Передайте команде лист ожидания',
      tg: 'Рӯйхати интизории устохонаро ба даста супоред',
    },
    scenario: {
      en: 'A fictional booking log has three notes. P1 left on seeing “full”. P2 joined but missed the confirmation. P3 uses a keyboard and lost focus when leaving the dialog. The team can edit the waitlist modal this sprint. Notification scheduling belongs to a later release.',
      ru: 'В учебном журнале записи три заметки. P1 ушёл, увидев «мест нет». P2 записался, но пропустил подтверждение. P3 с клавиатурой потерял фокус после закрытия диалога. В спринте можно изменить окно листа ожидания. Расписание рассылок оставьте для следующего релиза.',
      tg: 'Дар журнали омӯзишии сабт се қайд аст. P1 баъди «ҷой нест» рафт. P2 ба рӯйхат даромад, аммо тасдиқро надид. P3 бо клавиатура пас аз пӯшидани диалог focus-ро гум кард. Дар ин sprint тирезаи интизориро тағйир додан мумкин. Ҷадвали огоҳӣ ба release-и баъдӣ мемонад.',
    },
    fields: [
      {
        key: 'evidence_map',
        label: {
          en: 'Evidence and priority',
          ru: 'Карта свидетельств и приоритет',
          tg: 'Далелҳо ва авлавият',
        },
        prompt: {
          en: 'Separate observed facts from hypotheses for P1–P3. Choose one priority based on its impact on joining or confirming a place.',
          ru: 'Для P1–P3 отделите наблюдения от гипотез. Выберите приоритет по влиянию на запись или подтверждение места.',
          tg: 'Далел ва фарзияро барои P1–P3 ҷудо кунед. Аз рӯи таъсир ба сабт ё тасдиқи ҷой авлавиятро интихоб кунед.',
        },
      },
      {
        key: 'handoff',
        label: {
          en: 'States and handoff',
          ru: 'Состояния и передача',
          tg: 'Ҳолатҳо ва супоридан',
        },
        prompt: {
          en: 'Write acceptance criteria for opening, successful join, duplicate join and close. Specify focus movement on open and return on close. Record one deferred dependency.',
          ru: 'Напишите критерии открытия, успешной и повторной записи и закрытия. Укажите перемещение фокуса при открытии и возврат при закрытии. Назовите одну отложенную зависимость.',
          tg: 'Шартҳои қабулро барои кушодан, сабти муваффақ, сабти такрорӣ ва пӯшидан нависед. Ҳаракати focus ҳангоми кушодан ва баргашташ ҳангоми пӯшиданро нишон диҳед. Як вобастагии ба баъдмондаро нависед.',
        },
      },
      {
        key: 'research_plan',
        label: {
          en: 'Verification and risks',
          ru: 'Проверка и риски',
          tg: 'Санҷиш ва хавфҳо',
        },
        prompt: {
          en: 'Design a two-task verification, with one keyboard task and one neutral instruction. State the data you would retain, one untested assumption and a risk if the deferred feature stays unavailable.',
          ru: 'Спланируйте две задачи проверки, одну с клавиатурой, и нейтральную инструкцию. Назовите сохраняемые данные, одну непроверенную гипотезу и риск при задержке отложенной функции.',
          tg: 'Ду вазифаи санҷишӣ бо як вазифаи клавиатура ва дастури бетараф созед. Маълумоти нигоҳдошта, як фарзияи санҷиданашуда ва хавфи дер шудани имкони ба баъдмондаро нависед.',
        },
      },
    ],
    review: [
      {
        en: 'Every P note has an observation and a separate hypothesis. The selected priority points to at least one note.',
        ru: 'Для каждой заметки P есть наблюдение и отдельная гипотеза. Приоритет ссылается хотя бы на одну заметку.',
        tg: 'Ҳар қайди P мушоҳида ва фарзияи ҷудо дорад. Авлавият ба ақаллан як қайд ишора мекунад.',
      },
      {
        en: 'The handoff specifies four states, focus return and how the team will verify the keyboard task.',
        ru: 'В передаче перечислены четыре состояния, возврат фокуса и способ проверки клавиатуры.',
        tg: 'Дар супориш чор ҳолат, баргашти focus ва тарзи санҷиши клавиатура навишта шудаанд.',
      },
    ],
  },
  'business-foundations': {
    title: {
      en: 'Test demand for a tool library',
      ru: 'Проверьте спрос на прокат инструментов',
      tg: 'Талабот ба китобхонаи асбобҳоро санҷед',
    },
    scenario: {
      en: 'A fictional neighbourhood wants to lend household tools. A single loan would cost 5 units in supplies and 2 for inspection. The suggested price is 12 per loan. No one has committed to use the service yet.',
      ru: 'Учебный район планирует выдавать бытовые инструменты. Одна выдача стоит 5 единиц расходников и 2 за проверку. Предложенная цена — 12 за выдачу. Пока никто не подтвердил спрос.',
      tg: 'Маҳаллаи омӯзишӣ мехоҳад асбобҳои рӯзгорро муваққатан диҳад. Барои як қарз 5 воҳид мавод ва 2 воҳид санҷиш лозим. Нархи пешниҳодӣ 12 аст. Ҳанӯз касе истифодаи хизматро тасдиқ накардааст.',
    },
    fields: [
      {
        key: 'offer',
        label: {
          en: 'Customer and offer',
          ru: 'Клиент и предложение',
          tg: 'Муштарӣ ва пешниҳод',
        },
        prompt: {
          en: 'Pick one specific customer and job. Draft the offer at 12 units, name its limit and compare it with a real alternative inside the scenario, such as borrowing from a neighbour.',
          ru: 'Выберите конкретного клиента и задачу. Сформулируйте предложение за 12 единиц, его ограничение и альтернативу внутри сценария, например одолжить у соседа.',
          tg: 'Як муштарӣ ва кори мушаххасро интихоб кунед. Пешниҳод барои 12 воҳид, маҳдудияташ ва як роҳи дигари сенария, мисли аз ҳамсоя гирифтанро нависед.',
        },
      },
      {
        key: 'economics',
        label: {
          en: 'Cost and decision',
          ru: 'Затраты и решение',
          tg: 'Хароҷот ва қарор',
        },
        prompt: {
          en: 'Show the two per-loan costs and calculate contribution. Name a recurring cost excluded from that result and one assumption that could reduce it.',
          ru: 'Покажите две статьи расходов на выдачу и рассчитайте вклад. Назовите регулярный расход вне расчёта и предположение, которое может снизить вклад.',
          tg: 'Ду харҷи як қарзро нишон диҳед ва бақияро ҳисоб кунед. Як харҷи такроршавандаи берун аз ҳисоб ва фарзияи камкунандаи бақияро нависед.',
        },
      },
      {
        key: 'demand_test',
        label: {
          en: 'Demand test',
          ru: 'Проверка спроса',
          tg: 'Санҷиши талабот',
        },
        prompt: {
          en: 'Plan a simulated demand test with a participant count, a question about the last real borrowing occasion and a keep/change threshold. Record what remains unknown.',
          ru: 'Спланируйте учебную проверку спроса с числом участников, вопросом о последнем реальном случае заимствования и порогом продолжения или изменения. Назовите неизвестное.',
          tg: 'Санҷиши намунавии талаботро бо шумораи иштирокчиён, савол дар бораи бори охир асбоб гирифтан ва ҳадди идома ё тағйир нақша кунед. Қисми номаълумро қайд кунед.',
        },
      },
    ],
    review: [
      {
        en: 'Per-loan contribution is 5 units and an excluded cost remains explicit.',
        ru: 'Вклад одной выдачи равен 5 единицам, а исключённая статья расходов названа.',
        tg: 'Бақияи як қарз 5 воҳид аст ва харҷи ба ҳисоб нагирифта нишон дода шудааст.',
      },
      {
        en: 'The test asks about actual past behaviour and defines the decision threshold before simulated results.',
        ru: 'В тесте спрашивают о прошлом поведении и устанавливают критерий решения до учебного результата.',
        tg: 'Санҷиш аз рафтори воқеии пешина мепурсад ва ҳадди қарорро пеш аз натиҷаи намунавӣ муайян мекунад.',
      },
    ],
  },
  'business-pro': {
    title: {
      en: 'Plan a launch for a stockroom digest',
      ru: 'Спланируйте запуск отчёта для склада',
      tg: 'Ба бозор баровардани гузориши анборро нақша кунед',
    },
    scenario: {
      en: 'A fictional shop manager wants a weekly stockroom digest. One subscription costs 24 units per month and incurs 10 in variable costs. A test channel would cost 120 for six new subscriptions. The service starts with zero customers. Plan for 6, 10 and 14 active subscribers in months one through three.',
      ru: 'Управляющему учебного магазина нужен еженедельный отчёт по складу. Подписка стоит 24 единицы в месяц при переменных затратах 10. Тестовый канал обойдётся в 120 за шесть подписок. На старте клиентов нет. Планируйте 6, 10 и 14 активных подписчиков по месяцам.',
      tg: 'Роҳбари мағозаи омӯзишӣ гузориши ҳарҳафтаинаи анбор мехоҳад. Обуна моҳе 24 воҳид аст ва харҷи тағйирёбанда 10. Канали санҷишӣ барои шаш обуна 120 меистад. Аввал муштарӣ нест. Барои моҳҳои якум, дуюм ва сеюм 6, 10 ва 14 обунаи фаъол ба нақша гиред.',
    },
    fields: [
      {
        key: 'offer',
        label: {
          en: 'Segment and offer',
          ru: 'Сегмент и предложение',
          tg: 'Гурӯҳ ва пешниҳод',
        },
        prompt: {
          en: 'Name a focused segment and the weekly decision the digest helps make. Write a transparent offer including price, scope and an explicit service limitation.',
          ru: 'Назовите узкий сегмент и еженедельное решение, которому помогает отчёт. Укажите цену, объём и явное ограничение услуги.',
          tg: 'Гурӯҳи мушаххас ва қарори ҳарҳафтаинаро, ки гузориш осон мекунад, нависед. Нарх, ҳаҷми кор ва маҳдудияти хизматро нишон диҳед.',
        },
      },
      {
        key: 'model',
        label: {
          en: 'Unit model and monthly target',
          ru: 'Экономика и месячный план',
          tg: 'Ҳисоб барои як обуна ва нақшаи моҳона',
        },
        prompt: {
          en: 'Compute contribution, channel CAC and three MRR values. Pick an assumed duration and show how it changes contribution LTV. Label assumptions.',
          ru: 'Рассчитайте вклад, CAC канала и три значения MRR. Укажите предполагаемый срок и покажите его влияние на LTV по вкладу. Пометьте допущения.',
          tg: 'Бақия, CAC-и канал ва се MRR-ро ҳисоб кунед. Давомнокиро ҳамчун фарзия интихоб кунед ва таъсири онро ба LTV-и аз бақия ҳисобшуда нишон диҳед.',
        },
      },
      {
        key: 'launch',
        label: {
          en: 'Launch gates and fallback',
          ru: 'Критерии запуска и запасной план',
          tg: 'Шартҳои оғоз ва нақшаи эҳтиётӣ',
        },
        prompt: {
          en: 'Draft a 90-day sequence and four metrics with a source and owner. Set one numeric stop rule and a concrete plan B that responds to it.',
          ru: 'Напишите план на 90 дней и четыре метрики с источником и владельцем. Задайте численный порог остановки и конкретный план Б на этот случай.',
          tg: 'Нақшаи 90-рӯза ва чор нишондиҳанда бо манбаъ ва масъул нависед. Як ҳадди рақамии бозистодан ва нақшаи мушаххаси Б барои он гузоред.',
        },
      },
    ],
    review: [
      {
        en: 'Monthly contribution is 14 per subscriber, modeled channel CAC is 20, and MRR is 144, 240 and 336.',
        ru: 'Месячный вклад равен 14 на подписчика, расчётный CAC канала — 20, MRR — 144, 240 и 336.',
        tg: 'Бақияи моҳона барои як обуна 14, CAC-и канал 20 ва MRR 144, 240 ва 336 аст.',
      },
      {
        en: 'LTV depends on an explicit duration assumption. The stop rule connects an observable metric to a dated fallback.',
        ru: 'LTV зависит от указанного срока. Порог остановки связывает наблюдаемую метрику с датированным запасным действием.',
        tg: 'LTV ба давомнокии ошкор вобаста аст. Ҳадди бозистодан нишондиҳандаи санҷиданиро бо қадами эҳтиётии дорои вақт мепайвандад.',
      },
    ],
  },
  communication: {
    title: {
      en: 'Repair a missed handoff',
      ru: 'Исправьте сорванную передачу задачи',
      tg: 'Супоридани вазифаи дермондаро ислоҳ кунед',
    },
    scenario: {
      en: 'A fictional team promised a pricing sheet by Thursday 14:00. The designer received an old spreadsheet and the reviewer says they can check only after 16:00. The team can send a verified subset on Thursday or ask for Friday 10:00 for the complete sheet.',
      ru: 'Учебная команда обещала таблицу цен к четвергу, 14:00. Дизайнер получил старый файл, а ревьюер может начать проверку после 16:00. Команда может передать проверенную часть в четверг или запросить время до пятницы, 10:00, для всей таблицы.',
      tg: 'Дастаи омӯзишӣ ҷадвали нархро то панҷшанбе соати 14:00 ваъда дод. Дизайнер файли кӯҳна гирифт, санҷанда бошад пас аз 16:00 мебинад. Даста метавонад қисми санҷидаро панҷшанбе диҳад ё барои пурра то ҷумъа соати 10:00 муҳлат пурсад.',
    },
    fields: [
      {
        key: 'request',
        label: {
          en: 'Request and clarification',
          ru: 'Запрос и уточнение',
          tg: 'Дархост ва дақиқкунӣ',
        },
        prompt: {
          en: 'Write a short message to a fictional owner asking which version is authoritative. Include the deliverable, the deadline and one concrete clarification question.',
          ru: 'Напишите владельцу короткое сообщение, чтобы сверить актуальную версию. Укажите результат, срок и один чёткий уточняющий вопрос.',
          tg: 'Ба масъули намунавӣ паёми кӯтоҳ нависед, то версияи дурустро фаҳмед. Натиҷа, муҳлат ва як саволи дақиқ гузоред.',
        },
      },
      {
        key: 'decision',
        label: {
          en: 'Two options and a decision',
          ru: 'Два варианта и решение',
          tg: 'Ду вариант ва қарор',
        },
        prompt: {
          en: 'Draft both options with what the recipient receives and when. Choose one as your proposal and say who confirms the change.',
          ru: 'Опишите оба варианта с составом передачи и сроком. Выберите своё предложение и назовите того, кто согласует изменение.',
          tg: 'Ҳар ду вариантро бо натиҷа ва вақташ нависед. Яктоашро пешниҳод кунед ва бигӯед, ки кӣ тағйирро тасдиқ мекунад.',
        },
      },
      {
        key: 'follow_up',
        label: {
          en: 'Decision log and follow-up',
          ru: 'Журнал решения и следующий шаг',
          tg: 'Сабти қарор ва қадами баъдӣ',
        },
        prompt: {
          en: 'Write the confirmation message you would send after agreement. Include owner, next check and a fallback if the owner does not respond.',
          ru: 'Напишите подтверждение, которое отправили бы после согласования. Укажите владельца, следующую проверку и действие при отсутствии ответа.',
          tg: 'Паёми тасдиқеро, ки баъди созиш мефиристодед, нависед. Масъул, санҷиши баъдӣ ва қадам ҳангоми набудани ҷавобро гузоред.',
        },
      },
    ],
    review: [
      {
        en: 'Messages use neutral facts, remove version ambiguity and preserve the two viable deadline options.',
        ru: 'Сообщения опираются на нейтральные факты, уточняют версию и сохраняют два варианта срока.',
        tg: 'Паёмҳо ба далели бетараф такя мекунанд, версияро аниқ мекунанд ва ду варианти муҳлатро нигоҳ медоранд.',
      },
      {
        en: 'A named role confirms the change. The follow-up has an owner, a check time and a fallback.',
        ru: 'Изменение утверждает указанная роль. У следующего шага есть владелец, время проверки и запасное действие.',
        tg: 'Тағйирро нақши муайян тасдиқ мекунад. Қадами баъдӣ масъул, вақти санҷиш ва роҳи эҳтиётӣ дорад.',
      },
    ],
  },
  'content-creation': {
    title: {
      en: 'Write a quick-start guide for a shared tool',
      ru: 'Напишите краткую инструкцию для общего инструмента',
      tg: 'Дастури кӯтоҳ барои абзори умумӣ нависед',
    },
    scenario: {
      en: 'A fictional art club lends a tablet for drawing. New members need to export a sketch and check that it opens before returning the tablet. The club wants a text-first guide and a short announcement that adds no promises.',
      ru: 'Учебный художественный клуб выдаёт планшет. Новичку надо экспортировать рисунок и проверить, что файл открывается, перед возвратом устройства. Клубу нужны текстовая инструкция и короткое объявление без лишних обещаний.',
      tg: 'Маҳфили омӯзишии рассомӣ планшет медиҳад. Навомӯз бояд пеш аз супоридани он расмро export кунад ва кушодашро санҷад. Ба маҳфил дастури матнӣ ва эълони кӯтоҳ бе ваъдаҳои зиёдатӣ лозим.',
    },
    fields: [
      {
        key: 'guide',
        label: {
          en: 'Reader brief and guide',
          ru: 'Задача читателя и инструкция',
          tg: 'Вазифаи хонанда ва дастур',
        },
        prompt: {
          en: 'Describe the reader, starting state and result. Write a short guide with an original unnamed example file and a recovery step if export fails.',
          ru: 'Опишите читателя, исходное состояние и результат. Напишите инструкцию с оригинальным примером файла без личных данных и шагом при сбое.',
          tg: 'Хонанда, ҳолати аввал ва натиҷаро нависед. Бо намунаи аслии файл бе маълумоти шахсӣ дастур ва қадами барқароршавӣ ҳангоми хатои export диҳед.',
        },
      },
      {
        key: 'announcement',
        label: {
          en: 'Announcement and source note',
          ru: 'Объявление и источники',
          tg: 'Эълон ва манбаъ',
        },
        prompt: {
          en: 'Draft an announcement with the same promise as the guide. Mark which claim needs a source and state whose example or media you used.',
          ru: 'Напишите объявление с тем же обещанием. Укажите, для какого утверждения нужен источник и кому принадлежит пример или медиа.',
          tg: 'Эълонро бо ҳамон ваъда нависед. Қайди ба манбаъ муҳтоҷ ва соҳиби намуна ё маводро нишон диҳед.',
        },
      },
      {
        key: 'review_plan',
        label: {
          en: 'Revision and usefulness check',
          ru: 'Правка и проверка пользы',
          tg: 'Ислоҳ ва санҷиши фоида',
        },
        prompt: {
          en: 'Show one before-and-after edit. Give an unprompted test task and the observation that would warrant another edit. Label the check’s status.',
          ru: 'Покажите одну правку до и после. Дайте задание без подсказки и наблюдение, при котором нужна ещё правка. Отметьте статус проверки.',
          tg: 'Як ислоҳро пешу пас нишон диҳед. Вазифаи бе кӯмак ва мушоҳидаеро, ки ислоҳи дигар талаб мекунад, нависед. Ҳолати санҷишро қайд кунед.',
        },
      },
    ],
    review: [
      {
        en: 'A reader can locate the export result, verify it and recover from a failed export using the guide alone.',
        ru: 'Читатель может найти и открыть экспорт и восстановиться после сбоя по одному тексту.',
        tg: 'Хонанда бо худи матн export-ро меёбад, мекушояд ва хатояшро ислоҳ мекунад.',
      },
      {
        en: 'The announcement matches the guide. Media ownership and observed or planned feedback are explicit.',
        ru: 'Объявление совпадает с инструкцией. Ясны права на медиа и статус обратной связи.',
        tg: 'Эълон ба дастур мувофиқ аст. Ҳуқуқи мавод ва вазъи фикру мулоҳиза равшан аст.',
      },
    ],
  },
  'digital-literacy': {
    title: {
      en: 'Share a club timetable safely',
      ru: 'Безопасно поделитесь расписанием клуба',
      tg: 'Ҷадвали маҳфилро бехатар дастрас кунед',
    },
    scenario: {
      en: 'The fictional Kite club has a signed organiser note for Sunday 14:15 and an older draft for 14:00. Room confirmation is pending. Cells C2–C4 have 9, 5 and 12 minutes. A contributor can edit the shared folder. Backup v1 lacks the final change in v2.',
      ru: 'У учебного клуба «Змей» подтверждение организатора на воскресенье в 14:15, а ранний черновик показывает 14:00. Кабинет не подтверждён. В C2–C4 стоят 9, 5 и 12 минут. Участник редактирует общую папку. В резервной v1 нет последнего изменения v2.',
      tg: 'Маҳфили омӯзишии «Бодбарак» аз ташкилкунанда барои якшанбе соати 14:15 тасдиқ дорад. Дар навишти кӯҳна 14:00 аст. Ҳуҷра ҳанӯз тасдиқ нашуд. Дар C2–C4 9, 5 ва 12 дақиқа ҳаст. Як иштирокчӣ ҷузвдони умумиро таҳрир мекунад. Дар backup-и v1 тағйири охирини v2 нест.',
    },
    fields: [
      {
        key: 'public_kit',
        label: {
          en: 'Timetable, source and calculation',
          ru: 'Расписание, источник и расчёт',
          tg: 'Ҷадвал, манбаъ ва ҳисоб',
        },
        prompt: {
          en: 'Write the public timetable and mark the unknown room. Name the trusted time source and give a spreadsheet formula for the three cells plus its result.',
          ru: 'Напишите открытое расписание, отметьте неизвестный кабинет, назовите источник времени и дайте формулу для трёх ячеек с результатом.',
          tg: 'Ҷадвали умумиро нависед ва ҳуҷраи номаълумро қайд кунед. Манбаи боэътимоди вақт ва формулаи се хонача бо натиҷаро диҳед.',
        },
      },
      {
        key: 'permissions',
        label: {
          en: 'Permissions and role check',
          ru: 'Права доступа и проверка ролей',
          tg: 'Иҷозат ва санҷиши нақшҳо',
        },
        prompt: {
          en: 'Plan where a reader sees the finished schedule and where a contributor edits. Put private notes beyond the inherited edit grant. Write expected outcomes for reader, contributor and guest.',
          ru: 'Укажите, где читатель видит расписание и где участник редактирует. Разместите личные заметки вне наследуемого доступа. Напишите ожидания для читателя, участника и гостя.',
          tg: 'Ҷойи дидани ҷадвал барои хонанда ва ҷойи таҳрир барои иштирокчиро нишон диҳед. Қайдҳои шахсиро берун аз иҷозати меросӣ гузоред. Барои хонанда, иштирокчӣ ва меҳмон натиҷаи интизориро нависед.',
        },
      },
      {
        key: 'recovery',
        label: {
          en: 'Recovery and owner draft',
          ru: 'Восстановление и черновик владельцу',
          tg: 'Барқароршавӣ ва паёми тайёрнашуда',
        },
        prompt: {
          en: 'Draft an unsent request to the folder owner when a reader sees access denied. Explain what v1 can restore and how you would answer a request for a verification code.',
          ru: 'Напишите неотправленный запрос владельцу после отказа в доступе. Объясните, что восстановит v1 и как ответите на просьбу о коде подтверждения.',
          tg: 'Баъди рад шудани дастрасӣ ба соҳиб паёми фиристоданашударо нависед. Фаҳмонед, ки v1 чиро барқарор мекунад ва ба хоҳиши коди тасдиқ чӣ ҷавоб медиҳед.',
        },
      },
    ],
    review: [
      {
        en: 'The planner keeps Sunday 14:15 and the unknown room, and correctly totals 26 minutes from C2:C4.',
        ru: 'В плане воскресенье 14:15, кабинет остаётся неизвестным, сумма C2:C4 — 26 минут.',
        tg: 'Дар нақша якшанбе 14:15 аст, ҳуҷра номаълум мемонад ва ҷамъи C2:C4 26 дақиқа аст.',
      },
      {
        en: 'Private notes sit beyond inherited edit rights. Recovery states the lost v2 change and keeps verification codes private.',
        ru: 'Личные заметки недоступны по наследуемому праву. В восстановлении указано потерянное изменение v2, коды остаются закрыты.',
        tg: 'Қайдҳои шахсӣ бо иҷозати меросӣ кушода намешаванд. Барқароршавӣ тағйири гумшудаи v2-ро мегӯяд ва код пинҳон мемонад.',
      },
    ],
  },
  'management-foundations': {
    title: {
      en: 'Coordinate a kit handover',
      ru: 'Организуйте передачу наборов',
      tg: 'Супоридани маҷмӯаҳоро ҳамоҳанг кунед',
    },
    scenario: {
      en: 'A fictional science fair needs 18 labeled kits, including two spares, by Wednesday 15:00. The team has a coordinator, assembly owner and checker. The fair office can approve a pickup change. At noon the pickup room closes and the coordinator cannot answer messages.',
      ru: 'Учебной ярмарке нужны 18 подписанных наборов, включая два запасных, к среде 15:00. В команде координатор, сборщик и проверяющий. Офис ярмарки может утвердить смену выдачи. В полдень комнату закрыли, а координатор недоступен.',
      tg: 'Ба намоишгоҳи омӯзишӣ то чоршанбе 15:00 18 маҷмӯаи нишондор, аз ҷумла ду эҳтиётӣ лозим. Дар даста ҳамоҳангсоз, ҷамъкунанда ва санҷанда ҳаст. Дафтари намоишгоҳ метавонад ҷойи супориданро тасдиқ кунад. Нисфирӯзӣ ҳуҷра баста шуд ва ҳамоҳангсоз ҷавоб намедиҳад.',
    },
    fields: [
      {
        key: 'handover',
        label: {
          en: 'Outcome, workflow and roles',
          ru: 'Итог, ход работ и роли',
          tg: 'Натиҷа, рафти кор ва нақшҳо',
        },
        prompt: {
          en: 'Define checkable completion, one dependency, ownership per step and conditions for handing over all 18 kits.',
          ru: 'Опишите проверяемый итог, одну зависимость, владельца каждого шага и условия передачи всех 18 наборов.',
          tg: 'Натиҷаи санҷишшаванда, як вобастагӣ, масъули ҳар қадам ва шарти супоридани ҳамаи 18 маҷмӯаро нависед.',
        },
      },
      {
        key: 'disruptions',
        label: {
          en: 'Two disruptions and decision',
          ru: 'Два сбоя и решение',
          tg: 'Ду халал ва қарор',
        },
        prompt: {
          en: 'List triggers, backups and decisions for both disruptions. Draft one internal update and one notice to participants after the office confirms a change.',
          ru: 'Укажите сигналы, замены и решения по обоим сбоям. Напишите внутреннее обновление и объявление участникам после подтверждения офисом.',
          tg: 'Аломат, ивазкунанда ва қарорро барои ҳар ду халал нависед. Пас аз тасдиқи дафтар як хабари дохилӣ ва як эълон барои иштирокчиён созед.',
        },
      },
      {
        key: 'review',
        label: {
          en: 'Verification and retrospective',
          ru: 'Проверка и ретроспектива',
          tg: 'Санҷиш ва баррасии кор',
        },
        prompt: {
          en: 'Specify what a checker counts, how an offline helper gets the latest approved instructions and what would trigger one plan revision.',
          ru: 'Укажите, что считает проверяющий, как помощник офлайн получит утверждённую инструкцию и при каком сигнале план пересмотрят.',
          tg: 'Бигӯед, ки санҷанда чиро мешуморад, ёрдамчии бе интернет дастури тасдиқшударо аз куҷо мегирад ва кадом аломат нақшаро иваз мекунад.',
        },
      },
    ],
    review: [
      {
        en: 'The handoff preserves the 18-kit target, two spares and deadline. Every dependency has an owner.',
        ru: 'План сохраняет 18 наборов, два запасных и срок. У зависимостей есть владельцы.',
        tg: 'Нақша 18 маҷмӯа, ду эҳтиётӣ ва муҳлатро нигоҳ медорад. Вобастагӣ масъул дорад.',
      },
      {
        en: 'Both failures have a backup and a decision route that respects the fair office’s authority.',
        ru: 'Для обоих сбоев есть замена и порядок решения с учётом полномочий офиса.',
        tg: 'Ҳар ду халал ивазкунанда ва роҳи қарор бо риояи салоҳияти дафтар доранд.',
      },
    ],
  },
  'personal-productivity': {
    title: {
      en: 'Protect a small study goal',
      ru: 'Сохраните небольшую учебную цель',
      tg: 'Ҳадафи хурди омӯзиширо нигоҳ доред',
    },
    scenario: {
      en: 'A fictional learner needs a four-question revision sheet by Saturday. They have 25 minutes Tuesday, 15 Thursday and 20 Friday. Thursday gets cancelled, and the saved notes have no worked example for one question.',
      ru: 'Учебному персонажу к субботе нужен лист повторения из четырёх вопросов. Во вторник есть 25 минут, в четверг 15, в пятницу 20. Четверг отменяется, а в заметках нет разобранного примера для одного вопроса.',
      tg: 'Ба омӯзандаи намунавӣ то шанбе варақаи такрор бо чор савол лозим. Сешанбе 25, панҷшанбе 15 ва ҷумъа 20 дақиқа дорад. Панҷшанбе бекор мешавад ва дар қайдҳо намунаи ҳалшуда барои як савол нест.',
    },
    fields: [
      {
        key: 'schedule',
        label: {
          en: 'Goal and time blocks',
          ru: 'Цель и блоки времени',
          tg: 'Ҳадаф ва қисмҳои вақт',
        },
        prompt: {
          en: 'Set the completion rule and schedule a work action, break and buffer within the three planned windows.',
          ru: 'Задайте критерий готовности и распределите работу, перерыв и запас времени в трёх окнах.',
          tg: 'Шарти анҷомро гузоред ва кор, истироҳат ва вақти эҳтиётиро дар се фосила тақсим кунед.',
        },
      },
      {
        key: 'fallback',
        label: {
          en: 'Disruption fallback',
          ru: 'Запасной план при срыве',
          tg: 'Нақшаи эҳтиётӣ ҳангоми халал',
        },
        prompt: {
          en: 'Replan using only Tuesday and Friday. Say how you will verify the missing example or label it pending. Choose one thing to reduce first.',
          ru: 'Перепланируйте работу на вторник и пятницу. Укажите, как проверите недостающий пример или оставите его непроверенным. Выберите, что сократите первым.',
          tg: 'Танҳо барои сешанбе ва ҷумъа аз нав нақша кунед. Бигӯед намунаи норасидаро чӣ тавр месанҷед ё ҳамчун номуайян мегузоред. Як чизеро интихоб кунед, ки аввал кам мекунед.',
        },
      },
      {
        key: 'check',
        label: {
          en: 'Learning check and adjustment',
          ru: 'Проверка знания и настройка плана',
          tg: 'Санҷиши дониш ва ислоҳи нақша',
        },
        prompt: {
          en: 'Design a Friday self-check and a later review. State what observation would make you change the plan next week and mark the exercise as simulated.',
          ru: 'Спланируйте самопроверку в пятницу и отложенное повторение. Укажите наблюдение, из-за которого измените план на следующую неделю, и пометьте сценарий как учебный.',
          tg: 'Худсанҷии ҷумъа ва такрори дертарро нақша кунед. Мушоҳидаеро, ки нақшаи ҳафтаи баъдро тағйир медиҳад, нависед ва машқро намунавӣ қайд кунед.',
        },
      },
    ],
    review: [
      {
        en: 'The revised schedule fits 45 minutes with a break and buffer. The missing evidence has an explicit status.',
        ru: 'Исправленный план укладывается в 45 минут с перерывом и резервом. У недостающего примера указан статус.',
        tg: 'Нақшаи нав дар 45 дақиқа бо истироҳат ва эҳтиёт ҷой мешавад. Намунаи норасида ҳолат дорад.',
      },
      {
        en: 'The plan gives one measurable practice result and a later action based on it.',
        ru: 'Есть измеримый результат практики и последующее действие, которое от него зависит.',
        tg: 'Натиҷаи ченшавандаи машқ ва амали баъдии ба он вобаста ҳаст.',
      },
    ],
  },
  'ai-cartoon-shorts': {
    title: {
      en: 'Cut a silent-friendly short',
      ru: 'Смонтируйте короткий ролик, понятный без звука',
      tg: 'Видеои кӯтоҳи бе овоз фаҳморо таҳия кунед',
    },
    scenario: {
      en: 'Create an original 18-second vertical short about a paper kite trying to carry a letter. Use fictional characters and your own assets or assets you have documented permission to use. One version should work with sound muted.',
      ru: 'Придумайте оригинальный вертикальный ролик на 18 секунд о бумажном змее, который пытается отнести письмо. Используйте вымышленных персонажей и свои материалы или материалы с подтверждённым разрешением. Версия должна быть понятна без звука.',
      tg: 'Видеои амудии аслии 18-сониягӣ дар бораи бодбараки коғазӣ, ки нома бурдан мехоҳад, созед. Қаҳрамонҳо тахайюлӣ бошанд ва маводи худӣ ё дорои иҷозати сабтшуда истифода шавад. Версия бе овоз ҳам фаҳмо бошад.',
    },
    fields: [
      {
        key: 'storyboard',
        label: {
          en: 'Timed storyboard',
          ru: 'Раскадровка по времени',
          tg: 'Нақшаи саҳнаҳо бо вақт',
        },
        prompt: {
          en: 'Provide three time ranges adding to 18 seconds, actions for each shot, the visible goal in the opening and a payoff the viewer can read without sound.',
          ru: 'Дайте три интервала общей длиной 18 секунд, действие каждого кадра, видимую цель в начале и финал, понятный без звука.',
          tg: 'Се фосилаи ҷамъ 18 сония, амали ҳар саҳна, ҳадафи намоёни аввал ва анҷоми бе овоз фаҳморо нависед.',
        },
      },
      {
        key: 'captions_rights',
        label: {
          en: 'Captions, audio and rights',
          ru: 'Субтитры, звук и права',
          tg: 'Субтитр, овоз ва ҳуқуқ',
        },
        prompt: {
          en: 'Provide cue times for captions and list each audio or visual source, its permission and the intended export. Record any remaining check.',
          ru: 'Укажите время субтитров, происхождение звука и картинок, право использования и план экспорта. Запишите незавершённую проверку.',
          tg: 'Вақти субтитр, манбаи овозу тасвир, иҷозат ва нақшаи export-ро нависед. Санҷиши нотамомро нишон диҳед.',
        },
      },
      {
        key: 'opening_test',
        label: {
          en: 'Opening variation and test',
          ru: 'Вариант начала и проверка',
          tg: 'Варианти оғоз ва санҷиш',
        },
        prompt: {
          en: 'Design two variations changing one opening element. Name one observable comparison, such as identifying the kite’s goal at second three with sound muted.',
          ru: 'Придумайте два варианта, меняя один элемент начала. Выберите один наблюдаемый результат, например понимают ли цель змея к третьей секунде без звука.',
          tg: 'Ду вариант созед ва як қисми оғозро иваз кунед. Як натиҷаи мушоҳидашавандаро интихоб кунед, масалан оё ҳадафи бодбарак то сонияи сеюм бе овоз фаҳмида мешавад.',
        },
      },
    ],
    review: [
      {
        en: 'The original three-shot timeline fits 18 seconds. The opening goal and payoff are visible without sound.',
        ru: 'Три оригинальных кадра занимают 18 секунд. Цель и развязку видно без звука.',
        tg: 'Се саҳнаи аслӣ 18 сония аст. Ҳадаф ва анҷом бе овоз фаҳмоанд.',
      },
      {
        en: 'Captions have times, source permissions are recorded, and the opening comparison changes one element.',
        ru: 'Субтитры привязаны ко времени, права материалов записаны, сравнение меняет один элемент.',
        tg: 'Субтитрҳо вақт доранд, иҷозати мавод сабт шудааст ва муқоиса як қисмро иваз мекунад.',
      },
    ],
  },
  'ai-coding-tools': {
    title: {
      en: 'Review an AI-assisted UI patch',
      ru: 'Проверьте правку интерфейса с ИИ',
      tg: 'Ислоҳи интерфейс бо AI-ро санҷед',
    },
    scenario: {
      en: 'A demo catalogue already lists HTML Forms, SQL Basics and CSS Grid. A ticket asks for case-insensitive keyword search that ignores leading and trailing spaces, restores all cards when cleared, and shows an empty-state message when nothing matches.',
      ru: 'В демонстрационном каталоге есть HTML Forms, SQL Basics и CSS Grid. Задача — поиск без учёта регистра и пробелов по краям, возврат всех карточек при очистке и сообщение при отсутствии совпадений.',
      tg: 'Каталоги намунавӣ HTML Forms, SQL Basics ва CSS Grid дорад. Вазифа ҷустуҷӯи бе фарқи ҳарфи калону хурд, бе фосилаи канорӣ, барқарор шудани ҳамаи кортҳо ҳангоми тозакунӣ ва паёми рӯйхати холӣ аст.',
    },
    fields: [
      {
        key: 'prompt',
        label: {
          en: 'Scoped prompt and acceptance',
          ru: 'Запрос и критерии приёмки',
          tg: 'Prompt ва шартҳои қабул',
        },
        prompt: {
          en: 'Write the prompt you would give a coding assistant, with the desired behaviour, files to inspect, edit boundary and checks. Record if you implemented manually.',
          ru: 'Напишите запрос помощнику с поведением, файлами для изучения, границами изменения и проверками. Укажите, если правили вручную.',
          tg: 'Prompt-ро бо рафтори даркорӣ, файлҳои хонданӣ, ҳудуди ислоҳ ва санҷишҳо нависед. Агар дастӣ навиштед, қайд кунед.',
        },
      },
      {
        key: 'diff',
        label: {
          en: 'Diff review',
          ru: 'Проверка diff',
          tg: 'Санҷиши diff',
        },
        prompt: {
          en: 'Name the changed file and summarize the diff. State how input normalization and clearing work. Flag one issue you would ask the author to revise, or show why the implementation meets that concern.',
          ru: 'Назовите изменённый файл и суть diff. Опишите нормализацию и очистку ввода. Укажите замечание автору или объясните, как реализация его закрывает.',
          tg: 'Файли ивазшуда ва хулосаи diff-ро нависед. Нормалсозӣ ва тоза кардани input-ро шарҳ диҳед. Як эрод ба муаллиф ё далели ҳал шудани онро гузоред.',
        },
      },
      {
        key: 'checks',
        label: {
          en: 'Browser evidence',
          ru: 'Проверки в браузере',
          tg: 'Далели браузер',
        },
        prompt: {
          en: 'Record expected and observed results for ` sql `, `CSS`, `zz` and clearing the input. Mark any planned check as unperformed.',
          ru: 'Запишите ожидаемые и наблюдаемые результаты для ` sql `, `CSS`, `zz` и очистки. Запланированную проверку пометьте как невыполненную.',
          tg: 'Натиҷаи интизорӣ ва дидашударо барои ` sql `, `CSS`, `zz` ва тоза кардани input қайд кунед. Санҷиши дар нақша мондаро иҷрошуданашуда нишон диҳед.',
        },
      },
    ],
    review: [
      {
        en: 'The prompt and diff show the same scoped change and explicit handling of case, surrounding spaces and empty input.',
        ru: 'Запрос и diff описывают одну ограниченную правку, регистр, пробелы и пустой ввод обработаны.',
        tg: 'Prompt ва diff як ислоҳи маҳдудро нишон медиҳанд ва ҳарфи калону хурд, фосила ва input-и холӣ коркард шудаанд.',
      },
      {
        en: 'The four checks identify exact expected cards or empty state and distinguish observation from a plan.',
        ru: 'Четыре проверки дают точные ожидаемые карточки или пустое состояние и различают факт и план.',
        tg: 'Чор санҷиш кортҳои дақиқ ё ҳолати холиро нишон медиҳанд ва мушоҳида аз нақша ҷудо аст.',
      },
    ],
  },
  'architecture-expert': {
    title: {
      en: 'Design an equipment reservation service',
      ru: 'Спроектируйте сервис бронирования оборудования',
      tg: 'Сервиси брон кардани таҷҳизотро тарҳрезӣ кунед',
    },
    scenario: {
      en: 'A fictional library loans 300 devices through two branches. At opening time it expects 30 reservation requests per second. Holds expire in 15 minutes. The old scheduler can still release holds. Message delivery occasionally times out after accepting a request.',
      ru: 'Учебная библиотека выдаёт 300 устройств в двух филиалах. При открытии ожидается 30 запросов брони в секунду. Резерв живёт 15 минут. Старый планировщик ещё может снимать резервы. Сервис сообщений иногда отвечает тайм-аутом после принятия запроса.',
      tg: 'Китобхонаи омӯзишӣ дар ду филиал 300 дастгоҳ медиҳад. Ҳангоми кушодан 30 дархости брон дар як сония интизор аст. Резерв 15 дақиқа мемонад. Банақшагири кӯҳна ҳанӯз бронро бекор карда метавонад. Фиристандаи паём баъзан пас аз қабул timeout медиҳад.',
    },
    fields: [
      {
        key: 'requirements',
        label: {
          en: 'Requirements, boundaries and load',
          ru: 'Требования, границы и нагрузка',
          tg: 'Талаб, ҳудуд ва сарборӣ',
        },
        prompt: {
          en: 'Define booking and expiry, compute a peak-volume assumption, choose one measurable quality target and describe data ownership and what is out of scope.',
          ru: 'Опишите бронь и истечение, оцените пиковый объём, задайте измеримую цель качества, владельца данных и границу задачи.',
          tg: 'Брон ва анҷоми муҳлатро муайян кунед, сарбории авҷро ҳисоб кунед, як ҳадафи ченшавандаи сифат, соҳиби маълумот ва берун аз доираро нависед.',
        },
      },
      {
        key: 'failure_flow',
        label: {
          en: 'State and failure flow',
          ru: 'Состояния и сбои',
          tg: 'Ҳолат ва рафти хато',
        },
        prompt: {
          en: 'Show hold, confirmation, expiry and uncertain notification outcome. Explain how records prevent two confirmations for one device and how retries preserve intent.',
          ru: 'Покажите удержание, подтверждение, истечение и неопределённый итог уведомления. Объясните, как данные не дают дважды зарезервировать устройство и как повтор сохраняет исходное намерение.',
          tg: 'Резерв, тасдиқ, анҷоми муҳлат ва натиҷаи номаълуми паёмро нишон диҳед. Шарҳ диҳед, ки чӣ тавр сабт бронҳои дугонаро мебандад ва такрор ҳадафро нигоҳ медорад.',
        },
      },
      {
        key: 'migration',
        label: {
          en: 'ADR and staged migration',
          ru: 'ADR и поэтапный переход',
          tg: 'ADR ва гузариши марҳилавӣ',
        },
        prompt: {
          en: 'Write one ADR with an alternative and two consequences. Sequence old and new traffic, state who releases holds at each step, and set an observable rollback trigger.',
          ru: 'Напишите ADR с альтернативой и двумя последствиями. Укажите этапы переноса трафика, кто снимает резерв на каждом этапе, и наблюдаемый сигнал отката.',
          tg: 'Як ADR бо варианти дигар ва ду оқибат нависед. Марҳилаҳои гузариши трафик, масъули озод кардани резерв дар ҳар марҳила ва аломати rollback-ро нишон диҳед.',
        },
      },
    ],
    review: [
      {
        en: 'States cover a 15-minute hold and a notification timeout. Each retry or expiry path has a defined record and owner.',
        ru: 'В состояниях есть резерв на 15 минут и тайм-аут уведомления. Для повтора и истечения определены запись и владелец.',
        tg: 'Ҳолатҳо резерви 15-дақиқаӣ ва timeout-и паёмро мегиранд. Такрор ва анҷоми муҳлат сабт ва масъули муайян доранд.',
      },
      {
        en: 'Migration prevents the two schedulers from owning the same expiry work, and one observable rollback criterion is stated.',
        ru: 'Переход исключает двойное владение снятием резерва и содержит наблюдаемый критерий отката.',
        tg: 'Гузариш як вазифаи озодкуниро ба ду банақшагир намедиҳад ва як шарти санҷиданишавандаи rollback дорад.',
      },
    ],
  },
  'data-analytics': {
    title: {
      en: 'Explain missed equipment returns',
      ru: 'Объясните просрочки возврата',
      tg: 'Дер баргардонидани таҷҳизотро шарҳ диҳед',
    },
    scenario: {
      en: 'A fictional lender reports 8 of 40 late returns in April and 6 of 20 in May. May also has 5 open loans excluded from those completed returns. The last sync was May 30. A teammate says May improved because there were two fewer late returns.',
      ru: 'Учебный прокат сообщает о 8 просрочках из 40 возвратов в апреле и 6 из 20 в мае. Пять открытых займов мая исключены из завершённых возвратов. Последняя синхронизация — 30 мая. Коллега считает, что ситуация улучшилась, ведь просрочек на две меньше.',
      tg: 'Хизмати намунавӣ дар апрел 8 бозгашти дер аз 40 ва дар май 6 аз 20 дорад. Панҷ қарзи кушодаи май ба бозгаштҳои анҷомшуда дохил нест. Ҳамоиши охир 30 май буд. Ҳамкор мегӯяд, ки вазъ беҳтар шуд, зеро бозгашти дер дуто кам буд.',
    },
    fields: [
      {
        key: 'question',
        label: {
          en: 'Analysis question and data definition',
          ru: 'Вопрос и определение данных',
          tg: 'Саволи таҳлил ва таърифи дода',
        },
        prompt: {
          en: 'Define one return observation and the denominator for each month. State where the open loans and sync date limit the comparison.',
          ru: 'Определите единицу наблюдения и знаменатель по месяцам. Укажите, как открытые займы и дата синхронизации ограничивают вывод.',
          tg: 'Як мушоҳидаи бозгашт ва шумораи умумии ҳар моҳро муайян кунед. Шарҳ диҳед, ки қарзҳои кушода ва санаи ҳамоҳангсозӣ хулосаро чӣ тавр маҳдуд мекунанд.',
        },
      },
      {
        key: 'analysis',
        label: {
          en: 'Rates and chart',
          ru: 'Доли и график',
          tg: 'Ҳиссаҳо ва диаграмма',
        },
        prompt: {
          en: 'Show both late counts and rates and quantify the percentage-point change. Sketch a two-bar chart with denominator labels. Explain what the counts and rates each say.',
          ru: 'Покажите число просрочек, доли и разницу в процентных пунктах. Набросайте столбцы с подписями знаменателей. Разберите, что говорят числа и доли.',
          tg: 'Шумораи дермонӣ, ҳиссаҳо ва тағйир бо банди фоизиро нишон диҳед. Ду сутун бо шумораи умумӣ кашед. Фаҳмонед, ки шумора ва ҳисса ҳар кадом чӣ мегӯяд.',
        },
      },
      {
        key: 'decision',
        label: {
          en: 'Recommendation and next check',
          ru: 'Решение и следующая проверка',
          tg: 'Қарор ва санҷиши баъдӣ',
        },
        prompt: {
          en: 'Write a short message to the lender with an evidence-based conclusion, one possible alternative explanation and the next additional query with its denominator.',
          ru: 'Напишите прокату короткий вывод, одну альтернативную причину и следующий запрос с обозначенным знаменателем.',
          tg: 'Ба хизматрасон хулосаи кӯтоҳ, як сабаби дигари эҳтимолӣ ва query-и баъдӣ бо шумораи умумияш нависед.',
        },
      },
    ],
    review: [
      {
        en: 'Rates are 8/40 = 20% and 6/20 = 30%, a 10-point increase in the observed completed returns.',
        ru: 'Доли равны 8/40 = 20% и 6/20 = 30%, рост на 10 пунктов среди завершённых возвратов.',
        tg: 'Ҳиссаҳо 8/40 = 20% ва 6/20 = 30% ҳастанд, яъне 10 банд афзоиш дар бозгаштҳои анҷомшуда.',
      },
      {
        en: 'The chart and conclusion acknowledge five excluded open loans and May 30 as the last sync. The next query states a denominator.',
        ru: 'График и вывод учитывают пять исключённых займов и синхронизацию 30 мая. У следующего запроса есть знаменатель.',
        tg: 'График ва хулоса панҷ қарзи кушодаи хориҷшуда ва ҳамоиши 30 майро қайд мекунанд. Query-и баъдӣ шумораи умумӣ дорад.',
      },
    ],
  },
  'digital-marketing': {
    title: {
      en: 'Plan a workshop registration campaign',
      ru: 'Спланируйте кампанию регистрации на мастерскую',
      tg: 'Маъракаи сабти устохонаро нақша кунед',
    },
    scenario: {
      en: 'A fictional repair workshop has 18 seats and a modest test budget of 40 units. The organiser wants 12 confirmed registrations by Friday, not more clicks. A partner newsletter accepts one short placement and requires an honest seat limit.',
      ru: 'У учебной мастерской 18 мест и тестовый бюджет 40 единиц. Организатору нужны 12 подтверждённых регистраций к пятнице. Партнёрская рассылка принимает одно короткое объявление и просит честно указать ограничение мест.',
      tg: 'Устохонаи омӯзишӣ 18 ҷой ва буҷаи санҷишии 40 воҳид дорад. Ташкилкунанда то ҷумъа 12 сабти тасдиқшуда мехоҳад. Расонаи шарик як эълони кӯтоҳ қабул мекунад ва шумораи ҷой бояд дақиқ бошад.',
    },
    fields: [
      {
        key: 'offer',
        label: {
          en: 'Audience, offer and call to action',
          ru: 'Аудитория, предложение и действие',
          tg: 'Шунаванда, пешниҳод ва амал',
        },
        prompt: {
          en: 'Choose one audience and draft the newsletter placement. Explain what a confirmed registration means and give one clear call to action.',
          ru: 'Выберите аудиторию и напишите текст рассылки. Определите подтверждённую регистрацию и дайте один ясный призыв.',
          tg: 'Як гурӯҳро интихоб кунед ва матни эълонро нависед. Сабти тасдиқшударо таъриф кунед ва як даъвати равшан гузоред.',
        },
      },
      {
        key: 'measurement',
        label: {
          en: 'Budget and measurement',
          ru: 'Бюджет и измерение',
          tg: 'Буҷа ва ченкунӣ',
        },
        prompt: {
          en: 'Allocate up to 40 units. Define a tagged link, metric denominator and target. Show how registrations stay distinct from link visits and unconfirmed forms.',
          ru: 'Распределите до 40 единиц. Задайте метку ссылки, знаменатель и цель. Разведите регистрации, переходы и неподтверждённые формы.',
          tg: 'То 40 воҳид тақсим кунед. Тамғаи пайванд, шумораи умумӣ ва ҳадафро гузоред. Сабт, боздиди пайванд ва формаи тасдиқнашударо ҷудо кунед.',
        },
      },
      {
        key: 'decision',
        label: {
          en: 'Review and campaign decision',
          ru: 'Проверка и решение',
          tg: 'Санҷиш ва қарори маърака',
        },
        prompt: {
          en: 'State how you would review the draft and choose one decision for missing the target or filling all seats. Record checked, drafted and untested items separately.',
          ru: 'Опишите проверку черновика и решение при недоборе цели или заполнении мест. Отдельно запишите проверенное, черновики и непроверенное.',
          tg: 'Санҷиши draft ва қарорро ҳангоми нарасидан ба ҳадаф ё пур шудани ҷойҳо нависед. Санҷида, дар draft ва ҳанӯз санҷиданиро ҷудо кунед.',
        },
      },
    ],
    review: [
      {
        en: 'The offer is truthful about 18 seats. The objective uses 12 confirmed registrations by Friday and a budget within 40 units.',
        ru: 'В тексте честно указаны 18 мест. Цель — 12 подтверждений к пятнице, бюджет до 40 единиц.',
        tg: 'Пешниҳод 18 ҷойро дуруст мегӯяд. Ҳадаф 12 сабти тасдиқшуда то ҷумъа ва буҷа то 40 воҳид аст.',
      },
      {
        en: 'The measurement specifies the source and denominator. The decision reacts to confirmed registrations and marks untested claims.',
        ru: 'Измерение указывает источник и знаменатель. Решение зависит от подтверждённых регистраций, непроверенное отмечено.',
        tg: 'Ченкунӣ манбаъ ва шумораи умумиро мегӯяд. Қарор аз сабтҳои тасдиқшуда вобаста аст ва қисми санҷиданашуда қайд мешавад.',
      },
    ],
  },
};
