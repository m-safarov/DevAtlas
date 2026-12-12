import type { Locale } from '@/lib/locale';
type Localized = Record<Locale, string>;
type AppliedCase = {
  brief: Localized;
  choices: { id: string; label: Localized; feedback: Localized }[];
  answer: string;
  apply: Localized;
};

function text(en: string, ru: string, tg: string): Localized {
  return { en, ru, tg };
}

export const APPLIED_CASES: Record<string, AppliedCase> = {
  'ai-cartoon-shorts': {
    brief: text(
      'A 20-second, sound-off animation shows a paper boat getting stuck just before a race. New viewers should recognize the problem in the first two seconds. The same boat needs to remain recognizable across three shots.',
      'В 20-секундном мультфильме без звука бумажный кораблик застревает перед гонкой. Новый зритель должен понять проблему за первые две секунды. Один и тот же кораблик должен узнаваться в трёх кадрах.',
      'Дар мултфилми 20-сониягии бесадо киштии коғазӣ пеш аз мусобиқа дармемонад. Тамошобини нав бояд мушкилро дар ду сонияи аввал фаҳмад. Киштӣ дар ҳар се кадр бояд шинохтанӣ бошад.',
    ),
    choices: [
      {
        id: 'introduce-world',
        label: text(
          'Start with six seconds of scenery and reveal the stuck boat in shot two.',
          'Начать с шести секунд пейзажа и показать застрявший кораблик во втором кадре.',
          'Бо шаш сонияи манзара оғоз кунед ва киштии дармондаро дар кадри дуюм нишон диҳед.',
        ),
        feedback: text(
          'The scenery establishes the location, but the viewer waits six seconds for the story problem.',
          'Пейзаж показывает место действия, но зритель ждёт шесть секунд, чтобы узнать, что случилось.',
          'Манзара ҷойро нишон медиҳад, аммо тамошобин шаш сония интизор мешавад, то мушкилро фаҳмад.',
        ),
      },
      {
        id: 'open-on-obstacle',
        label: text(
          'Show the boat jammed under a twig immediately and reuse its blue stripe in every shot.',
          'Сразу показать кораблик под веткой и сохранить его синюю полоску во всех кадрах.',
          'Фавран киштии зери шохча дармондаро нишон диҳед ва хатти кабуди онро дар ҳамаи кадрҳо нигоҳ доред.',
        ),
        feedback: text(
          'The twig communicates the problem visually. The blue stripe gives the viewer a stable way to identify the boat as the shot changes.',
          'Ветка показывает, что произошло. Синяя полоска помогает узнавать кораблик при смене кадра.',
          'Шохча мушкилро бе садо нишон медиҳад. Хатти кабуд ба тамошобин барои шинохтани киштӣ ҳангоми иваз шудани кадр ёрӣ медиҳад.',
        ),
      },
      {
        id: 'explain-in-narration',
        label: text(
          'Use a wide shot of the river and explain the obstacle in narration.',
          'Открыть фильм общим планом реки и объяснить препятствие голосом.',
          'Бо кадри умумии дарё оғоз кунед ва монеаро бо овоз шарҳ диҳед.',
        ),
        feedback: text(
          'The wide shot can establish the river, but the explanation disappears when playback sound is off.',
          'Общий план показывает реку, но при выключенном звуке объяснение теряется.',
          'Кадри умумӣ дарёро нишон медиҳад, аммо ҳангоми хомӯш будани садо шарҳ гум мешавад.',
        ),
      },
    ],
    answer: 'open-on-obstacle',
    apply: text(
      'Draft a three-shot storyboard totaling 20 seconds. Add start and end times, one visual action per shot and the continuity detail that identifies the boat.',
      'Набросайте раскадровку из трёх кадров на 20 секунд. Укажите начало, конец, одно видимое действие в каждом кадре и повторяющуюся деталь кораблика.',
      'Нақшаи се кадрро барои 20 сония нависед. Оғозу анҷом, як амали намоён дар ҳар кадр ва нишонаи доимии киштиро қайд кунед.',
    ),
  },
  'ai-coding-tools': {
    brief: text(
      'A team confirms two setup requirements for its demo app, Node.js 22 and npm ci. It asks you to use a terminal coding assistant to add them to README.md while preserving the first line. The task is complete when the team can review the change.',
      'Команда подтвердила два требования для запуска демо, Node.js 22 и npm ci. Она просит добавить их в README.md через помощника в терминале, сохранив первую строку. Изменение должно быть удобно проверить.',
      'Даста ду талаботи оғозро тасдиқ кард, Node.js 22 ва npm ci. Онҳоро бо ёрдамчии терминал ба README.md илова кунед ва сатри аввалро нигоҳ доред. Даста бояд тағйиротро дида тавонад.',
    ),
    choices: [
      {
        id: 'rewrite-setup',
        label: text(
          'Ask the assistant to modernize project setup across the repository and approve its summary.',
          'Попросить помощника обновить запуск во всём репозитории и принять его сводку.',
          'Аз ёрдамчӣ хоҳиш кунед, ки тарзи оғозро дар тамоми лоиҳа нав кунад ва хулосаашро қабул кунед.',
        ),
        feedback: text(
          'Repository-wide instructions can reach code and configuration. A summary alone gives the team no evidence that the first line stayed intact.',
          'Общая команда может затронуть код и настройки. По сводке нельзя проверить, сохранилась ли первая строка.',
          'Дархости умумӣ метавонад код ва танзимотро ҳам тағйир диҳад. Аз хулоса фаҳмидан душвор аст, ки сатри аввал боқӣ монд ё не.',
        ),
      },
      {
        id: 'change-runtime',
        label: text(
          'Ask the assistant to update the package version and let it infer the README requirement.',
          'Попросить помощника обновить версию пакета и самостоятельно вывести требование для README.',
          'Аз ёрдамчӣ хоҳиш кунед, ки версияи пакетро нав кунад ва талаботи README-ро худаш муайян кунад.',
        ),
        feedback: text(
          'The two requirements are already confirmed. Changing package metadata adds work and leaves the README change uncertain.',
          'Оба требования уже известны. Правка метаданных пакета добавляет работу и оставляет изменение README под вопросом.',
          'Ҳар ду талабот аллакай маълуманд. Тағйири метамаълумоти пакет кори иловагӣ меорад ва ҳанӯз равшан нест, ки README чӣ гуна иваз мешавад.',
        ),
      },
      {
        id: 'scope-and-diff',
        label: text(
          'Ask for exactly two README additions, keep line one intact and inspect git diff -- README.md.',
          'Попросить добавить ровно два требования в README, сохранить первую строку и посмотреть git diff -- README.md.',
          'Дар README фақат ду талабот илова кунед, сатри аввалро нигоҳ доред ва git diff -- README.md-ро бинед.',
        ),
        feedback: text(
          'The request names the file, the exact requirements and the line to preserve. The diff lets a teammate inspect the resulting edit.',
          'В запросе есть файл, точные требования и строка, которую нужно сохранить. По diff коллега сможет проверить результат.',
          'Дар дархост файл, талаботи дақиқ ва сатре, ки бояд боқӣ монад, ҳастанд. Ҳамкор тағйиротро аз diff дида метавонад.',
        ),
      },
    ],
    answer: 'scope-and-diff',
    apply: text(
      'Write the exact assistant prompt and two checks you would run afterward to review the changed file and confirm the repository scope.',
      'Напишите точный запрос помощнику и две проверки, которые покажут результат правки и её охват в репозитории.',
      'Дархости дақиқ ба ёрдамчӣ ва ду санҷишро нависед, ки натиҷаи тағйирот ва доираи онро дар лоиҳа нишон медиҳанд.',
    ),
  },
  'architecture-expert': {
    brief: text(
      'A customer creates a subscription. The app times out at two seconds and receives no result. The provider may already have created it, and it honors a stable idempotency key for 24 hours. The system must avoid extra subscriptions and tell the customer what is known.',
      'Клиент оформляет подписку. Через две секунды приложение прекращает ждать и не получает ответ. Провайдер мог уже создать подписку и в течение 24 часов учитывает один и тот же ключ идемпотентности. Система должна избежать лишних подписок и показать клиенту текущий статус.',
      'Муштарӣ обуна месозад. Замима пас аз ду сония интизориро қатъ мекунад ва ҷавоб намегирад. Провайдер шояд обунаро аллакай сохтааст ва як калиди идемпотентиро 24 соат эътироф мекунад. Система бояд аз обунаи зиёдатӣ пешгирӣ кунад ва ҳолати маълумро ба муштарӣ нишон диҳад.',
    ),
    choices: [
      {
        id: 'reconcile-pending',
        label: text(
          'Show a pending status and reconcile in the background with the same operation ID and idempotency key.',
          'Показать, что операция ещё проверяется, и сверить её в фоне с прежним ID и ключом идемпотентности.',
          'Ҳолати интизориро нишон диҳед ва дар пасзамина бо ҳамон ID-и амалиёт ва калиди идемпотентӣ натиҷаро санҷед.',
        ),
        feedback: text(
          'Pending reflects the incomplete information. Reusing the operation identity lets the background process recognize the original subscription within the provider window.',
          'Промежуточный статус отражает неполную информацию. Прежний идентификатор помогает фоновому процессу найти исходную подписку, пока действует гарантия провайдера.',
          'Ҳолати интизорӣ маълумоти нопурраро дуруст нишон медиҳад. ID-и пешина барои ёфтани обунаи аввал дар муҳлати эътирофи калид ёрӣ медиҳад.',
        ),
      },
      {
        id: 'new-request',
        label: text(
          'Retry immediately with a new idempotency key and mark the second response as final.',
          'Сразу повторить запрос с новым ключом и считать второй ответ окончательным.',
          'Фавран бо калиди нав дархост фиристед ва ҷавоби дуюмро ниҳоӣ ҳисоб кунед.',
        ),
        feedback: text(
          'A new key identifies a different operation. Both requests can create subscriptions if the first one already succeeded.',
          'Новый ключ обозначает другую операцию. Если первый запрос выполнился, второй может создать дополнительную подписку.',
          'Калиди нав амалиёти дигарро муайян мекунад. Агар дархости аввал иҷро шуда бошад, дуюмаш метавонад обунаи зиёдатӣ созад.',
        ),
      },
      {
        id: 'definite-failure',
        label: text(
          'Mark the operation failed and ask the customer to start a new checkout.',
          'Пометить операцию как неудачную и предложить клиенту оформить подписку заново.',
          'Амалиётро ноком нишон диҳед ва аз муштарӣ хоҳиш кунед, ки обунаро аз нав созад.',
        ),
        feedback: text(
          'A timeout describes how long the app waited. The provider may have completed the work and a new checkout can repeat it.',
          'Тайм-аут говорит, сколько ждало приложение. Провайдер мог закончить работу, и новое оформление способно повторить операцию.',
          'Тайм-аут мегӯяд, ки замима чӣ қадар интизор шуд. Провайдер шояд корро анҷом додааст ва обунаи нав метавонад онро такрор кунад.',
        ),
      },
    ],
    answer: 'reconcile-pending',
    apply: text(
      'Write a short architecture decision record. Define the customer-visible states, maximum retry window and the two log fields that demonstrate the same operation was reused.',
      'Напишите короткую запись архитектурного решения. Укажите статусы для клиента, предельное окно повторов и два поля лога, по которым можно подтвердить повтор той же операции.',
      'Қарори кӯтоҳи меъморӣ нависед. Ҳолатҳои намоён ба муштарӣ, муҳлати ниҳоии такрор ва ду майдони логро муайян кунед, ки такрори ҳамон амалиётро нишон медиҳанд.',
    ),
  },
  'business-pro': {
    brief: text(
      'Four of six freelance tutors praise a demo that reminds them about unpaid invoices. Nobody has supplied an invoice or tried a reminder. You have one week to test whether tutors will use the reminder for a real task.',
      'Четверо из шести частных преподавателей похвалили демо напоминаний о неоплаченных счетах. Никто не показал счёт и не попробовал напоминание. У вас неделя, чтобы проверить, будут ли преподаватели использовать функцию в работе.',
      'Чаҳор нафар аз шаш омӯзгори хусусӣ демои ёдрасии ҳисобҳои пардохтнашударо писандиданд. Ҳеҷ кас ҳисобе пешниҳод накард ё ёдрасиро насанҷид. Як ҳафта доред, то фаҳмед, ки онҳо ин имкониятро дар кори худ истифода мебаранд ё не.',
    ),
    choices: [
      {
        id: 'collect-more-praise',
        label: text(
          'Ask more tutors if reminders sound useful and count positive replies.',
          'Спросить больше преподавателей, кажется ли им идея полезной, и посчитать положительные ответы.',
          'Аз омӯзгорони бештар пурсед, ки идея ба назарашон фоиданок аст ё не ва ҷавобҳои мусбатро шуморед.',
        ),
        feedback: text(
          'More replies tell you how often the idea sounds appealing. The tutors still have no task that demonstrates use.',
          'Дополнительные ответы покажут, скольким людям идея нравится. Для проверки использования нужна наблюдаемая задача.',
          'Ҷавобҳои бештар нишон медиҳанд, ки идея ба чанд нафар писанд аст. Барои санҷидани истифода як амали мушоҳидашаванда лозим аст.',
        ),
      },
      {
        id: 'test-one-reminder',
        label: text(
          'Offer a private, voluntary one-week pilot and count tutors who schedule a reminder using only a real due date and their own label.',
          'Предложить добровольный закрытый пилот на неделю и посчитать тех, кто настроит напоминание с реальной датой оплаты и своей меткой.',
          'Озмоиши ихтиёрӣ ва хусусии якҳафтаина пешниҳод кунед. Шуморед, ки чанд омӯзгор ёдрасиро бо муҳлати воқеии пардохт ва нишонаи худ насб мекунад.',
        ),
        feedback: text(
          'Scheduling a reminder tests actual setup effort. A date and a label suffice to try the flow without asking for invoice or client details.',
          'Настройка напоминания показывает, кто готов потратить усилия. Для теста хватает даты и метки, поэтому счета и данные клиентов можно оставить у преподавателей.',
          'Насб кардани ёдрасӣ нишон медиҳад, ки кӣ барои истифода вақт ҷудо мекунад. Сана ва нишона барои озмоиш мерасанд. Ҳисобҳо ва маълумоти муштарӣ назди омӯзгор мемонанд.',
        ),
      },
      {
        id: 'build-platform',
        label: text(
          'Build payment collection and automated accounting before asking anyone to try the reminder.',
          'Сначала сделать приём платежей и автоматическую бухгалтерию, а затем предложить протестировать напоминание.',
          'Аввал қабул кардани пардохт ва муҳосиботи худкорро созед, баъд санҷидани ёдрасиро пешниҳод кунед.',
        ),
        feedback: text(
          'Payment collection adds several new assumptions and more work than the one-week test. A smaller pilot can examine the reminder hypothesis directly.',
          'Приём платежей добавляет новые предположения и работу, которая займёт больше недели. Небольшой пилот позволяет проверить саму идею напоминания.',
          'Қабули пардохт фарзияҳои нав ва кори бештар аз як ҳафтаро меорад. Бо озмоиши хурд худи ёдрасиро санҷидан мумкин аст.',
        ),
      },
    ],
    answer: 'test-one-reminder',
    apply: text(
      'Draft a one-week hypothesis card with a voluntary offer, one observable action, a threshold you choose in advance and a result that would make you revise the offer.',
      'Составьте карточку гипотезы на неделю. Запишите добровольное предложение, одно наблюдаемое действие, выбранный заранее порог и результат, при котором вы измените предложение.',
      'Варақаи фарзияро барои як ҳафта нависед. Пешниҳоди ихтиёрӣ, як амали мушоҳидашаванда, меъёри пешакӣ ва натиҷаеро нишон диҳед, ки шуморо ба иваз кардани пешниҳод водор мекунад.',
    ),
  },
  communication: {
    brief: text(
      'A colleague maintains a table of six delivery dates. Two dates are blank. A courier needs the current table at 15:00 Dushanbe time on Friday. You want the colleague to update it by 14:00 and identify any dates they still cannot confirm.',
      'Коллега ведёт таблицу с шестью датами доставки. Две даты пропущены. Курьеру нужна актуальная таблица в пятницу в 15:00 по Душанбе. Попросите коллегу обновить её к 14:00 и отметить даты, которые ещё нельзя подтвердить.',
      'Ҳамкор ҷадвали шаш санаи расониданро пеш мебарад. Ду сана холӣ аст. Ба хаткашон ҷадвали навшуда рӯзи ҷумъа соати 15:00 ба вақти Душанбе лозим аст. Аз ҳамкор хоҳиш кунед, ки то 14:00 ҷадвалро нав кунад ва санаҳои ҳоло тасдиқнашударо нишон диҳад.',
    ),
    choices: [
      {
        id: 'vague-pressure',
        label: text(
          'Please fix the delivery table properly before the courier gets it.',
          'Пожалуйста, нормально исправь таблицу доставки до передачи курьеру.',
          'Лутфан, ҷадвали расониданро дуруст кун, пеш аз он ки ба хаткашон расад.',
        ),
        feedback: text(
          'The recipient has to guess what to change, how to handle unknown dates and how much time they have.',
          'Коллеге придётся угадать, что менять, как поступить с неизвестными датами и сколько времени осталось.',
          'Ҳамкор бояд худаш тахмин кунад, ки чиро иваз кунад, бо санаҳои номаълум чӣ кор кунад ва чӣ қадар вақт дорад.',
        ),
      },
      {
        id: 'force-fill',
        label: text(
          'Fill in both missing dates by 14:00 even if you have to estimate them.',
          'Заполни обе пропущенные даты к 14:00, даже если придётся поставить приблизительные.',
          'То 14:00 ҳар ду санаи холиро пур кун, ҳатто агар санаҳоро тахминӣ нависӣ.',
        ),
        feedback: text(
          'The deadline is clear. Putting guesses in the same format as confirmed dates could mislead the courier.',
          'Срок понятен. Если записать догадки в том же формате, что и подтверждённые даты, курьер может принять их за точные.',
          'Муҳлат равшан аст. Агар санаҳои тахминӣ мисли санаҳои тасдиқшуда навишта шаванд, хаткашон метавонад онҳоро дақиқ ҳисоб кунад.',
        ),
      },
      {
        id: 'request-with-fallback',
        label: text(
          'By Friday at 14:00 Dushanbe time, update the two blank dates and mark any unconfirmed row as Pending. Tell me if a row needs my help.',
          'К пятнице к 14:00 по Душанбе обнови две пустые строки. Неподтверждённые даты пометь как «Ожидает подтверждения». Напиши мне, если по строке нужна помощь.',
          'То ҷумъа соати 14:00 ба вақти Душанбе ду сатри холиро нав кун. Санаҳои тасдиқнашударо «Дар интизори тасдиқ» нишон деҳ. Агар дар ягон сатр ёрӣ лозим шавад, ба ман навис.',
        ),
        feedback: text(
          'The message defines the deliverable, deadline, how to preserve uncertainty and a way to ask for help.',
          'В сообщении есть результат, срок, способ отметить неопределённость и возможность запросить помощь.',
          'Дар паём натиҷа, муҳлат, тарзи нишон додани номуайянӣ ва роҳи дархости ёрӣ ҳаст.',
        ),
      },
    ],
    answer: 'request-with-fallback',
    apply: text(
      'Rewrite a vague request of your own in three sentences. Include shared context, a deliverable, a deadline and what the recipient should do when a detail is unknown.',
      'Перепишите свой расплывчатый запрос в трёх предложениях. Включите общий контекст, результат, срок и действие на случай неизвестной детали.',
      'Як дархости норавшани худро бо се ҷумла аз нав нависед. Заминаи умумӣ, натиҷа, муҳлат ва амали қабулкунандаро ҳангоми номаълум будани ҷузъ қайд кунед.',
    ),
  },
  'content-creation': {
    brief: text(
      'You write a one-minute article for first-time bus riders. They need to find the stop number on a printed route map and check that the bus goes in the right direction. The article must work when readers skim it on a phone.',
      'Вы пишете минутную инструкцию для тех, кто впервые едет на автобусе. Читателям нужно найти номер остановки на бумажной схеме и проверить направление автобуса. Текст должен быть понятен при быстром просмотре на телефоне.',
      'Барои касоне, ки бори аввал ба автобус савор мешаванд, матни якдақиқаӣ менависед. Онҳо бояд рақами истгоҳро дар харитаи коғазӣ ёбанд ва самти автобусро санҷанд. Матн бояд ҳангоми зуд хондан дар телефон фаҳмо бошад.',
    ),
    choices: [
      {
        id: 'steps-first',
        label: text(
          'Use a task headline and short numbered steps that end with a check of the last stop in the required direction.',
          'Дать заголовок по задаче и короткие нумерованные шаги, завершив проверкой конечной остановки в нужном направлении.',
          'Сарлавҳаро аз рӯи вазифа нависед ва қадамҳои кӯтоҳи рақамдор диҳед. Дар анҷом истгоҳи охиринро дар самти лозима санҷед.',
        ),
        feedback: text(
          'A task headline tells skimmers what they can accomplish. Checking the last stop gives them a visible way to verify direction.',
          'Заголовок сразу обещает нужное действие. По конечной остановке читатель может проверить направление.',
          'Сарлавҳа аз аввал нишон медиҳад, ки хонанда чӣ кор карда метавонад. Истгоҳи охирин ба ӯ барои санҷиши самт ёрӣ медиҳад.',
        ),
      },
      {
        id: 'history-first',
        label: text(
          "Start with the history of the city's bus network and include the map instructions at the end.",
          'Начать с истории городских автобусов и оставить инструкцию по схеме на конец.',
          'Аз таърихи автобусҳои шаҳр оғоз кунед ва дастури харитаро ба охир гузоред.',
        ),
        feedback: text(
          'The history may interest readers later. It pushes both steps past the part of the article they are most likely to skim.',
          'История может заинтересовать читателя позже. Оба нужных действия окажутся дальше той части, которую он быстро просматривает.',
          'Таърих шояд дертар ҷолиб шавад. Ҳар ду амали лозима пас аз қисми аввали матн меоянд, ки хонанда одатан онро зуд аз назар мегузаронад.',
        ),
      },
      {
        id: 'map-image-alone',
        label: text(
          'Show a full map image with a general headline and ask readers to explore it.',
          'Показать общую схему с общим заголовком и предложить читателям разобраться в ней.',
          'Харитаи пурраро бо сарлавҳаи умумӣ нишон диҳед ва аз хонандагон хоҳиш кунед, ки онро омӯзанд.',
        ),
        feedback: text(
          'A full map can be a helpful reference. On a small screen, it leaves the specific labels and direction check difficult to find.',
          'Полная схема может быть полезным приложением. На небольшом экране нужные подписи и способ проверки направления останутся труднодоступными.',
          'Харитаи пурра метавонад ҳамчун маълумотнома фоиданок бошад. Дар экрани хурд ёфтани нишонаҳои лозима ва роҳи санҷиши самт душвор мемонад.',
        ),
      },
    ],
    answer: 'steps-first',
    apply: text(
      'Write a headline and four short steps for a different everyday task. Underline the one action that proves the reader finished.',
      'Напишите заголовок и четыре коротких шага для другой повседневной задачи. Подчеркните действие, по которому читатель сможет проверить результат.',
      'Барои кори дигари ҳаррӯза як сарлавҳа ва чаҳор қадами кӯтоҳ нависед. Амалеро ҷудо кунед, ки ба хонанда анҷоми корро нишон медиҳад.',
    ),
  },
  'digital-literacy': {
    brief: text(
      'A fictional robotics club asks you to design a public member profile so people can find teammates who like building sensor projects. The club can contact you privately. A profile card needs a display name, a picture and interests.',
      'Вымышленный клуб робототехники просит придумать открытый профиль, по которому участники смогут найти любителей проектов с датчиками. Для связи у клуба есть личный канал. В карточке нужны имя, картинка и интересы.',
      'Маҳфили тахайюлии роботсозӣ барои ёфтани ҳамдастаҳои дӯстдори лоиҳаҳои сенсорӣ профили оммавӣ мехоҳад. Маҳфил роҳи хусусии тамос дорад. Дар профил ном, расм ва шавқу ҳавасҳо лозиманд.',
    ),
    choices: [
      {
        id: 'contact-details',
        label: text(
          'Use your full name, exact school schedule and personal phone number so teammates can reach you.',
          'Указать настоящее имя, точное школьное расписание и личный номер для связи.',
          'Номи пурра, ҷадвали дақиқи мактаб ва рақами шахсиро гузоред, то ҳамдастаҳо тамос гиранд.',
        ),
        feedback: text(
          'These details can reveal identity, location or routine to the public. The club already provides a private channel for contact.',
          'Такие сведения позволяют посторонним узнать личность, местоположение или распорядок дня. У клуба уже есть личный канал для связи.',
          'Ин маълумот метавонад шахсият, ҷой ё реҷаи рӯзро ба дигарон ошкор кунад. Маҳфил аллакай роҳи хусусии тамос дорад.',
        ),
      },
      {
        id: 'uninspected-photo',
        label: text(
          'Use a nickname and a workshop photo that still shows a class list in the background.',
          'Использовать ник и фото мастерской, на котором в фоне виден список класса.',
          'Номи мустаор ва акси устохонаеро истифода баред, ки дар пасманзарааш рӯйхати синф дида мешавад.',
        ),
        feedback: text(
          "A nickname limits what the text reveals. The visible class list still exposes other people's personal details.",
          'Ник ограничивает сведения в тексте. По списку в кадре всё равно можно прочитать данные других людей.',
          'Номи мустаор маълумоти дар матн бударо маҳдуд мекунад. Аммо аз рӯйхати дар акс намоён маълумоти шахсии дигаронро хондан мумкин аст.',
        ),
      },
      {
        id: 'minimal-profile',
        label: text(
          'Use the nickname SensorFox, a drawing of a sensor and two interests, line-following robots and light sensors.',
          'Использовать ник SensorFox, рисунок датчика и два интереса, роботы по линии и датчики света.',
          'Номи мустаори SensorFox, расми сенсор ва ду шавқро гузоред, роботҳои аз рӯи хат раванда ва сенсорҳои рӯшноӣ.',
        ),
        feedback: text(
          'The interests help teammates find a match. The nickname and drawing satisfy the card requirements while keeping personal details in the private channel.',
          'Интересы помогут найти команду. Ник и рисунок заполняют карточку, а личные данные остаются в закрытом канале.',
          'Шавқу ҳавасҳо ба ёфтани ҳамдаста ёрӣ медиҳанд. Номи мустаор ва расм барои профил мерасанд. Маълумоти шахсӣ дар роҳи хусусии тамос мемонад.',
        ),
      },
    ],
    answer: 'minimal-profile',
    apply: text(
      'Draft a fictional public profile card. List three details you kept private and one background detail you would check before choosing a photo.',
      'Создайте вымышленную открытую карточку. Назовите три детали, которые оставили закрытыми, и одну деталь фона, которую проверите перед выбором фото.',
      'Профили оммавии тахайюлӣ нависед. Се ҷузъеро, ки хусусӣ нигоҳ доштед, ва як ҷузъи пасманзараро, ки пеш аз интихоби акс месанҷед, ном баред.',
    ),
  },
  'english-foundations': {
    brief: text(
      'Your fictional name is Mira. At the beginning of a class, greet a new classmate, introduce yourself and ask their name politely in English.',
      'Ваше вымышленное имя Mira. В начале урока поздоровайтесь с новым одноклассником, представьтесь и вежливо спросите его имя по-английски.',
      'Номи тахайюлии шумо Mira аст. Дар оғози дарс ба ҳамсинфи нав салом диҳед, худро муаррифӣ кунед ва номи ӯро бо забони англисӣ боадабона пурсед.',
    ),
    choices: [
      {
        id: 'missing-verb',
        label: text(
          'Hello, I Mira. What is your name?',
          'Hello, I Mira. What is your name?',
          'Hello, I Mira. What is your name?',
        ),
        feedback: text(
          'The question is clear. Use I am or I’m to connect I with your name.',
          'Вопрос понятен. Чтобы связать I со своим именем, используйте I am или I’m.',
          'Савол фаҳмост. Барои пайвастани I бо номатон I am ё I’m нависед.',
        ),
      },
      {
        id: 'greet-and-ask',
        label: text(
          'Hello, I’m Mira. What’s your name?',
          'Hello, I’m Mira. What’s your name?',
          'Hello, I’m Mira. What’s your name?',
        ),
        feedback: text(
          "I’m means I am. What’s your name? is a natural question for learning a classmate's name.",
          'I’m означает I am. Вопрос What’s your name? подходит, чтобы узнать имя одноклассника.',
          'I’m маънои I am-ро дорад. Саволи What’s your name? барои пурсидани номи ҳамсинф мувофиқ аст.',
        ),
      },
      {
        id: 'wrong-question',
        label: text(
          'Hello, my name is Mira. How is your name?',
          'Hello, my name is Mira. How is your name?',
          'Hello, my name is Mira. How is your name?',
        ),
        feedback: text(
          'My name is Mira introduces you. Use What’s your name? to ask what the other person is called.',
          'My name is Mira подходит для представления. Чтобы узнать имя собеседника, спросите What’s your name?',
          'My name is Mira барои муаррифӣ мувофиқ аст. Барои донистани номи ҳамсуҳбат What’s your name? пурсед.',
        ),
      },
    ],
    answer: 'greet-and-ask',
    apply: text(
      'Write a four-line English dialogue for two fictional classmates. Include a greeting, both names and a polite reply. Check that every I is capitalized.',
      'Напишите четырёхстрочный диалог по-английски для двух вымышленных одноклассников. Включите приветствие, оба имени и вежливый ответ. Проверьте, что каждое I написано с большой буквы.',
      'Барои ду ҳамсинфи тахайюлӣ муколамаи англисии чорсатра нависед. Салом, ҳар ду ном ва ҷавоби боадабонаро дохил кунед. Санҷед, ки ҳар I бо ҳарфи калон навишта шудааст.',
    ),
  },
  'management-foundations': {
    brief: text(
      'Three volunteers have until Saturday noon to prepare an event sign-up form. It needs a name field, an accessible way to pick one of three sessions and a contact message. Someone must check the form and report when it is ready.',
      'У троих волонтёров есть время до полудня субботы, чтобы подготовить форму записи на мероприятие. Нужны поле имени, доступный выбор одного из трёх сеансов и сообщение с контактом. Кто-то должен проверить форму и сообщить о готовности.',
      'Се волонтёр то нисфирӯзии шанбе бояд шакли сабти чорабиниро омода кунанд. Майдони ном, роҳи дастрас барои интихоби яке аз се ҷаласа ва паёми дорои тамос лозиманд. Касе бояд шаклро санҷад ва аз омодагӣ хабар диҳад.',
    ),
    choices: [
      {
        id: 'owners-and-checks',
        label: text(
          'One person coordinates and reports. One builds the form and one tests a complete sign-up using the keyboard and verifies the contact message before noon.',
          'Один человек координирует работу и сообщает о готовности. Второй собирает форму. Третий до полудня проходит полную запись с клавиатуры и проверяет сообщение с контактом.',
          'Як кас корро ҳамоҳанг мекунад ва аз омодагӣ хабар медиҳад. Дуюм шаклро месозад. Сеюм то нисфирӯзӣ сабти пурраро бо клавиатура мегузарад ва паёми тамосро месанҷад.',
        ),
        feedback: text(
          'The split assigns delivery and acceptance to identifiable people. A complete trial tests whether the form actually serves the attendee.',
          'У подготовки и проверки есть ответственные. Полная пробная запись показывает, сможет ли участник воспользоваться формой.',
          'Шахсони масъули омодагӣ ва санҷиш муайян шудаанд. Сабти пурраи озмоишӣ нишон медиҳад, ки иштирокчӣ шаклро истифода бурда метавонад ё не.',
        ),
      },
      {
        id: 'shared-ownership',
        label: text(
          'Tell the three volunteers to share every responsibility and sort out readiness in the group chat.',
          'Распределить всю ответственность поровну и предложить волонтёрам договориться о готовности в чате.',
          'Ҳама масъулиятро баробар тақсим кунед ва пешниҳод кунед, ки волонтёрон дар чат омодагиро ҳал кунанд.',
        ),
        feedback: text(
          'Sharing work can help, but an unassigned acceptance check often gets left to whoever notices it. Assign the final check and communication explicitly.',
          'Общая работа может помочь, но без назначенного ответственного проверку проведёт тот, кто о ней вспомнит. Закрепите проверку и сообщение о готовности за конкретными людьми.',
          'Кори муштарак фоиданок аст, аммо агар масъул таъин нашавад, санҷиш ба касе мемонад, ки онро ба ёд меорад. Барои санҷиш ва паёми омодагӣ шахсони масъулро муайян кунед.',
        ),
      },
      {
        id: 'ship-on-build',
        label: text(
          'Ask the builder to send the link when it opens and defer the form submission check until the live event.',
          'Попросить автора отправить ссылку, как только форма откроется, а отправку проверить на самом мероприятии.',
          'Аз созандаи шакл хоҳиш кунед, ки баробари кушода шуданаш пайвандро фиристад. Фиристодани шаклро дар худи чорабинӣ санҷед.',
        ),
        feedback: text(
          'Opening the link checks access. Submission, session selection and the contact message can still fail after the link loads.',
          'Открытие ссылки проверяет доступ. После загрузки формы ещё могут не работать отправка, выбор сеанса и сообщение с контактом.',
          'Кушодани пайванд дастрасиро месанҷад. Пас аз кушодани шакл фиристодан, интихоби ҷаласа ва паёми тамос ҳанӯз метавонанд кор накунанд.',
        ),
      },
    ],
    answer: 'owners-and-checks',
    apply: text(
      'Write a team agreement for a different small deliverable. Assign one coordinator and two contributors, then add three criteria someone can check before reporting ready.',
      'Составьте соглашение команды для другой небольшой работы. Назначьте координатора и двух участников и добавьте три критерия, которые можно проверить до сообщения о готовности.',
      'Созишномаи дастаро барои кори хурди дигар нависед. Як ҳамоҳангсоз ва ду иҷрокунанда таъин кунед. Се меъёр илова кунед, ки пеш аз хабар додан аз омодагӣ санҷида мешаванд.',
    ),
  },
  'personal-productivity': {
    brief: text(
      'You have 60 minutes before another commitment. Your goal is to correct two mistakes in a practice exercise and explain both corrections. You need a short break and at least five minutes of buffer.',
      'До другой встречи у вас 60 минут. Цель — исправить две ошибки в упражнении и объяснить оба исправления. Нужны короткий перерыв и запас не менее пяти минут.',
      'То кори дигар шумо 60 дақиқа доред. Ҳадаф ислоҳ кардани ду хато дар машқ ва шарҳи ҳар ду ислоҳ аст. Танаффуси кӯтоҳ ва камаш панҷ дақиқаи эҳтиётӣ лозиманд.',
    ),
    choices: [
      {
        id: 'too-full',
        label: text(
          'Practice for 50 minutes, spend 10 minutes writing explanations and add a 5-minute break.',
          'Заниматься 50 минут, писать объяснения 10 минут и добавить пятиминутный перерыв.',
          '50 дақиқа машқ кунед, 10 дақиқа шарҳ нависед ва 5 дақиқа танаффус кунед.',
        ),
        feedback: text(
          'These blocks already total 65 minutes. The plan overruns your hard stop before it adds any buffer.',
          'Блоки занимают уже 65 минут. План выходит за пределы окна даже без резерва.',
          'Ин қисмҳо аллакай 65 дақиқа мешаванд. Нақша ҳатто бе вақти эҳтиётӣ аз муҳлат мегузарад.',
        ),
      },
      {
        id: 'spread-across-topics',
        label: text(
          'Divide 50 minutes among five new topics and spend the last 10 minutes rewriting your schedule.',
          'Разделить 50 минут между пятью новыми темами, а последние 10 минут посвятить расписанию.',
          '50 дақиқаро байни панҷ мавзӯи нав тақсим кунед ва дар 10 дақиқаи охир ҷадвалро аз нав нависед.',
        ),
        feedback: text(
          'The schedule uses the whole hour and creates no evidence that either correction was completed or understood.',
          'План занимает весь час, а по его результату нельзя понять, исправлены ли две ошибки и понятны ли исправления.',
          'Нақша тамоми соатро мегирад. Аз натиҷа маълум намешавад, ки ду хато ислоҳ ва фаҳмида шудаанд ё не.',
        ),
      },
      {
        id: 'bounded-session',
        label: text(
          'Spend 35 minutes fixing the mistakes, 10 on explanations, 5 on a break and leave 10 minutes of buffer.',
          'Выделить 35 минут на исправления, 10 на объяснения, 5 на перерыв и 10 в запас.',
          '35 дақиқа барои ислоҳ, 10 барои шарҳ ва 5 барои танаффус ҷудо кунед. 10 дақиқаро эҳтиёт монед.',
        ),
        feedback: text(
          'The plan fits exactly in the window, protects break and buffer time, and leaves two concrete explanations to review.',
          'План укладывается в окно, оставляет перерыв и запас. Два объяснения позволят проверить результат.',
          'Нақша ба муҳлат мувофиқ аст, танаффус ва вақти эҳтиётӣ дорад. Бо ду шарҳ натиҷаро санҷидан мумкин аст.',
        ),
      },
    ],
    answer: 'bounded-session',
    apply: text(
      'Draft your own 60-minute study schedule with one outcome you can see, time for practice and review, a break and a buffer. Add the first task you would shorten if you start late.',
      'Составьте свой план на 60 минут. Укажите видимый результат, время на практику и разбор, перерыв и запас. Отметьте, какой пункт сократите первым при позднем старте.',
      'Нақшаи омӯзиши 60-дақиқаинаи худро нависед. Як натиҷаи намоён, вақти машқу такрор, танаффус ва захираро нишон диҳед. Қайди кореро кунед, ки ҳангоми дер оғоз кардан аввал кӯтоҳ мекунед.',
    ),
  },
  'ux-design': {
    brief: text(
      'A mobile library visitor gets off work at 18:00 and wants to borrow a book that evening. In a trial, the visitor opened the branch list and scrolled past a long story before finding opening hours. You can change one part of the prototype before the next trial.',
      'Посетитель библиотеки заканчивает работу в 18:00 и хочет взять книгу вечером. В пробе на телефоне он открыл список филиалов и прокрутил длинную статью, прежде чем нашёл часы работы. До следующей проверки можно изменить одну часть прототипа.',
      'Меҳмони китобхона соати 18:00 аз кор мебарояд ва мехоҳад бегоҳ китоб гирад. Дар озмоиши телефон рӯйхати шуъбаҳоро кушод ва пеш аз ёфтани соатҳои корӣ матни дарозро гузашт. Пеш аз санҷиши нав як қисми намунаи интерфейсро иваз кардан мумкин аст.',
    ),
    choices: [
      {
        id: 'bigger-banner',
        label: text(
          'Make the library welcome banner larger on the main page.',
          'Увеличить приветственный баннер библиотеки на главной.',
          'Баннери истиқболи китобхонаро дар саҳифаи асосӣ калон кунед.',
        ),
        feedback: text(
          'A larger banner changes the first impression. The visitor still needs to reach and scan the opening hours.',
          'Большой баннер меняет первое впечатление. Посетителю всё ещё нужно добраться до часов работы и прочитать их.',
          'Баннери калон таассуроти аввалро иваз мекунад. Меҳмон ҳанӯз бояд ба соатҳои корӣ расад ва онҳоро хонад.',
        ),
      },
      {
        id: 'hours-by-branch',
        label: text(
          "Show today's hours beside each branch in the list and repeat the evening-visit task without giving directions.",
          'Показать сегодняшние часы рядом с каждым филиалом и повторить задание с вечерним визитом без подсказок.',
          'Дар рӯйхат соатҳои кори имрӯзаро дар назди ҳар шуъба нишон диҳед. Вазифаи ташрифи бегоҳиро бе роҳнамо такрор кунед.',
        ),
        feedback: text(
          'The list becomes a place to compare possible branches. Repeating the task without directions shows whether the visitor can find one independently.',
          'В списке можно сравнить филиалы. Повтор задания без подсказок покажет, сможет ли посетитель выбрать филиал самостоятельно.',
          'Дар рӯйхат шуъбаҳоро муқоиса кардан мумкин мешавад. Такрори вазифа бе роҳнамо нишон медиҳад, ки меҳмон худаш шуъбаро меёбад ё не.',
        ),
      },
      {
        id: 'longer-description',
        label: text(
          "Add a longer description of each branch's services above its opening hours.",
          'Добавить над часами работы подробное описание услуг каждого филиала.',
          'Болотар аз соатҳои корӣ шарҳи дарозтари хизматҳои ҳар шуъбаро илова кунед.',
        ),
        feedback: text(
          'More service information can answer other questions. It adds another barrier to the time lookup observed in the trial.',
          'Сведения об услугах помогут с другими вопросами. Для уже наблюдаемого поиска часов они добавят ещё один экран текста.',
          'Маълумоти хизматҳо ба саволҳои дигар ҷавоб дода метавонад. Барои ёфтани соатҳои корӣ матни иловагӣ монеаи дигар мешавад.',
        ),
      },
    ],
    answer: 'hours-by-branch',
    apply: text(
      'Sketch the branch list after your change. Write one neutral task prompt and what you would observe to judge whether the visitor can choose a branch that evening.',
      'Набросайте список филиалов после правки. Напишите нейтральное задание и укажите, за чем будете наблюдать, чтобы понять, может ли человек выбрать филиал на вечер.',
      'Рӯйхати шуъбаҳоро пас аз тағйир кашед. Як вазифаро бе ишора нависед ва фаҳмонед, чиро мушоҳида мекунед, то фаҳмед, ки меҳмон барои бегоҳ шуъба интихоб карда метавонад.',
    ),
  },
  'ux-pro': {
    brief: text(
      'Three people try booking a study room. P1 misses a restriction, submits the form and receives an error. P2 reads the restriction but cannot explain it. P3 books successfully. The team can test one design change next week.',
      'Три человека бронируют учебную комнату. P1 пропускает ограничение, отправляет форму и получает ошибку. P2 читает ограничение, но не может его объяснить. P3 завершает бронирование. На следующей неделе команда может проверить одно изменение.',
      'Се нафар ҳуҷраи омӯзиширо банд мекунанд. P1 маҳдудиятро намебинад, шаклро мефиристад ва хато мегирад. P2 маҳдудиятро мехонад, вале шарҳ дода наметавонад. P3 ҳуҷраро бомуваффақият банд мекунад. Даста ҳафтаи оянда як тағйиротро санҷида метавонад.',
    ),
    choices: [
      {
        id: 'test-comprehension',
        label: text(
          'Test a clearer restriction beside the affected field. Observe whether new participants can explain it and submit an eligible booking unassisted.',
          'Проверить более ясное ограничение рядом с нужным полем. Наблюдать, могут ли новые участники его объяснить и отправить допустимую заявку без помощи.',
          'Шарҳи равшантари маҳдудиятро дар назди майдони дахлдор санҷед. Мушоҳида кунед, ки иштирокчиёни нав онро шарҳ дода ва дархости дурустро бе ёрӣ фиристода метавонанд ё не.',
        ),
        feedback: text(
          'The test asks whether location and wording help with the observed behaviors. Explanation and an eligible submission give separate pieces of evidence.',
          'Проверка связывает положение и формулировку с тем, что участники делали. Объяснение ограничения и корректная заявка дают два разных наблюдения.',
          'Санҷиш ҷой ва матни шарҳро ба рафтори мушоҳидашуда мепайвандад. Шарҳи маҳдудият ва дархости дуруст ду далели ҷудо медиҳанд.',
        ),
      },
      {
        id: 'generalize-results',
        label: text(
          'Record a two-thirds population failure rate and use it to justify a complete redesign.',
          'Записать, что две трети всех пользователей терпят неудачу, и обосновать этим полную переработку.',
          'Нависед, ки ду ҳиссаи се ҳиссаи ҳамаи корбарон ноком мешаванд ва бо ин тарҳи пурраро асоснок кунед.',
        ),
        feedback: text(
          "Three observations reveal specific friction. Their small and nonrepresentative sample cannot establish a population rate, and P2's outcome was comprehension difficulty.",
          'Три наблюдения помогают увидеть проблему. Такая выборка не даёт долю по всей аудитории, а у P2 наблюдалась трудность с пониманием.',
          'Се мушоҳида мушкили мушаххасро нишон медиҳад. Аз чунин гурӯҳи хурд ҳиссаи тамоми корбаронро муайян кардан намешавад. Дар P2 душвории фаҳмиш мушоҳида шуд.',
        ),
      },
      {
        id: 'measure-aesthetic-vote',
        label: text(
          'Ask the team which new form color it likes best and use its votes as evidence of improved booking.',
          'Спросить у команды, какой новый цвет формы ей нравится, и считать голоса доказательством улучшения бронирования.',
          'Аз даста пурсед, кадом ранги навро меписандад. Овозҳоро далели беҳтар шудани бандкунӣ ҳисоб кунед.',
        ),
        feedback: text(
          "Votes capture the team's visual preference. The observed issues concern finding and understanding a restriction during a booking task.",
          'Голосование отражает вкусы команды. Наблюдаемые трудности возникли при поиске и понимании ограничения в процессе бронирования.',
          'Овоздиҳӣ завқи дастаро нишон медиҳад. Мушкилии мушоҳидашуда ба ёфтану фаҳмидани маҳдудият ҳангоми бандкунӣ дахл дорад.',
        ),
      },
    ],
    answer: 'test-comprehension',
    apply: text(
      'Make three evidence-map rows, one for each participant. Record exactly what happened, a hypothesis and a follow-up check. End with one neutral comparison task for the next trial.',
      'Сделайте три строки карты наблюдений, по одной на участника. Запишите, что произошло, гипотезу и способ её проверить. Закончите нейтральным заданием для сравнения в следующей пробе.',
      'Барои ҳар иштирокчӣ як сатр дар ҷадвали далелҳо созед. Ҳодиса, фарзия ва роҳи санҷиши онро сабт кунед. Дар охир як вазифаи бе ишора барои муқоисаи нав нависед.',
    ),
  },
};
