import type { Locale } from '@/lib/locale';
type Localized = Record<Locale, string>;

export type MarketLabTest = {
  setup?: string;
  args?: unknown[];
  expected: unknown;
};

export type MarketLabLesson = {
  id: string;
  title: Localized;
  teaching: Localized;
  task: Localized;
  hint: Localized;
  starter: string;
  tests: MarketLabTest[];
  solution: string;
};

export type MarketLab = {
  slug: string;
  plan: 'start' | 'pro' | 'ultra';
  kind: 'sql' | 'js';
  title: Localized;
  summary: Localized;
  relatedCourses: string[];
  lessons: MarketLabLesson[];
};

const orderSchema = `CREATE TABLE orders (id INTEGER PRIMARY KEY, status TEXT NOT NULL, total_cents INTEGER NOT NULL);
`;
const shopSchema = orderSchema + `CREATE TABLE categories (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE products (id INTEGER PRIMARY KEY, category_id INTEGER NOT NULL);
CREATE TABLE line_items (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL, product_id INTEGER NOT NULL, qty INTEGER NOT NULL, unit_cents INTEGER NOT NULL);
`;
const refundSchema = `CREATE TABLE refunds (id INTEGER PRIMARY KEY, line_item_id INTEGER NOT NULL, amount_cents INTEGER NOT NULL);
`;
const shopA = shopSchema + `INSERT INTO orders VALUES (1,'paid',2200),(2,'pending',1200),(3,'paid',1500),(4,'refunded',600);
INSERT INTO categories VALUES (1,'Apparel'),(2,'Books'),(3,'Empty');
INSERT INTO products VALUES (11,1),(12,1),(21,2),(22,2);
INSERT INTO line_items VALUES (501,1,11,2,650),(502,1,21,1,900),(503,2,12,4,300),(504,3,12,3,500),(505,4,21,1,600);
`;
const shopB = shopSchema + `INSERT INTO orders VALUES (9,'paid',999),(10,'pending',700),(11,'cancelled',1800),(12,'paid',20);
INSERT INTO categories VALUES (7,'Kitchen'),(4,'Stationery'),(5,'Devices');
INSERT INTO products VALUES (41,4),(51,5),(71,7);
INSERT INTO line_items VALUES (601,9,41,3,333),(602,10,71,1,700),(603,11,51,3,600),(604,12,41,2,10);
`;
const inventorySchema = `CREATE TABLE products (id INTEGER PRIMARY KEY, sku TEXT NOT NULL UNIQUE, reorder_point INTEGER NOT NULL);
CREATE TABLE movements (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL, delta INTEGER NOT NULL, occurred_on TEXT NOT NULL);
`;
const reservationSchema = `CREATE TABLE reservations (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL, quantity INTEGER NOT NULL, status TEXT NOT NULL);
`;
const purchaseSchema = `CREATE TABLE purchase_orders (id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL, ordered INTEGER NOT NULL CHECK (ordered >= 0), received INTEGER NOT NULL CHECK (received BETWEEN 0 AND ordered), status TEXT NOT NULL);
`;

const inventoryA = inventorySchema + `INSERT INTO products VALUES (1,'BAG-01',10),(2,'MUG-02',5),(3,'PEN-03',0),(4,'USB-04',10);
INSERT INTO movements VALUES (1,1,20,'2026-03-01'),(2,1,-10,'2026-03-02'),(3,1,-1,'2026-03-02'),(4,2,3,'2026-03-05'),(5,2,4,'2026-03-04'),(6,4,10,'2026-03-03'),(7,4,2,'2026-03-04');
`;
const inventoryB = inventorySchema + `INSERT INTO products VALUES (9,'CAB-09',2),(10,'CUP-10',0),(11,'LID-11',4),(12,'BAG-12',0);
INSERT INTO movements VALUES (21,9,10,'2026-04-02'),(22,9,-8,'2026-04-03'),(23,10,2,'2026-04-02'),(24,10,-5,'2026-04-02'),(25,11,5,'2026-04-01');
`;

