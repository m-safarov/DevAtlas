import type { CourseId } from '@/lib/courses/ids';
import { text, type LocalizedText } from './localized-text';

/** One-line description of every course in the catalog, in all supported interface languages. */
export const DESCRIPTIONS: Record<CourseId, LocalizedText> = {
  'javascript-pro': text(
    'Event loop, промисы, отмена запросов, retry, генераторы, память, кэш, безопасность, наблюдаемость и планировщик задач. Нужен Node.js.',
    'The event loop, promises, request cancellation, retries, generators, memory, caching, security, observability and a task scheduler. Requires Node.js.',
    'Event loop, promise-ҳо, бекор кардани дархост, retry, генераторҳо, хотира, кэш, бехатарӣ, мушоҳида ва планери вазифаҳо. Node.js лозим аст.',
  ),
  'backend-pro': text(
    'HTTP и REST, аутентификация и авторизация, безопасность (XSS, CSRF, инъекции), кэш, лимиты, надёжность, тестирование и capstone — защищённый TODO API. Нужен Node.js.',
    'HTTP and REST, authentication and authorization, security (XSS, CSRF, injection), caching, rate limits, reliability, testing and a capstone — a hardened TODO API. Requires Node.js.',
    'HTTP ва REST, аутентификатсия ва авторизатсия, бехатарӣ (XSS, CSRF, инъексия), кэш, маҳдудиятҳо, устуворӣ, тестҳо ва capstone — TODO API-и муҳофизатшуда. Node.js лозим аст.',
  ),
  'architecture-expert': text(
    'Архитектурные решения и их цена, ADR, границы и домены, данные и согласованность, масштабирование, отказоустойчивость, безопасность, миграции без простоя и полный дизайн-кейс сервиса. Письменные решения с разбором.',
    'Architecture decisions and their cost, ADRs, boundaries and domains, data and consistency, scaling, resilience, security, zero-downtime migrations and a full service design case. Written decisions with review.',
    'Қарорҳои меъморӣ ва нархи онҳо, ADR, сарҳадҳо ва доменҳо, додаҳо ва мувофиқат, масштаббандӣ, устуворӣ, бехатарӣ, мигратсияҳо бе таваққуф ва кейси пурраи дизайн. Қарорҳои хаттӣ бо таҳлил.',
  ),
  'ux-pro': text(
    'Проблемные интервью, персоны и journeys, информационная архитектура, прототипы, юзабилити-тесты, метрики, доступность, дизайн-системы и сквозной кейс продукта.',
    'Problem interviews, personas and journeys, information architecture, prototyping, usability testing, metrics, accessibility, design systems and an end-to-end product case.',
    'Мусоҳибаҳои масъалаӣ, persona ва journey, меъмории иттилоотӣ, прототипҳо, санҷиши usability, метрикаҳо, дастрасӣ, дизайн-системаҳо ва кейси пурраи маҳсулот.',
  ),
  'business-pro': text(
    'Сегменты и ICP, ценностное предложение, ценообразование, юнит-экономика (CAC/LTV), воронки, когорты, эксперименты, P&L и денежный поток, найм, стратегия и capstone — 90-дневный план запуска учебного продукта.',
    'Segments and ICP, value proposition, pricing, unit economics (CAC/LTV), funnels, cohorts, experiments, P&L and cash flow, hiring, strategy and a capstone — a 90-day launch plan for a learning product.',
    'Сегментҳо ва ICP, пешниҳоди арзиш, нархгузорӣ, иқтисоди воҳид (CAC/LTV), воронкаҳо, когортҳо, таҷрибаҳо, P&L ва ҷараёни пул, коргузорӣ, стратегия ва capstone — нақшаи 90-рӯзаи оғози маҳсулот.',
  ),
  html: text(
    'От первого HTML-файла до адаптивной страницы: структура, оформление и ежедневные задания.',
    'From your first HTML file to a responsive page: structure, styling and daily assignments.',
    'Аз файли аввали HTML то саҳифаи мутобиқшаванда: сохтор, ороиш ва супоришҳои ҳаррӯза.',
  ),
  css: text(
    '30 дней: селекторы и каскад, box model, Flexbox и Grid, адаптивность, позиционирование, переменные и темы, анимации, доступность и итоговый профиль. Плюс уроки по Sass.',
    '30 days: selectors and the cascade, the box model, Flexbox and Grid, responsive layouts, positioning, variables and themes, animation, accessibility and a final profile page. Plus Sass lessons.',
    '30 рӯз: селекторҳо ва каскад, box model, Flexbox ва Grid, мутобиқшавӣ, ҷойгиркунӣ, тағйирёбандаҳо ва мавзӯъҳо, аниматсия, дастрасӣ ва профили ниҳоӣ. Ғайр аз ин дарсҳои Sass.',
  ),
  'javascript-1': text(
    'Месяц 1, с нуля: переменные и типы, условия и циклы, функции, строки, массивы и map/filter/reduce, объекты, JSON, ошибки, DOM, события, формы, localStorage и итоговый TODO-список.',
    'Month 1, from zero: variables and types, conditions and loops, functions, strings, arrays and map/filter/reduce, objects, JSON, errors, the DOM, events, forms, localStorage and a final TODO list.',
    'Моҳи 1, аз сифр: тағйирёбандаҳо ва типҳо, шартҳо ва даврҳо, функсияҳо, сатрҳо, массивҳо ва map/filter/reduce, объектҳо, JSON, хатоҳо, DOM, ҳодисаҳо, формаҳо, localStorage ва рӯйхати TODO-и ниҳоӣ.',
  ),
  'javascript-2': text(
    'Месяц 2: как браузер говорит с сервером. HTTP, Promise и async/await, методы GET–DELETE, CORS, ошибки и повторы, кэш, пагинация, Axios, слой API и итоговый CRUD-проект.',
    'Month 2: how the browser talks to a server. HTTP, promises and async/await, GET to DELETE, CORS, errors and retries, caching, pagination, Axios, an API layer and a final CRUD project.',
    'Моҳи 2: браузер бо сервер чӣ тавр гап мезанад. HTTP, Promise ва async/await, усулҳои GET то DELETE, CORS, хатоҳо ва такрор, кэш, саҳифабандӣ, Axios, қабати API ва лоиҳаи ниҳоии CRUD.',
  ),
  react: text(
    'Компоненты, hooks, состояние и приложения: объяснения, задания и вопросы для проверки знаний.',
    'Components, hooks, state and applications, with explanations, assignments and knowledge checks.',
    'Компонентҳо, hook-ҳо, ҳолат ва барномаҳо: шарҳҳо, супоришҳо ва санҷиши дониш.',
  ),
  nextjs: text(
    'App Router, серверные компоненты, API, авторизация и размещение приложения.',
    'App Router, server components, APIs, authentication and application deployment.',
    'App Router, компонентҳои серверӣ, API, воридшавӣ ва нашри барнома.',
  ),
  git: text(
    'История изменений, коммиты и совместная работа с Git и GitHub.',
    'Version history, commits and collaboration with Git and GitHub.',
    'Таърихи тағйирот, commit-ҳо ва кори муштарак бо Git ва GitHub.',
  ),
  cpp: text(
    'Полный курс с нуля, 30 дней: компилятор и ввод-вывод, типы, условия и циклы, функции, vector и string, ссылки и указатели, классы, умные указатели, STL, исключения, файлы и итоговый проект. Нужен компилятор C++.',
    'A full course from zero, 30 days: the compiler and I/O, types, conditions and loops, functions, vector and string, references and pointers, classes, smart pointers, the STL, exceptions, files and a final project. Requires a C++ compiler.',
    'Курси пурра аз сифр, 30 рӯз: компилятор ва воридот-хуруҷ, типҳо, шартҳо ва даврҳо, функсияҳо, vector ва string, истинодҳо ва указателҳо, классҳо, smart pointer-ҳо, STL, истисноҳо, файлҳо ва лоиҳаи ниҳоӣ. Компилятори C++ лозим аст.',
  ),
  python: text(
    'Полный курс с нуля: 30 дней от переменных и условий до файлов, функций и итогового проекта. Запуск примеров через Python 3 на своём компьютере.',
    'A full course from zero: 30 days from variables and conditions to files, functions and a final project. Run examples with Python 3 on your own computer.',
    'Курси пурра аз сифр: 30 рӯз аз тағйирёбандаҳо ва шартҳо то файлҳо, функсияҳо ва лоиҳаи ниҳоӣ. Мисолҳоро бо Python 3 дар компютери худ иҷро кунед.',
  ),
  typescript: text(
    '30 дней: типы, narrowing, generics, mapped и conditional types, Zod, strict-режим и типизированный проект.',
    '30 days: types, narrowing, generics, mapped and conditional types, Zod, strict mode and a typed capstone project.',
    '30 рӯз: типҳо, narrowing, generics, mapped ва conditional types, Zod, режими strict ва лоиҳаи ниҳоии типизатсияшуда.',
  ),
  algorithms: text(
    '30 дней: сложность, массивы, рекурсия, сортировки, деревья, графы, кучи, динамическое программирование и практика задач.',
    '30 days: complexity, arrays, recursion, sorting, trees, graphs, heaps, dynamic programming and interview problem solving.',
    '30 рӯз: мураккабӣ, массивҳо, рекурсия, сортировка, дарахтҳо, графҳо, кучаҳо, барномасозии динамикӣ ва ҳалли масъалаҳо.',
  ),
  backend: text(
    'Начните с основ JavaScript, HTTP и SQLite. Настройте вход и права доступа, создайте API и напишите тесты. Нужен локальный Node.js.',
    'Start with JavaScript, HTTP and SQLite. Set up authentication and permissions, then build and test an API. Local Node.js required.',
    'Аз асосҳои JavaScript, HTTP ва SQLite оғоз кунед. Воридшавӣ ва ҳуқуқи дастрасиро танзим кунед, API созед ва онро санҷед. Node.js-и маҳаллӣ лозим аст.',
  ),
  mobile: text(
    'Создайте планировщик с нуля. Настройте экраны, навигацию, сеть и хранение данных. Проверьте приложение через Expo на своём устройстве.',
    'Build a planner from scratch. Set up screens, navigation, networking and storage. Test the app with Expo on your own device.',
    'Аз сифр барномаи банақшагирӣ созед. Экранҳо, паймоиш, шабака ва нигоҳдории маълумотро танзим кунед. Барномаро бо Expo дар дастгоҳи худ санҷед.',
  ),
  java: text(
    'Полный курс с нуля, 30 дней: типы и условия, циклы и массивы, методы, классы и ООП, интерфейсы, исключения, коллекции, дженерики и итоговая библиотека книг. Код запускается в локальном JDK.',
    'A full course from zero, 30 days: types and conditions, loops and arrays, methods, classes and OOP, interfaces, exceptions, collections, generics and a final book library. Run the code with a local JDK.',
    'Курси пурра аз сифр, 30 рӯз: типҳо ва шартҳо, даврҳо ва массивҳо, методҳо, классҳо ва ООП, интерфейсҳо, истисноҳо, коллексияҳо, generics ва китобхонаи ниҳоӣ. Кодро бо JDK дар компютер иҷро кунед.',
  ),
  csharp: text(
    'Полный курс с нуля, 30 дней: типы, условия и циклы, классы и ООП, null-безопасность, коллекции и LINQ, файлы и JSON, async/await, тесты и итоговая библиотека книг. Нужен .NET SDK.',
    'A full course from zero, 30 days: types, conditions and loops, classes and OOP, null safety, collections and LINQ, files and JSON, async/await, tests and a final book library. Requires the .NET SDK.',
    'Курси пурра аз сифр, 30 рӯз: типҳо, шартҳо ва даврҳо, классҳо ва ООП, null-бехатарӣ, коллексияҳо ва LINQ, файлҳо ва JSON, async/await, тестҳо ва китобхонаи ниҳоӣ. .NET SDK лозим аст.',
  ),
  go: text(
    'Полный курс с нуля, 30 дней: типы и ошибки, условия и циклы, срезы и map, функции и указатели, структуры, методы и интерфейсы, пакеты и тесты, горутины и каналы, итоговый TODO CLI. Нужен инструмент go.',
    'A full course from zero, 30 days: types and errors, conditions and loops, slices and maps, functions and pointers, structs, methods and interfaces, packages and tests, goroutines and channels, and a final TODO CLI. Requires the go tool.',
    'Курси пурра аз сифр, 30 рӯз: типҳо ва хатоҳо, шартҳо ва даврҳо, slice ва map, функсияҳо ва указателҳо, структураҳо, методҳо ва интерфейсҳо, пакетҳо ва тестҳо, goroutine ва каналҳо, TODO CLI-и ниҳоӣ. Абзори go лозим аст.',
  ),
  rust: text(
    'Полный курс с нуля, 30 дней: типы и mut, условия и циклы, функции, владение и заимствование, String и срезы, struct и impl, enum и Option, Vec и HashMap, Result, модули, трейты и итоговый TODO. Нужны Rust и Cargo.',
    'A full course from zero, 30 days: types and mut, conditions and loops, functions, ownership and borrowing, String and slices, struct and impl, enum and Option, Vec and HashMap, Result, modules, traits and a final TODO. Requires Rust and Cargo.',
    'Курси пурра аз сифр, 30 рӯз: типҳо ва mut, шартҳо ва даврҳо, функсияҳо, соҳибият ва қарзгирӣ, String ва slice, struct ва impl, enum ва Option, Vec ва HashMap, Result, модулҳо, trait-ҳо ва TODO-и ниҳоӣ. Rust ва Cargo лозиманд.',
  ),
  php: text(
    'Полный курс с нуля, 30 дней: типы и строки, условия и циклы, массивы, функции, файлы и include, классы и ООП, интерфейсы, исключения, JSON и итоговый каталог книг. Запуск через локальный PHP.',
    'A full course from zero, 30 days: types and strings, conditions and loops, arrays, functions, files and include, classes and OOP, interfaces, exceptions, JSON and a final book catalog. Run it with local PHP.',
    'Курси пурра аз сифр, 30 рӯз: типҳо ва сатрҳо, шартҳо ва даврҳо, массивҳо, функсияҳо, файлҳо ва include, классҳо ва ООП, интерфейсҳо, истисноҳо, JSON ва каталоги ниҳоии китобҳо. Иҷро бо PHP дар компютер.',
  ),
  ruby: text(
    'Полный курс с нуля, 30 дней: строки и числа, условия и итераторы, массивы и хэши, методы и блоки, классы, модули, исключения, файлы и JSON, gems и итоговая библиотека книг. Запуск через локальный Ruby.',
    'A full course from zero, 30 days: strings and numbers, conditions and iterators, arrays and hashes, methods and blocks, classes, modules, exceptions, files and JSON, gems and a final book library. Run it with local Ruby.',
    'Курси пурра аз сифр, 30 рӯз: сатрҳо ва рақамҳо, шартҳо ва итераторҳо, массивҳо ва hash-ҳо, методҳо ва блокҳо, классҳо, модулҳо, истисноҳо, файлҳо ва JSON, gem-ҳо ва китобхонаи ниҳоӣ. Иҷро бо Ruby дар компютер.',
  ),
  sql: text(
    'Полный курс с нуля, 30 дней: SELECT и WHERE, сортировка и агрегаты, GROUP BY, INSERT, UPDATE и DELETE, ключи и JOIN, подзапросы, ограничения и индексы, представления, транзакции и итоговый отчёт. Всё в учебной базе SQLite.',
    'A full course from zero, 30 days: SELECT and WHERE, sorting and aggregates, GROUP BY, INSERT, UPDATE and DELETE, keys and JOIN, subqueries, constraints and indexes, views, transactions and a final report. All in a practice SQLite database.',
    'Курси пурра аз сифр, 30 рӯз: SELECT ва WHERE, тартиб ва агрегатҳо, GROUP BY, INSERT, UPDATE ва DELETE, калидҳо ва JOIN, зерпурсишҳо, маҳдудиятҳо ва индексҳо, view-ҳо, транзаксияҳо ва ҳисоботи ниҳоӣ. Ҳама дар пойгоҳи омӯзишии SQLite.',
  ),
  bash: text(
    'Полный курс с нуля, 30 дней: переменные и параметры, условия и циклы, функции и коды возврата, grep, sed и awk, конвейеры и перенаправление, безопасные скрипты и анализ журналов. Практика в отдельной учебной папке.',
    'A full course from zero, 30 days: variables and parameters, conditions and loops, functions and exit codes, grep, sed and awk, pipes and redirection, safe scripts and log analysis. Practice in a separate learning folder.',
    'Курси пурра аз сифр, 30 рӯз: тағйирёбандаҳо ва параметрҳо, шартҳо ва даврҳо, функсияҳо ва кодҳои баргашт, grep, sed ва awk, конвейерҳо ва равонакунӣ, скриптҳои бехатар ва таҳлили журналҳо. Машқ дар ҷузвдони алоҳидаи омӯзишӣ.',
  ),
  nodejs: text(
    'Полный курс с нуля, 30 дней: модули и npm, файлы и пути, асинхронность и промисы, события, HTTP-сервер и JSON, формы и ошибки, потоки, CLI, тесты, безопасность и итоговый TODO API. Нужен локальный Node.js.',
    'A full course from zero, 30 days: modules and npm, files and paths, async code and promises, events, an HTTP server and JSON, forms and errors, streams, a CLI, tests, security and a final TODO API. Requires local Node.js.',
    'Курси пурра аз сифр, 30 рӯз: модулҳо ва npm, файлҳо ва роҳҳо, асинхронӣ ва promise-ҳо, ҳодисаҳо, сервери HTTP ва JSON, формаҳо ва хатоҳо, stream-ҳо, CLI, тестҳо, бехатарӣ ва TODO API-и ниҳоӣ. Node.js-и маҳаллӣ лозим аст.',
  ),
  mongodb: text(
    'Полный курс с нуля, 30 дней: документы и коллекции, find и операторы, массивы и вложенные поля, обновления и upsert, сортировка и пагинация, индексы, проектирование схемы, aggregation и итоговая аналитика заказов. Используйте отдельную учебную базу.',
    'A full course from zero, 30 days: documents and collections, find and operators, arrays and nested fields, updates and upsert, sorting and pagination, indexes, schema design, aggregation and a final order analytics project. Use a separate practice database.',
    'Курси пурра аз сифр, 30 рӯз: ҳуҷҷатҳо ва коллексияҳо, find ва операторҳо, массивҳо ва майдонҳои дохилӣ, навсозӣ ва upsert, тартиб ва саҳифабандӣ, индексҳо, тарҳи схема, aggregation ва таҳлили ниҳоии фармоишҳо. Пойгоҳи алоҳидаи омӯзиширо истифода баред.',
  ),
  swift: text(
    'Полный курс с нуля, 30 дней: let и var, типы и строки, условия и циклы, опционалы, коллекции, функции и замыкания, структуры и классы, протоколы, enum, ошибки, дженерики и итоговый список задач. Нужны инструменты Swift.',
    'A full course from zero, 30 days: let and var, types and strings, conditions and loops, optionals, collections, functions and closures, structs and classes, protocols, enums, errors, generics and a final task list. Requires the Swift tools.',
    'Курси пурра аз сифр, 30 рӯз: let ва var, типҳо ва сатрҳо, шартҳо ва даврҳо, optional-ҳо, коллексияҳо, функсияҳо ва closure-ҳо, структураҳо ва классҳо, протоколҳо, enum, хатоҳо, generics ва рӯйхати ниҳоии вазифаҳо. Абзорҳои Swift лозиманд.',
  ),
  kotlin: text(
    '30 дней Kotlin/JVM с нуля: типы, безопасная работа с null, коллекции, классы и консольный список задач. Для запуска нужны Kotlin и JDK.',
    '30 days of Kotlin/JVM from zero: types, null safety, collections, classes and a console task list. Running examples requires Kotlin and a JDK.',
    '30 рӯзи Kotlin/JVM аз сифр: типҳо, кори бехатар бо null, коллексияҳо, классҳо ва рӯйхати консолии вазифаҳо. Барои иҷро Kotlin ва JDK лозиманд.',
  ),
  'ux-design': text(
    '30 дней: исследование и нейтральные вопросы, темы наблюдений, карта пути, информационная архитектура, wireframes, доступность, usability-тест и итоговый кейс с проверкой.',
    '30 days: research and neutral questions, observation themes, a journey map, information architecture, wireframes, accessibility, a usability test and a checked final case.',
    '30 рӯз: тадқиқот ва пурсишҳои бетараф, мавзӯъҳои мушоҳидаҳо, нақшаи роҳ, меъмории иттилоотӣ, wireframe-ҳо, дастрасӣ, санҷиши usability ва кейси ниҳоии санҷидашуда.',
  ),
  'digital-marketing': text(
    '30 дней: аудитория и ценность, каналы и контент, воронка и метрики с знаменателями, бюджет, A/B-эксперименты и итоговая кампания с расчётами.',
    '30 days: audience and value, channels and content, funnel and metrics with denominators, budget, A/B experiments and a final campaign with calculations.',
    '30 рӯз: аудитория ва қиммат, каналҳо ва муҳтаво, пайдарпайӣ ва ченакҳо бо махраҷ, бюджет, таҷрибаҳои A/B ва лоиҳаи ниҳоии маърака бо ҳисобҳо.',
  ),
  'data-analytics': text(
    '30 дней: качество данных и чистка, медиана и разброс, SQL-запросы, графики, KPI-дашборд, когорты и сквозной аналитический проект.',
    '30 days: data quality and cleaning, median and spread, SQL queries, charts, a KPI dashboard, cohorts and an end-to-end analytical project.',
    '30 рӯз: сифати додаҳо ва тозакунӣ, медиана ва паҳншавӣ, дархостҳои SQL, диаграммаҳо, дашборди KPI, когортҳо ва лоиҳаи таҳлилии пурра.',
  ),
  'business-foundations': text(
    '30 дней: сегменты и проблемы, интервью, ценность и оффер, модель бизнеса, маржа и точка безубыточности, эксперименты и защита проекта.',
    '30 days: segments and problems, interviews, value and offer, the business model, margin and break-even, experiments and a project defense.',
    '30 рӯз: сегментҳо ва мушкилиҳо, мусоҳибаҳо, арзиш ва оффер, модели тиҷорат, маржа ва нуқтаи бефоидагӣ, таҷрибаҳо ва ҳимояи лоиҳа.',
  ),
  communication: text(
    '30 дней: ясные просьбы, обратная связь, активное слушание, деловая переписка, встречи, аргументы, переговоры и разрешение конфликтов с портфолио.',
    '30 days: clear requests, feedback, active listening, business writing, meetings, arguments, negotiation and conflict resolution with a portfolio.',
    '30 рӯз: дархостҳои равшан, бозхӯрд, шунидани фаъол, муколомаи расмӣ, ҷаласаҳо, далелҳо, гуфтушунид ва ҳалли муноқишаҳо бо портфолио.',
  ),
  'content-creation': text(
    'От идеи до публикации. Определите аудиторию и цель, составьте бриф, план и черновик. Отредактируйте текст, проверьте источники, факты, права на изображения и доступность. Выберите канал и метрику для проекта в портфолио.',
    'Take an idea to publication. Define your audience and goal, then write a brief, outline and draft. Edit the text and check sources, facts, image rights and accessibility. Choose a channel and a metric for your portfolio project.',
    'Аз ғоя то нашр. Аудитория ва ҳадафро муайян кунед, бриф, нақша ва сиёҳнавис тартиб диҳед. Матнро таҳрир кунед, манбаъҳо, далелҳо, ҳуқуқи истифодаи тасвирҳо ва дастрасиро санҷед. Барои лоиҳаи портфолио канал ва нишондиҳанда интихоб кунед.',
  ),
  'english-foundations': text(
    'От букв и звуков до коротких писем и диалогов. Изучите глагол be, артикли, множественное число, there is/are, Present Simple, can, предлоги и Present Continuous.',
    'Start with letters and sounds and work up to short emails and dialogues. Learn be, articles, plurals, there is/are, the Present Simple, can, prepositions and the Present Continuous.',
    'Аз ҳарфу овоз то мактубу гуфтугӯҳои кӯтоҳ. Феъли be, артиклҳо, шакли ҷамъ, there is/are, Present Simple, can, пешояндҳо ва Present Continuous-ро омӯзед.',
  ),
  'digital-literacy': text(
    'Научитесь работать с устройствами, файлами, документами и таблицами. Проверьте источники, защитите аккаунт, настройте права доступа и составьте план восстановления.',
    'Learn to manage devices and files, create documents and spreadsheets, and check sources. Protect your account, set sharing permissions and prepare a recovery plan.',
    'Кор бо дастгоҳҳо, файлҳо, ҳуҷҷатҳо ва ҷадвалҳоро омӯзед. Манбаъҳоро санҷед, ҳисобро ҳифз кунед, ҳуқуқи дастрасиро танзим кунед ва нақшаи барқароркунӣ тартиб диҳед.',
  ),
  'personal-productivity': text(
    'Цели, приоритеты, план недели и работа с отвлечениями. Соберите выполнимый личный план.',
    'Goals, priorities, weekly planning and distractions. Build a personal plan you can follow.',
    'Ҳадаф, авлавият, нақшаи ҳафта ва кор бо чизҳои парешонкунанда. Барои худ нақшаи иҷрошаванда созед.',
  ),
  'management-foundations': text(
    'Поставьте командную цель и составьте план. Учитесь делегировать, давать обратную связь и оценивать риски. Вовлекайте всю команду в принятие решений и разрешение конфликтов.',
    'Set a team goal and make a plan. Practice delegating, giving feedback, assessing risks, making decisions and involving everyone in resolving disagreements.',
    'Барои даста ҳадаф гузоред ва нақша тартиб диҳед. Супоридани вазифаҳо, пешниҳоди фикру мулоҳизаҳо, арзёбии хатарҳо, қабули қарорҳо ва ҳалли ихтилофҳоро бо иштироки тамоми даста омӯзед.',
  ),
  'ai-fundamentals': text(
    '30 бесплатных дней: LLM, токены, промпты, эмбеддинги, RAG, tool calling, guardrails, evals и итоговый ИИ-ассистент.',
    '30 free days: LLMs, tokens, prompts, embeddings, RAG, tool calling, guardrails, evals and a grounded AI assistant.',
    '30 рӯзи бепул: LLM, токенҳо, промптҳо, эмбеддингҳо, RAG, tool calling, guardrails, evals ва ёвари ниҳоии AI.',
  ),
  'ai-coding-tools': text(
    '30 дней с Claude Code, Codex и Google Antigravity: контекст репозитория, диффы, тесты, отладка, рефакторинг и продакшн-workflow.',
    '30 days with Claude Code, Codex and Google Antigravity: repo context, diffs, tests, debugging, refactoring and production workflows.',
    '30 рӯз бо Claude Code, Codex ва Google Antigravity: контексти лоиҳа, диффҳо, тестҳо, ислоҳи хато ва рефакторинг.',
  ),
  'ai-cartoon-shorts': text(
    '30 дней создания ИИ-мультфильмов: сценарий, постоянный герой, генерация сцен, звук, субтитры, монтаж и аналитика Shorts.',
    '30 days of AI cartoon shorts: scripts, consistent characters, scene generation, audio, captions, editing and Shorts retention.',
    '30 рӯзи сохтани мултфилмҳои AI: сенария, қаҳрамони доимӣ, тавлиди саҳнаҳо, садо, субтитр, монтаж ва таҳлили Shorts.',
  ),
  'context-engineering': text(
    '30 дней: окно контекста, чанкинг, гибридный RAG, reranking, кеширование промптов, сжатие памяти и оценка качества поиска.',
    '30 days: context windows, chunking, hybrid RAG, reranking, prompt caching, memory compaction and retrieval evaluations.',
    '30 рӯз: равзанаи контекст, чанкинг, RAG-и гибридӣ, reranking, кеши промпт, фишурдани хотира ва арзёбии ҷустуҷӯ.',
  ),
  'agent-harness': text(
    '30 дней: цикл агента, контракты инструментов, approvals, песочница, чекпоинты, независимая проверка, трассировка и аудит.',
    '30 days: the agent loop, tool contracts, approval gates, sandboxing, checkpoints, verifier agents, tracing and safety audits.',
    '30 рӯз: даври агент, шартномаҳои абзорҳо, тасдиқҳо, sandbox, чекпоинтҳо, агенти санҷишгар, трассировка ва аудити амният.',
  ),
  'telegram-bots': text(
    '30 дней с нуля: Telegram Bot API, команды, inline-кнопки, FSM-сценарии, вебхуки, Mini Apps, база данных и запуск бота.',
    '30 days from zero: Telegram Bot API, commands, inline keyboards, FSM flows, webhooks, Mini Apps, storage and deployment.',
    '30 рӯз аз сифр: Telegram Bot API, фармонҳо, тугмаҳои inline, сенарияҳои FSM, вебхукҳо, Mini Apps, пойгоҳ ва нашри бот.',
  ),
  'architecture-foundations': text(
    '30 дней с нуля: границы модулей, слои, контракты API, моделирование данных, кеш, очереди, отказоустойчивость и дизайн-проект.',
    '30 days from zero: module boundaries, layering, API contracts, data modeling, caching, queues, resilience and a capstone design.',
    '30 рӯз аз сифр: сарҳади модулҳо, қабатҳо, шартномаи API, моделсозии додаҳо, кеш, навбатҳо, устуворӣ ва лоиҳаи меъморӣ.',
  ),
  'qa-testing': text(
    '30 дней с нуля до Junior QA: тест-кейсы, баг-репорты, DevTools, тестирование REST API, SQL-проверки, Playwright E2E и CI.',
    '30 days from zero to Junior QA: test cases, bug reports, DevTools, REST API testing, SQL verification, Playwright E2E and CI.',
    '30 рӯз аз сифр то Junior QA: тест-кейсҳо, гузориши баг, DevTools, санҷиши REST API, SQL, Playwright E2E ва CI.',
  ),
  'devops-docker': text(
    '30 дней с нуля: Linux, права, SSH, Nginx и HTTPS, multi-stage Docker, Compose, GitHub Actions CI/CD, бэкапы и мониторинг.',
    '30 days from zero: Linux, permissions, SSH, Nginx and HTTPS, multi-stage Docker, Compose, GitHub Actions CI/CD, backups and monitoring.',
    '30 рӯз аз сифр: Linux, ҳуқуқҳо, SSH, Nginx ва HTTPS, Docker, Compose, GitHub Actions CI/CD, нусхаҳои эҳтиётӣ ва мониторинг.',
  ),
  'supabase-saas': text(
    '30 дней: Next.js + Supabase, Postgres-миграции, SSR Auth, Row Level Security, Storage, Realtime, вебхуки и SaaS-приложение.',
    '30 days: Next.js + Supabase, Postgres migrations, SSR Auth, Row Level Security, Storage, Realtime, webhooks and a full SaaS app.',
    '30 рӯз: Next.js + Supabase, мигратсияи Postgres, SSR Auth, Row Level Security, Storage, Realtime, вебхукҳо ва SaaS-барнома.',
  ),
  cybersecurity: text(
    '30 дней защитной кибербезопасности: OWASP Top 10, защита от IDOR, XSS, SQLi и CSRF, хеширование, RLS, HMAC и отчёт аудита.',
    '30 days of defensive cybersecurity: OWASP Top 10, defending against IDOR, XSS, SQLi and CSRF, password hashing, RLS, HMAC and audits.',
    '30 рӯзи киберамнияти муҳофизатӣ: OWASP Top 10, ҳимоя аз IDOR, XSS, SQLi ва CSRF, хешгузорӣ, RLS, HMAC ва аудити амният.',
  ),
  'ai-business-automation': text(
    '30 дней: автоматизация заявок, CRM, Telegram-уведомлений, Google Sheets, вебхуков и AI-сценариев без ручной рутины.',
    '30 days: automating leads, CRM updates, Telegram alerts, Google Sheets, webhooks and AI business workflows without manual busywork.',
    '30 рӯз: автоматикунонии дархостҳо, CRM, паёмҳои Telegram, Google Sheets, вебхукҳо ва равандҳои AI барои тиҷорат.',
  ),
  'python-data-science': text(
    '30 дней: NumPy, Pandas, очистка данных, графики Matplotlib и Seaborn, scikit-learn, метрики качества и ML-проект.',
    '30 days: NumPy, Pandas, data cleaning, Matplotlib and Seaborn plots, scikit-learn pipelines, evaluation metrics and an ML capstone.',
    '30 рӯз: NumPy, Pandas, тозакунии додаҳо, графикҳои Matplotlib ва Seaborn, scikit-learn, метрикаҳо ва лоиҳаи ML.',
  ),
  'figma-ui-design': text(
    '30 дней с нуля: сетки, типографика, цвет и контраст, Auto Layout, компоненты, переменные, прототипы и передача в разработку.',
    '30 days from zero: grids, typography, color tokens, Auto Layout, components, variables, interactive prototypes and developer handoff.',
    '30 рӯз аз сифр: шабакаҳо, типографика, ранг ва контраст, Auto Layout, компонентҳо, тағйирёбандаҳо, прототип ва интиқол ба код.',
  ),
  'smm-targeting': text(
    '30 дней: позиционирование, упаковка Instagram и Telegram, сценарии Reels, таргетированная реклама, метрики и отчёт клиенту.',
    '30 days: audience strategy, Instagram and Telegram positioning, Reels scripts, paid targeting, CTR/CPL/ROAS metrics and client reports.',
    '30 рӯз: стратегияи аудитория, ороиши Instagram ва Telegram, сенарияи Reels, таблиғоти таргет, метрикаҳо ва гузориш ба мизоҷ.',
  ),
  'video-editing': text(
    '30 дней в CapCut с нуля: ритм, J/L-склейки, B-roll, чистка голоса, цветокоррекция, читаемые субтитры, Reels и шоурил.',
    '30 days in CapCut from zero: pacing, J/L-cuts, B-roll, voice cleanup, color grading, readable captions, Reels and a showreel.',
    '30 рӯз дар CapCut аз сифр: ритми монтаж, буришҳои J/L, B-roll, тозакунии садо, рангсозӣ, субтитрҳо, Reels ва шоурил.',
  ),
  'excel-sheets-ai': text(
    '30 дней: формулы, XLOOKUP, сводные таблицы, условное форматирование, очистка таблиц, KPI-дашборды и ИИ-помощники.',
    '30 days: formulas, XLOOKUP, pivot tables, conditional formatting, data cleanup, KPI dashboards and AI spreadsheet workflows.',
    '30 рӯз: формулаҳо, XLOOKUP, ҷадвалҳои ҷамъбастӣ, форматбандии шартӣ, тозакунии додаҳо, дашборди KPI ва абзорҳои AI.',
  ),
  'freelance-career': text(
    '30 дней: портфолио, сильное резюме, отклики без шаблонов, оценка сроков и цены, переговоры, договоры и план выхода на доход.',
    '30 days: portfolio case studies, strong resumes, tailored proposals, pricing estimates, negotiations, contracts and a client pipeline.',
    '30 рӯз: портфолио, резюмеи қавӣ, пешниҳодҳои муассир, нархгузорӣ, гуфтушунид, шартнома ва нақшаи баромадан ба даромад.',
  ),
  'ecommerce-marketplaces': text(
    '30 дней: выбор ниши, юнит-экономика, поставщики, карточки и фото, Instagram/Telegram-магазин, маркетплейсы и план запуска.',
    '30 days: product validation, unit economics, suppliers, photos and listings, Instagram/Telegram shops, marketplaces and launch plan.',
    '30 рӯз: интихоби маҳсулот, юнит-экономика, таъминкунандагон, акс ва тавсиф, мағозаи Instagram/Telegram, маркетплейс ва нақшаи фурӯш.',
  ),
  'personal-finance': text(
    '30 дней: учёт расходов, реалистичный бюджет, подушка безопасности, выход из долгов, доход фрилансера и P&L малого бизнеса.',
    '30 days: expense tracking, practical budgeting, emergency funds, debt payoff, freelance cash buffers and small-business P&L.',
    '30 рӯз: ҳисоби хароҷот, буҷети воқеӣ, фонди эҳтиётӣ, баромадан аз қарз, даромади фриланс ва ҳисоботи P&L-и тиҷорати хурд.',
  ),
  'office-productivity': text(
    '30 дней с нуля: ПК и файлы, горячие клавиши, Gmail, Google Drive, Word/Docs, PowerPoint/Slides, PDF, бэкапы и безопасность.',
    '30 days from zero: PC and files, keyboard shortcuts, Gmail, Google Drive, Word/Docs, PowerPoint/Slides, PDFs, backups and safety.',
    '30 рӯз аз сифр: компютер ва файлҳо, тугмаҳои зудкор, Gmail, Google Drive, Word/Docs, PowerPoint/Slides, PDF ва амнияти офисӣ.',
  ),
  'english-for-it': text(
    '30 дней: документация и стектрейсы, Git/PR и дейли-стендапы, резюме, переписка с клиентами и мок-собеседование на английском.',
    '30 days: docs and stack traces, Git/PR and daily standups, international tech CVs, client emails and written mock tech interviews.',
    '30 рӯз: хондани ҳуҷҷат ва хатоҳо, Git/PR ва стендапҳо, резюмеи байналмилалӣ, номанависӣ бо мизоҷон ва мусоҳибаи англисии IT.',
  ),
  'ielts-prep': text(
    '30 дней подготовки к IELTS: стратегии Reading и Listening, отчёты Task 1, эссе Task 2, Speaking Parts 1–3 и академическая лексика.',
    '30 days of IELTS prep: Reading and Listening strategies, Task 1 reports, Task 2 essays, Speaking Parts 1–3 and Band 7+ vocabulary.',
    '30 рӯзи омодагӣ ба IELTS: стратегияҳои Reading ва Listening, гузориши Task 1, эссеи Task 2, Speaking 1–3 ва луғати академӣ.',
  ),
  'russian-business': text(
    '30 дней делового русского: чёткие письма и чаты, сильное резюме, собеседование, КП, работа с возражениями и уверенные переговоры.',
    '30 days of business Russian: clear emails and chats, resumes, interview answers, proposals, handling objections and negotiations.',
    '30 рӯзи забони русии корӣ: мактуб ва чатҳои равшан, резюмеи қавӣ, мусоҳиба, пешниҳоди тиҷоратӣ, посух ба эътироз ва гуфтушунид.',
  ),
  'kids-game-dev': text(
    '30 дней создания игр для детей и подростков: координаты, управление героем, столкновения, прыжки, уровни, звук и своя игра.',
    '30 days of game development for kids and teens: coordinates, hero controls, collisions, jumping physics, levels, audio and your own game.',
    '30 рӯзи сохтани бозиҳо барои кӯдакон ва наврасон: координатаҳо, идораи қаҳрамон, бархӯрд, ҷаҳиш, сатҳҳо, садо ва бозии худ.',
  ),
  'react-advanced': text(
    '30 дней: рендеринг Fiber, useTransition и useOptimistic, RSC, Suspense, виртуализация, профилирование, доступность и архитектура UI.',
    '30 days: Fiber internals, useTransition and useOptimistic, RSC boundaries, Suspense, virtualization, profiling, a11y and UI architecture.',
    '30 рӯз: дохили Fiber, useTransition ва useOptimistic, марзҳои RSC, Suspense, виртуализатсия, профилсозӣ, дастрасӣ ва меъмории UI.',
  ),
  'nextjs-advanced': text(
    '30 дней: App Router, кеширование и revalidateTag, PPR, Server Actions, proxy.ts, CSP, OpenTelemetry, Docker и аудит продакшна.',
    '30 days: App Router, caching layers and revalidateTag, PPR, Server Actions, proxy.ts, CSP, OpenTelemetry, Docker and production audits.',
    '30 рӯз: App Router, қабатҳои кеш ва revalidateTag, PPR, Server Actions, proxy.ts, CSP, OpenTelemetry, Docker ва аудити production.',
  ),
  'python-advanced': text(
    '30 дней: dunder-протоколы, генераторы, декораторы, mypy, Pydantic v2, asyncio, FastAPI, SQLAlchemy 2.0, pytest и профилирование.',
    '30 days: data model protocols, generators, decorators, mypy typing, Pydantic v2, asyncio, FastAPI, SQLAlchemy 2.0, pytest and profiling.',
    '30 рӯз: протоколҳои модел, генераторҳо, декораторҳо, mypy, Pydantic v2, asyncio, FastAPI, SQLAlchemy 2.0, pytest ва профилсозӣ.',
  ),
  'nodejs-advanced': text(
    '30 дней: Event Loop, Worker Threads, Streams и backpressure, пулы Postgres, Redis, rate limit, идемпотентность, SIGTERM и трейсинг.',
    '30 days: Event Loop phases, Worker Threads, Streams and backpressure, Postgres pools, Redis, idempotency, graceful shutdown and tracing.',
    '30 рӯз: фазаҳои Event Loop, Worker Threads, Streams ва backpressure, пули Postgres, Redis, идемпотентӣ, SIGTERM ва трассировка.',
  ),
  'sql-advanced': text(
    '30 дней: CTE и рекурсия, оконные функции, составные и покрывающие индексы, EXPLAIN ANALYZE, блокировки, JSONB, RLS и партиционирование.',
    '30 days: CTEs and recursion, window functions, composite and covering indexes, EXPLAIN ANALYZE, locking, JSONB, RLS and partitioning.',
    '30 рӯз: CTE ва рекурсия, функсияҳои равзанагӣ, индексҳои таркибӣ, EXPLAIN ANALYZE, қулфҳо, JSONB, RLS ва қисмбандии ҷадвалҳо.',
  ),
  'typescript-advanced': text(
    '30 дней: вариантность, satisfies, типы на уровне типов, branded-типы, автоматы состояний, generic-компоненты React, Next.js, end-to-end типы, публикация пакетов и TypeScript 7.',
    '30 days: variance, satisfies, type-level programming, branded types, state machines, generic React components, Next.js, end-to-end types, package publishing and TypeScript 7.',
    '30 рӯз: вариантнокӣ, satisfies, барномасозӣ дар сатҳи тип, branded-типҳо, автоматҳои ҳолат, компонентҳои generic-и React, Next.js, типҳои end-to-end, нашри бастаҳо ва TypeScript 7.',
  ),
  'css-advanced': text(
    '30 дней современного CSS: каскадные слои, :has(), контейнерные запросы, subgrid, oklch, light-dark(), анимации по прокрутке, View Transitions, anchor positioning, производительность и доступность.',
    '30 days of modern CSS: cascade layers, :has(), container queries, subgrid, oklch, light-dark(), scroll-driven animations, View Transitions, anchor positioning, performance and accessibility.',
    '30 рӯзи CSS-и муосир: қабатҳои каскадӣ, :has(), саволҳои контейнерӣ, subgrid, oklch, light-dark(), аниматсияҳо аз рӯи ҳаракат, View Transitions, anchor positioning, самаранокӣ ва дастрасӣ.',
  ),
  'html-advanced': text(
    '30 дней современного HTML: доступные формы и проверка, dialog и popover, адаптивные изображения и видео с субтитрами, метаданные, Open Graph и JSON-LD, подсказки загрузки, CSP, ARIA, custom elements, Shadow DOM и многоязычные страницы.',
    '30 days of modern HTML: accessible forms and validation, dialog and popover, responsive images and captioned video, metadata, Open Graph and JSON-LD, resource hints, CSP, ARIA, custom elements, Shadow DOM and multilingual pages.',
    '30 рӯзи HTML-и муосир: шаклҳои дастрас ва санҷиш, dialog ва popover, тасвирҳои мутобиқшаванда ва видео бо субтитрҳо, метамаълумот, Open Graph ва JSON-LD, ишораҳои боркунӣ, CSP, ARIA, custom elements, Shadow DOM ва саҳифаҳои бисёрзабона.',
  ),
  'git-advanced': text(
    '30 дней профессионального Git: объекты и ссылки, чистая история через rebase и autosquash, merge, rerere и cherry-pick, поиск регрессий через bisect, worktree, хуки и Husky, подпись коммитов SSH-ключом, .gitattributes, защита от утечки секретов, правила веток, GitHub Actions, SemVer-релизы и учения по восстановлению.',
    '30 days of professional Git: objects and refs, clean history with rebase and autosquash, merge, rerere and cherry-pick, finding regressions with bisect, worktrees, hooks and Husky, SSH commit signing, .gitattributes, preventing secret leaks, branch rules, GitHub Actions, SemVer releases and recovery drills.',
    '30 рӯзи Git-и касбӣ: объектҳо ва пайвандҳо, таърихи тоза тавассути rebase ва autosquash, merge, rerere ва cherry-pick, ҷустуҷӯи регрессияҳо тавассути bisect, worktree, ҳукҳо ва Husky, имзои коммитҳо бо калиди SSH, .gitattributes, ҳимоя аз фош шудани сирҳо, қоидаҳои шоха, GitHub Actions, релизҳои SemVer ва машқҳои барқароркунӣ.',
  ),
  'algorithms-advanced': text(
    '30 дней алгоритмов уровня собеседований и реальных систем: амортизированная сложность, два указателя и скользящее окно, монотонная очередь, префиксные суммы и разностные массивы, бинарный поиск по ответу, перебор с возвратом, жадность с доказательством, Union-Find, топологическая сортировка, Дейкстра, MST, BFS по состояниям, trie, KMP и хеши, динамика на строках, отрезках и подмножествах, дерево Фенвика, LRU-кэш и итоговый проект.',
    '30 days of interview-grade and production algorithms: amortized cost, two pointers and sliding windows, monotonic deques, prefix sums and difference arrays, binary search on the answer, backtracking, provable greedy, Union-Find, topological sort, Dijkstra, MST, state-space BFS, tries, KMP and hashing, string, interval and subset DP, Fenwick trees, an LRU cache and a capstone.',
    '30 рӯзи алгоритмҳои сатҳи мусоҳиба ва системаҳои воқеӣ: мураккабии амортизатсионӣ, ду ишорагар ва равзанаи лағжанда, навбати монотонӣ, ҷамъҳои префиксӣ ва массивҳои фарқӣ, ҷустуҷӯи дуӣ аз рӯи ҷавоб, интихоб бо бозгашт, ҳарисӣ бо исбот, Union-Find, мураттабсозии топологӣ, Дейкстра, MST, BFS аз рӯи ҳолатҳо, trie, KMP ва хешҳо, динамика дар сатрҳо, қитъаҳо ва зермаҷмӯаҳо, дарахти Фенвик, кэши LRU ва лоиҳаи ниҳоӣ.',
  ),
  'cpp-advanced': text(
    '30 дней современного C++20 для реальных проектов: CMake, предупреждения и санитайзеры, семантика перемещения, правило 0/3/5, умные указатели и RAII, шаблоны, концепты, вариативные шаблоны и constexpr, контейнеры и свой хеш, итераторы и ranges, optional и variant, string_view и span, обработка ошибок, лямбды, перегрузка операторов, потоки, мьютексы, condition_variable, пул потоков, кеш процессора, неопределённое поведение, тестирование, бенчмарки, PIMPL, CRTP, стирание типа и итоговый потокобезопасный LRU-кэш.',
    '30 days of modern C++20 for real projects: CMake, warnings and sanitizers, move semantics, the rule of 0/3/5, smart pointers and RAII, templates, concepts, variadic templates and constexpr, containers and custom hashing, iterators and ranges, optional and variant, string_view and span, error handling, lambdas, operator overloading, threads, mutexes, condition_variable, a thread pool, CPU caches, undefined behaviour, testing, benchmarking, PIMPL, CRTP, type erasure and a thread-safe LRU cache capstone.',
    '30 рӯзи C++20-и муосир барои лоиҳаҳои воқеӣ: CMake, огоҳиҳо ва санитайзерҳо, семантикаи кӯчонидан, қоидаи 0/3/5, ишорагарҳои оқил ва RAII, қолибҳо, консептҳо, қолибҳои вариативӣ ва constexpr, контейнерҳо ва хеши худӣ, итераторҳо ва ranges, optional ва variant, string_view ва span, коркарди хатоҳо, лямбдаҳо, пурборкунии операторҳо, ҷараёнҳо, мютексҳо, condition_variable, ҳавзи ҷараёнҳо, кеши протсессор, рафтори номуайян, санҷиш, бенчмаркҳо, PIMPL, CRTP, пок кардани навъ ва лоиҳаи ниҳоии кеши LRU-и барои ҷараёнҳо бехатар.',
  ),
  'java-advanced': text(
    '30 дней современной Java 21 для бэкенда: сборка и предупреждения компилятора, records и неизменяемость, sealed-типы и pattern matching, обобщения, equals и hashCode, устройство коллекций, коллекторы Stream API, Optional, функциональная композиция, исключения и try-with-resources, NIO.2, java.time, регулярные выражения и text blocks, enum и машина состояний, паттерны Strategy, Builder и Observer, SOLID и внедрение зависимостей, аннотации и рефлексия, ExecutorService, синхронизация, CompletableFuture, виртуальные потоки, память JVM и GC, бенчмарки, HttpClient и HttpServer, JDBC и SQL-инъекции, свой DI-контейнер и итоговый потокобезопасный сервис склада с HTTP-API.',
    '30 days of modern Java 21 for the backend: builds and compiler warnings, records and immutability, sealed types and pattern matching, generics, equals and hashCode, collection internals, Stream API collectors, Optional, functional composition, exceptions and try-with-resources, NIO.2, java.time, regular expressions and text blocks, enums and a state machine, the Strategy, Builder and Observer patterns, SOLID and dependency injection, annotations and reflection, ExecutorService, synchronization, CompletableFuture, virtual threads, JVM memory and GC, benchmarking, HttpClient and HttpServer, JDBC and SQL injection, your own DI container and a thread-safe inventory service with an HTTP API.',
    '30 рӯзи Java 21-и муосир барои бэкенд: сохтан ва огоҳиҳои компилятор, records ва тағйирнопазирӣ, навъҳои sealed ва pattern matching, генерикҳо, equals ва hashCode, сохтори коллексияҳо, коллекторҳои Stream API, Optional, композитсияи функсионалӣ, истисноҳо ва try-with-resources, NIO.2, java.time, ифодаҳои муқаррарӣ ва text blocks, enum ва мошини ҳолатҳо, паттернҳои Strategy, Builder ва Observer, SOLID ва ворид кардани вобастагиҳо, аннотатсияҳо ва рефлексия, ExecutorService, ҳамоҳангсозӣ, CompletableFuture, риштаҳои виртуалӣ, хотираи JVM ва GC, бенчмаркҳо, HttpClient ва HttpServer, JDBC ва SQL-инъексияҳо, контейнери DI-и худӣ ва хидмати ниҳоии анбори бехатар барои риштаҳо бо HTTP-API.',
  ),
  'csharp-advanced': text(
    '30 дней современного C# 12 и .NET 8 для бэкенда: nullable и TryParse, records и неизменяемость, pattern matching, обобщения и INumber, равенство и хеш-коды, свой LRU-кэш, LINQ и отложенное выполнение, тип Result вместо исключений, делегаты и события, исключения и IDisposable, атомарная запись файлов, TimeZoneInfo и TimeProvider, Span и StringBuilder, enum и машина состояний, паттерны Strategy, Factory и шина событий, внедрение зависимостей, атрибуты и рефлексия, async/await и отмена, lock и Interlocked, Channel, SemaphoreSlim и IAsyncEnumerable, ArrayPool и утечки памяти, бенчмарки, HttpClient с повторами, параметры SQL и транзакции, свой DI-контейнер и итоговый потокобезопасный API склада на minimal API.',
    '30 days of modern C# 12 and .NET 8 for the backend: nullable and TryParse, records and immutability, pattern matching, generics and INumber, equality and hash codes, your own LRU cache, LINQ and deferred execution, a Result type instead of exceptions, delegates and events, exceptions and IDisposable, atomic file writes, TimeZoneInfo and TimeProvider, Span and StringBuilder, enums and a state machine, the Strategy and Factory patterns and an event bus, dependency injection, attributes and reflection, async/await and cancellation, lock and Interlocked, Channel, SemaphoreSlim and IAsyncEnumerable, ArrayPool and memory leaks, benchmarking, HttpClient with retries, SQL parameters and transactions, your own DI container and a thread-safe inventory API built with minimal API.',
    '30 рӯзи C# 12 ва .NET 8-и муосир барои бэкенд: nullable ва TryParse, records ва тағйирнопазирӣ, pattern matching, генерикҳо ва INumber, баробарӣ ва хеш-кодҳо, кеши LRU-и худӣ, LINQ ва иҷрои таъхирнок, навъи Result ба ҷои истисноҳо, делегатҳо ва рӯйдодҳо, истисноҳо ва IDisposable, навиштани атомии файлҳо, TimeZoneInfo ва TimeProvider, Span ва StringBuilder, enum ва мошини ҳолатҳо, паттернҳои Strategy, Factory ва шинаи рӯйдодҳо, ворид кардани вобастагиҳо, атрибутҳо ва рефлексия, async/await ва бекоркунӣ, lock ва Interlocked, Channel, SemaphoreSlim ва IAsyncEnumerable, ArrayPool ва ихроҷи хотира, бенчмаркҳо, HttpClient бо такрорҳо, параметрҳои SQL ва транзаксияҳо, контейнери DI-и худӣ ва API-и ниҳоии анбори бехатар барои риштаҳо дар minimal API.',
  ),
  'go-advanced': text(
    '30 дней современного Go 1.24 для бэкенда: ошибки с %w, errors.Is, As и Join, интерфейсы io, встраивание, срезы и map без ловушек, дженерики, LRU-кэш, итераторы range-over-func, JSON с собственными типами, работа с текстом и CSV, модель памяти и гонки, мьютексы и атомики, пулы воркеров и пайплайны, context и отмена, rate limiting, свой errgroup, время и часовые пояса, атомарная запись файлов, функциональные опции, рефлексия и валидатор по тегам, параллельный импорт, маршруты ServeMux, middleware со slog, HTTP-клиент с повторами, безопасный SQL и транзакции, бенчмарки и аллокации, память и sync.Pool, graceful shutdown, CLI на flag, табличные тесты с мутантами и итоговый идемпотентный сервис резервирования, проверенный 300 параллельными запросами.',
    '30 days of modern Go 1.24 for the backend: errors with %w, errors.Is, As and Join, io interfaces, embedding, slices and maps without traps, generics, an LRU cache, range-over-func iterators, JSON with custom types, text and CSV processing, the memory model and data races, mutexes and atomics, worker pools and pipelines, context and cancellation, rate limiting, your own errgroup, time and time zones, atomic file writes, functional options, reflection and a tag validator, a parallel import, ServeMux routing, middleware with slog, an HTTP client with retries, safe SQL and transactions, benchmarks and allocations, memory and sync.Pool, graceful shutdown, a flag-based CLI, table tests with mutants and an idempotent reservation service verified with 300 parallel requests.',
    '30 рӯзи Go 1.24-и муосир барои бэкенд: хатоҳо бо %w, errors.Is, As ва Join, интерфейсҳои io, дарунсохткунӣ, бурришҳо ва map бе домҳо, генерикҳо, кеши LRU, итераторҳои range-over-func, JSON бо навъҳои худӣ, кор бо матн ва CSV, модели хотира ва мусобиқаҳо, мютексҳо ва атомикҳо, пулҳои воркерҳо ва пайплайнҳо, context ва бекоркунӣ, rate limiting, errgroup-и худӣ, вақт ва минтақаҳои вақт, навиштани атомии файлҳо, опсияҳои функсионалӣ, рефлексия ва санҷанда аз рӯи тегҳо, воридоти параллелӣ, масирҳои ServeMux, middleware бо slog, мизоҷи HTTP бо такрорҳо, SQL-и бехатар ва транзаксияҳо, бенчмаркҳо ва ҷудокуниҳо, хотира ва sync.Pool, graceful shutdown, CLI дар flag, тестҳои ҷадвалӣ бо мутантҳо ва хидмати ниҳоии идемпотентии захиракунӣ, ки бо 300 дархости параллелӣ санҷида шудааст.',
  ),
  'rust-advanced': text(
    '30 дней Rust 2021 на одной стандартной библиотеке: владение, заимствование и времена жизни, собственные ошибки с ? и From, enum и сопоставление с образцом, трейты, дженерики и трейт-объекты, итераторы и адаптеры, замыкания Fn, FnMut и FnOnce, коллекции и очереди с приоритетом, UTF-8 и Cow, разбор CSV, Rc, Weak, Cell и RefCell, Drop и RAII-охранники, newtype и typestate, перегрузка операторов, модули и билдеры, потоки и scope, Arc, Mutex, RwLock и Condvar, каналы и пул воркеров, атомики и rate limiting, параллельный импорт, атомарная запись файлов, TCP-протокол и HTTP/1.1 с нуля, macro_rules, безопасные обёртки над unsafe, аллокации и профилирование, тесты свойств с мутантами и итоговый идемпотентный сервис склада, проверенный 300 параллельными запросами. Каждое решение проходит rustc и clippy без предупреждений.',
    '30 days of Rust 2021 with only the standard library: ownership, borrowing and lifetimes, custom errors with ? and From, enums and pattern matching, traits, generics and trait objects, iterators and adapters, Fn, FnMut and FnOnce closures, collections and priority queues, UTF-8 and Cow, CSV parsing, Rc, Weak, Cell and RefCell, Drop and RAII guards, newtypes and typestate, operator overloading, modules and builders, threads and scope, Arc, Mutex, RwLock and Condvar, channels and a worker pool, atomics and rate limiting, a parallel import, atomic file writes, a TCP protocol and HTTP/1.1 from scratch, macro_rules, safe wrappers over unsafe, allocations and profiling, property tests with mutants and an idempotent inventory service verified with 300 parallel requests. Every solution passes rustc and clippy with no warnings.',
    '30 рӯзи Rust 2021 танҳо бо китобхонаи стандартӣ: моликият, қарзгирӣ ва давраҳои зиндагӣ, хатоҳои худӣ бо ? ва From, enum ва мувофиқати намуна, трейтҳо, генерикҳо ва объектҳои трейт, итераторҳо ва адаптерҳо, замимаҳои Fn, FnMut ва FnOnce, коллексияҳо ва навбатҳо бо афзалият, UTF-8 ва Cow, таҳлили CSV, Rc, Weak, Cell ва RefCell, Drop ва посбонҳои RAII, newtype ва typestate, бори зиёди операторҳо, модулҳо ва билдерҳо, ҷараёнҳо ва scope, Arc, Mutex, RwLock ва Condvar, каналҳо ва ҳавзи коргарон, атомикҳо ва rate limiting, воридоти параллелӣ, навиштани атомии файлҳо, протоколи TCP ва HTTP/1.1 аз сифр, macro_rules, печонакҳои бехатар бар unsafe, ҷудокуниҳо ва профилсозӣ, тестҳои хосиятҳо бо мутантҳо ва хидмати ниҳоии идемпотентии анбор, ки бо 300 дархости параллелӣ санҷида шудааст. Ҳар ҳал rustc ва clippy-ро бе огоҳӣ мегузарад.',
  ),
  'php-advanced': text(
    '30 дней современного PHP 8.3 без фреймворков: strict_types и типы, enum как машина состояний, readonly-объекты денег, цепочки исключений и повторы, интерфейсы и трейты, генераторы для больших файлов, замыкания и мемоизация, SPL, ArrayAccess и WeakMap, mbstring и intl для таджикского текста, даты с часовыми поясами, регулярные выражения, автозагрузка PSR-4, DI-контейнер с автосвязыванием, атрибуты и Reflection, PDO с подготовленными запросами, транзакции и оптимистическая блокировка, миграции с контрольными суммами, PSR-7 и маршрутизатор, конвейер middleware, пароли, CSRF и XSS, JSON API с problem+json, курсорной пагинацией и ETag, кеш с flock, события и outbox, мини-PHPUnit с мутационным тестированием, производительность и N+1, очередь задач с воркерами на pcntl, планировщик на Fibers, TCP-сервер на stream_select, rate limiting и Idempotency-Key и итоговый сервис резервов склада под нагрузкой 300 запросов. Каждое решение запускается с проверками и выводит all checks passed.',
    '30 days of modern PHP 8.3 without frameworks: strict_types and types, enums as state machines, readonly money objects, exception chains and retries, interfaces and traits, generators for large files, closures and memoization, SPL, ArrayAccess and WeakMap, mbstring and intl for Tajik text, time-zone-aware dates, regular expressions, PSR-4 autoloading, a DI container with autowiring, attributes and Reflection, PDO with prepared statements, transactions and optimistic locking, checksummed migrations, PSR-7 and a router, a middleware pipeline, passwords, CSRF and XSS, a JSON API with problem+json, cursor pagination and ETag, caching with flock, events and an outbox, a mini PHPUnit with mutation testing, performance and N+1, a job queue with pcntl workers, a Fiber scheduler, a TCP server on stream_select, rate limiting and Idempotency-Key, and an inventory reservation service capstone under a 300-request load. Every solution runs with its checks and prints all checks passed.',
    '30 рӯзи PHP 8.3-и муосир бе фреймворкҳо: strict_types ва навъҳо, enum ҳамчун мошини ҳолатҳо, объектҳои readonly-и пул, занҷирҳои истисноҳо ва такрорҳо, интерфейсҳо ва трейтҳо, генераторҳо барои файлҳои калон, замимаҳо ва мемоизатсия, SPL, ArrayAccess ва WeakMap, mbstring ва intl барои матни тоҷикӣ, санаҳо бо минтақаҳои вақт, ифодаҳои муқаррарӣ, боркунии худкори PSR-4, контейнери DI бо пайвасткунии худкор, атрибутҳо ва Reflection, PDO бо дархостҳои омодашуда, транзаксияҳо ва қулфи хушбинона, муҳоҷиратҳо бо ҷамъҳои назоратӣ, PSR-7 ва масиркунанда, конвейери middleware, паролҳо, CSRF ва XSS, JSON API бо problem+json, саҳифабандии курсорӣ ва ETag, кеш бо flock, рӯйдодҳо ва outbox, мини-PHPUnit бо санҷиши мутатсионӣ, самаранокӣ ва N+1, навбати вазифаҳо бо воркерҳои pcntl, банақшагир дар Fibers, сервери TCP дар stream_select, rate limiting ва Idempotency-Key ва хидмати ниҳоии захираҳои анбор зери сарбории 300 дархост. Ҳар ҳал бо санҷишҳояш иҷро мешавад ва all checks passed-ро чоп мекунад.',
  ),
  'ruby-advanced': text(
    '30 дней современного Ruby 3.3 без Rails: объекты-значения на Data и деньги в дирамах, Enumerable и ленивые перечислители, блоки, Proc и lambda, сопоставление с образцом, иерархии исключений и повторы, модули, prepend и refinements, метапрограммирование и DSL, кодировки и StringScanner, регулярные выражения и защита от ReDoS, часовые пояса и монотонные часы, атомарная запись и flock, JSON, YAML, Marshal и PStore, Minitest изнутри, тесты свойств и мутационное тестирование, потоки, Mutex и пул воркеров, Ractor и fork, свой планировщик Fiber, TCP-сервер на IO.select, Rack-приложение и свой HTTP-сервер, scrypt, подписанные cookie и CSRF, оптимистическая блокировка, кеш с LRU и TTL, шина событий и очередь задач, производительность и N+1, rate limiting и идемпотентные платежи, сервисные объекты с Result, CLI на OptionParser и итоговый сервис остатков под нагрузкой 300 запросов со сбоями. Каждое решение запускается с ruby -w и выводит all checks passed.',
    '30 days of modern Ruby 3.3 without Rails: value objects with Data and money in dirams, Enumerable and lazy enumerators, blocks, Proc and lambda, pattern matching, exception hierarchies and retries, modules, prepend and refinements, metaprogramming and DSLs, encodings and StringScanner, regular expressions and ReDoS protection, time zones and monotonic clocks, atomic writes and flock, JSON, YAML, Marshal and PStore, Minitest from the inside, property tests and mutation testing, threads, Mutex and a worker pool, Ractors and fork, your own Fiber scheduler, a TCP server on IO.select, a Rack app and your own HTTP server, scrypt, signed cookies and CSRF, optimistic locking, an LRU and TTL cache, an event bus and a job queue, performance and N+1, rate limiting and idempotent payments, service objects with Result, a CLI on OptionParser, and a stock service capstone under a 300-request load with failures. Every solution runs with ruby -w and prints all checks passed.',
    '30 рӯзи Ruby 3.3-и муосир бе Rails: объектҳои қиматӣ дар Data ва пул бо дирам, Enumerable ва шумориши танбал, блокҳо, Proc ва lambda, мувофиқкунӣ ба намуна, иерархияи истисноҳо ва такрорҳо, модулҳо, prepend ва refinements, метабарномасозӣ ва DSL, рамзгузориҳо ва StringScanner, ифодаҳои муқаррарӣ ва ҳимоя аз ReDoS, минтақаҳои вақт ва соатҳои монотонӣ, навиштани атомӣ ва flock, JSON, YAML, Marshal ва PStore, Minitest аз дарун, тестҳои хосиятҳо ва санҷиши мутатсионӣ, ҷараёнҳо, Mutex ва ҳавзи воркерҳо, Ractor ва fork, банақшагири худии Fiber, сервери TCP дар IO.select, замимаи Rack ва сервери худии HTTP, scrypt, cookie-ҳои имзошуда ва CSRF, қулфи хушбинона, кеш бо LRU ва TTL, шинаи рӯйдодҳо ва навбати вазифаҳо, самаранокӣ ва N+1, rate limiting ва пардохтҳои идемпотентӣ, объектҳои хидматӣ бо Result, CLI дар OptionParser ва хадамоти ниҳоии боқимондаҳо зери сарбории 300 дархост бо нокомиҳо. Ҳар ҳал бо ruby -w иҷро мешавад ва all checks passed-ро чоп мекунад.',
  ),
  'swift-advanced': text(
    '30 дней Swift 6 в строгом режиме параллельности на задачах магазина: деньги и корзина с копированием при записи, репозитории с ассоциированными типами и условными соответствиями, some и any, машины состояний на перечислениях и типизированные ошибки, своя ленивая постраничная Sequence и кольцевой буфер, ARC, слабые ссылки и поиск утечек, Unicode-строки, нормализация и транслитерация для slug, Codable с миграциями и устойчивым разбором, обёртки свойств, result builders и права доступа, пакеты параметров и некопируемые одноразовые токены, зависимости как значения и тесты свойств, async/await с отменой и таймаутом, акторы, повторный вход и Mutex, AsyncStream и рассылка подписчикам, группы задач с ограничением и TaskLocal, раскладка памяти и разбор бинарного прайса, сетевой клиент с URLProtocol, problem+json, повторами и ETag, атомарная запись и миграция файлов, однонаправленная архитектура с эффектами, Observation, кэш с TTL и stale-while-revalidate, офлайн-очередь с идемпотентностью, Swift Regex для банковских SMS, Decimal, часовые пояса и слоты доставки, куча и слияние потоков, логи с маскированием и итоговая синхронизация заказов между устройствами. Каждое решение компилируется в режиме Swift 6 с -warnings-as-errors, многопоточный код проверяется ThreadSanitizer, и решение выводит all checks passed.',
    '30 days of Swift 6 in strict concurrency mode on shop problems: money and a copy-on-write cart, repositories with associated types and conditional conformances, some and any, enum state machines and typed throws, a custom lazy paged Sequence and a ring buffer, ARC, weak references and leak hunting, Unicode strings, normalisation and transliteration for slugs, Codable with migrations and resilient decoding, property wrappers, result builders and access control, parameter packs and noncopyable single-use tokens, dependencies as values and property tests, async/await with cancellation and timeouts, actors, reentrancy and Mutex, AsyncStream and broadcasting, task groups with limits and TaskLocal, memory layout and parsing a binary price file, a network client with URLProtocol, problem+json, retries and ETag, atomic writes and file migration, unidirectional architecture with effects, Observation, a cache with TTL and stale-while-revalidate, an offline queue with idempotency, Swift Regex for bank SMS, Decimal, time zones and delivery slots, a heap and stream merging, logs with redaction, and a capstone syncing orders across devices. Every solution compiles in Swift 6 mode with -warnings-as-errors, concurrent code is checked with ThreadSanitizer, and each solution prints all checks passed.',
    '30 рӯзи Swift 6 дар реҷаи қатъии мувозигӣ дар масъалаҳои мағоза: пул ва сабад бо нусхабардорӣ ҳангоми навиштан, анборҳо бо навъҳои вобаста ва мувофиқатҳои шартӣ, some ва any, мошинҳои ҳолат дар шуморишҳо ва хатоҳои навъбандишуда, Sequence-и танбали саҳифагии худӣ ва буфери ҳалқавӣ, ARC, истинодҳои заиф ва ҷустуҷӯи ихроҷҳо, сатрҳои Unicode, муқарраркунӣ ва транслитератсия барои slug, Codable бо муҳоҷиратҳо ва таҳлили устувор, печонакҳои хосиятҳо, result builders ва ҳуқуқи дастрасӣ, бастаҳои параметрҳо ва токенҳои якдафъаинаи ғайринусхашаванда, вобастагиҳо ҳамчун қиматҳо ва тестҳои хосиятҳо, async/await бо бекоркунӣ ва таймаут, акторҳо, вуруди такрорӣ ва Mutex, AsyncStream ва фиристонидан ба обуначиён, гурӯҳҳои вазифаҳо бо маҳдудият ва TaskLocal, ҷойгиршавии хотира ва таҳлили прайси бинарӣ, мизоҷи шабакавӣ бо URLProtocol, problem+json, такрорҳо ва ETag, навиштани атомарӣ ва муҳоҷирати файлҳо, меъмории яктарафа бо эффектҳо, Observation, кэш бо TTL ва stale-while-revalidate, навбати офлайн бо идемпотентӣ, Swift Regex барои SMS-ҳои бонкӣ, Decimal, минтақаҳои вақт ва слотҳои расонидан, тӯда ва якҷоякунии ҷараёнҳо, логҳо бо пинҳонкунӣ ва ҳамоҳангсозии ниҳоии фармоишҳо байни дастгоҳҳо. Ҳар ҳал дар реҷаи Swift 6 бо -warnings-as-errors компилятсия мешавад, коди бисёрҷараёна бо ThreadSanitizer санҷида мешавад, ва ҳал all checks passed-ро чоп мекунад.',
  ),
  'bash-advanced': text(
    'За 30 дней соберёте на Bash 5 отчёт по кассам Душанбе и Худжанда. Разберёте строки заказов, отделите ошибки от данных, проверите фоновые задачи и научитесь считать выручку в дирамах без повторных оплат.',
    'Build a Bash 5 till report for Dushanbe and Khujand in 30 days. Parse orders, separate diagnostics from data, check background jobs and total dirams without counting a payment twice.',
    'Дар 30 рӯз бо Bash 5 барои хазинаҳои Душанбе ва Хуҷанд ҳисобот месозед. Сатрҳои фармоишро мехонед, хатоҳоро аз маълумот ҷудо мекунед, кори равандҳои заминавиро месанҷед ва ҳар пардохтро танҳо як бор ба даромад зам мекунед.',
  ),
};
