import type { ContentLanguage } from '@/lib/translate';

export const REACT_PRESENTATION_TAJIK_TITLES: Partial<Record<string, string>> = {
  'topic-56': 'Шарҳи технология',
  'topic-57': 'Далел овардан барои қарор',
  'topic-58': 'Муҳокимаи ихтилоф бо муҳандиси ботаҷриба',
  'topic-60': 'Ҷавоб ба саволи ношинос'
};

type Case = readonly [explanation: string, example: string, mistake: string, practice: string];

// These published React topics were authored as question packs. The slides add a concrete case to each.
export const REACT_PRESENTATION_CASES: Record<string, Record<ContentLanguage, Case>> = {
  'topic-51': {
    ru: [
      'React сохраняет состояние, пока тип компонента и его ключ определяют то же место в дереве.',
      'Форма с key={Math.random()} получает новый ключ при каждом рендере родителя. Стабильный key={user.id} сохраняет черновик для того же пользователя.',
      'Попытка лечить сброс формы через memo теряет причину. Сначала проверьте ключ и тип компонента.',
      'Введите текст, обновите счётчик в родителе и сравните форму со случайным и постоянным ключом. Затем смените пользователя и объясните сброс.',
    ],
    tg: [
      'React ҳолатро нигоҳ медорад, агар навъ ва калиди компонент ҳамон ҷойро дар дарахт муайян кунанд.',
      'Формаи key={Math.random()} пас аз ҳар render калиди нав мегирад. key={user.id} барои ҳамон корбар матни навишташударо нигоҳ медорад.',
      'Истифодаи memo сабаби аз нав сохтани формаро ҳал намекунад. Аввал навъ ва калиди компонентро санҷед.',
      'Матн ворид кунед ва ҳисобкунаки волидро нав кунед. Калиди тасодуфӣ ва собитро муқоиса кунед, баъд корбарро иваз карда, сабаби пок шудани формаро шарҳ диҳед.',
    ],
    en: [
      'React preserves state while the component type and key identify the same position in the tree.',
      'A form keyed by Math.random() remounts after a parent render. A stable user.id key preserves the draft for that user.',
      'Adding memo leaves the changing key in place. Check the component type and key when a form resets.',
      'Type into a form, update a parent counter, then compare the form with random and stable keys. Change the user and explain the reset.',
    ],
  },
  'topic-52': {
    ru: [
      'Эффект выполняется после изменения зависимости. Цикл возникает, когда эффект производит обновление, меняющее эту же зависимость.',
      'Если запрос зависит от массива результатов и после ответа вызывает setResults с новым массивом, каждый ответ запускает ещё один запрос.',
      'Пустой массив зависимостей маскирует цикл и перестаёт учитывать смену поиска. Зависимостью должен быть вход запроса, например searchTerm.',
      'Сделайте локальную имитацию API и посчитайте вызовы. Проверьте один запрос при смене searchTerm и отсутствие запроса при обновлении результатов.',
    ],
    tg: [
      'Effect пас аз тағйири вобастагӣ иҷро мешавад. Агар навсозии effect ҳамон вобастагиро иваз кунад, давр такрор мешавад.',
      'Агар дархост аз массиви натиҷаҳо вобаста бошад ва setResults массиви нав гузорад, ҳар ҷавоб дархости дигарро оғоз мекунад.',
      'Массиви холии вобастагӣ тағйири ҷустуҷӯро аз даст медиҳад. Вуруди дархост, мисли searchTerm, вобастагии дуруст аст.',
      'API-и маҳаллиро тақлид кунед ва даъватҳоро ҳисоб кунед. Тағйири searchTerm бояд як дархост диҳад, нав шудани натиҷаҳо бошад дархости дигар надиҳад.',
    ],
    en: [
      'An effect reruns after a dependency changes. A loop forms when the effect causes an update that changes that dependency again.',
      'A request that depends on results and calls setResults with a new array after every response can fetch repeatedly.',
      'Removing dependencies can leave stale search results. Depend on the request input, such as searchTerm.',
      'Use a local fake API and count its calls. Verify that a new searchTerm triggers a request and setting results leaves the count unchanged.',
    ],
  },
  'topic-53': {
    ru: [
      'Храните исходное значение в state. Производные значения вычисляйте из него, чтобы они обновлялись вместе с источником.',
      'Список покупок хранит items. Счётчик над списком читает items.length сразу после добавления или удаления.',
      'Отдельное состояние totalItems устареет, если один из обработчиков обновит только items.',
      'Добавьте и удалите элементы, затем очистите список. Убедитесь, что счётчик совпадает с количеством строк после каждого действия.',
    ],
    tg: [
      'Маълумоти асосиро дар state нигоҳ доред. Қиматҳои ҳосилшударо аз ҳамон маълумот ҳисоб кунед.',
      'Дар рӯйхати харид items дар state аст. Ҳисобкунак пас аз илова ё ҳазф аз items.length истифода мекунад.',
      'Агар як handler танҳо items-ро нав кунад, state-и ҷудогонаи totalItems кӯҳна мемонад.',
      'Элемент илова ва ҳазф кунед, баъд рӯйхатро тоза кунед. Пас аз ҳар амал шумораи сатрҳоро бо ҳисобкунак муқоиса кунед.',
    ],
    en: [
      'Store source values in state. Derive values from that state so they follow every source update.',
      'A shopping list stores items and displays items.length after an item is added or removed.',
      'A separate totalItems state becomes stale when a handler updates only items.',
      'Add and remove items, then clear the list. Verify the displayed count against the rows after each action.',
    ],
  },
  'topic-54': {
    ru: [
      'При медленном действии раздельно измеряйте ожидание сети, вычисления и обновление интерфейса.',
      'Если список появляется через три секунды и все три секунды занимает запрос, ускорение фильтрации почти не изменит время ожидания.',
      'Профилирование только одного render оставляет без ответа вопрос о задержке сети.',
      'Добавьте задержку в локальную имитацию API и измерьте отдельно время запроса и render. Назовите улучшение для измеренного узкого места.',
    ],
    tg: [
      'Барои амали суст вақти шабака, ҳисобкунӣ ва навшавии интерфейсро ҷудогона чен кунед.',
      'Рӯйхат се сония дер меояд ва дархост ҳамон се сонияро мегирад. Тез кардани филтр вақти интизориро қариб тағйир намедиҳад.',
      'Профили танҳо як render дар бораи таъхири шабака маълумот намедиҳад.',
      'Дар API-и озмоишӣ таъхир илова кунед. Вақти дархост ва render-ро алоҳида чен карда, роҳи беҳбудии қисми сустро пешниҳод кунед.',
    ],
    en: [
      'Measure network wait, computation, and rendering separately when an interaction feels slow.',
      'A list appears after three seconds, all spent awaiting the request. Optimizing the filter barely changes the wait.',
      'Profiling one render misses time spent waiting for the network.',
      'Add a delay to a fake API and measure request and render time separately. Propose an improvement for the largest measured cost.',
    ],
  },
  'topic-55': {
    ru: [
      'Для каждого значения определите источник истины и перечислите, кто читает и кто изменяет его.',
      'В каталоге сервер хранит товары, URL хранит применённый фильтр, а форма держит локальный черновик перед применением.',
      'Копия списка товаров в Redux и в кэше запросов может разойтись после очередной загрузки.',
      'Нарисуйте карту источников для каталога с фильтрами и корзиной. Для каждого значения отметьте событие обновления.',
    ],
    tg: [
      'Барои ҳар қимат манбаи асосӣ ва ҷойҳои хондану тағйир додани онро муайян кунед.',
      'Дар каталог сервер маҳсулот, URL филтри истифодашуда ва форма матни пешакиро то тасдиқ нигоҳ медорад.',
      'Нусхаҳои рӯйхати маҳсулот дар Redux ва кэши дархост метавонанд баъди боркунии нав гуногун шаванд.',
      'Барои каталог бо филтр ва сабад манбаъҳоро нависед. Барои ҳар қимат воқеаи навсозиро нишон диҳед.',
    ],
    en: [
      'Identify one source of truth for each value and list where it is read and written.',
      'A catalog gets products from the server, stores its applied filter in the URL, and keeps a filter draft in the form until Apply.',
      'Duplicating the product list in Redux and the query cache can leave two versions after a refetch.',
      'Map the data sources in a catalog with filters and a cart. Name the update event for each value.',
    ],
  },
  'topic-56': {
    ru: [
      'Обработчик события передают как функцию. React вызывает её при наступлении события.',
      'onClick={handleAdd} передаёт функцию, а onClick={() => handleAdd(id)} задаёт обработчик с аргументом.',
      'onClick={handleAdd()} вызывает функцию во время render. Если она обновляет state, возможен цикл рендеров.',
      'Сделайте кнопку добавления строки. Проверьте, что счётчик остаётся равным нулю до первого клика и растёт один раз за клик.',
    ],
    tg: [
      'Handler-и воқеаро ҳамчун функсия медиҳанд. React онро ҳангоми рӯй додани воқеа даъват мекунад.',
      'onClick={handleAdd} функсияро медиҳад. onClick={() => handleAdd(id)} ба handler аргумент медиҳад.',
      'onClick={handleAdd()} функсияро ҳангоми render иҷро мекунад. Нав кардани state дар он метавонад render-ро такрор кунад.',
      'Тугмаи иловаи сатр созед. Санҷед, ки ҳисоб то клики аввал сифр аст ва бо ҳар клик як маротиба зиёд мешавад.',
    ],
    en: [
      'Pass a function as an event handler. React calls it when the event occurs.',
      'onClick={handleAdd} passes the function, and onClick={() => handleAdd(id)} wraps a call with an argument.',
      'onClick={handleAdd()} invokes the function during render. A state update there can trigger a render loop.',
      'Build a button that adds a row. Verify the count stays at zero before a click and increments once per click.',
    ],
  },
  'topic-57': {
    ru: [
      'Обоснуйте выбор инструмента через требование, механизм и цену сопровождения.',
      'Корзину читают четыре несвязанных экрана. В Zustand одна операция меняет позиции, а подписка счётчика читает только количество.',
      'Фраза «Zustand быстрее» без сценария и замера ничего не объясняет. Назовите конкретное разделение подписок и ответственности.',
      'Сравните подъём state и отдельное хранилище для корзины с одним и четырьмя экранами. Опишите условие, при котором измените выбор.',
    ],
    tg: [
      'Интихоби воситаро бо талабот, тарзи кор ва харҷи нигоҳдорӣ шарҳ диҳед.',
      'Чор экран сабадро мехонанд. Дар Zustand як амал маводро иваз мекунад ва ҳисобкунак танҳо ба шумора обуна мешавад.',
      'Гуфтани «Zustand тезтар аст» бе мисол ва ченак кофӣ нест. Нишон диҳед, ки кадом обуна ва масъулият ҷудо мешавад.',
      'Барои сабади як экран ва чор экран state-и боло бурдашуда ва store-ро муқоиса кунед. Шарти иваз кардани қарорро нависед.',
    ],
    en: [
      'Justify a tool by connecting the requirement, the mechanism it offers and the maintenance cost.',
      'Four unrelated screens read the cart. A Zustand store can centralize item updates while the badge subscribes to the count.',
      '“Zustand is faster” needs a scenario and a measurement. Describe the actual responsibility and subscription boundaries.',
      'Compare lifted state and a store for a cart on one screen and on four screens. State when you would change your choice.',
    ],
  },
  'topic-58': {
    ru: [
      'На обсуждении отделяйте требования от предпочтений и предложите измеримое условие пересмотра.',
      'Черновик формы нужен только модальному окну. Команда оставляет его в форме и пересматривает решение, если понадобится восстановление после смены экрана.',
      'Перенос в общее хранилище «на всякий случай» вводит лишний жизненный цикл и очистку черновика.',
      'Сформулируйте короткий ответ коллеге, который предложил Redux для черновика. Укажите один новый сценарий, при котором его идея пригодится.',
    ],
    tg: [
      'Дар муҳокима талаботро аз хоҳиш ҷудо кунед ва шарти бознигарии қарорро муайян кунед.',
      'Матни пешакии форма танҳо ба равзанаи модалӣ лозим аст. Агар барқарор кардани матн пас аз гузаштан ба экрани дигар лозим шавад, гурӯҳ қарорро бознигарӣ мекунад.',
      'Ба store гузарондани матн барои эҳтиёт давраи ҳаёт ва кори иловагии тозакуниро меорад.',
      'Ба ҳамкоре, ки Redux-ро барои матни пешакӣ пешниҳод кардааст, кӯтоҳ ҷавоб нависед. Як ҳолатеро нишон диҳед, ки пешниҳодаш мувофиқ мешавад.',
    ],
    en: [
      'In a design discussion, identify the requirement and name a concrete trigger for revisiting a choice.',
      'A form draft is local to one dialog. The team keeps it there and revisits the choice if the draft must survive navigation.',
      'Moving a draft into a shared store preemptively introduces a separate lifecycle and cleanup responsibility.',
      'Write a short response to a colleague proposing Redux for the draft. Add one new requirement that would make their suggestion useful.',
    ],
  },
  'topic-59': {
    ru: [
      'Ревью проверяет источник данных и поведение изменений на границе компонента.',
      'В PR filteredProducts записывается в state после каждого изменения products. Если результат определяется products и фильтром, его можно вычислить в render.',
      'Оценка только стиля пропускает рассинхронизацию при обновлении товара или фильтра.',
      'Напишите комментарий к такому PR с вопросом об источнике истины и сценарием проверки: обновите список при включённом фильтре.',
    ],
    tg: [
      'Дар баррасии код манбаи маълумот ва рафторро дар ҳудуди компонент санҷед.',
      'Дар PR filteredProducts пас аз тағйири products дар state сабт мешавад. Агар натиҷа танҳо аз products ва филтр барояд, онро дар render ҳисоб карда мешавад.',
      'Агар танҳо услубро бинед, фарқи байни маҳсулоти нав ва рӯйхати филтршударо пай намебаред.',
      'Ба PR шарҳ нависед. Манбаи асосиро пурсед ва нав кардани рӯйхатро ҳангоми фаъол будани филтр пешниҳод кунед.',
    ],
    en: [
      'Review where data comes from and how changes cross the component boundary.',
      'A PR stores filteredProducts after each products update. When products and the filter determine the result, derive it during render.',
      'A style-only review can miss stale filtered results after a product update.',
      'Write a review comment about ownership and propose a test that changes the product list while a filter is active.',
    ],
  },
  'topic-60': {
    ru: [
      'В ответе на незнакомый вопрос разделите то, что можете объяснить, гипотезу и способ проверки.',
      'Вопрос о порядке эффектов между компонентами можно сузить до наблюдаемого примера и различить render, commit и запуск эффекта.',
      'Уверенное описание внутреннего порядка из памяти может опираться на другую версию React или режим разработки.',
      'Ответьте на вопрос о неизвестном внутреннем механизме. Назовите известную гарантию, гипотезу и проверку на минимальном примере.',
    ],
    tg: [
      'Ба саволи ношинос қисми маълум, гумон ва роҳи санҷишро ҷудогона шарҳ диҳед.',
      'Саволи тартиби effect байни компонентҳоро дар мисоли хурд санҷидан мумкин аст. render, commit ва иҷрои effect-ро ҷудо кунед.',
      'Тартиби аз хотир гуфташуда метавонад ба версияи дигар ё реҷаи таҳия тааллуқ дошта бошад.',
      'Ба савол дар бораи механизми ношинос ҷавоб диҳед. Кафолати маълум, гумон ва санҷиши хурдро пешниҳод кунед.',
    ],
    en: [
      'When a question is unfamiliar, distinguish the guarantee you know, your hypothesis, and a way to verify it.',
      'For effect order across components, isolate the observation and identify render, commit and effect execution separately.',
      'Confidently recalling internal order can apply to another React version or development mode.',
      'Answer a question about an unfamiliar internal mechanism with a known guarantee, a hypothesis, and a minimal verification example.',
    ],
  },
  'topic-61': {
    ru: [
      'Обновляйте state, создавая новую ссылку на объект или массив, когда его содержимое изменилось.',
      'setTodos(todos => todos.map(todo => todo.id === id ? { ...todo, done: true } : todo)) создаёт новый массив и новый изменённый элемент.',
      'После todos.push(item) передача прежнего массива в setter оставляет ту же ссылку и может пропустить нужное обновление.',
      'Обновите один todo и проверьте ссылки: массив и изменённый todo новые, остальные элементы те же.',
    ],
    tg: [
      'Вақте мундариҷаи state дигар мешавад, барои объект ё массив истиноди нав созед.',
      'setTodos(todos => todos.map(todo => todo.id === id ? { ...todo, done: true } : todo)) массиви нав ва элементи тағйирёфтаи нав месозад.',
      'Пас аз todos.push(item) додани ҳамон массив ба setter истинодро бетағйир мемонад ва навсозӣ метавонад нагузарад.',
      'Як todo-ро нав кунед. Массив ва todo-и нав истиноди нав дошта бошанд, дигар элементҳо ҳамон истинодро нигоҳ доранд.',
    ],
    en: [
      'When state content changes, create a new reference for the affected array or object.',
      'setTodos(todos => todos.map(todo => todo.id === id ? { ...todo, done: true } : todo)) creates a new array and a new object for the changed item.',
      'Calling the setter with the same array after todos.push(item) preserves its identity and can skip the expected update.',
      'Update one todo and check identity: the array and changed todo are new, while unchanged entries keep their references.',
    ],
  },
  'topic-62': {
    ru: [
      'При render React рассчитывает следующий интерфейс. На commit он применяет необходимые изменения к DOM.',
      'Родитель меняет цвет соседней панели. Дочерняя функция может выполниться снова, хотя её текст и DOM остаются прежними.',
      'Подсчёт вызовов функции компонента не показывает количество операций с DOM.',
      'Запишите в консоль render дочернего компонента. Используйте MutationObserver и сравните его события при обновлении родителя с изменением текста ребёнка.',
    ],
    tg: [
      'Ҳангоми render React интерфейси навбатиро ҳисоб мекунад. Дар commit танҳо тағйироти зарурӣ ба DOM мегузаранд.',
      'Волид ранги панели дигарро нав мекунад. Функсияи фарзанд метавонад боз иҷро шавад, ҳарчанд матн ва DOM-и он ҳамон аст.',
      'Ҳисоби даъватҳои функсияи компонент шумораи тағйироти DOM-ро нишон намедиҳад.',
      'Render-и фарзандро дар console сабт кунед. Бо MutationObserver навсозии волид ва иваз кардани матни фарзандро муқоиса кунед.',
    ],
    en: [
      'During render React calculates the next UI. During commit it applies the necessary changes to the DOM.',
      'A parent updates a neighboring panel’s color. The child function may run again while its text node stays unchanged.',
      'Counting component calls does not count DOM writes.',
      'Log child renders and observe its DOM with MutationObserver. Compare updating the parent with changing the child’s text.',
    ],
  },
  'topic-63': {
    ru: [
      'Вычисляйте производные значения во время render. Используйте эффект для синхронизации с внешней системой.',
      'Подпись fullName получается из firstName и lastName. Подписку на соединение, напротив, открывают и закрывают в эффекте.',
      'Запись fullName в state через effect вызывает промежуточный render со старой подписью.',
      'Замените эффект вычисления подписи на строковый шаблон. Проверьте мгновенное изменение при вводе любой части имени.',
    ],
    tg: [
      'Қимати ҳосилшударо ҳангоми render ҳисоб кунед. Effect барои ҳамоҳангӣ бо системаи берунӣ истифода мешавад.',
      'fullName аз firstName ва lastName ҳисоб мешавад. Обунаи пайвастшавӣ дар effect кушода ва баста мешавад.',
      'Сабти fullName ба state тавассути effect render-и иловагӣ бо номи кӯҳна месозад.',
      'Effect-и ҳисобкунии номро бо қолаби сатр иваз кунед. Тағйири ҳар ду қисми номро алоҳида санҷед.',
    ],
    en: [
      'Compute derived values during render. Use an effect to synchronize with an external system.',
      'Calculate fullName from firstName and lastName; open and clean up a connection subscription in an effect.',
      'Setting fullName in an effect can add a render where the label briefly shows the old value.',
      'Replace a name-calculation effect with a template string. Verify the label follows both inputs immediately.',
    ],
  },
  'topic-64': {
    ru: [
      'Поднимите state до ближайшего общего родителя, когда несколько соседних компонентов используют одно значение.',
      'Две панели раскрытия получают openId из родителя. Нажатие одной панели закрывает предыдущую.',
      'Добавление глобального store для двух соседей увеличивает область доступа и усложняет повторное использование самих панелей.',
      'Соберите две панели на одном openId в родителе. Проверьте открытие каждой и закрытие активной.',
    ],
    tg: [
      'Агар чанд компоненти ҳамсоя як қиматро истифода баранд, state-ро ба волиди умумии наздик бардоред.',
      'Ду панел openId-ро аз волид мегиранд. Кушодани яке панели пешинаро мебандад.',
      'Store-и умумӣ барои ду ҳамсоя доираи дастрасиро зиёд мекунад ва истифодаи дубораи онҳоро душвор месозад.',
      'Ду панелро бо openId дар волид созед. Кушодани ҳар ду ва бастани панели фаъолро санҷед.',
    ],
    en: [
      'Lift state to the nearest common parent when sibling components need one shared value.',
      'Two accordion panels receive openId from their parent. Opening one closes the other.',
      'A global store for two siblings expands access and makes reusing independent accordions harder.',
      'Build two panels with one parent-owned openId. Test opening each panel and closing the selected one.',
    ],
  },
  'topic-65': {
    ru: [
      'Серверные данные принадлежат серверу, а клиент может хранить временный кэш. Клиентские настройки принадлежат интерфейсу.',
      'Карточки товаров загружаются и обновляются после изменения цены. Открытие панели фильтров хранится локально.',
      'Локальная копия цены, которая никогда не обновляется, показывает устаревшие данные после серверной записи.',
      'Составьте таблицу товаров из локального тестового API. После обновления цены перезагрузите данные, сохранив открытое состояние панели.',
    ],
    tg: [
      'Маълумоти сервер ба сервер тааллуқ дорад ва клиент метавонад кэши муваққатӣ дошта бошад. Танзимоти интерфейс дар клиент мемонад.',
      'Карточкаҳои мол аз API меоянд ва баъди иваз шудани нарх нав мешаванд. Кушода будани панели филтр дар клиент нигоҳ дошта мешавад.',
      'Нусхаи маҳаллии нарх бе навсозӣ баъди сабти сервер кӯҳна мемонад.',
      'Ҷадвали молро аз API-и озмоишӣ бор кунед. Нархи навро аз нав гиред ва ҳолати кушодаи панелро нигоҳ доред.',
    ],
    en: [
      'The server owns remote records, and the client may cache a snapshot. The UI owns local preferences and interaction state.',
      'A product list reloads after a price edit. The filter panel’s open state remains local.',
      'A copied price that never gets refreshed becomes stale after a server write.',
      'Fetch a product list from a test API. Update a price, refresh the records, and verify that the filter panel stays open.',
    ],
  },
  'topic-66': {
    ru: [
      'Context передаёт значение потомкам. Когда значение провайдера меняется, подписчики этого контекста получают обновление.',
      'Тема меняется редко и подходит для Context. Если тема и постоянно меняющийся таймер помещены в один объект, читатели темы тоже получают обновления таймера.',
      'Добавление темы в большой часто меняющийся объект расширяет область обновлений без необходимости.',
      'Создайте тему и таймер в одном Context и посчитайте render читателя темы. Разделите провайдеры и повторите опыт.',
    ],
    tg: [
      'Context қиматро ба наслҳои компонент медиҳад. Ҳангоми тағйири қимати provider обуначиён навсозӣ мегиранд.',
      'Мавзӯъ кам иваз мешавад ва барои Context мувофиқ аст. Бо таймер дар як объект хонандагони мавзӯъ ҳам навсозии таймерро мегиранд.',
      'Гузоштани мавзӯъ ба объекти калон ва зудтағйирёбанда шумораи навсозиҳоро зиёд мекунад.',
      'Мавзӯъ ва таймерро дар як Context гузоред ва render-и хонандаи мавзӯъро ҳисоб кунед. Provider-ҳоро ҷудо кунед ва боз санҷед.',
    ],
    en: [
      'Context supplies a value to descendants. Consumers receive an update when that provider value changes.',
      'A theme changes rarely. Combining it with a rapidly changing timer in one context value also updates the theme consumers on every tick.',
      'Putting unrelated fast-changing values in one provider needlessly broadens updates.',
      'Count renders of a theme reader with theme and timer in one context. Split the providers and compare the same interaction.',
    ],
  },
  'topic-67': {
    ru: [
      'Мемоизация сохраняет результат между рендерами, пока зависимости совпадают. У неё есть стоимость сравнения, хранения и сопровождения.',
      'Тяжёлый поиск по большому неизменному списку может выиграть от useMemo при обновлении соседнего счётчика.',
      'Мемоизация дешёвого сложения добавляет зависимости и почти не меняет время работы.',
      'Сравните длительность одного и того же действия с useMemo и без него на большом и маленьком списках. Запишите размеры входа и полученные времена.',
    ],
    tg: [
      'Memoization натиҷаро то тағйир ёфтани вобастагӣ нигоҳ медорад. Муқоиса, нигоҳдорӣ ва фаҳмидани код харҷ доранд.',
      'Ҷустуҷӯи вазнин дар рӯйхати калон аз useMemo ҳангоми иваз шудани ҳисобкунаки ҳамсоя фоида гирифта метавонад.',
      'Memoization барои ҷамъкунии сода вобастагӣ илова мекунад ва вақтро қариб дигар намекунад.',
      'Вақти як амалро бо useMemo ва бе он барои рӯйхатҳои хурд ва калон чен кунед. Андозаи вуруд ва вақтҳоро нависед.',
    ],
    en: [
      'Memoization reuses a result while dependencies are unchanged. It costs comparison work, storage and maintenance.',
      'A costly search through a stable list may benefit from useMemo when an unrelated counter updates.',
      'Memoizing a cheap addition introduces dependency bookkeeping with little measured benefit.',
      'Measure the same interaction with and without useMemo on small and large lists. Record the input size and timings.',
    ],
  },
  'topic-68': {
    ru: [
      'Границы архитектуры задают место данных, вычислений и отображения. Добавляйте библиотеку при конкретном требовании.',
      'Функция расчёта скидки получает цену и процент, а карточка только показывает результат. Формулу можно проверить изолированно.',
      'Расчёт той же скидки в нескольких компонентах приводит к расхождению и усложняет замену интерфейса.',
      'Вынесите расчёт скидки в чистую функцию и проверьте нулевую и обычную скидку. Подключите функцию в карточке.',
    ],
    tg: [
      'Ҳудуди меъморӣ ҷойи маълумот, ҳисоб ва намоишро ҷудо мекунад. Китобхона барои талаботи аниқ илова мешавад.',
      'Функсияи тахфиф нарх ва фоизро мегирад, карточка натиҷаро нишон медиҳад. Ҳисобро ҷудогона санҷидан мумкин аст.',
      'Такрори ҳисоб дар чанд компонент натиҷаҳои гуногун ва кори зиёди иваз кардани интерфейсро меорад.',
      'Ҳисоби тахфифро ба функсияи холис бароред. Тахфифи сифр ва одиро санҷида, функсияро ба карточка пайваст кунед.',
    ],
    en: [
      'Architecture gives data, computation and rendering clear homes. Add a library when a concrete requirement calls for it.',
      'A discount function takes price and percentage, while the card displays the result. The formula can be checked in isolation.',
      'Repeating the discount formula in multiple components can make their results diverge.',
      'Extract a pure discount function, verify a zero and a normal discount, and use it in the product card.',
    ],
  },
  'topic-69': {
    ru: [
      'Обработчик захватывает значения из render, где он создан. Асинхронный callback может увидеть старый снимок state.',
      'Два отложенных setCount(count + 1) из одного render захватывают одно значение count. Два setCount(value => value + 1) последовательно применяются к текущему значению.',
      'Прибавление к захваченному count может потерять одно из двух обновлений.',
      'Запланируйте два обновления счётчика с одинаковой задержкой. Сравните захваченное значение и функциональный updater.',
    ],
    tg: [
      'Handler қиматҳои ҳамон render-ро дар closure мегирад. Callback-и асинхронӣ метавонад state-и пешинаро бинад.',
      'Ду setCount(count + 1) аз як render ҳамон count-ро мегиранд. Ду setCount(value => value + 1) ба қимати ҷорӣ пайдарпай амал мекунанд.',
      'Илова ба count-и захирашуда метавонад яке аз ду навсозиро аз даст диҳад.',
      'Ду навсозии ҳисобкунакро бо як таъхир гузоред. Қимати аз closure ва updater-и функсионалиро муқоиса кунед.',
    ],
    en: [
      'A handler closes over values from the render that created it. An asynchronous callback may read an earlier state snapshot.',
      'Two delayed setCount(count + 1) calls from one render capture the same count. Two setCount(value => value + 1) calls apply their changes in sequence.',
      'Adding to a captured count can lose one of two updates.',
      'Schedule two counter updates with the same delay. Compare the final count with a captured value and with a functional updater.',
    ],
  },
  'topic-70': {
    ru: [
      'Сравнивайте зависимости по требованиям, размеру интеграции, цене обновлений и возможности отказаться от решения.',
      'Фильтрация небольшого списка решается обычным filter. Для сложной формы с общей схемой и ошибками полей есть основания рассмотреть библиотеку.',
      'Выбор библиотеки по популярности заранее создаёт работу по обновлению и обучению команды.',
      'Для одного фильтра и формы с десятью полями запишите критерии выбора. Объясните, какой риск снимает каждая зависимость.',
    ],
    tg: [
      'Вобастагиҳоро аз рӯи талабот, ҳаҷми пайвасткунӣ, харҷи навсозӣ ва имкони иваз кардан муқоиса кунед.',
      'Филтри рӯйхати хурд бо filter кор мекунад. Барои формаи мураккаб бо схема ва хатои ҳар майдон китобхона мувофиқ шуда метавонад.',
      'Интихоб аз рӯи машҳурӣ кори навсозӣ ва омӯзиши гурӯҳро зиёд мекунад.',
      'Барои як филтр ва формаи даҳмайдона меъёрҳои интихоб нависед. Шарҳ диҳед, ки ҳар вобастагӣ кадом хавфро кам мекунад.',
    ],
    en: [
      'Evaluate dependencies against requirements, integration effort, maintenance, and the cost of replacing them.',
      'A small list can use Array.filter. A complex form with a shared schema and field errors has a concrete case for a library.',
      'Choosing a library on popularity alone introduces upgrades and onboarding work without a clear benefit.',
      'Write selection criteria for a simple filter and a ten-field form. Name the risk each proposed dependency addresses.',
    ],
  },
  'topic-71': {
    ru: [
      'Место хранения выбирают по владельцу и сроку жизни значения. Локальный черновик принадлежит форме.',
      'Фильтр в поле ввода остаётся черновиком до применения. После применения текущий фильтр читается из URL и восстанавливается при возврате назад.',
      'Независимая запись одинакового применённого фильтра в state и URL создаёт конфликт при Back.',
      'Сделайте поле и кнопку применения. Проверьте, что Back восстанавливает применённый фильтр, а ввод до применения не меняет адрес.',
    ],
    tg: [
      'Ҷойи нигоҳдориро аз рӯи соҳиби қимат ва давраи ҳаёти он интихоб кунед. Матни пешакӣ ба форма тааллуқ дорад.',
      'Филтри навишташуда то тасдиқ дар форма мемонад. Баъди тасдиқ филтр аз URL хонда мешавад ва бо Back барқарор мешавад.',
      'Филтри тасдиқшударо ҳам дар state ва ҳам URL ҷудогона нигоҳ доштан ҳангоми Back ихтилоф меорад.',
      'Майдон ва тугмаи татбиқ созед. Санҷед, ки Back филтри татбиқшударо бармегардонад ва навиштан то тасдиқ URL-ро дигар намекунад.',
    ],
    en: [
      'Place state according to who owns it and how long it should live. A draft belongs to its form.',
      'A filter field holds a draft until Apply. The applied filter comes from the URL, so browser Back can restore it.',
      'Writing an independent copy of the applied filter to state and the URL can create disagreement on Back.',
      'Build the field and Apply button. Verify Back restores the applied filter and typing alone leaves the URL unchanged.',
    ],
  },
  'topic-72': {
    ru: [
      'Для локального выбора храните устойчивый идентификатор, а видимый объект получайте из текущих данных.',
      'Состояние selectedId равно id выбранного товара. После загрузки нового названия та же карточка показывает актуальный текст.',
      'Сохранённый целиком объект может показывать прежнее название после обновления массива товаров.',
      'Выберите товар и замените данные новой версией с тем же id. Затем удалите выбранный товар и обработайте пустой выбор.',
    ],
    tg: [
      'Барои интихоби маҳаллӣ идентификатори собитро нигоҳ доред ва объектро аз маълумоти ҷорӣ ёбед.',
      'selectedId ба id-и моли интихобшуда баробар аст. Пас аз бор шудани номи нав ҳамон карточка номи навро нишон медиҳад.',
      'Объекти пурра дар state метавонад баъди нав шудани рӯйхат номи кӯҳнаро нишон диҳад.',
      'Молеро интихоб кунед ва маълумоташро бо ҳамон id нав кунед. Баъд онро ҳазф карда, ҳолати бе интихобро коркард кунед.',
    ],
    en: [
      'Store a stable ID for a local selection and derive the selected item from the current data.',
      'selectedId stores the product ID. A refetch that changes its name immediately updates the selected card.',
      'Storing the entire selected object can preserve an outdated name after the product list changes.',
      'Select a product, replace it with a new version of the same ID, then remove it and handle the missing selection.',
    ],
  },
  'topic-73': {
    ru: [
      'Общее состояние полезно, когда несколько частей интерфейса читают и изменяют одну сущность.',
      'Магазин и корзина используют один набор позиций. Счётчик подписан только на количество, а страница корзины выводит сами позиции.',
      'Подписка счётчика на весь store вызывает лишние рендеры при изменении несвязанных полей.',
      'Добавьте товар из каталога, удалите его из корзины и проверьте счётчик. Зафиксируйте, какие подписки срабатывают при изменении отдельной настройки.',
    ],
    tg: [
      'State-и умумӣ вақте лозим аст, ки чанд қисми интерфейс як маълумотро хонанд ва тағйир диҳанд.',
      'Каталог ва сабад як рӯйхати мавод доранд. Ҳисобкунак танҳо шумора ва саҳифаи сабад худи маводро мехонад.',
      'Обунаи ҳисобкунак ба тамоми store ҳангоми тағйири майдонҳои дигар render-и зиёдатӣ меорад.',
      'Аз каталог мол илова кунед, аз сабад ҳазф кунед ва шумораро бинед. Санҷед, ки ҳангоми тағйири танзимоти ҷудо кадом обунаҳо кор мекунанд.',
    ],
    en: [
      'Shared state helps when independent parts of the UI read or update the same entity.',
      'The catalog and cart share line items. The badge reads the count and the cart page reads the items themselves.',
      'Subscribing the badge to the entire store can rerender it for unrelated field changes.',
      'Add a product from the catalog and remove it from the cart. Check the badge and measure which subscribers update after changing an unrelated setting.',
    ],
  },
  'topic-74': {
    ru: [
      'Ключ TanStack Query должен содержать параметры, которые меняют результат запроса.',
      'Ключ ["products", category, page] отделяет товары первой страницы категории books от второй страницы или другой категории.',
      'Общий ключ ["products"] для всех фильтров смешивает кэш разных запросов.',
      'Сделайте локальную загрузку с двумя категориями и страницами. Повторно откройте первую комбинацию и проверьте содержимое кэша.',
    ],
    tg: [
      'Калиди TanStack Query параметрҳоеро мегирад, ки натиҷаи дархостро дигар мекунанд.',
      'Калиди ["products", category, page] саҳифаи якуми books-ро аз саҳифаи дуюм ва гурӯҳи дигар ҷудо мекунад.',
      'Калиди умумии ["products"] барои ҳама филтрҳо натиҷаҳои дархостҳои гуногунро омехта мекунад.',
      'Боркунии маҳаллиро бо ду гурӯҳ ва ду саҳифа созед. Ба таркиби аввал баргардед ва мундариҷаи кэшро санҷед.',
    ],
    en: [
      'A TanStack Query key includes the parameters that determine the request result.',
      'The key ["products", category, page] distinguishes page one of books from page two and from another category.',
      'Using ["products"] for every filter combines unrelated responses in one cache entry.',
      'Use a fixture that has two categories and two pages. Revisit the first combination and verify its cached result.',
    ],
  },
  'topic-75': {
    ru: [
      'Маршрут описывает экран. Серверная проверка определяет, какие данные можно вернуть вошедшему пользователю.',
      'Каталог открыт всем. Заказы требуют сессии, а сервер отдаёт только записи владельца для этой сессии.',
      'Скрытая ссылка на заказы не проверяет право при прямом открытии адреса.',
      'Наметьте публичный каталог, вход и личные заказы. На тестовых аккаунтах проверьте переход гостя и раздельные наборы заказов.',
    ],
    tg: [
      'Маршрут экранро муайян мекунад. Санҷиши сервер муайян мекунад, ки кадом маълумот ба корбари воридшуда дода мешавад.',
      'Каталог барои ҳама кушода аст. Фармоишҳо сессия мехоҳанд ва сервер танҳо сабтҳои соҳиби ҳамон сессияро медиҳад.',
      'Пинҳон кардани линк ҳуқуқро ҳангоми кушодани URL мустақиман намесанҷад.',
      'Каталог, воридшавӣ ва фармоишҳои шахсиро тарҳ кунед. Бо аккаунтҳои озмоишӣ гузариши меҳмон ва ҷудоии фармоишҳоро санҷед.',
    ],
    en: [
      'A route selects a screen. Server authorization determines what data it can return for the signed-in user.',
      'The catalog is public. Orders require a session, and the server returns only records owned by that session’s user.',
      'Hiding the orders link leaves direct navigation unguarded unless the server checks access.',
      'Sketch the catalog, sign-in and orders routes. Verify guest navigation and separate order lists with test accounts.',
    ],
  },
  'topic-76': {
    ru: [
      'При проверке производительности воспроизведите одно действие и выявите, какие компоненты и почему обновляются.',
      'При вводе в поиск крупный список повторно сортируется, хотя результат сортировки зависит только от исходных товаров. Измерение разделяет сортировку и render.',
      'Оборачивание всего списка в memo не устраняет вычисление в родителе и может скрыть место затрат.',
      'Измерьте одно и то же изменение поисковой строки на двух размерах списка. Вынесите повторную сортировку и сравните времена.',
    ],
    tg: [
      'Барои санҷиши суръат як амалро такрор кунед ва фаҳмед, ки кадом компонент бо кадом сабаб нав мешавад.',
      'Ҳангоми навиштан дар ҷустуҷӯ рӯйхати калон аз нав ҷобаҷо мешавад, гарчанде ки тартиб танҳо аз маҳсулот вобаста аст. Вақти ҳисоб ва render-ро ҷудо чен кунед.',
      'Гузоштани memo ба рӯйхат ҳисоби дохили волидро кам намекунад ва ҷойи сарфи вақтро пинҳон карда метавонад.',
      'Як тағйири матни ҷустуҷӯро бо ду андозаи рӯйхат чен кунед. Ҷобаҷогузории такрориро ҷудо кунед ва вақтҳоро муқоиса кунед.',
    ],
    en: [
      'For performance work, repeat one interaction and identify which components update and what triggers them.',
      'Typing in search sorts a large list again even though the sort depends only on the products. Profiling separates the sort from rendering.',
      'Wrapping the list in memo leaves expensive sorting in its parent intact.',
      'Measure a search-text change on two list sizes. Move the repeated sort out of the interaction path and compare the same measurements.',
    ],
  },
  'topic-77': {
    ru: [
      'Разделяйте оболочку страницы, прикладную операцию и переиспользуемые элементы интерфейса по ответственности.',
      'ProductsPage задаёт компоновку, ProductList превращает данные в список, ProductCard показывает один товар, а FilterPanel принимает условия поиска.',
      'Когда карточка сама загружает каталог и меняет URL, её трудно переиспользовать в другом списке.',
      'Вынесите карточку из страницы и отрисуйте её на двух экранах с разными данными. Оставьте реакцию на клик на уровне вызывающего компонента.',
    ],
    tg: [
      'Қолаби саҳифа, амали асосӣ ва унсурҳои интерфейси такроршавандаро аз рӯи масъулият ҷудо кунед.',
      'ProductsPage тарҳро месозад, ProductList рӯйхат ва ProductCard як молро нишон медиҳад, FilterPanel шартҳои ҷустуҷӯро мегирад.',
      'Агар карточка худаш каталогро бор кунад ва URL-ро иваз кунад, истифодаи он дар рӯйхати дигар душвор мешавад.',
      'Карточкаро ҷудо карда, дар ду экран бо маълумоти гуногун нишон диҳед. Рафтори кликро ба компоненти даъваткунанда супоред.',
    ],
    en: [
      'Separate page layout, feature behavior and reusable interface elements by responsibility.',
      'ProductsPage lays out the feature, ProductList renders the collection, ProductCard displays one item, and FilterPanel collects search criteria.',
      'A card that fetches the whole catalog and updates the URL becomes hard to reuse.',
      'Extract a card and render it on two screens with different data. Supply click behavior from each caller.',
    ],
  },
  'topic-78': {
    ru: [
      'Объясняйте архитектуру на одном пользовательском действии: вход, источник данных, изменение и видимый результат.',
      'При изменении фильтра адрес меняется, ключ запроса получает новые параметры, а список показывает ответ. Значок корзины продолжает читать общие позиции.',
      'Список библиотек оставляет команду без понимания того, где искать данные и как проходит изменение.',
      'За минуту объясните поиск товара и добавление в корзину. Нарисуйте два пути данных и попросите коллегу назвать место проверки каждого действия.',
    ],
    tg: [
      'Меъмориро бо як амали корбар шарҳ диҳед: вуруд, манбаи маълумот, тағйир ва натиҷаи намоён.',
      'Филтр URL-ро дигар мекунад, калиди дархост параметрҳои нав мегирад ва рӯйхат ҷавобро нишон медиҳад. Нишонаи сабад аз маводи умумӣ мехонад.',
      'Рӯйхати китобхонаҳо ба гурӯҳ нишон намедиҳад, ки маълумот дар куҷост ва чӣ гуна тағйир меёбад.',
      'Ҷустуҷӯи мол ва илова ба сабадро дар як дақиқа шарҳ диҳед. Ду роҳи маълумотро кашед ва аз ҳамкор ҷойи санҷиши ҳар амалро пурсед.',
    ],
    en: [
      'Explain architecture through one user action: input, source of truth, update and visible result.',
      'A filter change updates the URL, changes the query key and refreshes the list. The cart badge continues to read shared cart items.',
      'A list of libraries leaves teammates guessing where data lives and how a change flows.',
      'Explain product search and adding to the cart in a minute. Draw both data paths and ask a teammate where they would test each action.',
    ],
  },
};