export const MARKET_LABS: MarketLab[] = [
  {
    slug: "sql-store-analytics",
    plan: "start",
    kind: "sql",
    title: {
      en: "SQL Store Analytics",
      ru: "SQL-аналитика магазина",
      tg: "Таҳлили фурӯш бо SQL",
    },
    summary: {
      en: "Read orders, calculate revenue by category and reconcile refunds in a store database.",
      ru: "Отфильтруйте заказы, рассчитайте выручку категорий и учтите возвраты в базе магазина.",
      tg: "Фармоишҳоро ҷудо кунед, даромади категорияҳоро ҳисоб кунед ва маблағи баргардонидашударо ба назар гиред.",
    },
    relatedCourses: ["sql", "data-analytics"],
    lessons: [
      {
        id: "paid-orders",
        title: {
          en: "Find paid orders",
          ru: "Найдите оплаченные заказы",
          tg: "Фармоишҳои пардохтшударо ёбед",
        },
        teaching: {
          en: "orders(id, status, total_cents) stores one row per order. WHERE selects rows that meet both conditions. Use an integer number of cents so the threshold is exact. An extra sort key makes tied prices repeatable.",
          ru: "В orders(id, status, total_cents) одна строка на заказ. WHERE оставляет строки, которые проходят оба условия. Целые центы дают точный порог. Второе поле сортировки задаёт порядок при одинаковой сумме.",
          tg: "Дар orders(id, status, total_cents) ҳар сатр як фармоиш аст. WHERE сатрҳоеро мегирад, ки ба ҳар ду шарт ҷавоб медиҳанд. Бо сентҳои бутун ҳадди маблағ дақиқ аст. Майдони дуюми ORDER BY тартиби маблағҳои баробарро муайян мекунад.",
        },
        task: {
          en: "Return id and total_cents for orders with status 'paid' and at least 1000 cents. Sort by total_cents descending, then id ascending.",
          ru: "Верните id и total_cents для заказов со статусом 'paid' и суммой от 1000 центов включительно. Сортируйте по total_cents от большего к меньшему, затем по id от меньшего к большему.",
          tg: "Барои фармоишҳои 'paid' аз 1000 сент сар карда id ва total_cents-ро баргардонед. Аз рӯи total_cents камшаванда, баъд аз рӯи id афзоянда ҷобаҷо кунед.",
        },
        hint: {
          en: "Combine the predicates with AND and put both keys in ORDER BY.",
          ru: "Соедините условия через AND и укажите оба поля в ORDER BY.",
          tg: "Шартҳоро бо AND пайваст кунед ва ҳар ду майдонро ба ORDER BY гузоред.",
        },
        starter: `SELECT id, total_cents
FROM orders
ORDER BY id;`,
        tests: [
          {
            setup: orderSchema + `INSERT INTO orders VALUES (1,'paid',1200),(2,'paid',5000),(3,'pending',1800),(4,'paid',1000),(5,'refunded',9000),(6,'paid',5000),(7,'paid',999);`,
            expected: [
              [2, 5000],
              [6, 5000],
              [1, 1200],
              [4, 1000],
            ],
          },
          {
            setup: orderSchema + `INSERT INTO orders VALUES (20,'paid',2500),(21,'cancelled',9000),(22,'paid',1000),(23,'paid',0),(24,'paid',1001);`,
            expected: [
              [20, 2500],
              [24, 1001],
              [22, 1000],
            ],
          },
        ],
        solution: `SELECT id, total_cents
FROM orders
WHERE status = 'paid' AND total_cents >= 1000
ORDER BY total_cents DESC, id ASC;`,
      },
      {
        id: "category-revenue",
        title: {
          en: "Include categories with zero sales",
          ru: "Учтите категории без продаж",
          tg: "Категорияҳои бе фурӯшро ҳисоб кунед",
        },
        teaching: {
          en: "categories(id, name) is the report’s full list. products(id, category_id) connects a category to line_items(id, order_id, product_id, qty, unit_cents). An order’s status tells you whether its line items contribute. LEFT JOIN preserves categories whose matching rows are missing.",
          ru: "В categories(id, name) полный список отчёта. products(id, category_id) связывает категорию с line_items(id, order_id, product_id, qty, unit_cents). Статус заказа определяет, входят ли его позиции в выручку. LEFT JOIN сохраняет категории без совпадений.",
          tg: "Дар categories(id, name) рӯйхати пурраи ҳисобот аст. products(id, category_id) категорияро бо line_items(id, order_id, product_id, qty, unit_cents) мепайвандад. Status-и фармоиш муайян мекунад, ки сатри мол ба даромад дохил мешавад ё не. LEFT JOIN категорияҳои бе мувофиқатро нигоҳ медорад.",
        },
        task: {
          en: "Return one row per category as name, gross_cents. For paid orders only, add qty × unit_cents. Return 0 if no matching paid lines. Sort by name ascending.",
          ru: "Верните по строке name, gross_cents на категорию. Суммируйте qty × unit_cents для оплаченных заказов. Если оплаченных позиций нет, верните 0. Сортируйте по name по возрастанию.",
          tg: "Барои ҳар категория як сатри name, gross_cents баргардонед. qty × unit_cents-ро танҳо барои фармоиши 'paid' ҷамъ кунед. Агар сатри пардохтшуда нест, 0 гузоред. Аз рӯи name бо тартиби афзоянда ҷобаҷо кунед.",
        },
        hint: {
          en: "Start with categories. Check status inside SUM(CASE …) to preserve rows without a paid order.",
          ru: "Начните с categories. Проверьте статус внутри SUM(CASE …), чтобы сохранить категории без оплаченных заказов.",
          tg: "Аз categories оғоз кунед. Status-ро дар SUM(CASE …) санҷед, то категорияҳои бе фармоиши пардохтшуда дар натиҷа монанд.",
        },
        starter: `SELECT name, 0 AS gross_cents
FROM categories
ORDER BY name;`,
        tests: [
          {
            setup: shopA,
            expected: [
              ["Apparel", 2800],
              ["Books", 900],
              ["Empty", 0],
            ],
          },
          {
            setup: shopB,
            expected: [
              ["Devices", 0],
              ["Kitchen", 0],
              ["Stationery", 1019],
            ],
          },
        ],
        solution: `SELECT c.name,
       SUM(CASE WHEN o.status = 'paid' THEN li.qty * li.unit_cents ELSE 0 END) AS gross_cents
FROM categories AS c
LEFT JOIN products AS p ON p.category_id = c.id
LEFT JOIN line_items AS li ON li.product_id = p.id
LEFT JOIN orders AS o ON o.id = li.order_id
GROUP BY c.id, c.name
ORDER BY c.name;`,
      },
      {
        id: "net-revenue",
        title: {
          en: "Reconcile partial refunds",
          ru: "Сверьте частичные возвраты",
          tg: "Баргардонидани қисмии маблағро ҳисоб кунед",
        },
        teaching: {
          en: "refunds(id, line_item_id, amount_cents) can hold several partial refunds for the same line. A direct join repeats the line’s gross amount for each refund. First make one refund total per line, then join at the same level as the line item.",
          ru: "В refunds(id, line_item_id, amount_cents) может быть несколько частичных возвратов одной позиции. Прямой JOIN повторит выручку позиции для каждого возврата. Сначала объедините возвраты до одной строки на позицию, затем присоедините итог.",
          tg: "Дар refunds(id, line_item_id, amount_cents) барои як сатри мол чанд баргардонидани қисмӣ шуда метавонад. JOIN-и мустақим бо ҳар баргардонидан маблағи фурӯшро такрор мекунад. Аввал маблағҳоро барои ҳар line_item_id ҷамъ кунед ва баъд ба сатри мол пайваст кунед.",
        },
        task: {
          en: "Return name, gross_cents, refund_cents, net_cents for every category. Include lines and refunds only for paid orders. Use 0 for empty totals and compute net as gross minus refunds. Sort by net descending and then name ascending.",
          ru: "Верните name, gross_cents, refund_cents, net_cents для каждой категории. Считайте позиции и возвраты только оплаченных заказов. Пустые суммы равны 0, а net равна выручке за вычетом возвратов. Сортируйте по net по убыванию, затем по name по возрастанию.",
          tg: "Барои ҳар категория name, gross_cents, refund_cents, net_cents баргардонед. Мол ва баргардонидани маблағро танҳо барои фармоиши 'paid' ҳисоб кунед. Барои ҷамъи холӣ 0 гузоред. Аз даромади умумӣ маблағи баргардонидашударо кам кунед. Аз рӯи net камшаванда, баъд аз рӯи name афзоянда ҷобаҷо кунед.",
        },
        hint: {
          en: "Group refunds by line_item_id in a WITH query and use COALESCE after joining it.",
          ru: "Сгруппируйте refunds по line_item_id в WITH и используйте COALESCE после соединения.",
          tg: "Дар WITH баргардониданҳоро аз рӯи line_item_id гурӯҳ кунед ва пас аз JOIN аз COALESCE истифода баред.",
        },
        starter: `SELECT name, 0 AS gross_cents, 0 AS refund_cents, 0 AS net_cents
FROM categories
ORDER BY name;`,
        tests: [
          {
            setup: shopA + refundSchema + `INSERT INTO refunds VALUES (1,501,120),(2,501,200),(3,502,90),(4,503,600),(5,505,60),(6,504,350);`,
            expected: [
              ["Apparel", 2800, 670, 2130],
              ["Books", 900, 90, 810],
              ["Empty", 0, 0, 0],
            ],
          },
          {
            setup: shopB + refundSchema + `INSERT INTO refunds VALUES (10,601,40),(11,601,159),(12,604,20),(13,602,100);`,
            expected: [
              ["Stationery", 1019, 219, 800],
              ["Devices", 0, 0, 0],
              ["Kitchen", 0, 0, 0],
            ],
          },
        ],
        solution: `WITH refund_by_line AS (
  SELECT line_item_id, SUM(amount_cents) AS refund_cents
  FROM refunds
  GROUP BY line_item_id
), category_totals AS (
  SELECT c.name,
         SUM(CASE WHEN o.status = 'paid' THEN li.qty * li.unit_cents ELSE 0 END) AS gross_cents,
         SUM(CASE WHEN o.status = 'paid' THEN COALESCE(r.refund_cents, 0) ELSE 0 END) AS refund_cents
  FROM categories AS c
  LEFT JOIN products AS p ON p.category_id = c.id
  LEFT JOIN line_items AS li ON li.product_id = p.id
  LEFT JOIN orders AS o ON o.id = li.order_id
  LEFT JOIN refund_by_line AS r ON r.line_item_id = li.id
  GROUP BY c.id, c.name
)
SELECT name, gross_cents, refund_cents, gross_cents - refund_cents AS net_cents
FROM category_totals
ORDER BY net_cents DESC, name ASC;`,
      },
      {
        id: "store-closeout",
        title: {
          en: "Capstone: audit the store’s paid orders",
          ru: "Итоговый проект: аудит оплаченных заказов",
          tg: "Лоиҳаи ҷамъбастӣ: санҷиши фармоишҳои пардохтшуда",
        },
        teaching: {
          en: "A finance teammate needs an order-level closeout report. The saved total on an order can disagree with the sum of its lines. A refund changes net sales but cannot explain a difference between the two gross totals. Multiple partial refunds on a line must count without multiplying the sold quantity.",
          ru: "Финансовому отделу нужен итоговый отчёт по заказам. Сохранённая сумма заказа может расходиться с суммой его позиций. Возврат меняет чистую выручку, но не объясняет расхождение между двумя суммами до возвратов. Учтите все частичные возвраты по позиции без повторного подсчёта проданных единиц.",
          tg: "Ба корманди молия ҳисоботи ҷамъбастӣ аз рӯи фармоиш лозим аст. Маблағи сабтшуда метавонад аз ҷамъи сатрҳои мол фарқ кунад. Маблағи баргардонидашуда даромади холисро иваз мекунад, аммо фарқи ду маблағи умумиро шарҳ намедиҳад. Ҳама баргардонидани қисмиро бе такрори шумораи молҳо ҳисоб кунед.",
        },
        task: {
          en: "Return id, gross_cents, refund_cents, net_cents, difference_cents for paid orders whose saved total_cents is at least 1000. Gross is SUM(qty × unit_cents), refunds are summed by line, net is gross minus refunds and difference is total_cents minus gross. Use zero for missing lines or refunds. Sort by net_cents descending, then id ascending.",
          ru: "Верните id, gross_cents, refund_cents, net_cents, difference_cents для оплаченных заказов с сохранённой суммой total_cents от 1000 центов включительно. gross_cents — сумма qty × unit_cents, refund_cents — сумма возвратов по позициям, net_cents — разница gross_cents и refund_cents, difference_cents — разница total_cents и gross_cents. Для отсутствующих позиций и возвратов используйте ноль. Сортируйте по net_cents по убыванию, затем по id по возрастанию.",
          tg: "Барои фармоишҳои пардохтшуда бо total_cents-и сабтшуда аз 1000 кам набуда, id, gross_cents, refund_cents, net_cents, difference_cents-ро баргардонед. gross_cents ҷамъи qty × unit_cents ва refund_cents ҷамъи баргардонидани маблағ аз рӯи сатрҳои мол аст. net_cents фарқи gross_cents ва refund_cents, difference_cents фарқи total_cents ва gross_cents аст. Агар сатри мол ё баргардонидан вуҷуд надошта бошад, сифр гиред. Аз рӯи net_cents камшаванда ва баъд аз рӯи id афзоянда ҷобаҷо кунед.",
        },
        hint: {
          en: "Aggregate refunds by line_item_id, then LEFT JOIN both the lines and the refund totals to paid orders so an order without lines remains visible.",
          ru: "Суммируйте возвраты по line_item_id. Затем присоедините к оплаченным заказам позиции и суммы возвратов через LEFT JOIN, чтобы сохранить заказ без позиций.",
          tg: "Маблағҳои баргардонидашударо аз рӯи line_item_id ҷамъ кунед. Сипас сатрҳои мол ва маблағи баргардонидашударо бо LEFT JOIN ба фармоишҳои пардохтшуда пайваст кунед, то фармоиши бе мол низ намоён бошад.",
        },
        starter: `SELECT id, 0 AS gross_cents, 0 AS refund_cents, 0 AS net_cents,
       total_cents AS difference_cents
FROM orders
ORDER BY id;`,
        tests: [
          {
            setup: shopA + refundSchema + `INSERT INTO refunds VALUES (1,501,100),(2,501,200),(3,502,50),(4,504,250),(5,503,1200),(6,505,600);`,
            expected: [[1,2200,350,1850,0],[3,1500,250,1250,0]],
          },
          {
            setup: shopB + refundSchema + `INSERT INTO orders VALUES (13,'paid',1400),(14,'paid',1000),(15,'paid',1800),(16,'paid',1250);
INSERT INTO line_items VALUES (605,14,41,1,500),(606,14,41,2,245),(607,15,51,2,500),(608,16,51,1,1300);
INSERT INTO refunds VALUES (10,605,90),(11,607,25),(12,607,75),(13,608,1200),(14,608,101);`,
            expected: [[14,990,90,900,10],[15,1000,100,900,800],[13,0,0,0,1400],[16,1300,1301,-1,-50]],
          },
          {
            setup: shopSchema + refundSchema,
            expected: [],
          },
        ],
        solution: `WITH refunds_by_line AS (
  SELECT line_item_id, SUM(amount_cents) AS refund_cents
  FROM refunds
  GROUP BY line_item_id
), order_totals AS (
  SELECT o.id, o.total_cents,
         COALESCE(SUM(li.qty * li.unit_cents), 0) AS gross_cents,
         COALESCE(SUM(r.refund_cents), 0) AS refund_cents
  FROM orders AS o
  LEFT JOIN line_items AS li ON li.order_id = o.id
  LEFT JOIN refunds_by_line AS r ON r.line_item_id = li.id
  WHERE o.status = 'paid' AND o.total_cents >= 1000
  GROUP BY o.id, o.total_cents
)
SELECT id, gross_cents, refund_cents, gross_cents - refund_cents AS net_cents,
       total_cents - gross_cents AS difference_cents
FROM order_totals
ORDER BY net_cents DESC, id ASC;`,
      },
    ],
  },
  {
    slug: "sql-inventory-control",
    plan: "pro",
    kind: "sql",
    title: {
      en: "SQL Inventory Control",
      ru: "Управление запасами с SQL",
      tg: "Идораи захираи анбор бо SQL",
    },
    summary: {
      en: "Turn warehouse movements and reservations into a stock ledger and a replenishment plan.",
      ru: "Превратите движения и резервы склада в журнал остатков и план пополнения.",
      tg: "Аз гардиш ва бандкунии мол боқимондаи анбор ва нақшаи пур кардани онро бароред.",
    },
    relatedCourses: ["sql", "backend", "data-analytics"],
    lessons: [
      {
        id: "low-stock",
        title: {
          en: "Find stock at the reorder point",
          ru: "Найдите остатки у порога заказа",
          tg: "Захираи ба ҳадди фармоиш расидаро ёбед",
        },
        teaching: {
          en: "products(id, sku, reorder_point) holds the minimum units per SKU. movements(id, product_id, delta, occurred_on) is a ledger. Positive deltas bring items in and negative deltas take items out. A product can have zero movements.",
          ru: "В products(id, sku, reorder_point) хранится порог запаса каждого артикула. movements(id, product_id, delta, occurred_on) — журнал движений. Положительное значение добавляет единицы, отрицательное списывает. У товара может не быть движений.",
          tg: "Дар products(id, sku, reorder_point) ҳадди ҳар SKU нигоҳ дошта мешавад. movements(id, product_id, delta, occurred_on) журнали гардиши мол аст. Delta-и мусбат молро зиёд ва delta-и манфӣ кам мекунад. Мол метавонад ҳеҷ гардиш надошта бошад.",
        },
        task: {
          en: "Return sku and on_hand for products with stock at or below reorder_point. Compute stock as the sum of deltas, or zero when there are no movements. Keep negative balances and sort by sku ascending.",
          ru: "Верните sku и on_hand для товаров с остатком не выше reorder_point. Остаток равен сумме delta или нулю при отсутствии движений. Сохраните отрицательные значения и сортируйте по sku по возрастанию.",
          tg: "Барои молҳое, ки захираашон ба reorder_point баробар ё камтар аст, sku ва on_hand баргардонед. Захира ҷамъи delta аст. Бе гардиш 0 гузоред. Бақияи манфиро нигоҳ доред ва аз рӯи sku афзоянда ҷобаҷо кунед.",
        },
        hint: {
          en: "Preserve products with LEFT JOIN. Group by product and check the aggregate with HAVING.",
          ru: "Сохраните товары через LEFT JOIN, сгруппируйте их и проверьте сумму через HAVING.",
          tg: "Ҳамаи молҳоро бо LEFT JOIN нигоҳ доред. Аз рӯи мол гурӯҳ кунед ва ҷамъро бо HAVING санҷед.",
        },
        starter: `SELECT sku, 0 AS on_hand
FROM products
ORDER BY sku;`,
        tests: [
          {
            setup: inventoryA,
            expected: [
              ["BAG-01", 9],
              ["PEN-03", 0],
            ],
          },
          {
            setup: inventoryB,
            expected: [
              ["BAG-12", 0],
              ["CAB-09", 2],
              ["CUP-10", -3],
            ],
          },
        ],
        solution: `SELECT p.sku, COALESCE(SUM(m.delta), 0) AS on_hand
FROM products AS p
LEFT JOIN movements AS m ON m.product_id = p.id
GROUP BY p.id, p.sku, p.reorder_point
HAVING COALESCE(SUM(m.delta), 0) <= p.reorder_point
ORDER BY p.sku;`,
      },
      {
        id: "movement-ledger",
        title: {
          en: "Build a running stock ledger",
          ru: "Постройте журнал накопительного остатка",
          tg: "Журнали бақияи пайдарпай созед",
        },
        teaching: {
          en: "GROUP BY collapses the ledger into one current balance. A window SUM keeps each movement and gives the balance after that movement. occurred_on uses YYYY-MM-DD, and the ascending id resolves movements on the same date.",
          ru: "GROUP BY сворачивает журнал до текущего остатка. Оконная SUM оставляет каждое движение и показывает остаток после него. occurred_on хранит дату YYYY-MM-DD, а id определяет порядок движений за один день.",
          tg: "GROUP BY журналро ба як бақияи ҷорӣ ҷамъ мекунад. SUM-и window ҳар гардишро нигоҳ медорад ва бақияи пас аз онро нишон медиҳад. occurred_on дар шакли YYYY-MM-DD аст. Агар санаҳо баробар бошанд, id тартибро муайян мекунад.",
        },
        task: {
          en: "Return sku, movement_id, occurred_on and balance for each movement. Start each product at zero and add deltas in date then id order. Sort the output by sku, occurred_on and movement_id, all ascending.",
          ru: "Верните sku, movement_id, occurred_on и balance для каждого движения. Начните остаток каждого товара с нуля и складывайте delta в порядке даты и id. Сортируйте результат по sku, occurred_on и movement_id по возрастанию.",
          tg: "Барои ҳар гардиш sku, movement_id, occurred_on ва balance баргардонед. Барои ҳар мол аз 0 оғоз кунед ва delta-ро аз рӯи сана ва id ҷамъ кунед. Натиҷаро аз рӯи sku, occurred_on ва movement_id афзоянда ҷобаҷо кунед.",
        },
        hint: {
          en: "Use SUM(delta) OVER with PARTITION BY product_id and ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW.",
          ru: "Используйте SUM(delta) OVER с PARTITION BY product_id и рамкой ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW.",
          tg: "SUM(delta) OVER-ро бо PARTITION BY product_id ва ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW истифода баред.",
        },
        starter: `SELECT p.sku, m.id AS movement_id, m.occurred_on, m.delta AS balance
FROM movements AS m
JOIN products AS p ON p.id = m.product_id
ORDER BY p.sku, m.occurred_on, m.id;`,
        tests: [
          {
            setup: inventoryA,
            expected: [
              ["BAG-01", 1, "2026-03-01", 20],
              ["BAG-01", 2, "2026-03-02", 10],
              ["BAG-01", 3, "2026-03-02", 9],
              ["MUG-02", 5, "2026-03-04", 4],
              ["MUG-02", 4, "2026-03-05", 7],
              ["USB-04", 6, "2026-03-03", 10],
              ["USB-04", 7, "2026-03-04", 12],
            ],
          },
          {
            setup: inventoryB,
            expected: [
              ["CAB-09", 21, "2026-04-02", 10],
              ["CAB-09", 22, "2026-04-03", 2],
              ["CUP-10", 23, "2026-04-02", 2],
              ["CUP-10", 24, "2026-04-02", -3],
              ["LID-11", 25, "2026-04-01", 5],
            ],
          },
        ],
        solution: `SELECT p.sku, m.id AS movement_id, m.occurred_on,
       SUM(m.delta) OVER (
         PARTITION BY m.product_id
         ORDER BY m.occurred_on, m.id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS balance
FROM movements AS m
JOIN products AS p ON p.id = m.product_id
ORDER BY p.sku, m.occurred_on, m.id;`,
      },
      {
        id: "replenishment",
        title: {
          en: "Plan replenishment after reservations",
          ru: "Рассчитайте пополнение с учётом резервов",
          tg: "Пур кардани захираро бо молҳои бандшуда ҳисоб кунед",
        },
        teaching: {
          en: "reservations(id, product_id, quantity, status) records units held for carts. Only 'held' counts. A direct join between multiple movements and reservations multiplies both sets of rows. Aggregate each table to one row per product first.",
          ru: "reservations(id, product_id, quantity, status) хранит зарезервированные единицы. Учитывается только 'held'. Прямое соединение нескольких движений и резервов умножает строки. Сначала агрегируйте каждую таблицу до одной строки на товар.",
          tg: "reservations(id, product_id, quantity, status) молҳои барои сабад бандшударо нигоҳ медорад. Танҳо 'held' ҳисоб мешавад. JOIN-и мустақими чанд гардиш ва чанд бандкунӣ сатрҳоро зиёд мекунад. Аввал ҳар ҷадвалро то як сатр барои ҳар мол ҷамъ кунед.",
        },
        task: {
          en: "For every SKU return sku, on_hand, reserved, available, reorder_units. Available equals on_hand minus held reservations. Reorder units equals reorder_point minus available with a floor of zero. Preserve negative available values. Sort by reorder_units descending then sku ascending.",
          ru: "Для каждого товара верните sku, on_hand, reserved, available, reorder_units. available равен остатку за вычетом резервов 'held'. reorder_units равен разнице между порогом и available, минимум 0. Отрицательный available сохраняется. Сортируйте по reorder_units по убыванию, затем по sku по возрастанию.",
          tg: "Барои ҳар SKU sku, on_hand, reserved, available, reorder_units баргардонед. Аз on_hand миқдори бандшудаи 'held'-ро кам кунед, то available ҳосил шавад. reorder_units фарқи reorder_point ва available аст, бо ҳадди поёнии 0. available-и манфиро нигоҳ доред. Аз рӯи reorder_units камшаванда, баъд аз рӯи sku афзоянда ҷобаҷо кунед.",
        },
        hint: {
          en: "Use separate WITH queries for movements and held reservations, then join both totals to products.",
          ru: "Сделайте отдельные WITH-запросы для движений и резервов 'held', затем присоедините оба итога к products.",
          tg: "Барои гардиш ва бандкуниҳои 'held' ду WITH созед ва ҳар ду ҷамъро ба products пайваст кунед.",
        },
        starter: `SELECT sku, 0 AS on_hand, 0 AS reserved, 0 AS available, reorder_point AS reorder_units
FROM products
ORDER BY reorder_units DESC, sku;`,
        tests: [
          {
            setup: inventoryA + reservationSchema + `INSERT INTO reservations VALUES (1,1,2,'held'),(2,1,1,'held'),(3,1,4,'cancelled'),(4,2,1,'held'),(5,3,2,'cancelled'),(6,4,5,'held');`,
            expected: [
              ["BAG-01", 9, 3, 6, 4],
              ["USB-04", 12, 5, 7, 3],
              ["MUG-02", 7, 1, 6, 0],
              ["PEN-03", 0, 0, 0, 0],
            ],
          },
          {
            setup: inventoryB + reservationSchema + `INSERT INTO reservations VALUES (10,12,2,'held'),(11,9,7,'cancelled'),(12,10,1,'held'),(13,11,3,'held'),(14,11,2,'held');`,
            expected: [
              ["CUP-10", -3, 1, -4, 4],
              ["LID-11", 5, 5, 0, 4],
              ["BAG-12", 0, 2, -2, 2],
              ["CAB-09", 2, 0, 2, 0],
            ],
          },
        ],
        solution: `WITH stock AS (
  SELECT product_id, SUM(delta) AS on_hand
  FROM movements
  GROUP BY product_id
), active_holds AS (
  SELECT product_id, SUM(quantity) AS reserved
  FROM reservations
  WHERE status = 'held'
  GROUP BY product_id
), availability AS (
  SELECT p.sku, p.reorder_point,
         COALESCE(s.on_hand, 0) AS on_hand,
         COALESCE(h.reserved, 0) AS reserved,
         COALESCE(s.on_hand, 0) - COALESCE(h.reserved, 0) AS available
  FROM products AS p
  LEFT JOIN stock AS s ON s.product_id = p.id
  LEFT JOIN active_holds AS h ON h.product_id = p.id
)
SELECT sku, on_hand, reserved, available,
       MAX(0, reorder_point - available) AS reorder_units
FROM availability
ORDER BY reorder_units DESC, sku ASC;`,
      },
      {
        id: "inventory-purchase-queue",
        title: {
          en: "Capstone: build a purchase queue",
          ru: "Итоговый проект: очередь закупок",
          tg: "Лоиҳаи ҷамъбастӣ: навбати хариди захира",
        },
        teaching: {
          en: "A warehouse wants a purchase queue that accounts for pending deliveries. A product’s stock movements, active customer holds, and supplier deliveries may each contain multiple rows. Incoming stock is the unreceived part of open supplier orders. Closed and cancelled orders do not contribute.",
          ru: "Складу нужна очередь закупок с учётом предстоящих поставок. У товара может быть несколько движений, активных резервов и поставок. Поступления — это ещё не полученная часть открытых заказов поставщикам. Закрытые и отменённые заказы не учитываются.",
          tg: "Ба анбор навбати харид бо назардошти расидани бор лозим аст. Барои ҳар мол якчанд гардиши захира, бандкунии фаъол ва таъминот шуда метавонад. Моли дар роҳ қисми ҳанӯз қабулнашудаи фармоишҳои кушодаи таъминкунанда аст. Фармоишҳои баста ва бекоршуда ҳисоб намешаванд.",
        },
        task: {
          en: "From products, movements, reservations and purchase_orders(id, product_id, ordered, received, status), return sku, available, incoming, projected, buy_units only when buy_units is positive. Available is movement stock minus 'held' reservations. Incoming is SUM(ordered − received) for 'open' orders, where 0 ≤ received ≤ ordered. Projected is available + incoming and buy_units is reorder_point − projected. Treat missing totals as zero. Sort by buy_units descending, then sku ascending.",
          ru: "Из products, movements, reservations и purchase_orders(id, product_id, ordered, received, status) верните sku, available, incoming, projected, buy_units только при buy_units больше нуля. available — остаток по движениям минус резервы 'held'. incoming — сумма ordered − received для 'open', где 0 ≤ received ≤ ordered. projected = available + incoming, buy_units = reorder_point − projected. Отсутствующие суммы замените нулями. Сортируйте по buy_units по убыванию, затем по sku по возрастанию.",
          tg: "Аз products, movements, reservations ва purchase_orders(id, product_id, ordered, received, status) танҳо сатрҳоеро бо sku, available, incoming, projected, buy_units баргардонед, ки buy_units аз сифр зиёд аст. available захира аз рӯи гардиш минуси бандкуниҳои 'held' аст. incoming ҷамъи ordered − received барои 'open' аст, ки дар он 0 ≤ received ≤ ordered. projected = available + incoming ва buy_units = reorder_point − projected. Ҷамъҳои мавҷуднабударо сифр гиред. Аз рӯи buy_units камшаванда, баъд аз рӯи sku афзоянда ҷобаҷо кунед.",
        },
        hint: {
          en: "Use one total per product from each table before joining. Calculate projected once and filter shortages after computing it.",
          ru: "До соединения получите по одному итогу на товар из каждой таблицы. Вычислите projected один раз и затем отберите дефицит.",
          tg: "Пеш аз JOIN аз ҳар ҷадвал барои ҳар мол як ҷамъ гиред. projected-ро як бор ҳисоб кунед ва баъд сатрҳои камбудро ҷудо кунед.",
        },
        starter: `SELECT sku, 0 AS available, 0 AS incoming, 0 AS projected,
       reorder_point AS buy_units
FROM products
WHERE reorder_point > 0
ORDER BY buy_units DESC, sku ASC;`,
        tests: [
          {
            setup: inventoryA + reservationSchema + purchaseSchema + `INSERT INTO reservations VALUES (1,1,2,'held'),(2,1,1,'held'),(3,1,4,'cancelled'),(4,2,1,'held'),(5,4,5,'held');
INSERT INTO purchase_orders VALUES (1,1,5,3,'open'),(2,1,1,0,'open'),(3,1,4,2,'closed'),(4,4,2,0,'open'),(5,4,5,1,'cancelled');`,
            expected: [["BAG-01",6,3,9,1],["USB-04",7,2,9,1]],
          },
          {
            setup: inventoryB + reservationSchema + purchaseSchema + `INSERT INTO reservations VALUES (10,12,2,'held'),(11,9,7,'cancelled'),(12,10,1,'held'),(13,11,3,'held'),(14,11,2,'held');
INSERT INTO purchase_orders VALUES (11,10,4,0,'open'),(12,11,8,7,'open'),(13,12,2,1,'open');`,
            expected: [["LID-11",0,1,1,3],["BAG-12",-2,1,-1,1]],
          },
          {
            setup: inventorySchema + reservationSchema + purchaseSchema + `INSERT INTO products VALUES (1,'INK-01',5);
INSERT INTO purchase_orders VALUES (1,1,5,0,'open');`,
            expected: [],
          },
        ],
        solution: `WITH stock AS (
  SELECT product_id, SUM(delta) AS units FROM movements GROUP BY product_id
), held AS (
  SELECT product_id, SUM(quantity) AS units FROM reservations
  WHERE status = 'held' GROUP BY product_id
), inbound AS (
  SELECT product_id, SUM(ordered - received) AS units FROM purchase_orders
  WHERE status = 'open' GROUP BY product_id
), availability AS (
  SELECT p.sku, p.reorder_point,
         COALESCE(s.units, 0) - COALESCE(h.units, 0) AS available,
         COALESCE(i.units, 0) AS incoming
  FROM products AS p
  LEFT JOIN stock AS s ON s.product_id = p.id
  LEFT JOIN held AS h ON h.product_id = p.id
  LEFT JOIN inbound AS i ON i.product_id = p.id
)
SELECT sku, available, incoming, available + incoming AS projected,
       reorder_point - (available + incoming) AS buy_units
FROM availability
WHERE reorder_point > available + incoming
ORDER BY buy_units DESC, sku ASC;`,
      },
    ],
  },
  {
    slug: "js-ecommerce-pricing",
    plan: "start",
    kind: "js",
    title: {
      en: "JavaScript E-commerce Pricing",
      ru: "Цены интернет-магазина на JavaScript",
      tg: "Ҳисоби нархи мағоза бо JavaScript",
    },
    summary: {
      en: "Build a cart calculation that handles coupon eligibility, free shipping, tax and rounding.",
      ru: "Рассчитайте корзину с учётом купонов, бесплатной доставки, налога и округления.",
      tg: "Сабадро бо купон, расонидани ройгон, андоз ва яклухткунӣ ҳисоб кунед.",
    },
    relatedCourses: ["javascript-1", "javascript-2"],
    lessons: [
      {
        id: "cart-subtotal",
        title: {
          en: "Calculate a cart subtotal",
          ru: "Рассчитайте подытог корзины",
          tg: "Ҷамъи аввали сабадро ҳисоб кунед",
        },
        teaching: {
          en: "Cart lines store a unit price in cents and a quantity. A line’s price is quantity times unitCents. The item count adds quantities, including free samples. Start both totals at zero so an empty cart works naturally.",
          ru: "В строке корзины указаны цена одной единицы в центах и количество. Стоимость строки — quantity × unitCents. Число товаров — сумма количества, включая бесплатные образцы. Начинайте оба итога с нуля.",
          tg: "Дар ҳар сатри сабад нархи як адад бо сент ва миқдор ҳаст. Нархи сатр quantity × unitCents аст. Шумораи молҳо ҷамъи миқдорҳо, аз ҷумла намунаҳои ройгон аст. Ҳар ду ҷамъро аз 0 оғоз кунед.",
        },
        task: {
          en: "Implement solve(lines). Each line has integer unitCents ≥ 0 and quantity ≥ 1. Return { subtotalCents, itemCount } as integers. The input can be empty.",
          ru: "Реализуйте solve(lines). У строки целые unitCents ≥ 0 и quantity ≥ 1. Верните { subtotalCents, itemCount } как целые числа. Входной массив может быть пустым.",
          tg: "solve(lines)-ро нависед. Дар ҳар сатр unitCents ≥ 0 ва quantity ≥ 1 ададҳои бутунанд. { subtotalCents, itemCount }-ро бо ададҳои бутун баргардонед. Массив метавонад холӣ бошад.",
        },
        hint: {
          en: "Use one loop and update a price total and a quantity total separately.",
          ru: "В одном цикле обновляйте стоимость и количество в разных переменных.",
          tg: "Дар як давр ҷамъи нарх ва ҷамъи миқдорро ҷудо нав кунед.",
        },
        starter: `function solve(lines) {
  return { subtotalCents: 0, itemCount: lines.length };
}`,
        tests: [
          {
            args: [
              [
                { unitCents: 1999, quantity: 2 },
                { unitCents: 349, quantity: 1 },
                { unitCents: 10, quantity: 3 },
              ],
            ],
            expected: { subtotalCents: 4377, itemCount: 6 },
          },
          {
            args: [
              [
                { unitCents: 125, quantity: 4 },
                { unitCents: 0, quantity: 1 },
                { unitCents: 250, quantity: 2 },
              ],
            ],
            expected: { subtotalCents: 1000, itemCount: 7 },
          },
          {
            args: [
              [],
            ],
            expected: { subtotalCents: 0, itemCount: 0 },
          },
        ],
        solution: `function solve(lines) {
  let subtotalCents = 0;
  let itemCount = 0;

  for (const { unitCents, quantity } of lines) {
    subtotalCents += unitCents * quantity;
    itemCount += quantity;
  }

  return { subtotalCents, itemCount };
}`,
      },
      {
        id: "eligible-discount",
        title: {
          en: "Apply a coupon to eligible products",
          ru: "Примените купон к подходящим товарам",
          tg: "Купонро ба молҳои мувофиқ татбиқ кунед",
        },
        teaching: {
          en: "Some items are excluded from promotions. Keep a separate total for lines with discountable: true. Rates use basis points, so 1000 means 10%. Apply the rate to the sum of eligible lines and round the discount once, after multiplication.",
          ru: "На часть товаров акции не распространяются. Суммируйте строки с discountable: true отдельно. Ставка в базисных пунктах, 1000 означает 10%. Примените ставку к общей сумме подходящих строк и округлите скидку один раз.",
          tg: "Ба баъзе молҳо тахфиф намерасад. Сатрҳои discountable: true-ро ҷудо ҷамъ кунед. Меъёр бо basis point аст. 1000 ба 10% баробар аст. Меъёрро ба ҷамъи молҳои мувофиқ татбиқ кунед ва маблағи тахфифро як бор яклухт кунед.",
        },
        task: {
          en: "Implement solve(lines, discountBps). Lines have unitCents, quantity and boolean discountable. The integer rate is 0–10000. Return { subtotalCents, discountCents, payableCents }. Round the discount to the nearest cent, rounding a half cent upward.",
          ru: "Реализуйте solve(lines, discountBps). У строк есть unitCents, quantity и булево discountable. Целая ставка от 0 до 10000. Верните { subtotalCents, discountCents, payableCents }. Округлите скидку до ближайшего цента, половину вверх.",
          tg: "solve(lines, discountBps)-ро нависед. Сатрҳо unitCents, quantity ва discountable-и булӣ доранд. Меъёри бутун аз 0 то 10000 аст. { subtotalCents, discountCents, payableCents }-ро баргардонед. Тахфифро то наздиктарин сент ва ним сентро ба боло яклухт кунед.",
        },
        hint: {
          en: "Apply Math.round to eligibleCents × discountBps / 10000, then subtract from the full subtotal.",
          ru: "Округлите Math.round(eligibleCents × discountBps / 10000) и вычтите из подытога.",
          tg: "eligibleCents × discountBps / 10000-ро бо Math.round яклухт кунед ва аз ҷамъи пурра кам кунед.",
        },
        starter: `function solve(lines, discountBps) {
  const subtotalCents = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  return { subtotalCents, discountCents: 0, payableCents: subtotalCents };
}`,
        tests: [
          {
            args: [
              [
                { unitCents: 333, quantity: 3, discountable: true },
                { unitCents: 102, quantity: 1, discountable: true },
                { unitCents: 500, quantity: 2, discountable: false },
              ],
              1500,
            ],
            expected: { subtotalCents: 2101, discountCents: 165, payableCents: 1936 },
          },
          {
            args: [
              [
                { unitCents: 105, quantity: 1, discountable: true },
                { unitCents: 51, quantity: 2, discountable: false },
              ],
              1000,
            ],
            expected: { subtotalCents: 207, discountCents: 11, payableCents: 196 },
          },
          {
            args: [
              [
                { unitCents: 3000, quantity: 2, discountable: false },
              ],
              9000,
            ],
            expected: { subtotalCents: 6000, discountCents: 0, payableCents: 6000 },
          },
        ],
        solution: `function solve(lines, discountBps) {
  let subtotalCents = 0;
  let eligibleCents = 0;

  for (const { unitCents, quantity, discountable } of lines) {
    const lineCents = unitCents * quantity;
    subtotalCents += lineCents;
    if (discountable) eligibleCents += lineCents;
  }

  const discountCents = Math.round(eligibleCents * discountBps / 10000);
  return { subtotalCents, discountCents, payableCents: subtotalCents - discountCents };
}`,
      },
      {
        id: "order-invoice",
        title: {
          en: "Calculate the final invoice",
          ru: "Соберите итоговый счёт",
          tg: "Ҳисоби ниҳоиро созед",
        },
        teaching: {
          en: "This checkout uses a specific policy. The coupon reduces merchandise first, and the discounted merchandise is the tax base. Free shipping starts at the configured minimum of discounted merchandise. Both the coupon and tax round once to whole cents.",
          ru: "В этой корзине купон сначала уменьшает стоимость товаров. Налог начисляется на товары после скидки. Бесплатная доставка начинается с заданного порога после скидки. Скидка и налог округляются по одному разу до целых центов.",
          tg: "Дар ин сабад аввал купон нархи молро кам мекунад. Андоз аз нархи мол пас аз тахфиф ҳисоб мешавад. Расонидани ройгон аз ҳадди маблағи баъди тахфиф оғоз мешавад. Тахфиф ва андоз ҳар кадом як бор ба сентҳои бутун яклухт мешаванд.",
        },
        task: {
          en: "Implement solve(lines, discountBps, freeShippingFromCents, baseShippingCents, taxBps). Use unitCents, quantity and discountable as before. Charge base shipping only for a nonempty cart below the post-discount threshold. Use Math.round for coupon and tax, both in basis points. Return { subtotalCents, discountCents, shippingCents, taxCents, totalCents }.",
          ru: "Реализуйте solve(lines, discountBps, freeShippingFromCents, baseShippingCents, taxBps). Используйте unitCents, quantity и discountable. Доставка платная только для непустой корзины дешевле порога после скидки. Округлите скидку и налог через Math.round, ставки в базисных пунктах. Верните { subtotalCents, discountCents, shippingCents, taxCents, totalCents }.",
          tg: "solve(lines, discountBps, freeShippingFromCents, baseShippingCents, taxBps)-ро нависед. unitCents, quantity ва discountable-ро истифода баред. Расонидан танҳо барои сабади ғайрихолӣ ва маблағи баъди тахфифи аз ҳад поён пулакӣ аст. Тахфиф ва андозро аз basis point бо Math.round ҳисоб кунед. { subtotalCents, discountCents, shippingCents, taxCents, totalCents }-ро баргардонед.",
        },
        hint: {
          en: "Name the post-discount amount once and reuse it for the free-shipping check, tax, and total.",
          ru: "Сохраните сумму после скидки и используйте её в расчёте доставки, налога и итога.",
          tg: "Маблағи баъди тахфифро як бор ҳисоб кунед. Дар шарти расонидан, андоз ва маблағи ниҳоӣ ҳамонро истифода баред.",
        },
        starter: `function solve(lines, discountBps, freeShippingFromCents, baseShippingCents, taxBps) {
  const subtotalCents = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0);
  return { subtotalCents, discountCents: 0, shippingCents: 0, taxCents: 0, totalCents: subtotalCents };
}`,
        tests: [
          {
            args: [
              [
                { unitCents: 2500, quantity: 2, discountable: true },
                { unitCents: 1000, quantity: 1, discountable: false },
              ],
              1000,
              5500,
              499,
              825,
            ],
            expected: { subtotalCents: 6000, discountCents: 500, shippingCents: 0, taxCents: 454, totalCents: 5954 },
          },
          {
            args: [
              [
                { unitCents: 899, quantity: 3, discountable: true },
                { unitCents: 250, quantity: 1, discountable: false },
              ],
              1250,
              2700,
              399,
              775,
            ],
            expected: { subtotalCents: 2947, discountCents: 337, shippingCents: 399, taxCents: 202, totalCents: 3211 },
          },
          {
            args: [
              [],
              500,
              5000,
              1000,
              1000,
            ],
            expected: { subtotalCents: 0, discountCents: 0, shippingCents: 0, taxCents: 0, totalCents: 0 },
          },
        ],
        solution: `function solve(lines, discountBps, freeShippingFromCents, baseShippingCents, taxBps) {
  let subtotalCents = 0;
  let eligibleCents = 0;

  for (const line of lines) {
    const lineCents = line.unitCents * line.quantity;
    subtotalCents += lineCents;
    if (line.discountable) eligibleCents += lineCents;
  }

  const discountCents = Math.round(eligibleCents * discountBps / 10000);
  const discountedCents = subtotalCents - discountCents;
  const shippingCents = lines.length > 0 && discountedCents < freeShippingFromCents
    ? baseShippingCents
    : 0;
  const taxCents = Math.round(discountedCents * taxBps / 10000);

  return {
    subtotalCents,
    discountCents,
    shippingCents,
    taxCents,
    totalCents: discountedCents + shippingCents + taxCents,
  };
}`,
      },
      {
        id: "checkout-closeout",
        title: {
          en: "Capstone: reconcile a day of checkouts",
          ru: "Итоговый проект: сверка оплат за день",
          tg: "Лоиҳаи ҷамъбастӣ: санҷиши ҳисобҳои якрӯза",
        },
        teaching: {
          en: "A store operator wants a daily settlement summary. Each invoice is rounded separately, and free shipping is based on that invoice’s discounted merchandise. Calculate each invoice before adding the columns. Combining carts first changes rounding and can erase a shipping fee.",
          ru: "Владельцу магазина нужен сводный отчёт за день. Каждый счёт округляется отдельно. Право на бесплатную доставку зависит от стоимости товаров со скидкой в этом счёте. Сначала вычислите все счета, затем сложите столбцы. Объединение корзин меняет округление и может скрыть стоимость доставки.",
          tg: "Ба масъули мағоза ҳисоботи ҷамъбастии рӯз лозим аст. Ҳар ҳисоб алоҳида яклухт мешавад. Расонидани ройгон аз нархи молҳои баъди тахфифи ҳамон ҳисоб вобаста аст. Аввал ҳар ҳисобро ҳисоб кунед, баъд сутунҳоро ҷамъ кунед. Якҷоя кардани сабадҳо яклухткуниро иваз мекунад ва метавонад ҳаққи расониданро пинҳон кунад.",
        },
        task: {
          en: "Implement solve(orders, policy). An order has discountBps and lines of { unitCents, quantity, discountable }; policy has freeShippingFromCents, baseShippingCents and taxBps. Skip empty carts. For each order, compute its subtotal and round the coupon on eligible lines once with Math.round. Charge shipping if the discounted subtotal is below the threshold. Round tax on the discounted subtotal once, excluding shipping. Return { orderCount, subtotalCents, discountCents, shippingCents, taxCents, totalCents } for the day; total is subtotal minus discount plus shipping and tax. All rates are in basis points (10000 = 100%).",
          ru: "Реализуйте solve(orders, policy). У заказа есть discountBps и lines из { unitCents, quantity, discountable }; у policy есть freeShippingFromCents, baseShippingCents и taxBps. Пропускайте пустые корзины. Для каждого заказа посчитайте стоимость товаров и один раз округлите купон по подходящим позициям через Math.round. Начислите доставку, если товары после скидки стоят меньше порога. Один раз округлите налог на стоимость товаров после скидки без доставки. Верните за день { orderCount, subtotalCents, discountCents, shippingCents, taxCents, totalCents }. Итог — сумма товаров минус скидка плюс доставка и налог. Все ставки заданы в базисных пунктах (10000 = 100%).",
          tg: "solve(orders, policy)-ро нависед. Фармоиш discountBps ва lines аз { unitCents, quantity, discountable } дорад. Дар policy freeShippingFromCents, baseShippingCents ва taxBps ҳастанд. Сабади холиро гузаред. Барои ҳар фармоиш маблағи молро ҷамъ ва тахфифи молҳои мувофиқро бо Math.round як бор яклухт кунед. Агар маблағи баъди тахфиф аз ҳад паст бошад, ҳаққи расониданро гиред. Андозро аз маблағи баъди тахфиф бе расонидан як бор яклухт кунед. Барои рӯз { orderCount, subtotalCents, discountCents, shippingCents, taxCents, totalCents }-ро баргардонед. Маблағи ниҳоӣ ҷамъи мол минуси тахфиф ва ҷамъи расонидану андоз аст. Ҳамаи меъёрҳо бо basis point дода шудаанд (10000 = 100%).",
        },
        hint: {
          en: "Write one loop over orders and one loop over each order’s lines. Use rates in basis points divided by 10000. Add invoice values to the report only after rounding.",
          ru: "Используйте один цикл по заказам и второй по их позициям. Делите ставки в базисных пунктах на 10000. Добавляйте суммы счёта в отчёт после округления.",
          tg: "Як давр барои фармоишҳо ва даври дуюм барои сатрҳои моли ҳар фармоиш созед. Меъёри basis point-ро ба 10000 тақсим кунед. Маблағҳои ҳисобро пас аз яклухткунӣ ба ҳисобот илова кунед.",
        },
        starter: `function solve(orders, policy) {
  return {
    orderCount: 0, subtotalCents: 0, discountCents: 0,
    shippingCents: 0, taxCents: 0, totalCents: 0,
  };
}`,
        tests: [
          {
            "args": [
              [
                {
                  "discountBps": 2500,
                  "lines": [
                    {
                      "unitCents": 101,
                      "quantity": 2,
                      "discountable": true
                    },
                    {
                      "unitCents": 50,
                      "quantity": 2,
                      "discountable": false
                    }
                  ]
                },
                {
                  "discountBps": 5000,
                  "lines": [
                    {
                      "unitCents": 99,
                      "quantity": 2,
                      "discountable": false
                    },
                    {
                      "unitCents": 101,
                      "quantity": 1,
                      "discountable": true
                    }
                  ]
                },
                {
                  "discountBps": 1000,
                  "lines": []
                }
              ],
              {
                "freeShippingFromCents": 251,
                "baseShippingCents": 75,
                "taxBps": 500
              }
            ],
            "expected": {
              "orderCount": 2,
              "subtotalCents": 601,
              "discountCents": 102,
              "shippingCents": 75,
              "taxCents": 25,
              "totalCents": 599
            }
          },
          {
            "args": [
              [
                {
                  "discountBps": 5000,
                  "lines": [
                    {
                      "unitCents": 1,
                      "quantity": 1,
                      "discountable": true
                    }
                  ]
                },
                {
                  "discountBps": 5000,
                  "lines": [
                    {
                      "unitCents": 1,
                      "quantity": 1,
                      "discountable": true
                    }
                  ]
                },
                {
                  "discountBps": 5000,
                  "lines": [
                    {
                      "unitCents": 1,
                      "quantity": 3,
                      "discountable": false
                    }
                  ]
                }
              ],
              {
                "freeShippingFromCents": 1,
                "baseShippingCents": 7,
                "taxBps": 5000
              }
            ],
            "expected": {
              "orderCount": 3,
              "subtotalCents": 5,
              "discountCents": 2,
              "shippingCents": 14,
              "taxCents": 2,
              "totalCents": 19
            }
          },
          {
            "args": [
              [],
              {
                "freeShippingFromCents": 1,
                "baseShippingCents": 999,
                "taxBps": 5000
              }
            ],
            "expected": {
              "orderCount": 0,
              "subtotalCents": 0,
              "discountCents": 0,
              "shippingCents": 0,
              "taxCents": 0,
              "totalCents": 0
            }
          },
        ],
        solution: `function solve(orders, policy) {
  const report = {
    orderCount: 0, subtotalCents: 0, discountCents: 0,
    shippingCents: 0, taxCents: 0, totalCents: 0,
  };

  for (const order of orders) {
    if (order.lines.length === 0) continue;

    let subtotal = 0;
    let eligible = 0;
    for (const { unitCents, quantity, discountable } of order.lines) {
      const amount = unitCents * quantity;
      subtotal += amount;
      if (discountable) eligible += amount;
    }

    const discount = Math.round(eligible * order.discountBps / 10000);
    const discounted = subtotal - discount;
    const shipping = discounted < policy.freeShippingFromCents ? policy.baseShippingCents : 0;
    const tax = Math.round(discounted * policy.taxBps / 10000);

    report.orderCount++;
    report.subtotalCents += subtotal;
    report.discountCents += discount;
    report.shippingCents += shipping;
    report.taxCents += tax;
    report.totalCents += discounted + shipping + tax;
  }

  return report;
}`,
      },
    ],
  },
  {
    slug: "js-product-analytics",
    plan: "ultra",
    kind: "js",
    title: {
      en: "JavaScript Product Analytics",
      ru: "Продуктовая аналитика на JavaScript",
      tg: "Таҳлили маҳсулот бо JavaScript",
    },
    summary: {
      en: "Measure distinct sessions, channel conversion and seven-day retention from event streams.",
      ru: "Рассчитайте уникальные сессии, конверсию каналов и удержание на седьмой день по событиям.",
      tg: "Аз рӯйдодҳо session-ҳои беназир, табдили каналҳо ва бозгашти рӯзи ҳафтумро ҳисоб кунед.",
    },
    relatedCourses: ["javascript-2", "javascript-pro", "data-analytics"],
    lessons: [
      {
        id: "session-count",
        title: {
          en: "Count daily sessions and page views",
          ru: "Посчитайте сессии и просмотры за день",
          tg: "Session ва дидани саҳифаҳои як рӯзро ҳисоб кунед",
        },
        teaching: {
          en: "Analytics events share sessionId within a visit. Several events from one session count as one visit. Page views measure every page_view event in the window. Filter to a UTC day before counting, since an event stream can span midnight.",
          ru: "События одного посещения имеют общий sessionId. Несколько таких событий считаются одним посещением. Просмотры считают каждое событие page_view. Сначала отфильтруйте по дню в UTC, так как поток может пересекать полночь.",
          tg: "Рӯйдодҳои як боздид sessionId-и яксон доранд. Чанд рӯйдод аз ҳамон session як боздид ҳисоб мешавад. Барои дидани саҳифа ҳар page_view ҳисоб мешавад. Пеш аз ҳисоб аз рӯи рӯзи UTC филтр кунед, зеро рӯйдодҳо аз нисфи шаб гузашта метавонанд.",
        },
        task: {
          en: "Implement solve(events, day). Events have sessionId, type and an ISO UTC timestamp at ending in Z. day is YYYY-MM-DD in UTC. Return { activeSessions, pageViews } for that day. Every matching event can make a session active, while only type 'page_view' adds a view.",
          ru: "Реализуйте solve(events, day). У события есть sessionId, type и ISO-время at в UTC с Z. day — YYYY-MM-DD в UTC. Верните { activeSessions, pageViews }. Любое событие в этот день делает сессию активной, а просмотр добавляет только тип 'page_view'.",
          tg: "solve(events, day)-ро нависед. Рӯйдодҳо sessionId, type ва at дар формати ISO UTC бо Z доранд. day рӯзи YYYY-MM-DD дар UTC аст. { activeSessions, pageViews }-ро баргардонед. Ҳар рӯйдоди ҳамон рӯз session-ро фаъол мекунад. Танҳо 'page_view' ҳисобкунаки дидани саҳифаро зиёд мекунад.",
        },
        hint: {
          en: "Filter by the day prefix, add session ids to a Set, and count matching page views separately.",
          ru: "Отфильтруйте события по префиксу даты, складывайте id сессий в Set и отдельно считайте просмотры.",
          tg: "Аз рӯи аввали сана филтр кунед, id-и session-ҳоро дар Set гузоред ва page_view-ро ҷудо ҳисоб кунед.",
        },
        starter: `function solve(events, day) {
  return { activeSessions: events.length, pageViews: 0 };
}`,
        tests: [
          {
            args: [
              [
                { sessionId: "s1", type: "page_view", at: "2026-05-01T00:00:00Z" },
                { sessionId: "s1", type: "page_view", at: "2026-05-01T17:00:00Z" },
                { sessionId: "s2", type: "signup", at: "2026-05-01T17:04:00Z" },
                { sessionId: "s2", type: "page_view", at: "2026-05-01T18:04:00Z" },
                { sessionId: "s3", type: "purchase", at: "2026-05-02T00:00:00Z" },
                { sessionId: "s4", type: "page_view", at: "2026-04-30T23:59:59Z" },
              ],
              "2026-05-01",
            ],
            expected: { activeSessions: 2, pageViews: 3 },
          },
          {
            args: [
              [
                { sessionId: "x1", type: "purchase", at: "2026-06-11T00:00:00Z" },
                { sessionId: "x2", type: "page_view", at: "2026-06-11T11:30:00Z" },
                { sessionId: "x3", type: "purchase", at: "2026-06-11T22:00:00Z" },
                { sessionId: "x3", type: "page_view", at: "2026-06-11T22:01:00Z" },
                { sessionId: "x4", type: "signup", at: "2026-06-12T00:00:00Z" },
              ],
              "2026-06-11",
            ],
            expected: { activeSessions: 3, pageViews: 2 },
          },
          {
            args: [
              [],
              "2026-06-11",
            ],
            expected: { activeSessions: 0, pageViews: 0 },
          },
        ],
        solution: `function solve(events, day) {
  const active = new Set();
  let pageViews = 0;

  for (const { sessionId, type, at } of events) {
    if (at.slice(0, 10) !== day) continue;
    active.add(sessionId);
    if (type === "page_view") pageViews++;
  }

  return { activeSessions: active.size, pageViews };
}`,
      },
      {
        id: "channel-conversion",
        title: {
          en: "Calculate conversion by acquisition channel",
          ru: "Рассчитайте конверсию по каналам",
          tg: "Табдилро аз рӯи канали ҷалб ҳисоб кунед",
        },
        teaching: {
          en: "Conversion here measures the share of sessions with at least one purchase. Build the denominator from the session table. This preserves channels with no sales. Deduplicate purchase events by session before adding conversions and ignore events outside the session table.",
          ru: "Конверсия — доля сессий хотя бы с одной покупкой. Возьмите знаменатель из списка сессий, чтобы сохранить каналы без продаж. Устраните повторные покупки одной сессии и пропустите события для неизвестных сессий.",
          tg: "Табдил ҳиссаи session-ҳоест, ки ақаллан як харид доранд. Шумораи умумиро аз рӯйхати session гиред, то каналҳои бе фурӯш монанд. Харидҳои як session-ро як бор ҳисоб кунед ва рӯйдодҳои session-и номаълумро гузаред.",
        },
        task: {
          en: "Implement solve(sessions, events). Sessions have unique id and lowercase channel. Events have sessionId and type. Return an array of { channel, sessions, purchasedSessions, conversionBps }, sorted by channel ascending. Count any session with type 'purchase' once. Round purchasedSessions ÷ sessions × 10000 with Math.round. Ignore unknown session ids.",
          ru: "Реализуйте solve(sessions, events). У сессии уникальный id и channel в нижнем регистре. У события sessionId и type. Верните массив { channel, sessions, purchasedSessions, conversionBps } по возрастанию channel. Считайте сессию с 'purchase' один раз. Округлите purchasedSessions ÷ sessions × 10000 через Math.round. Игнорируйте неизвестные id.",
          tg: "solve(sessions, events)-ро нависед. Ҳар session id-и ягона ва channel бо ҳарфи хурд дорад. Рӯйдод sessionId ва type дорад. Массиви { channel, sessions, purchasedSessions, conversionBps }-ро аз рӯи channel афзоянда ҷобаҷо кунед. Session-и дорои 'purchase'-ро як бор ҳисоб кунед. purchasedSessions ÷ sessions × 10000-ро бо Math.round яклухт кунед. Id-ҳои номаълумро гузаред.",
        },
        hint: {
          en: "Put purchased session ids in a Set, then loop over sessions and group by channel in a Map.",
          ru: "Поместите id сессий с покупкой в Set, затем обойдите сессии и сгруппируйте их через Map.",
          tg: "Id-и session-ҳои дорои харидро дар Set гузоред. Баъд session-ҳоро аз назар гузаронед ва дар Map аз рӯи channel гурӯҳ кунед.",
        },
        starter: `function solve(sessions, events) {
  return [];
}`,
        tests: [
          {
            args: [
              [
                { id: "a1", channel: "organic" },
                { id: "a2", channel: "paid" },
                { id: "a3", channel: "organic" },
                { id: "a4", channel: "direct" },
                { id: "a5", channel: "paid" },
              ],
              [
                { sessionId: "a1", type: "purchase" },
                { sessionId: "a1", type: "purchase" },
                { sessionId: "a3", type: "page_view" },
                { sessionId: "a4", type: "purchase" },
                { sessionId: "orphan", type: "purchase" },
              ],
            ],
            expected: [
              { channel: "direct", sessions: 1, purchasedSessions: 1, conversionBps: 10000 },
              { channel: "organic", sessions: 2, purchasedSessions: 1, conversionBps: 5000 },
              { channel: "paid", sessions: 2, purchasedSessions: 0, conversionBps: 0 },
            ],
          },
          {
            args: [
              [
                { id: "e1", channel: "email" },
                { id: "r1", channel: "referral" },
                { id: "e2", channel: "email" },
                { id: "e3", channel: "email" },
              ],
              [
                { sessionId: "e2", type: "purchase" },
                { sessionId: "e3", type: "purchase" },
                { sessionId: "r1", type: "signup" },
              ],
            ],
            expected: [
              { channel: "email", sessions: 3, purchasedSessions: 2, conversionBps: 6667 },
              { channel: "referral", sessions: 1, purchasedSessions: 0, conversionBps: 0 },
            ],
          },
        ],
        solution: `function solve(sessions, events) {
  const purchasers = new Set();
  for (const event of events) {
    if (event.type === "purchase") purchasers.add(event.sessionId);
  }

  const byChannel = new Map();
  for (const { id, channel } of sessions) {
    const group = byChannel.get(channel) ?? { sessions: 0, purchasedSessions: 0 };
    group.sessions++;
    if (purchasers.has(id)) group.purchasedSessions++;
    byChannel.set(channel, group);
  }

  return [...byChannel.keys()].sort().map(channel => {
    const { sessions, purchasedSessions } = byChannel.get(channel);
    return {
      channel,
      sessions,
      purchasedSessions,
      conversionBps: Math.round(purchasedSessions / sessions * 10000),
    };
  });
}`,
      },
      {
        id: "signup-cohorts",
        title: {
          en: "Measure day-seven retention",
          ru: "Рассчитайте удержание на седьмой день",
          tg: "Бозгашти рӯзи ҳафтумро ҳисоб кунед",
        },
        teaching: {
          en: "A signup cohort groups users by their first signup date. Day-seven retention asks who returned on exactly the seventh UTC calendar day after that date. A signup can be duplicated, events can arrive in any order, and repeated activity on day seven still counts once per user.",
          ru: "Когорта объединяет пользователей по дате первой регистрации. Удержание показывает, кто вернулся ровно на седьмой календарный день по UTC. Регистрации могут дублироваться, события приходить в любом порядке. Несколько действий на седьмой день считаются одним возвратом.",
          tg: "Когорт корбаронро аз рӯи санаи аввалин сабтином гурӯҳ мекунад. Нишондиҳанда мепурсад, ки кӣ маҳз рӯзи ҳафтуми тақвимии UTC баргашт. Сабтином такрор шуда метавонад ва рӯйдодҳо бо ҳар тартиб мерасанд. Чанд фаъолият дар рӯзи ҳафтум як бозгашт ҳисоб мешавад.",
        },
        task: {
          en: "Implement solve(events). Events have userId, type ('signup' or 'activity') and ISO UTC at ending in Z. Use each user’s earliest signup day. Count that user as retained only if an 'activity' occurs exactly seven UTC calendar days later. Return cohorts sorted by signupDay as { signupDay, signedUp, returnedOnDay7, retentionBps }. Use Math.round(returnedOnDay7 ÷ signedUp × 10000) and include cohorts with zero returns.",
          ru: "Реализуйте solve(events). У события есть userId, type ('signup' или 'activity') и ISO-время at в UTC с Z. Возьмите первый день регистрации пользователя. Возврат — событие 'activity' ровно через семь календарных дней UTC. Верните по возрастанию signupDay объекты { signupDay, signedUp, returnedOnDay7, retentionBps }. Округлите returnedOnDay7 ÷ signedUp × 10000 через Math.round. Сохраните когорты без возвратов.",
          tg: "solve(events)-ро нависед. Рӯйдод userId, type ('signup' ё 'activity') ва at дар ISO UTC бо Z дорад. Рӯзи аввалин сабтиноми корбарро гиред. 'activity' маҳз пас аз ҳафт рӯзи тақвимии UTC бозгашт ҳисоб мешавад. Аз рӯи signupDay афзоянда объектҳои { signupDay, signedUp, returnedOnDay7, retentionBps }-ро баргардонед. returnedOnDay7 ÷ signedUp × 10000-ро бо Math.round яклухт кунед ва когортҳои бе бозгаштро нигоҳ доред.",
        },
        hint: {
          en: "Index the earliest signup dates and activity dates separately. Look up just the UTC target day for each registered user before aggregating.",
          ru: "Отдельно соберите ранние даты регистрации и дни активности. Для каждого зарегистрированного пользователя проверьте одну целевую дату в UTC перед подсчётом.",
          tg: "Санаҳои аввалини сабтином ва рӯзҳои фаъолиятро ҷудо ҷамъ кунед. Пеш аз ҳисоб барои ҳар корбари сабтиномшуда танҳо рӯзи мақсади UTC-ро санҷед.",
        },
        starter: `function solve(events) {
  return [];
}`,
        tests: [
          {
            args: [
              [
                { userId: "u1", type: "signup", at: "2026-03-02T08:00:00Z" },
                { userId: "u2", type: "activity", at: "2026-03-09T01:00:00Z" },
                { userId: "u3", type: "activity", at: "2026-03-09T23:00:00Z" },
                { userId: "u1", type: "signup", at: "2026-03-01T09:00:00Z" },
                { userId: "u2", type: "signup", at: "2026-03-01T23:59:59Z" },
                { userId: "u3", type: "signup", at: "2026-03-02T07:00:00Z" },
                { userId: "u4", type: "signup", at: "2026-03-03T00:00:00Z" },
                { userId: "u1", type: "activity", at: "2026-03-08T00:00:00Z" },
                { userId: "u1", type: "activity", at: "2026-03-08T20:00:00Z" },
                { userId: "ghost", type: "activity", at: "2026-03-08T00:00:00Z" },
              ],
            ],
            expected: [
              { signupDay: "2026-03-01", signedUp: 2, returnedOnDay7: 1, retentionBps: 5000 },
              { signupDay: "2026-03-02", signedUp: 1, returnedOnDay7: 1, retentionBps: 10000 },
              { signupDay: "2026-03-03", signedUp: 1, returnedOnDay7: 0, retentionBps: 0 },
            ],
          },
          {
            args: [
              [
                { userId: "A", type: "signup", at: "2025-12-29T23:59:59Z" },
                { userId: "C", type: "activity", at: "2026-01-05T00:00:00Z" },
                { userId: "B", type: "activity", at: "2026-01-04T18:00:00Z" },
                { userId: "D", type: "signup", at: "2025-12-31T20:00:00Z" },
                { userId: "B", type: "signup", at: "2025-12-29T10:00:00Z" },
                { userId: "C", type: "signup", at: "2025-12-29T02:00:00Z" },
                { userId: "A", type: "activity", at: "2026-01-05T20:00:00Z" },
              ],
            ],
            expected: [
              { signupDay: "2025-12-29", signedUp: 3, returnedOnDay7: 2, retentionBps: 6667 },
              { signupDay: "2025-12-31", signedUp: 1, returnedOnDay7: 0, retentionBps: 0 },
            ],
          },
        ],
        solution: `function solve(events) {
  const dayMs = 86400000;
  const signupByUser = new Map();
  const activityByUser = new Map();

  for (const { userId, type, at } of events) {
    const day = at.slice(0, 10);
    if (type === "signup") {
      const firstDay = signupByUser.get(userId);
      if (!firstDay || day < firstDay) signupByUser.set(userId, day);
    } else if (type === "activity") {
      const dates = activityByUser.get(userId) ?? new Set();
      dates.add(day);
      activityByUser.set(userId, dates);
    }
  }

  const cohorts = new Map();
  for (const [userId, signupDay] of signupByUser) {
    const cohort = cohorts.get(signupDay) ?? { signedUp: 0, returnedOnDay7: 0 };
    cohort.signedUp++;
    const signupMidnight = Date.parse(signupDay + "T00:00:00Z");
    const day7 = new Date(signupMidnight + 7 * dayMs).toISOString().slice(0, 10);
    if (activityByUser.get(userId)?.has(day7)) cohort.returnedOnDay7++;
    cohorts.set(signupDay, cohort);
  }

  return [...cohorts.keys()].sort().map(signupDay => {
    const { signedUp, returnedOnDay7 } = cohorts.get(signupDay);
    return {
      signupDay,
      signedUp,
      returnedOnDay7,
      retentionBps: Math.round(returnedOnDay7 / signedUp * 10000),
    };
  });
}`,
      },
      {
        id: "channel-quality-review",
        title: {
          en: "Capstone: compare acquisition and retention by channel",
          ru: "Итоговый проект: привлечение и удержание по каналам",
          tg: "Лоиҳаи ҷамъбастӣ: ҷалб ва бозгашти корбарон аз рӯи канал",
        },
        teaching: {
          en: "The product team wants one report showing whether each channel brings signups and whether those people return. The imported sessions are the denominator for conversion. Use the earliest valid signup per user to credit one session and one channel. Returning on day seven is independent of the channel used to return.",
          ru: "Команде продукта нужен один отчёт, который покажет, приводят ли каналы к регистрации и возвращаются ли эти люди. Все загруженные сессии входят в знаменатель конверсии. Относите к пользователю первую действительную регистрацию, одну сессию и один канал. Возврат на седьмой день может произойти через любой канал.",
          tg: "Ба дастаи маҳсулот як ҳисобот лозим аст, то бинад, ки кадом канал сабтином меорад ва оё он корбарон бармегарданд. Ҳамаи сеансҳои дода ба махраҷи табдил дохил мешаванд. Барои ҳар корбар аввалин сабтиноми эътиборнок, як сеанс ва як каналро гиред. Дар рӯзи ҳафтум корбар аз ҳар канал баргашта метавонад.",
        },
        task: {
          en: "Implement solve(sessions, events). Sessions have unique id, userId and channel. Events have userId, type ('signup' or 'activity') and ISO UTC at ending in Z; signup events also have sessionId. A signup is valid only when the session exists and belongs to the user. Attribute each user’s earliest valid signup to that session’s channel. For equal timestamps use the lexicographically smaller sessionId. Count that user once as returned if any activity for them occurs exactly seven UTC calendar days later. Return one row per channel as { channel, sessions, signups, returnedOnDay7, conversionBps, retentionBps } sorted by channel ascending. Compute conversion as signups ÷ sessions and retention as returnedOnDay7 ÷ signups. Multiply by 10000 and round with Math.round; use 0 when the denominator is zero.",
          ru: "Реализуйте solve(sessions, events). У сессии есть уникальный id, userId и channel. У события есть userId, type ('signup' или 'activity') и ISO-время at в UTC с Z, у регистрации ещё sessionId. Учитывайте регистрацию, только если сессия существует и принадлежит пользователю. Отнесите первую действительную регистрацию пользователя к каналу этой сессии; при одинаковом at берите лексикографически меньший sessionId. Считайте один возврат, если есть любое действие пользователя ровно через семь календарных дней UTC. Верните по строке { channel, sessions, signups, returnedOnDay7, conversionBps, retentionBps } на канал, отсортированной по channel. Конверсия равна signups ÷ sessions, удержание равно returnedOnDay7 ÷ signups. Умножьте на 10000, округлите через Math.round и верните 0 при нулевом знаменателе.",
          tg: "solve(sessions, events)-ро нависед. Сеанс id-и ягона, userId ва channel дорад. Рӯйдод userId, type ('signup' ё 'activity') ва вақти at дар ISO UTC бо Z дорад. Сабтином sessionId ҳам дорад. Сабтином танҳо ҳангоми мавҷуд будани сеанс ва ба ҳамон корбар тааллуқ доштани он қабул мешавад. Аввалин сабтиноми дурусти ҳар корбарро ба канали ҳамон сеанс нисбат диҳед. Агар at баробар бошад, sessionId-и аз рӯи алифбо хурдтарро гиред. Як бозгашт ҳисоб кунед, агар фаъолияти корбар маҳз пас аз ҳафт рӯзи тақвимии UTC бошад. Барои ҳар канал { channel, sessions, signups, returnedOnDay7, conversionBps, retentionBps }-ро бо тартиби афзояндаи channel баргардонед. Табдил signups ÷ sessions ва бозгашт returnedOnDay7 ÷ signups аст. Ба 10000 зарб занед, бо Math.round яклухт кунед ва ҳангоми махраҷи сифр 0 гиред.",
        },
        hint: {
          en: "Index sessions by ID and count visits per channel. Keep the first valid signup and a set of activity dates per user. Add seven days to signup midnight in UTC before checking that set.",
          ru: "Соберите индекс сессий по ID и посчитайте посещения каждого канала. Храните первую действительную регистрацию и набор дат активности для каждого пользователя. Прибавьте семь суток к полуночи дня регистрации в UTC перед проверкой набора.",
          tg: "Сеансҳоро аз рӯи ID ҷустуҷӯшаванда кунед ва ташрифи ҳар каналро ҳисоб кунед. Аввалин сабтиноми дуруст ва маҷмӯи санаҳои фаъолияти ҳар корбарро нигоҳ доред. Пеш аз санҷиши маҷмӯъ ба нисфи шаби UTC-и рӯзи сабтином ҳафт рӯз илова кунед.",
        },
        starter: `function solve(sessions, events) {
  const channels = [...new Set(sessions.map(session => session.channel))].sort();
  return channels.map(channel => ({
    channel, sessions: 0, signups: 0, returnedOnDay7: 0,
    conversionBps: 0, retentionBps: 0,
  }));
}`,
        tests: [
          {
            "args": [
              [
                {
                  "id": "a1",
                  "userId": "u1",
                  "channel": "organic"
                },
                {
                  "id": "a2",
                  "userId": "u1",
                  "channel": "paid"
                },
                {
                  "id": "a3",
                  "userId": "u2",
                  "channel": "organic"
                },
                {
                  "id": "a4",
                  "userId": "u3",
                  "channel": "paid"
                },
                {
                  "id": "a5",
                  "userId": "u4",
                  "channel": "direct"
                },
                {
                  "id": "a6",
                  "userId": "u5",
                  "channel": "referral"
                }
              ],
              [
                {
                  "userId": "u1",
                  "sessionId": "a2",
                  "type": "signup",
                  "at": "2025-12-30T08:00:00Z"
                },
                {
                  "userId": "u3",
                  "type": "activity",
                  "at": "2026-01-07T23:59:59Z"
                },
                {
                  "userId": "u2",
                  "sessionId": "missing",
                  "type": "signup",
                  "at": "2025-12-28T07:00:00Z"
                },
                {
                  "userId": "u1",
                  "type": "activity",
                  "at": "2026-01-05T00:00:00Z"
                },
                {
                  "userId": "u2",
                  "type": "activity",
                  "at": "2026-01-04T12:00:00Z"
                },
                {
                  "userId": "u1",
                  "sessionId": "a1",
                  "type": "signup",
                  "at": "2025-12-29T23:59:59Z"
                },
                {
                  "userId": "u2",
                  "sessionId": "a3",
                  "type": "signup",
                  "at": "2025-12-29T11:00:00Z"
                },
                {
                  "userId": "u1",
                  "sessionId": "a6",
                  "type": "signup",
                  "at": "2025-12-28T00:00:00Z"
                },
                {
                  "userId": "u1",
                  "type": "activity",
                  "at": "2026-01-05T22:00:00Z"
                },
                {
                  "userId": "u3",
                  "sessionId": "a4",
                  "type": "signup",
                  "at": "2025-12-31T13:00:00Z"
                }
              ]
            ],
            "expected": [
              {
                "channel": "direct",
                "sessions": 1,
                "signups": 0,
                "returnedOnDay7": 0,
                "conversionBps": 0,
                "retentionBps": 0
              },
              {
                "channel": "organic",
                "sessions": 2,
                "signups": 2,
                "returnedOnDay7": 1,
                "conversionBps": 10000,
                "retentionBps": 5000
              },
              {
                "channel": "paid",
                "sessions": 2,
                "signups": 1,
                "returnedOnDay7": 1,
                "conversionBps": 5000,
                "retentionBps": 10000
              },
              {
                "channel": "referral",
                "sessions": 1,
                "signups": 0,
                "returnedOnDay7": 0,
                "conversionBps": 0,
                "retentionBps": 0
              }
            ]
          },
          {
            "args": [
              [
                {
                  "id": "z",
                  "userId": "p",
                  "channel": "email"
                },
                {
                  "id": "a",
                  "userId": "p",
                  "channel": "affiliate"
                },
                {
                  "id": "q",
                  "userId": "q",
                  "channel": "email"
                },
                {
                  "id": "r",
                  "userId": "r",
                  "channel": "email"
                }
              ],
              [
                {
                  "userId": "p",
                  "sessionId": "z",
                  "type": "signup",
                  "at": "2026-03-01T08:00:00Z"
                },
                {
                  "userId": "p",
                  "sessionId": "a",
                  "type": "signup",
                  "at": "2026-03-01T08:00:00Z"
                },
                {
                  "userId": "q",
                  "sessionId": "q",
                  "type": "signup",
                  "at": "2026-03-01T11:00:00Z"
                },
                {
                  "userId": "r",
                  "sessionId": "r",
                  "type": "signup",
                  "at": "2026-03-01T11:30:00Z"
                },
                {
                  "userId": "q",
                  "type": "activity",
                  "at": "2026-03-08T00:00:00Z"
                },
                {
                  "userId": "r",
                  "type": "activity",
                  "at": "2026-03-09T00:00:00Z"
                }
              ]
            ],
            "expected": [
              {
                "channel": "affiliate",
                "sessions": 1,
                "signups": 1,
                "returnedOnDay7": 0,
                "conversionBps": 10000,
                "retentionBps": 0
              },
              {
                "channel": "email",
                "sessions": 3,
                "signups": 2,
                "returnedOnDay7": 1,
                "conversionBps": 6667,
                "retentionBps": 5000
              }
            ]
          },
          {
            "args": [
              [],
              [
                {
                  "userId": "u",
                  "sessionId": "missing",
                  "type": "signup",
                  "at": "2026-03-01T08:00:00Z"
                }
              ]
            ],
            "expected": []
          },
        ],
        solution: `function solve(sessions, events) {
  const sessionById = new Map();
  const channelTotals = new Map();
  for (const { id, userId, channel } of sessions) {
    sessionById.set(id, { userId, channel });
    if (!channelTotals.has(channel))
      channelTotals.set(channel, { sessions: 0, signups: 0, returnedOnDay7: 0 });
    channelTotals.get(channel).sessions++;
  }

  const signupByUser = new Map();
  const activityByUser = new Map();
  for (const { userId, type, at, sessionId } of events) {
    if (type === "activity") {
      if (!activityByUser.has(userId)) activityByUser.set(userId, new Set());
      activityByUser.get(userId).add(at.slice(0, 10));
    } else if (type === "signup") {
      const session = sessionById.get(sessionId);
      if (!session || session.userId !== userId) continue;
      const time = Date.parse(at);
      const first = signupByUser.get(userId);
      if (!first || time < first.time || (time === first.time && sessionId < first.sessionId))
        signupByUser.set(userId, { time, sessionId, day: at.slice(0, 10), channel: session.channel });
    }
  }

  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  for (const [userId, signup] of signupByUser) {
    const totals = channelTotals.get(signup.channel);
    totals.signups++;
    const day7 = new Date(Date.parse(signup.day + "T00:00:00Z") + sevenDays).toISOString().slice(0, 10);
    if (activityByUser.get(userId)?.has(day7)) totals.returnedOnDay7++;
  }

  return [...channelTotals.keys()].sort().map(channel => {
    const totals = channelTotals.get(channel);
    return {
      channel, ...totals,
      conversionBps: Math.round(totals.signups * 10000 / totals.sessions),
      retentionBps: totals.signups ? Math.round(totals.returnedOnDay7 * 10000 / totals.signups) : 0,
    };
  });
}`,
      },
    ],
  },
];

