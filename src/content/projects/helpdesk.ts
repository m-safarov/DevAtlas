type ChapterLocale = "en" | "ru" | "tg";

type ChapterContent = {
  title: string;
  outcome: string;
  sections: { title: string; body: string }[];
  checks: string[];
  hint: string;
};

type HelpdeskChapter = {
  id: string;
  plan: "start" | "ultra";
  minutes: number;
  content: Record<ChapterLocale, ChapterContent>;
  example: { file: string; code: string };
};

export const HELPDESK_CHAPTERS = [
  {
    id: "brief",
    plan: "start",
    minutes: 35,
    content: {
      en: {
        title: "Start with a ticket and a working app",
        outcome: "Run the starter and turn a support request into a small deliverable with a testable outcome.",
        sections: [
          {
            title: "Read the customer's request",
            body: "A support agent reports that requests disappear in chat and teammates cannot see what has already been handled. Your first release gives an authenticated user a private board where they can create a ticket and move it through Open, In progress and Closed. Write down one scenario in the form Given / When / Then. For example, given a signed-in user with no tickets, when they submit a valid title, then the new ticket appears as Open and remains after a reload.",
          },
          {
            title: "Run the starter and inspect the boundary",
            body: "Extract the starter, install Node 22 or later, run npm install, then npm run dev. Open http://localhost:3000 and GET /api/tickets. The two routes intentionally share sample data. Identify id, title, status, owner_id and created_at in the response. Open the Network tab and locate the status code, content type and response body for the API address.",
          },
          {
            title: "Prepare your first pull request",
            body: "Write docs/brief.md with the actor, one user story, acceptance checks and a small scope. Start with create, list and change status. Capture the local smoke output and open a PR from a feature branch through your Git host. Include the checks you ran and one open decision, such as whether a closed ticket may reopen.",
          },
        ],
        checks: [
          "GET /api/tickets returns 200 and at least one fixture with the five documented fields.",
          "docs/brief.md contains a user story and at least three checks that a reviewer can repeat.",
          "The first PR includes the exact local command and its result.",
        ],
        hint: "Trace one fixture from the repository to /api/tickets before changing the UI. The smoke example uses Node’s built-in fetch and assert modules, so a teammate can run it without another dependency.",
      },
      ru: {
        title: "От заявки к первому работающему приложению",
        outcome: "Запустите стартер и превратите запрос поддержки в небольшую задачу с проверяемым результатом.",
        sections: [
          {
            title: "Прочитайте запрос клиента",
            body: "Агент поддержки сообщает, что заявки теряются в чате, а коллеги не знают, что уже обработано. Первая версия даёт авторизованному пользователю личную доску. Он создаёт заявку и переводит её между Open, In progress и Closed. Запишите сценарий в формате «Дано / Когда / Тогда». Например, когда пользователь с пустой доской отправляет корректный заголовок, заявка появляется в Open и остаётся после обновления страницы.",
          },
          {
            title: "Запустите стартер и проверьте API",
            body: "Распакуйте стартер, установите Node 22 или новее, выполните npm install и npm run dev. Откройте http://localhost:3000 и GET /api/tickets. Обе страницы используют учебные данные. Найдите в ответе id, title, status, owner_id и created_at. Во вкладке Network посмотрите код ответа, тип содержимого и тело API-запроса.",
          },
          {
            title: "Подготовьте первый pull request",
            body: "Создайте docs/brief.md с ролью пользователя, одной историей, критериями приёмки и границами работы. Начните с создания заявки, списка и смены статуса. Сохраните вывод локальной проверки и откройте PR из ветки задачи. Укажите проверенные сценарии и один открытый вопрос, например возможность заново открыть закрытую заявку.",
          },
        ],
        checks: [
          "GET /api/tickets возвращает 200 и хотя бы одну учебную заявку со всеми пятью полями.",
          "В docs/brief.md есть история пользователя и минимум три воспроизводимых критерия.",
          "В первом PR указаны точная команда проверки и её результат.",
        ],
        hint: "Проследите путь одной учебной заявки из репозитория до /api/tickets перед изменением интерфейса. В примере используются встроенные fetch и assert, поэтому проверку можно повторить без новой зависимости.",
      },
      tg: {
        title: "Аз дархости муштарӣ то барномаи корӣ",
        outcome: "Starter-ро ба кор дароред ва аз дархости муштарӣ вазифае созед, ки натиҷаашро санҷидан мумкин аст.",
        sections: [
          {
            title: "Дархости муштариро хонед",
            body: "Корманди дастгирӣ мегӯяд, ки дархостҳо дар чат гум мешаванд ва ҳамкорон намедонанд, кадомаш ҳал шудааст. Дар версияи аввал корбари воридшуда тахтаи шахсӣ дорад. Ӯ тикет месозад ва онро аз Open ба In progress ё Closed мегузаронад. Як ҳолатро бо «Фарз мекунем / Вақте ки / Пас» нависед. Масалан, пас аз фиристодани сарлавҳаи дуруст тикет дар Open пайдо мешавад ва баъди reload мемонад.",
          },
          {
            title: "Starter ва API-ро санҷед",
            body: "Starter-ро кушоед, Node 22 ё навтар насб кунед ва npm install, баъд npm run dev-ро иҷро кунед. http://localhost:3000 ва GET /api/tickets-ро кушоед. Ҳар ду суроға маълумоти омӯзиширо истифода мебаранд. Дар ҷавоб id, title, status, owner_id ва created_at-ро ёбед. Дар Network коди ҷавоб, навъи маълумот ва JSON-ро бинед.",
          },
          {
            title: "Pull request-и аввалро тайёр кунед",
            body: "Дар docs/brief.md нақши корбар, як сенария, шартҳои қабул ва ҳудуди корро нависед. Аввал сохтан, рӯйхат ва тағйири ҳолати тикет кофист. Натиҷаи санҷиши маҳаллиро сабт кунед ва аз branch-и вазифа PR кушоед. Санҷишҳои иҷрошуда ва як қарорро нишон диҳед, масалан оё тикети пӯшидаро боз кушодан мумкин аст.",
          },
        ],
        checks: [
          "GET /api/tickets ҷавоби 200 ва ақаллан як тикети намунавии дорои панҷ майдон медиҳад.",
          "docs/brief.md як сенарияи корбар ва ҳадди ақал се шарти санҷишшаванда дорад.",
          "Дар PR-и аввал фармони дақиқи санҷиш ва натиҷаи он навишта шудааст.",
        ],
        hint: "Пеш аз тағйири интерфейс роҳи як тикетро аз файл то /api/tickets пайгирӣ кунед. Намуна fetch ва assert-и худи Node-ро истифода мебарад.",
      },
    },
    example: {
      file: "scripts/check-starter.mjs",
      code: `import assert from "node:assert/strict";

const base = process.argv[2] ?? "http://localhost:3000";
const response = await fetch(new URL("/api/tickets", base));
assert.equal(response.status, 200);
assert.match(response.headers.get("content-type") ?? "", /application\\/json/);

const { tickets } = await response.json();
assert.ok(Array.isArray(tickets) && tickets.length > 0);

for (const ticket of tickets) {
  assert.equal(typeof ticket.id, "string");
  assert.ok(ticket.title.trim());
  assert.ok(["open", "in_progress", "closed"].includes(ticket.status));
  assert.equal(typeof ticket.owner_id, "string");
  assert.ok(Number.isFinite(Date.parse(ticket.created_at)));
}

console.log("Starter check passed:", tickets.length, "tickets");`,
    },
  },
  {
    id: "board",
    plan: "start",
    minutes: 55,
    content: {
      en: {
        title: "Build an accessible ticket board",
        outcome: "Render three ticket columns with visible loading, error and empty states.",
        sections: [
          {
            title: "Keep order and status explicit",
            body: "Create app/ticket-board.tsx as a client component and import TicketBoard from \"./ticket-board\" in app/page.tsx. Replace the starter’s static fixture list with <TicketBoard /> and let it read the same fixtures through GET /api/tickets. Define the three supported statuses in a fixed array and group tickets by status. Keep the server’s ticket id as the React key. Use a descriptive heading and a list in each column, then test with keyboard navigation at mobile width.",
          },
          {
            title: "Design for missing data",
            body: "Start with a loading status. Show an error and a Retry button for a failed request, and a short empty message for a healthy column with zero cards. Disable retries while a request is in flight. Test the empty state by filtering a column to no matching tickets and simulate a dropped connection with the browser network controls.",
          },
          {
            title: "Read the moving parts",
            body: "Build a create form with a visible label, then wire its submit handler to POST in the next chapter. Put the label and input in one row or stack them on a narrow display. Keep the draft title when saving fails. After a successful save, render the object returned by the server so the UI uses the persisted id and created_at.",
          },
        ],
        checks: [
          "A ticket is displayed exactly once, in the correct status column.",
          "A non-2xx response shows an error with a retry action, while an empty column still has its heading.",
          "At 360 px the board remains readable and the form can be completed using a keyboard.",
        ],
        hint: "Keep the three possible statuses in a tuple so labels and grouping use the same keys. Wire Retry to the same load function as the initial fetch. Abort requests when the effect is cleaned up, especially during React’s development checks.",
      },
      ru: {
        title: "Доступная доска заявок",
        outcome: "Соберите три колонки заявки и предусмотрите загрузку, ошибку и пустое состояние.",
        sections: [
          {
            title: "Задайте порядок колонок и статусы",
            body: "Создайте клиентский компонент app/ticket-board.tsx и импортируйте TicketBoard из \"./ticket-board\" в app/page.tsx. Замените статический список стартера на <TicketBoard />. Компонент получает те же учебные заявки через GET /api/tickets. Задайте три статуса в массиве с фиксированным порядком и распределите заявки по колонкам. Для React key используйте id с сервера. Добавьте заголовок и список в каждой колонке, затем проверьте клавиатуру на узком экране.",
          },
          {
            title: "Учтите отсутствие данных",
            body: "Во время загрузки показывайте статус. При ошибке запроса показывайте сообщение и кнопку повтора, а при успешном пустом ответе — пояснение в колонке. Отключайте повтор во время запроса. Проверьте пустую колонку на данных без совпадений, а ошибку соединения — через настройки сети в браузере.",
          },
          {
            title: "Подготовьте форму создания",
            body: "Добавьте форму с видимой подписью поля и подключите POST в следующей главе. На узком экране расположите подпись и поле друг под другом. Сохраните введённый заголовок при ошибке. После успешного сохранения отобразите объект из ответа сервера — он содержит сохранённые id и created_at.",
          },
        ],
        checks: [
          "Каждая заявка отображается один раз, в колонке своего статуса.",
          "При ответе с ошибкой есть сообщение и повтор, а у пустой колонки остаётся заголовок.",
          "На 360 px доску удобно читать, а форму можно заполнить клавиатурой.",
        ],
        hint: "Храните статусы в одном кортеже и используйте его для подписей и группировки. Для первого запроса и повтора подходит одна функция. Отменяйте запрос при очистке эффекта, в том числе при проверках React в режиме разработки.",
      },
      tg: {
        title: "Тахтаи тикетҳо барои ҳама дастрас",
        outcome: "Се сутуни тикетҳо созед ва ҳолатҳои боркунӣ, хато ва рӯйхати холиро нишон диҳед.",
        sections: [
          {
            title: "Тартиби сутунҳо ва ҳолатҳоро муайян кунед",
            body: "Компоненти клиентии app/ticket-board.tsx созед ва TicketBoard-ро аз \"./ticket-board\" ба app/page.tsx import кунед. Рӯйхати статикии starter-ро бо <TicketBoard /> иваз кунед. Компонент ҳамон тикетҳои омӯзиширо аз GET /api/tickets мегирад. Се ҳолатро бо тартиби муайян дар массив гузоред ва тикетҳоро аз рӯи он ҷудо кунед. Барои key аз id-и сервер истифода баред. Ба ҳар сутун сарлавҳа ва рӯйхат диҳед. Дар экрани борик бо клавиатура санҷед.",
          },
          {
            title: "Ҳолати бе маълумотро нишон диҳед",
            body: "Ҳангоми боркунӣ паём нишон диҳед. Барои хатои шабака тугмаи такрор ва барои сутуни холии солим матни кӯтоҳ гузоред. То анҷоми дархост такрорро хомӯш кунед. Сутуни холиро бо маълумоти бе мувофиқат санҷед ва шабакаро дар абзори браузер муваққатан қатъ кунед.",
          },
          {
            title: "Формаи сохтани тикетро тайёр кунед",
            body: "Формаи дорои label-и намоён созед. POST-ро дар боби навбатӣ пайваст мекунед. Дар экрани борик label ва input-ро зери ҳам гузоред. Агар сабт хато диҳад, сарлавҳаи воридкардаи корбарро нигоҳ доред. Пас аз сабти муваффақ объекти ҷавоби серверро нишон диҳед, чун id ва created_at-и сабтшударо дорад.",
          },
        ],
        checks: [
          "Ҳар тикет як бор ва дар сутуни ҳолати худаш намоиш дода мешавад.",
          "Ҳангоми ҷавоби хато паём ва имкони такрор ҳаст ва сутуни холӣ сарлавҳа дорад.",
          "Дар паҳноии 360 px тахта хонданбоб аст ва формаро бо клавиатура пур кардан мумкин.",
        ],
        hint: "Ҳолатҳоро дар як tuple нигоҳ доред, то номи сутунҳо ва ҷудокунии тикетҳо аз як манбаъ бошанд. Боркунии аввал ва Retry аз як функсия истифода кунанд. Ҳангоми cleanup-и effect дархостро бекор кунед.",
      },
    },
    example: {
      file: "app/ticket-board.tsx",
      code: `"use client";

import { useEffect, useState } from "react";

const columns = [
  ["open", "Open"],
  ["in_progress", "In progress"],
  ["closed", "Closed"],
] as const;
type Status = (typeof columns)[number][0];
type Ticket = { id: string; title: string; status: Status };

export default function TicketBoard() {
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/tickets", { signal: controller.signal });
        if (!response.ok) throw new Error("Ticket load failed");
        const { tickets } = await response.json();
        setTickets(tickets);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    void load();
    return () => controller.abort();
  }, [attempt]);

  if (failed) {
    return (
      <>
        <p role="alert">Could not load tickets.</p>
        <button type="button" onClick={() => {
          setFailed(false);
          setAttempt((value) => value + 1);
        }}>Retry</button>
      </>
    );
  }

  if (!tickets) return <p role="status">Loading tickets…</p>;

  return columns.map(([status, label]) => {
    const items = tickets.filter((ticket) => ticket.status === status);
    return (
      <section key={status} aria-labelledby={status}>
        <h2 id={status}>{label}</h2>
        {items.length ? (
          <ul>{items.map((ticket) => <li key={ticket.id}>{ticket.title}</li>)}</ul>
        ) : <p>No tickets.</p>}
      </section>
    );
  });
}`,
    },
  },
  {
    id: "api",
    plan: "start",
    minutes: 65,
    content: {
      en: {
        title: "Give the board a real HTTP contract",
        outcome: "Implement the create route and show the distinction between a valid request, invalid content and a failed save.",
        sections: [
          {
            title: "Agree on method, data and result",
            body: "Keep GET /api/tickets as a list. Add POST /api/tickets for creating a ticket with a JSON body such as {\"title\":\"Reset a password\"}. The server chooses id, status and created_at. Respond with 201 and the new row as {ticket}. When you add PATCH /api/tickets/{id}, use 200 for an accepted update, 400 for an invalid status and 404 when the row is absent.",
          },
          {
            title: "Validate at the route boundary",
            body: "Wrap JSON parsing so malformed JSON yields 400. Accept a trimmed title with 3 to 120 characters and give a short, actionable error for invalid input. Set every new ticket to open. Try payloads with a numeric title, spaces only and an extra status. Verify the server refuses the invalid title and does not use a client-supplied status.",
          },
          {
            title: "Connect the form locally",
            body: "Add a pending label and disable repeat submissions while POST is in flight. On 201 put the returned ticket in Open and reset the field. Start with a temporary in-process array to exercise the contract on localhost. The next chapter replaces it with PostgreSQL. Keep the temporary version private because it uses a fixture identity.",
          },
        ],
        checks: [
          "Valid JSON returns 201, a generated id and status open, and the board renders that ticket.",
          "Malformed JSON and titles outside the documented bounds return 400.",
          "The form keeps its input and shows the error when the request fails.",
        ],
        hint: "Apply the same helper to title data from every caller. In this example the private prototype uses a copy of the seed array. Import Ticket from lib/tickets if you prefer to share the whole type.",
      },
      ru: {
        title: "HTTP-контракт доски заявок",
        outcome: "Реализуйте создание заявки и обработайте успешный запрос, неверные данные и сбой сохранения.",
        sections: [
          {
            title: "Определите метод, данные и ответ",
            body: "Оставьте GET /api/tickets для списка. Добавьте POST /api/tickets для JSON вида {\"title\":\"Reset a password\"}. Сервер назначает id, статус и created_at. Ответ — 201 и объект {ticket}. Для PATCH /api/tickets/{id} используйте 200 при успешном обновлении, 400 при неверном статусе и 404, если заявки нет.",
          },
          {
            title: "Проверьте входные данные на сервере",
            body: "Перехватите ошибку чтения JSON и верните 400. Принимайте строку длиной от 3 до 120 символов после trim и объясняйте, что исправить. Новая заявка получает open. Проверьте числовой заголовок, пробелы без текста и лишний status. Сервер отклоняет неверный заголовок и самостоятельно назначает статус.",
          },
          {
            title: "Подключите форму на своём компьютере",
            body: "Во время POST показывайте сохранение и отключайте повторную отправку. После 201 добавьте возвращённую заявку в Open и очистите поле. Для проверки HTTP-контракта начните с временного массива в памяти процесса. В следующей главе он заменяется PostgreSQL. Держите временную версию на localhost, поскольку в ней используется учебный владелец.",
          },
        ],
        checks: [
          "Корректный JSON возвращает 201, созданный id и open, после чего заявка видна на доске.",
          "Некорректный JSON и заголовки вне диапазона дают 400.",
          "При сбое форма сохраняет заголовок и показывает ошибку.",
        ],
        hint: "Выделите обработку заголовка в одну и ту же проверку для всех вызовов. Для локального примера достаточно копии массива из стартера. Тип Ticket можно импортировать из lib/tickets.",
      },
      tg: {
        title: "Қоидаи HTTP барои тахтаи тикетҳо",
        outcome: "Роҳи сохтани тикетро созед ва ҷавоби муваффақ, маълумоти нодуруст ва хатои сабтро коркард кунед.",
        sections: [
          {
            title: "Метод, маълумот ва ҷавобро муайян кунед",
            body: "GET /api/tickets барои рӯйхат мемонад. Барои сохтани тикет POST /api/tickets бо JSON-и монанди {\"title\":\"Reset a password\"} илова кунед. Сервер id, status ва created_at-ро медиҳад. Ҷавоб 201 ва объекти {ticket} дорад. Барои PATCH /api/tickets/{id} ҳангоми муваффақият 200, барои status-и нодуруст 400 ва барои тикети набуда 404 истифода баред.",
          },
          {
            title: "Маълумоти воридшударо дар сервер санҷед",
            body: "Хатои хондани JSON-ро гиред ва 400 ҷавоб диҳед. Сарлавҳаро trim кунед ва аз 3 то 120 аломат қабул кунед. Ба ҳар тикети нав open гузоред. Бо сарлавҳаи рақамӣ, фосилаҳои холӣ ва status-и иловагӣ санҷед. Сервер сарлавҳаи нодурустро рад мекунад ва status-ро худаш интихоб мекунад.",
          },
          {
            title: "Формаро дар компютери худ пайваст кунед",
            body: "То анҷоми POST ҳолати сабтро нишон диҳед ва фиристодани такрориро бандед. Пас аз 201 тикети ҷавобро ба Open гузоред ва input-ро тоза кунед. Барои санҷиши API дар аввал массиви муваққатӣ истифода баред. Дар боби оянда онро бо PostgreSQL иваз мекунед. Версияи муваққатӣ дар localhost мемонад, зеро соҳиби тикет намунавӣ аст.",
          },
        ],
        checks: [
          "Дархости дуруст 201, id-и нав ва open медиҳад ва тикет дар тахта пайдо мешавад.",
          "JSON-и вайрон ё сарлавҳаи кӯтоҳ ё дароз 400 медиҳад.",
          "Ҳангоми хато форма матни воридшударо нигоҳ медорад ва паём нишон медиҳад.",
        ],
        hint: "Санҷиши сарлавҳаро дар як ҷой нависед. Намуна аз нусхаи массиви маълумоти омӯзишӣ истифода мекунад. Агар лозим бошад, навъи Ticket-ро аз lib/tickets гиред.",
      },
    },
    example: {
      file: "app/api/tickets/route.ts",
      code: `import { randomUUID } from "node:crypto";
import { fixtureTickets } from "../../../lib/tickets";

const tickets = [...fixtureTickets];

export async function GET() {
  return Response.json({ tickets });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  if (title.length < 3 || title.length > 120) {
    return Response.json({ error: "Use a title with 3 to 120 characters." }, { status: 400 });
  }

  const ticket = {
    id: randomUUID(),
    title,
    status: "open" as const,
    owner_id: fixtureTickets[0].owner_id,
    created_at: new Date().toISOString(),
  };
  tickets.unshift(ticket);

  return Response.json({ ticket }, { status: 201 });
}`,
    },
  },
  {
    id: "database",
    plan: "start",
    minutes: 90,
    content: {
      en: {
        title: "Persist tickets in PostgreSQL",
        outcome: "Replace the temporary array with a database and prove that a created ticket survives an application restart.",
        sections: [
          {
            title: "Apply the initial schema",
            body: "Follow the PostgreSQL setup in the starter README with PostgreSQL 15 or newer. Open psql -h localhost -U postgres -d postgres as a local administrator. Run CREATE ROLE helpdesk_app LOGIN; then set its password at the interactive \\password helpdesk_app prompt. Run CREATE DATABASE devatlas_helpdesk OWNER helpdesk_app; and leave psql with \\q. From the starter folder run psql -h localhost -U helpdesk_app -d devatlas_helpdesk -v ON_ERROR_STOP=1 -f sql/001-tickets.sql. Set DATABASE_URL=postgresql://helpdesk_app:URL_ENCODED_PASSWORD@localhost:5432/devatlas_helpdesk in .env.local with the role’s percent-encoded password. Read the primary key, status constraint and owner index. Install pg and its types with npm install pg and npm install -D @types/pg. Keep the connection string in server code and out of Git.",
          },
          {
            title: "Implement reads and writes",
            body: "Add a server-side Pool using DATABASE_URL. Copy the list and insert queries from the example and call them in the GET and POST handlers. Keep the temporary fixture owner for the local database step. RETURNING supplies the exact row shape for the existing UI, while $1 and $2 keep values separate from SQL syntax.",
          },
          {
            title: "Verify data and failure cases",
            body: "Create a ticket through the board, note its id and restart npm run dev. Confirm it remains on the board and in psql. Try a direct local insert with an invalid status and verify the database constraint rejects it. Stop the database briefly and make the API return a generic 503 with diagnostic details restricted to server logs.",
          },
        ],
        checks: [
          "A ticket created from the UI has the same id after restarting Next.js.",
          "PostgreSQL rejects a status outside open, in_progress and closed.",
          "GET and POST expose a generic error when the database is down and no connection string appears in the browser or repository.",
        ],
        hint: "Use one pool per server process and reuse it from the route handlers. A database timestamp is a Date in node-postgres by default, and Response.json serializes it to ISO text. Compare that response to the original fixture before modifying the board.",
      },
      ru: {
        title: "Хранение заявок в PostgreSQL",
        outcome: "Замените временный массив базой данных и убедитесь, что заявка переживает перезапуск приложения.",
        sections: [
          {
            title: "Примените начальную схему",
            body: "Следуйте разделу PostgreSQL в README стартера. Нужен PostgreSQL 15 или новее. Подключитесь локальным администратором через psql -h localhost -U postgres -d postgres. Выполните CREATE ROLE helpdesk_app LOGIN; и задайте пароль по запросу команды \\password helpdesk_app. Выполните CREATE DATABASE devatlas_helpdesk OWNER helpdesk_app; и выйдите командой \\q. Из папки стартера выполните psql -h localhost -U helpdesk_app -d devatlas_helpdesk -v ON_ERROR_STOP=1 -f sql/001-tickets.sql. Укажите DATABASE_URL=postgresql://helpdesk_app:URL_ENCODED_PASSWORD@localhost:5432/devatlas_helpdesk в .env.local, подставив пароль роли в кодировке URL. Изучите первичный ключ, ограничение статуса и индекс владельца. Установите pg и типы командами npm install pg и npm install -D @types/pg. Храните строку подключения в серверной части вне Git.",
          },
          {
            title: "Реализуйте чтение и запись",
            body: "Создайте серверный Pool на основе DATABASE_URL. Подключите запросы из примера к GET и POST. На локальном этапе используйте владельца из учебных данных. RETURNING возвращает строку в формате интерфейса, а $1 и $2 передают значения отдельно от синтаксиса SQL.",
          },
          {
            title: "Проверьте сохранение и сбой",
            body: "Создайте заявку через доску, запишите id и перезапустите npm run dev. Убедитесь, что заявка есть на доске и в psql. Попробуйте локальную вставку с недопустимым статусом и проверьте, что база её отклоняет. Временно остановите базу. API должен вернуть общее сообщение 503, а подробности диагностики остаются в серверном журнале.",
          },
        ],
        checks: [
          "При перезапуске Next.js заявка из формы сохраняет тот же id.",
          "PostgreSQL отклоняет статус вне open, in_progress и closed.",
          "GET и POST показывают безопасное сообщение при сбое. Строки подключения нет в браузере и репозитории.",
        ],
        hint: "Переиспользуйте один Pool в обработчиках одного серверного процесса. node-postgres возвращает временную метку как Date, а Response.json сериализует её в ISO. Сравните ответ с первоначальным образцом до изменений на доске.",
      },
      tg: {
        title: "Нигоҳдории тикетҳо дар PostgreSQL",
        outcome: "Массиви муваққатиро бо база иваз кунед ва нишон диҳед, ки баъди аз нав кор даровардани барнома тикет мемонад.",
        sections: [
          {
            title: "Сохтори аввали базаро гузоред",
            body: "Қисми PostgreSQL-и README-и starter-ро истифода баред. PostgreSQL 15 ё навтар лозим аст. Бо role-и администратори маҳаллӣ psql -h localhost -U postgres -d postgres-ро иҷро кунед. Бо CREATE ROLE helpdesk_app LOGIN; role созед ва бо дархости \\password helpdesk_app парол гузоред. CREATE DATABASE devatlas_helpdesk OWNER helpdesk_app; иҷро кунед ва бо \\q бароед. Аз ҷузвдони starter фармони psql -h localhost -U helpdesk_app -d devatlas_helpdesk -v ON_ERROR_STOP=1 -f sql/001-tickets.sql-ро иҷро кунед. Дар .env.local DATABASE_URL=postgresql://helpdesk_app:URL_ENCODED_PASSWORD@localhost:5432/devatlas_helpdesk гузоред ва ба ҷойи URL_ENCODED_PASSWORD пароли role-ро дар формати URL нависед. Primary key, маҳдудияти status ва индекси соҳибро бинед. npm install pg ва npm install -D @types/pg-ро иҷро кунед. Суроғаи пайвастшавӣ танҳо дар сервер ва берун аз Git мемонад.",
          },
          {
            title: "Хондан ва сабтро пайваст кунед",
            body: "Дар сервер бо DATABASE_URL як Pool созед. Дархостҳои хондану сабти намунаро дар GET ва POST истифода баред. Барои марҳилаи маҳаллӣ соҳиби тикети омӯзиширо муваққатан истифода баред. RETURNING сабтро дар шакли барои интерфейс шинос медиҳад. $1 ва $2 қиматҳоро аз матни SQL ҷудо мекунанд.",
          },
          {
            title: "Сабт ва хатои базаро санҷед",
            body: "Аз тахта тикет созед, id-ро нигоҳ доред ва npm run dev-ро аз нав ба кор андозед. Тикетро дар тахта ва дар psql бинед. Дар базаи маҳаллӣ бо status-и нодуруст сабт кунед ва рад шудани онро бинед. Базаро муваққатан хомӯш кунед. API бояд 503 бо паёми одӣ диҳад. Тафсилот дар журнали сервер мемонад.",
          },
        ],
        checks: [
          "Тикети аз форма сохташуда пас аз restart ҳамон id-ро дорад.",
          "PostgreSQL status-и берун аз open, in_progress ва closed-ро рад мекунад.",
          "Ҳангоми қатъи база GET ва POST паёми умумӣ медиҳанд. Суроғаи пайвастшавӣ дар браузер ё Git нест.",
        ],
        hint: "Барои ҳар процесси сервер як Pool истифода кунед. node-postgres вақти сабтро одатан ҳамчун Date мехонад ва Response.json онро ба ISO табдил медиҳад. Пеш аз тағйири тахта ҷавоби навро бо ҷавоби намунавӣ муқоиса кунед.",
      },
    },
    example: {
      file: "lib/db.ts",
      code: `import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Set DATABASE_URL to use Helpdesk.");

export const pool = new Pool({ connectionString });

export async function listTickets() {
  const result = await pool.query(
    "SELECT id, title, status, owner_id, created_at FROM tickets ORDER BY created_at DESC, id DESC",
  );
  return result.rows;
}

export async function createTicket(title: string, ownerId: string) {
  const result = await pool.query(
    "INSERT INTO tickets (title, owner_id) VALUES ($1, $2) RETURNING id, title, status, owner_id, created_at",
    [title, ownerId],
  );
  return result.rows[0];
}`,
    },
  },
  {
    id: "ownership",
    plan: "start",
    minutes: 100,
    content: {
      en: {
        title: "Sign in and enforce ticket ownership",
        outcome: "Give each user a private board and prove that a valid session cannot change someone else’s ticket.",
        sections: [
          {
            title: "Set up sessions with two test users",
            body: "Install better-auth. In lib/auth.ts, configure betterAuth with your pg Pool, emailAndPassword.enabled set to true, and advanced.database.generateId set to \"uuid\". Set BETTER_AUTH_SECRET and BETTER_AUTH_URL in .env.local and export auth. Follow the Better Auth Next.js setup to mount toNextJsHandler(auth) under app/api/auth/[...all]/route.ts. Load the variables from .env.local into your shell, keeping the same DATABASE_URL for helpdesk_app, then run npx auth@latest migrate --config ./lib/auth.ts. In a /sign-in client page, call createAuthClient from better-auth/react, then use signUp.email with name, email and password to create two disposable users. Use signIn.email with email and password to enter each session.",
          },
          {
            title: "Restrict reads, writes and the page itself",
            body: "Use auth.api.getSession with the request headers. For GET, add WHERE owner_id = $1 with session.user.id. For POST, pass the session user id as the owner. On PATCH, validate the id and status and put both id and owner_id in the same UPDATE predicate. Return 401 before querying tickets for absent sessions. Show a sign-in link to guests on app/page.tsx and render the board after sign-in. Filter any server-rendered ticket data by owner as well. Add a labeled status select to each card. Send PATCH to /api/tickets/{id} when the selection changes. Disable the control during the save, move the card using the returned ticket on success and keep the old status on error.",
          },
          {
            title: "Verify access with two real sessions",
            body: "Assign one local starter fixture to each test user or have both create a ticket from the board. Open two separate browser profiles. Verify that neither list contains the other ticket. Attempt the update of a foreign fixture using the authenticated client’s normal API request and verify it returns 404 without changing the other user’s record. Sign out and check that the list returns 401.",
          },
          {
            title: "Review the trust boundary",
            body: "Add a same-origin check to both POST and PATCH before reading the body. Use BETTER_AUTH_URL and the browser’s Origin header. Include tests for anonymous, wrong owner and rightful owner. Store one reason for using 404 for both missing and foreign records in the PR description.",
          },
        ],
        checks: [
          "Anonymous GET, POST and PATCH return 401 and never include a ticket body.",
          "Each test user reads and updates their own ticket, while a cross-account update returns 404 and leaves the row intact.",
          "Third-party origins cannot send accepted board mutations.",
        ],
        hint: "Treat the session id as the only trusted owner and use RETURNING to distinguish success from zero updated rows. In App Router the dynamic route params object is awaited. Save the handler to the exact nested path in the example.",
      },
      ru: {
        title: "Вход и проверка владельца заявки",
        outcome: "Откройте личную доску каждому пользователю и проверьте, что его сессия не может менять чужие заявки.",
        sections: [
          {
            title: "Настройте сессии для двух тестовых пользователей",
            body: "Установите better-auth. В lib/auth.ts передайте в betterAuth ваш pg Pool и задайте emailAndPassword.enabled: true и advanced.database.generateId: \"uuid\". В .env.local укажите BETTER_AUTH_SECRET и BETTER_AUTH_URL, затем экспортируйте auth. По инструкции Better Auth для Next.js подключите toNextJsHandler(auth) в app/api/auth/[...all]/route.ts. Загрузите переменные из .env.local в окружение терминала, оставьте тот же DATABASE_URL роли helpdesk_app и выполните npx auth@latest migrate --config ./lib/auth.ts. В клиентской странице /sign-in используйте createAuthClient из better-auth/react. Создайте двух тестовых пользователей через signUp.email с name, email и password. Для входа вызывайте signIn.email с email и password.",
          },
          {
            title: "Ограничьте чтение, запись и данные страницы",
            body: "Вызовите auth.api.getSession с заголовками запроса. В GET добавьте WHERE owner_id = $1 на основе session.user.id. Для POST возьмите владельца из сессии. В PATCH проверьте id и статус, затем укажите id и owner_id в одном условии UPDATE. При отсутствии сессии возвращайте 401 до запроса к таблице заявок. Гостю на app/page.tsx покажите ссылку входа, а после входа — доску. Если заявки загружаются на сервере, ограничьте их владельцем и там. Добавьте к каждой карточке подписанное поле выбора статуса. При изменении отправьте PATCH на /api/tickets/{id}. На время запроса отключите поле. При успехе переместите карточку по данным ответа, а при ошибке сохраните предыдущий статус.",
          },
          {
            title: "Проверьте доступ в двух сессиях",
            body: "Назначьте тестовым пользователям по одной учебной заявке или создайте их через доску. Откройте два профиля браузера. Убедитесь, что чужая заявка отсутствует в каждом списке. Выполните запрос изменения чужой учебной заявки в сессии второго пользователя. Сервер должен вернуть 404, а статус заявки остаться прежним. Выйдите из аккаунта и проверьте 401 для списка.",
          },
          {
            title: "Проверьте границу доверия",
            body: "В POST и PATCH проверяйте источник запроса до чтения тела. Сравните Origin браузера с BETTER_AUTH_URL. Проверьте сценарии гостя, другого владельца и владельца заявки. Запишите в PR, почему отсутствующая и чужая заявки дают один и тот же 404.",
          },
        ],
        checks: [
          "Гостевые GET, POST и PATCH возвращают 401 без данных заявок.",
          "Каждый пользователь читает и меняет свою заявку. Запрос к чужой возвращает 404 без изменения строки.",
          "Запросы изменения с другого origin отклоняются.",
        ],
        hint: "Владельца берите из сессии. RETURNING показывает, что строка действительно обновилась. В App Router объект params динамического маршрута нужно ожидать через await. Сохраните обработчик в директорию из примера.",
      },
      tg: {
        title: "Воридшавӣ ва санҷиши соҳиби тикет",
        outcome: "Барои ҳар корбар тахтаи шахсӣ созед ва санҷед, ки session-и ӯ тикети каси дигарро тағйир дода наметавонад.",
        sections: [
          {
            title: "Session-ро бо ду корбари санҷишӣ танзим кунед",
            body: "better-auth-ро насб кунед. Дар lib/auth.ts ба betterAuth Pool-и pg, emailAndPassword.enabled: true ва advanced.database.generateId: \"uuid\" диҳед. Дар .env.local BETTER_AUTH_SECRET ва BETTER_AUTH_URL гузоред ва auth-ро export кунед. Мувофиқи дастури Better Auth барои Next.js, toNextJsHandler(auth)-ро дар app/api/auth/[...all]/route.ts пайваст кунед. Тағйирёбандаҳои .env.local-ро дар shell бор кунед, ҳамон DATABASE_URL-и helpdesk_app-ро нигоҳ доред ва npx auth@latest migrate --config ./lib/auth.ts-ро иҷро кунед. Дар саҳифаи клиентии /sign-in createAuthClient-ро аз better-auth/react гиред. Бо signUp.email ва майдонҳои name, email, password ду корбари санҷишӣ созед. Бо signIn.email, email ва password ворид шавед.",
          },
          {
            title: "Хондану тағйирро ба соҳиби тикет маҳдуд кунед",
            body: "auth.api.getSession-ро бо headers-и дархост иҷро кунед. Дар GET бо session.user.id шарти WHERE owner_id = $1 гузоред. Дар POST id-и соҳибро аз session гиред. Дар PATCH id ва status-ро санҷед ва id бо owner_id-ро дар як шарти UPDATE гузоред. Агар session нест, пеш аз хондани ҷадвали тикетҳо 401 баргардонед. Дар app/page.tsx ба меҳмон линк барои воридшавӣ ва баъди воридшавӣ тахтаро нишон диҳед. Агар тикетҳо дар сервер хонда шаванд, он ҷо ҳам аз рӯи соҳиб филтр кунед. Дар ҳар корт барои ҳолат select бо label гузоред. Ҳангоми иваз шудани интихоб PATCH ба /api/tickets/{id} фиристед. То анҷоми сабт select-ро ғайрифаъол кунед. Пас аз муваффақият кортро бо маълумоти ҷавоб кӯчонед ва ҳангоми хато ҳолати пешинаро нигоҳ доред.",
          },
          {
            title: "Дастрасиро бо ду session санҷед",
            body: "Ба ҳар корбари санҷишӣ як тикети намунавии маҳаллӣ диҳед ё бо тахта тикет созед. Дар ду профили браузер ворид шавед. Бинед, ки рӯйхати ҳар корбар тикети дигареро нишон намедиҳад. Дар session-и корбари дуюм барои тағйири тикети аввал дархост диҳед. Сервер 404 медиҳад ва status-и тикет пешина мемонад. Баъди баромадан аз аккаунт ҷавоби 401-ро санҷед.",
          },
          {
            title: "Ҳудуди эътимодро бинед",
            body: "Дар POST ва PATCH пеш аз хондани маълумот Origin-и браузерро бо BETTER_AUTH_URL санҷед. Ҳолатҳои меҳмон, соҳиби дигар ва соҳиби худи тикетро гузаред. Дар PR нависед, ки барои чӣ тикети набуда ва тикети бегона як ҷавоби 404 мегиранд.",
          },
        ],
        checks: [
          "Барои меҳмон GET, POST ва PATCH 401 медиҳанд ва маълумоти тикет намедиҳанд.",
          "Ҳар корбар тикети худашро мебинад ва иваз мекунад. Дархости тикети бегона 404 дода, тикет тағйир намеёбад.",
          "Дархостҳои тағйир аз origin-и дигар рад мешаванд.",
        ],
        hint: "Соҳибро аз session гиред. Аз RETURNING фаҳмидан мумкин аст, ки UPDATE воқеан сабтро тағйир дод. Дар App Router барои params-и роҳи динамикӣ await истифода баред. Файлро дар роҳи намуна гузоред.",
      },
    },
    example: {
      file: "app/api/tickets/[id]/route.ts",
      code: `import { auth } from "../../../../lib/auth";
import { pool } from "../../../../lib/db";

const statuses = ["open", "in_progress", "closed"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return Response.json({ error: "Sign in first." }, { status: 401 });

  const appUrl = process.env.BETTER_AUTH_URL;
  if (!appUrl || request.headers.get("origin") !== new URL(appUrl).origin) {
    return Response.json({ error: "Request origin rejected." }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (!uuid.test(id) || typeof status !== "string" || !statuses.includes(status)) {
    return Response.json({ error: "Valid id and status are required." }, { status: 400 });
  }

  const { rows } = await pool.query(
    "UPDATE tickets SET status = $1 WHERE id = $2 AND owner_id = $3 RETURNING id, title, status, owner_id, created_at",
    [status, id, session.user.id],
  );
  if (!rows[0]) return Response.json({ error: "Ticket not found." }, { status: 404 });

  return Response.json({ ticket: rows[0] });
}`,
    },
  },
  {
    id: "release",
    plan: "start",
    minutes: 75,
    content: {
      en: {
        title: "Ship and verify your first release",
        outcome: "Build, deploy and verify a preview with an independent database and a repeatable smoke check.",
        sections: [
          {
            title: "Rebuild from a clean checkout",
            body: "Commit package-lock.json and the PostgreSQL migrations. In a clean checkout run npm ci, npm run typecheck, and npm run build with the required environment variables. Run npm start and verify the board. Add those commands to your CI workflow. Keep any database URL used by CI confined to a disposable database.",
          },
          {
            title: "Configure a preview",
            body: "Deploy to a Node-capable preview host and create a separate PostgreSQL database. Set DATABASE_URL, BETTER_AUTH_SECRET and BETTER_AUTH_URL on the host, using the exact preview URL for the auth origin. Apply ticket and authentication migrations, create two disposable demo accounts and set emailAndPassword.disableSignUp after the accounts exist. Use synthetic ticket data on preview and send credentials privately to reviewers only.",
          },
          {
            title: "Run a smoke check and record the release",
            body: "Use the example against localhost and against the HTTPS preview. Set SMOKE_EMAIL and SMOKE_PASSWORD in the test process to exercise the authenticated list. Set SMOKE_TICKET_ID and SMOKE_FOREIGN_TICKET_ID to check that one known ticket appears and the other stays private. In the browser create a new ticket, change its status and reload as the owner. Add the commit, preview link, passing CI and a two-line rollback plan to docs/release.md.",
          },
        ],
        checks: [
          "A clean checkout builds and starts. The same change is green in CI.",
          "The preview homepage opens, the anonymous API returns 401 and the signed-in smoke sees only the expected ticket.",
          "The release note links the commit, CI and preview and documents an executable rollback procedure.",
        ],
        hint: "Run the smoke test against the exact commit’s preview. If localhost passes and preview fails, compare the auth origin, migration history and database logs. Keep auth cookies in process memory and include status codes in evidence.",
      },
      ru: {
        title: "Выпуск и проверка первой версии",
        outcome: "Соберите и разверните preview на отдельной базе, затем повторите короткую проверку локально и на хостинге.",
        sections: [
          {
            title: "Соберите приложение из чистой копии",
            body: "Добавьте в Git package-lock.json и миграции PostgreSQL. В чистой копии выполните npm ci, npm run typecheck и npm run build с нужным окружением. Запустите npm start и проверьте доску. Добавьте эти команды в CI. Строка подключения для CI должна вести к одноразовой базе.",
          },
          {
            title: "Подготовьте preview",
            body: "Разверните приложение на Node-хостинге и выделите отдельную PostgreSQL. На хосте задайте DATABASE_URL, BETTER_AUTH_SECRET и BETTER_AUTH_URL с точным адресом preview. Примените миграции заявок и авторизации, создайте два тестовых аккаунта, затем включите emailAndPassword.disableSignUp. Используйте искусственные заявки, а учётные данные передавайте ревьюерам приватно.",
          },
          {
            title: "Запустите проверку и запишите выпуск",
            body: "Выполните проверку из примера на localhost и на HTTPS-адресе preview. Задайте SMOKE_EMAIL и SMOKE_PASSWORD в окружении теста, чтобы проверить список после входа. Задайте SMOKE_TICKET_ID и SMOKE_FOREIGN_TICKET_ID, чтобы убедиться, что своя заявка видна, а чужая скрыта. В браузере создайте заявку, смените её статус и обновите страницу. Запишите в docs/release.md коммит, ссылку, статус CI и план отката.",
          },
        ],
        checks: [
          "Чистая копия собирается и запускается. Тот же коммит проходит CI.",
          "Главная preview открывается, API гостя возвращает 401, а пользователь видит только свою из двух контрольных заявок.",
          "В заметке о выпуске есть коммит, CI, preview и выполнимые шаги отката.",
        ],
        hint: "Запускайте проверку на preview конкретного коммита. При расхождении с localhost проверьте origin авторизации, историю миграций и журнал базы. Храните cookies только в памяти проверки и приложите к отчёту коды ответов.",
      },
      tg: {
        title: "Версияи аввалро нашр ва санҷед",
        outcome: "Preview-ро бо базаи ҷудо нашр кунед ва санҷиши кӯтоҳро маҳаллӣ ва дар хост такрор кунед.",
        sections: [
          {
            title: "Аз нусхаи тоза build кунед",
            body: "package-lock.json ва migration-ҳои PostgreSQL-ро ба Git гузоред. Дар нусхаи тоза бо муҳити дуруст npm ci, npm run typecheck ва npm run build-ро иҷро кунед. Бо npm start тахтаро санҷед ва фармонҳоро ба CI гузоред. DATABASE_URL-и CI ба базаи муваққатӣ пайваст шавад.",
          },
          {
            title: "Preview-ро тайёр кунед",
            body: "Барномаро ба хости Node бароред ва базаи ҷудои PostgreSQL созед. Дар хост DATABASE_URL, BETTER_AUTH_SECRET ва BETTER_AUTH_URL-ро гузоред. BETTER_AUTH_URL бояд суроғаи худи preview бошад. Migration-ҳои тикет ва auth-ро иҷро кунед, ду аккаунти санҷишӣ созед ва баъд emailAndPassword.disableSignUp-ро фаъол кунед. Дар preview тикетҳои сохта истифода баред ва маълумоти воридшавиро танҳо ба санҷанда диҳед.",
          },
          {
            title: "Санҷишро гузаронед ва release-ро сабт кунед",
            body: "Намунаро дар localhost ва суроғаи HTTPS-и preview иҷро кунед. SMOKE_EMAIL ва SMOKE_PASSWORD-ро дар муҳити санҷиш гузоред, то рӯйхати корбари воридшуда санҷида шавад. Бо SMOKE_TICKET_ID ва SMOKE_FOREIGN_TICKET_ID санҷед, ки тикети худӣ намоён ва тикети бегона пинҳон аст. Дар браузер тикет созед, ҳолаташро иваз кунед ва саҳифаро аз нав кушоед. Commit, суроғаи preview, натиҷаи CI ва нақшаи баргардониданро дар docs/release.md нависед.",
          },
        ],
        checks: [
          "Нусхаи тоза build мешавад ва кор мекунад. Ҳамон commit CI-ро мегузарад.",
          "Саҳифаи preview кушода мешавад, API ба меҳмон 401 медиҳад ва корбар аз ду тикети назоратӣ танҳо тикети худашро мебинад.",
          "Дар release note commit, CI, preview ва қадамҳои иҷрошавандаи rollback ҳастанд.",
        ],
        hint: "Санҷишро дар preview-и ҳамон commit гузаронед. Агар маҳаллӣ кор кунад, вале preview не, origin-и auth, migration ва журнали базаро муқоиса кунед. Cookie-ро дар хотираи санҷиш нигоҳ доред ва танҳо коди ҷавобро дар ҳисобот гузоред.",
      },
    },
    example: {
      file: "scripts/smoke.mjs",
      code: `import assert from "node:assert/strict";

const base = new URL(process.argv[2] ?? "http://localhost:3000");
assert.ok(base.protocol === "https:" || base.hostname === "localhost");
const options = { redirect: "error" };
const ticketUrl = new URL("/api/tickets", base);

assert.equal((await fetch(base, options)).status, 200);
assert.equal((await fetch(ticketUrl, options)).status, 401);

const { SMOKE_EMAIL, SMOKE_PASSWORD, SMOKE_TICKET_ID, SMOKE_FOREIGN_TICKET_ID } = process.env;
assert.ok(SMOKE_EMAIL && SMOKE_PASSWORD && SMOKE_TICKET_ID && SMOKE_FOREIGN_TICKET_ID);
const signIn = await fetch(new URL("/api/auth/sign-in/email", base), {
  ...options,
  method: "POST",
  headers: { "content-type": "application/json", origin: base.origin },
  body: JSON.stringify({ email: SMOKE_EMAIL, password: SMOKE_PASSWORD }),
});
assert.equal(signIn.status, 200);
const cookie = signIn.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
assert.ok(cookie, "Expected a session cookie");

const ownList = await fetch(ticketUrl, { ...options, headers: { cookie } });
assert.equal(ownList.status, 200);
const { tickets } = await ownList.json();
assert.ok(tickets.some((ticket) => ticket.id === SMOKE_TICKET_ID));
assert.ok(tickets.every((ticket) => ticket.id !== SMOKE_FOREIGN_TICKET_ID));

console.log("Release smoke passed: homepage, anonymous access, owner list");`,
    },
  },
  {
    id: "slow-queue",
    plan: "ultra",
    minutes: 85,
    content: {
      en: {
        title: "Investigate a slow support queue",
        outcome: "Measure the same query before and after an index change and verify that access, ordering and returned rows still match.",
        sections: [
          {
            title: "Reproduce the report with synthetic volume",
            body: "The owner’s newest open tickets take longer to appear as the archive grows. Use a disposable local database after applying sql/001-tickets.sql. Run the script in psql with -v ON_ERROR_STOP=1. It inserts 100,000 rows in a transaction, makes one in a hundred open, then refreshes table statistics. The transaction rolls back when the script finishes.",
          },
          {
            title: "Read the plan before adding the index",
            body: "Compare the two EXPLAIN (ANALYZE, BUFFERS) outputs. Save the dominant operation, actual execution time and shared buffer counts. The read query filters by owner and open status and orders by newest first with id as the tie-breaker. Keep the owner and status conditions as you try the partial index. Repeat each run and note when cache warming changes the timings.",
          },
          {
            title: "Check product behavior and defend the change",
            body: "Run the same SELECT before and after the change and compare the first 25 ids in order. Use both test accounts from the ownership chapter to confirm access boundaries. Write a short decision record with the chosen index, its storage and write costs, and the rollback command. In the defense answer these questions. Why is the predicate useful when most rows are closed? How would the answer change if almost every ticket were open? When would you prefer an index that also serves In progress?",
          },
        ],
        checks: [
          "Both query plans, timings and shared buffers come from repeat runs on the same synthetic data.",
          "The first 25 ids and their order match, and other users’ tickets remain absent.",
          "The decision record explains the performance gain or lack of one, the write trade-off and the rollback.",
        ],
        hint: "The partial index only covers status = 'open'. Keep that fixed in this specific open-queue query. The planner may choose a different plan with other data. Check the actual plan and buffer counters before claiming an improvement.",
      },
      ru: {
        title: "Разбор медленной очереди поддержки",
        outcome: "Сравните один запрос до и после добавления индекса и убедитесь, что доступ, сортировка и результат совпадают.",
        sections: [
          {
            title: "Воспроизведите проблему на учебных данных",
            body: "С ростом архива список новых открытых заявок владельца стал загружаться медленнее. Возьмите одноразовую локальную базу со схемой sql/001-tickets.sql. Запустите пример в psql с -v ON_ERROR_STOP=1. Он вставляет 100 000 строк внутри транзакции, из которых открыта одна из ста, и обновляет статистику. В конце транзакция откатывается.",
          },
          {
            title: "Разберите план запроса и добавьте индекс",
            body: "Сравните два вывода EXPLAIN (ANALYZE, BUFFERS). Запишите основную операцию, фактическое время и количество общих буферов. Запрос ограничен владельцем и статусом open, сортируется по новизне, а равное время разрешает по id. Сохраните фильтры при добавлении частичного индекса. Повторите измерения и отметьте изменения из-за прогрева кэша.",
          },
          {
            title: "Проверьте результат и защитите решение",
            body: "Выполните один SELECT до и после и сравните упорядоченный список первых 25 id. Проверьте доступ с обоих аккаунтов предыдущей главы. Запишите выбранный индекс, стоимость хранения и записи и команду отката. На защите ответьте, почему фильтр выгоден при множестве закрытых заявок, что изменится, если открытых станет большинство, и когда нужен индекс и для In progress.",
          },
        ],
        checks: [
          "Сохранены оба плана, время и общие буферы на одинаковых данных после повторных прогонов.",
          "Первые 25 id и их порядок совпадают. Чужие заявки не попали в выдачу.",
          "В решении указаны эффект, дополнительные затраты записи и способ отката.",
        ],
        hint: "Частичный индекс содержит строки со status = 'open'. В запросе открытой очереди оставьте это значение константой. С другими данными план может отличаться. Используйте фактический план и счётчики перед выводом об ускорении.",
      },
      tg: {
        title: "Навбати сусти дастгириро таҳлил кунед",
        outcome: "Дархостро пеш ва баъди индекс чен кунед. Санҷед, ки дастрасӣ, тартиб ва тикетҳои ҷавоб яксон монданд.",
        sections: [
          {
            title: "Мушкилро бо маълумоти сохта такрор кунед",
            body: "Бо калон шудани архив рӯйхати охирин тикетҳои кушодаи соҳиб дертар намоён мешавад. Базаи муваққатии маҳаллиро бо sql/001-tickets.sql тайёр кунед. Намунаро дар psql бо -v ON_ERROR_STOP=1 иҷро кунед. Он дар як транзаксия 100 000 сабт месозад. Аз ҳар сад сабт яктояш кушода аст. Баъд омори ҷадвал нав мешавад ва дар охир транзаксия rollback мешавад.",
          },
          {
            title: "Нақшаро хонед ва индексро санҷед",
            body: "Ду натиҷаи EXPLAIN (ANALYZE, BUFFERS)-ро муқоиса кунед. Қадами асосӣ, вақти иҷро ва шумораи буферҳоро нигоҳ доред. Дархост аз рӯи соҳиб ва open филтр шуда, тикетҳои навро аввал мегузорад. Ҳангоми вақти баробар id тартибро муайян мекунад. Ин шартҳоро ҳангоми санҷиши индекси қисман нигоҳ доред. Чанд бор иҷро кунед ва таъсири cache-ро қайд кунед.",
          },
          {
            title: "Натиҷаро санҷед ва қарорро шарҳ диҳед",
            body: "Пеш ва пас аз индекс як SELECT-ро иҷро кунед ва 25 id-и аввалро бо тартиб муқоиса кунед. Дастрасиро бо ду аккаунти боби пеш санҷед. Индекси интихобшуда, харҷи нигаҳдорӣ ва сабт, ва фармони rollback-ро нависед. Дар ҳимоя ҷавоб диҳед, ки чаро ин шарт ҳангоми бисёр будани тикетҳои пӯшида фоида дорад, бо тикетҳои асосан кушода чӣ тағйир меёбад ва кай индекс бояд In progress-ро ҳам фаро гирад.",
          },
        ],
        checks: [
          "Ду query plan, вақт ва буферҳо аз иҷрои такрорӣ бо ҳамон маълумоти сохта сабт шудаанд.",
          "25 id-и аввал бо ҳамон тартиб бармегарданд ва тикетҳои бегона пайдо намешаванд.",
          "Қарор таъсир ба суръат, харҷи сабт ва тарзи rollback-ро мефаҳмонад.",
        ],
        hint: "Индекси қисман танҳо status = 'open'-ро мегирад. Дар дархости махсуси навбати Open ин шартро собит нигоҳ доред. Бо маълумоти дигар PostgreSQL метавонад нақшаи дигар интихоб кунад. Пеш аз хулоса нақша ва буферҳоро хонед.",
      },
    },
    example: {
      file: "sql/labs/slow-queue.sql",
      code: `BEGIN;

INSERT INTO tickets (title, status, owner_id, created_at)
SELECT
  'Training ticket ' || n,
  CASE WHEN n % 100 = 0 THEN 'open' ELSE 'closed' END,
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  now() - n * interval '1 second'
FROM generate_series(1, 100000) AS sample(n);

ANALYZE tickets;

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, status, owner_id, created_at
FROM tickets
WHERE owner_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  AND status = 'open'
ORDER BY created_at DESC, id DESC
LIMIT 25;

CREATE INDEX tickets_open_owner_recent_idx
  ON tickets (owner_id, created_at DESC, id DESC)
  WHERE status = 'open';

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, status, owner_id, created_at
FROM tickets
WHERE owner_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  AND status = 'open'
ORDER BY created_at DESC, id DESC
LIMIT 25;

ROLLBACK;`,
    },
  },
  {
    id: "delivery-incident",
    plan: "ultra",
    minutes: 110,
    content: {
      en: {
        title: "Recover a notification delivery incident",
        outcome: "Use an outbox to persist delivery intent and prove a retry keeps the ticket and records one receipt.",
        sections: [
          {
            title: "Reconstruct the failure",
            body: "After a customer submits a ticket, a worker sends a confirmation. In the drill the receiver accepts the event, but the worker loses the acknowledgment and retries. Draw a timeline with the ticket commit, receiver acceptance, timeout and retry. Decide which id remains stable across attempts and which records tell you that delivery is still pending.",
          },
          {
            title: "Implement and replay the outbox",
            body: "Run the supplied SQL in a new psql session on the disposable Helpdesk database. It copies the ticket schema into a temporary table, inserts the ticket and outbox event in one transaction and simulates the receiver with a unique receipt key. Replaying the same event after a lost acknowledgment gives one receipt and two counted attempts. Use an event key derived from the persisted outbox row for every delivery attempt in your implementation.",
          },
          {
            title: "Handle repeated failure and recovery",
            body: "Try the example twice in separate sessions. Extend your isolated worker or SQL simulation with last_error, next_attempt_at and a terminal failed state after three attempts. Use a simulated receiver with a controlled failure switch. Show one case that later succeeds and one that reaches the failed state. Count pending and failed rows. For a manual replay keep the original event id and record who replayed it.",
          },
          {
            title: "Write your incident report and defend the design",
            body: "Include impact, timeline, evidence of one receipt per event, recovery step and a preventive alert based on the age of the oldest pending notification. Explain why the app stores the ticket and outbox row atomically. If a real receiver cannot deduplicate by event id, explain what this design can guarantee and which duplicates remain possible. Discuss how two workers would claim pending rows without both processing the same claim.",
          },
        ],
        checks: [
          "The same event is attempted twice, one ticket remains and the simulated receiver stores exactly one receipt.",
          "Three forced failures enter a visible failed state and a recovery replay keeps the original event key.",
          "The incident report ties the root cause and mitigation to concrete counts and timestamps.",
        ],
        hint: "A unique event id in the receiver is the critical part of this lab. PostgreSQL can make the ticket and outbox insert atomic. The receiver’s idempotency behavior makes a retry safe after the network result is ambiguous. Claim rows durably before a real worker starts I/O.",
      },
      ru: {
        title: "Восстановление доставки после сбоя",
        outcome: "Сохраните намерение отправить подтверждение через outbox и докажите, что повтор оставляет заявку и одну квитанцию.",
        sections: [
          {
            title: "Восстановите картину сбоя",
            body: "После создания заявки worker отправляет подтверждение. Во время учения получатель принимает событие, но worker теряет ответ и повторяет отправку. Нарисуйте последовательность сохранения заявки, приёма события, тайм-аута и повтора. Определите, какой id остаётся неизменным и по каким записям видно, что доставка ожидает подтверждения.",
          },
          {
            title: "Создайте outbox и повторите отправку",
            body: "Выполните SQL из примера в новой сессии psql на одноразовой базе Helpdesk. Он копирует схему заявки во временную таблицу, сохраняет заявку и событие в одной транзакции и имитирует получателя с уникальным ключом квитанции. При повторе события после потери подтверждения остаётся одна квитанция и две попытки. В своей реализации используйте один и тот же ключ строки outbox для всех попыток.",
          },
          {
            title: "Обработайте повторный сбой и восстановление",
            body: "Запустите пример дважды в разных сеансах. Добавьте в учебный worker или SQL-имитацию last_error, next_attempt_at и конечный failed после трёх попыток. Управляйте искусственным отказом получателя. Покажите случай успешного повтора и случай перехода в failed. Посчитайте pending и failed. При ручном повторе сохраните исходный id события и имя оператора.",
          },
          {
            title: "Напишите отчёт и защитите решение",
            body: "Укажите влияние сбоя, хронологию, доказательство одной квитанции на событие, восстановление и оповещение по возрасту самого старого pending. Объясните, почему запись заявки и outbox атомарна. Если реальный получатель не умеет устранять дубли по id события, какие гарантии остаются? Опишите, как два worker смогут разбирать ожидающие строки без двойного захвата.",
          },
        ],
        checks: [
          "После двух попыток одного события остаются одна заявка и одна квитанция у учебного получателя.",
          "Три искусственных отказа переводят запись в failed и ручной повтор сохраняет исходный ключ события.",
          "Отчёт связывает причину и восстановление с конкретными числами и временем.",
        ],
        hint: "Ключевое условие — уникальный id события у получателя. PostgreSQL обеспечивает атомарность заявки и outbox. Идемпотентность получателя делает повтор безопасным при неопределённом исходе запроса. Настоящий worker должен надёжно фиксировать захват перед сетевой отправкой.",
      },
      tg: {
        title: "Фиристодани огоҳиро баъди хато барқарор кунед",
        outcome: "Вазифаи фиристоданро дар outbox сабт кунед ва нишон диҳед, ки бо такрор як тикет ва як тасдиқи қабул мемонад.",
        sections: [
          {
            title: "Равиши хаторо барқарор кунед",
            body: "Баъди сохтани тикет worker огоҳии тасдиқӣ мефиристад. Дар машқ қабулкунанда онро мегирад, вале ҷавоби тасдиқ ба worker намерасад ва он боз мефиристад. Вақти сабти тикет, қабул, timeout ва такрорро нависед. Муайян кунед, ки кадом id барои ҳамаи кӯшишҳо яксон мемонад ва кадом сабт мегӯяд, ки тасдиқ ҳанӯз нарасидааст.",
          },
          {
            title: "Outbox-ро созед ва фиристоданро такрор кунед",
            body: "SQL-и намунаро дар session-и нави psql бо базаи муваққатии Helpdesk иҷро кунед. Он сохтори тикетро ба ҷадвали муваққатӣ нусха мекунад ва тикет бо event-и outbox-ро дар як транзаксия менависад. Ҷадвали квитансия қабулкунандаро иваз мекунад. Пас аз гум шудани тасдиқ ва такрор ду кӯшишу як квитансия мемонад. Калиди event-ро аз сабти outbox барои ҳамаи кӯшишҳо истифода баред.",
          },
          {
            title: "Хатои пайдарҳам ва барқароршавиро коркард кунед",
            body: "Намунаро дар ду session-и ҷудо гузаронед. Ба worker ё машқи SQL last_error, next_attempt_at ва failed-ро баъди се кӯшиш илова кунед. Барои қабулкунандаи намунавӣ тугма ё шарти хато гузоред. Як ҳолати такрори муваффақ ва як ҳолати failed-ро нишон диҳед. pending ва failed-ро ҳисоб кунед. Ҳангоми такрори дастӣ id-и аввалро нигоҳ доред ва иҷрокунандаро сабт кунед.",
          },
          {
            title: "Ҳисоботи ҳодисаро нависед ва қарорро ҳимоя кунед",
            body: "Таъсир, пайдарҳамӣ, далели як квитансия барои ҳар event, роҳи барқарорсозӣ ва огоҳии аз вақти қадимтарин pending ҳисобшударо нависед. Фаҳмонед, ки чаро тикет ва outbox дар як транзаксия сабт мешаванд. Агар қабулкунандаи воқеӣ event id-ро барои пешгирии такрор истифода набарад, кадом кафолатҳо мемонанд? Шарҳ диҳед, ки ду worker чӣ тавр як вазифаро ҳамзамон намегиранд.",
          },
        ],
        checks: [
          "Пас аз ду кӯшиши ҳамон event як тикет ва як квитансияи қабул мемонад.",
          "Се хатои идорашаванда сабтро ба failed мегузаронад ва такрор бо ҳамон event id иҷро мешавад.",
          "Ҳисоботи ҳодиса сабаб ва қадами барқарорсозиро бо вақт ва шумораи воқеии сабтҳо мепайвандад.",
        ],
        hint: "Қабулкунанда event id-и ягона дорад. PostgreSQL тикет ва outbox-ро дар як транзаксия сабт мекунад. Агар натиҷаи фиристодан номаълум бошад, қобилияти қабулкунанда барои шинохтани такрор аз квитансияи дуюм пешгирӣ мекунад. Worker пеш аз фиристодан бояд гирифтани вазифаро боэътимод сабт кунад.",
      },
    },
    example: {
      file: "sql/labs/delivery-incident.sql",
      code: `CREATE TEMP TABLE demo_tickets (LIKE tickets INCLUDING DEFAULTS INCLUDING CONSTRAINTS INCLUDING INDEXES);

CREATE TEMP TABLE demo_outbox (
  event_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES demo_tickets(id),
  attempts int NOT NULL DEFAULT 0,
  delivered_at timestamptz
);

CREATE TEMP TABLE demo_receipts (
  event_id uuid PRIMARY KEY,
  received_at timestamptz NOT NULL DEFAULT now()
);

BEGIN;
WITH new_ticket AS (
  INSERT INTO demo_tickets (title, owner_id)
  VALUES ('Training notification', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
  RETURNING id
)
INSERT INTO demo_outbox (ticket_id)
SELECT id FROM new_ticket;
COMMIT;

UPDATE demo_outbox SET attempts = attempts + 1 WHERE delivered_at IS NULL;
INSERT INTO demo_receipts (event_id)
SELECT event_id FROM demo_outbox WHERE delivered_at IS NULL
ON CONFLICT (event_id) DO NOTHING;

-- Simulate a timeout after the receiver has stored the receipt.
-- The worker sees the outbox event as pending and schedules a retry.
UPDATE demo_outbox SET attempts = attempts + 1 WHERE delivered_at IS NULL;
INSERT INTO demo_receipts (event_id)
SELECT event_id FROM demo_outbox WHERE delivered_at IS NULL
ON CONFLICT (event_id) DO NOTHING;

UPDATE demo_outbox o
SET delivered_at = now()
WHERE o.delivered_at IS NULL
  AND EXISTS (SELECT 1 FROM demo_receipts r WHERE r.event_id = o.event_id);

SELECT
  (SELECT count(*) FROM demo_tickets) AS tickets,
  (SELECT count(*) FROM demo_receipts) AS receipts,
  attempts,
  delivered_at IS NOT NULL AS delivered
FROM demo_outbox;`,
    },
  },
] as const satisfies readonly HelpdeskChapter[];
