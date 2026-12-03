type Localized = { en: string; ru: string; tg: string };

export type NativeFinal = {
  title: Localized;
  brief: Localized;
  stages: Localized[];
  filename: string;
  starter: string;
  commands: string[][];
  cases: { input: string; output: string }[];
  files?: Record<string, string>;
};

const text = (en: string, ru: string, tg: string): Localized => ({ en, ru, tg });

export const NATIVE_FINALS: Record<string, NativeFinal> = {
  java: {
    title: text('Library loan report', 'Отчёт о выдаче книг', 'Гузориши китобҳои додашуда'),
    brief: text(
      'A library needs a closing report. Read one line per book from stdin as shelf|state, with a lowercase ASCII shelf and state available or lent. Ignore blanks and invalid lines. For every shelf with a valid book, print shelf|availableCount|lentCount in shelf order. When there are no valid records, print EMPTY.',
      'Библиотеке нужен отчёт на конец дня. Читайте из stdin по книге в строке в формате shelf|state. shelf состоит из строчных латинских букв, state — available или lent. Пропускайте пустые и неверные строки. Для каждой полки с корректной книгой выведите shelf|availableCount|lentCount по алфавиту полок. Когда корректных записей нет, выведите EMPTY.',
      'Китобхона барои охири рӯз гузориш мехоҳад. Аз stdin ҳар китобро дар сатри shelf|state хонед. shelf ҳарфҳои хурди лотинӣ дорад, state яке аз available ё lent аст. Сатрҳои холӣ ва нодурустро гузаронед. Барои ҳар рафи дорои китоби дуруст shelf|availableCount|lentCount-ро бо тартиби алифбои рафҳо диҳед. Агар сабти дуруст нест, EMPTY чоп кунед.',
    ),
    stages: [
      text(
        'Model a parsed book with a class or record and represent the two valid states.',
        'Опишите книгу отдельным классом или record и задайте два допустимых состояния.',
        'Китобро бо class ё record ва ду ҳолати иҷозашуда намоиш диҳед.',
      ),
      text(
        'Accumulate two counts per shelf, then sort the shelf names before printing.',
        'Накопите два счётчика на полку и отсортируйте названия полок перед выводом.',
        'Дар ҳар раф ду ҳисоб ҷамъ кунед ва пеш аз чоп номи рафҳоро ҷобаҷо кунед.',
      ),
      text(
        'Check a shelf whose entire stock is lent and a report with no valid books.',
        'Проверьте полку, где все книги выданы, и пустой отчёт.',
        'Рафи пурра ба хонандагон додашуда ва гузориши холиро санҷед.',
      ),
    ],
    filename: 'Main.java',
    starter: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        try (Scanner input = new Scanner(System.in, "UTF-8")) {
            while (input.hasNextLine()) {
                String line = input.nextLine();
                // Parse one book and update its shelf.
            }
            // Print the shelf report.
        }
    }
}
`,
    commands: [['java', '{source}']],
    cases: [
      {
        input: 'history|lent\ncode|available\ncode|lent\nhistory|lent\n',
        output: 'code|1|1\nhistory|0|2\n',
      },
      {
        input: '\nscience|available\nscience|lost\nscience|available\nother|lent|x\nart|lent\n',
        output: 'art|0|1\nscience|2|0\n',
      },
      { input: 'wrong\n|available\ncode|lost\n', output: 'EMPTY\n' },
    ],
  },
  csharp: {
    title: text(
      'Helpdesk turnaround report',
      'Отчёт о времени решения заявок',
      'Гузориши вақти ҳалли тикетҳо',
    ),
    brief: text(
      'Read completed tickets from stdin as queue|minutes, with a lowercase ASCII queue and a duration of 0–1440 whole minutes. Ignore blank and invalid lines. Print queue|count|totalMinutes|maxMinutes for each nonempty queue, by largest total first and then queue name in ascending ordinal order. Print EMPTY if no ticket is valid.',
      'Читайте закрытые заявки из stdin в формате queue|minutes. queue состоит из строчных латинских букв, время — целое число 0–1440 минут. Пропускайте пустые и неверные строки. Для каждой непустой очереди выведите queue|count|totalMinutes|maxMinutes, сначала по убыванию общего времени, затем по возрастанию имени (ordinal). Если корректных заявок нет, выведите EMPTY.',
      'Тикетҳои анҷомшударо аз stdin бо шакли queue|minutes хонед. queue аз ҳарфҳои хурди лотинӣ аст, вақт адади бутуни 0–1440 дақиқа. Сатрҳои холӣ ва нодурустро гузаронед. Барои ҳар навбати ғайрихолӣ queue|count|totalMinutes|maxMinutes чоп кунед: аввал аз вақти бештар ба камтар, барои баробарҳо аз рӯи номи навбат бо тартиби ordinal. Агар тикети дуруст нест, EMPTY чоп кунед.',
    ),
    stages: [
      text(
        'Parse each line with TryParse and reject out-of-range durations before aggregation.',
        'Разберите строку через TryParse и отклоните время вне диапазона до подсчёта.',
        'Сатрро бо TryParse хонед ва вақти берун аз ҳадро пеш аз ҳисоб рад кунед.',
      ),
      text(
        'Accumulate count, total and maximum for each queue using a dictionary or LINQ grouping.',
        'Соберите количество, сумму и максимум очереди с помощью словаря или группировки LINQ.',
        'Шумора, ҷамъ ва ҳадди калонро дар ҳар навбат бо dictionary ё гурӯҳбандии LINQ ҳисоб кунед.',
      ),
      text(
        'Run tests for a sorting tie, a zero-minute ticket and invalid input with the .NET 8 SDK.',
        'На .NET 8 SDK проверьте сортировку при равенстве итогов, нулевое время и неверный ввод.',
        'Дар .NET 8 SDK ҷамъҳои баробар, тикети сифрдақиқа ва вуруди нодурустро санҷед.',
      ),
    ],
    filename: 'Program.cs',
    starter: `using System;
using System.Collections.Generic;
using System.Linq;

string? line;
while ((line = Console.ReadLine()) != null)
{
    // Validate a completed ticket and update its queue.
}

// Sort and print the report.
`,
    files: {
      'Capstone.csproj': `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
    <NuGetAudit>false</NuGetAudit>
  </PropertyGroup>
</Project>
`,
      'NuGet.Config': '<configuration><packageSources><clear /></packageSources></configuration>\n',
    },
    commands: [
      ['dotnet', 'build', 'Capstone.csproj', '--nologo', '--verbosity', 'quiet'],
      ['dotnet', 'bin/Debug/net8.0/Capstone.dll'],
    ],
    cases: [
      {
        input: 'payments|18\nsupport|45\npayments|27\nsupport|0\n',
        output: 'payments|2|45|27\nsupport|2|45|45\n',
      },
      {
        input: 'ops|1440\nops|1441\nbilling|-1\nbilling|60\nops|8\nops|oops\n',
        output: 'ops|2|1448|1440\nbilling|1|60|60\n',
      },
      { input: '\noops\n|25\nops|1|2\nops|five\n', output: 'EMPTY\n' },
    ],
  },
  rust: {
    title: text('Inventory adjustment ledger', 'Реестр движений склада', 'Дафтари ҳаракати анбор'),
    brief: text(
      'Read one warehouse adjustment per line from stdin as sku|delta. SKU uses uppercase ASCII letters and digits. delta is a signed integer between -10000 and 10000. Ignore blank and invalid lines. Sum changes by SKU and print sku|netDelta by SKU ascending. Keep observed SKUs whose net is zero. If no record is valid, print EMPTY.',
      'Читайте одно складское движение на строку из stdin в формате sku|delta. SKU состоит из заглавных латинских букв и цифр, delta — целое от -10000 до 10000. Пропускайте пустые и неверные строки. Суммируйте движения по SKU и выведите sku|netDelta по возрастанию SKU. Оставляйте SKU с нулевой суммой. Если корректных строк нет, выведите EMPTY.',
      'Аз stdin ҳар ҳаракати анборро ҳамчун sku|delta дар як сатр хонед. SKU ҳарфҳои калони лотинӣ ва рақам дорад, delta адади бутуни аз -10000 то 10000 аст. Сатрҳои холӣ ва нодурустро гузаронед. Ҳаракатҳоро барои ҳар SKU ҷамъ карда sku|netDelta-ро аз рӯи SKU болорав чоп кунед. SKU-и ҷамъи сифр ҳам мемонад. Агар сабти дуруст нест, EMPTY диҳед.',
    ),
    stages: [
      text(
        'Parse a movement into Option or Result. Malformed input must not panic.',
        'Разберите запись через Option или Result. Ошибка формата не должна вызывать panic.',
        'Ҳаракатро бо Option ё Result хонед. Шакли нодуруст набояд panic диҳад.',
      ),
      text(
        'Accumulate signed totals in an ordered map, or sort keys after collecting them.',
        'Накопите суммы со знаком в упорядоченной карте или отсортируйте ключи после подсчёта.',
        'Ҷамъҳои аломатдорро дар map-и тартибдор ҳисоб кунед ё баъд калидҳоро ҷобаҷо кунед.',
      ),
      text(
        'Check a zero balance, a negative balance, and invalid quantity and SKU lines.',
        'Проверьте нулевой и отрицательный остаток, а также неверные количество и SKU.',
        'Бақияи сифр, бақияи манфӣ ва сатрҳои дорои шумора ё SKU-и нодурустро санҷед.',
      ),
    ],
    filename: 'main.rs',
    starter: `use std::io::{self, BufRead};

fn main() -> io::Result<()> {
    let stdin = io::stdin();
    for line in stdin.lock().lines() {
        let line = line?;
        // Parse the movement and update its SKU.
    }
    // Print the ordered ledger.
    Ok(())
}
`,
    commands: [['rustc', '{source}', '-o', 'capstone.exe'], ['./capstone.exe']],
    cases: [
      { input: 'B20|5\nA01|10\nB20|-7\nA01|-10\n', output: 'A01|0\nB20|-2\n' },
      { input: 'C4|10000\nC4|-9999\nX2|0\nC4|10001\ninvalid|8\n', output: 'C4|1\nX2|0\n' },
      { input: '\nX9|oops\nSKU|2|3\n|4\n', output: 'EMPTY\n' },
    ],
  },
  nodejs: {
    title: text('Ticket export monitor', 'Проверка экспорта заявок', 'Санҷиши содироти тикетҳо'),
    brief: text(
      'Read one JSON object per stdin line. A valid record has a lowercase ASCII queue string and status exactly open or closed. Ignore empty lines, invalid JSON and wrong field types or values. Print queue|openCount|closedCount for each valid queue in alphabetic order, or EMPTY if there are none.',
      'Читайте по одному JSON-объекту в строке из stdin. Корректная запись содержит queue из строчных латинских букв и status строго open или closed. Пропускайте пустые строки, невалидный JSON и неверные типы или значения. Выведите queue|openCount|closedCount по алфавиту очередей, либо EMPTY, если их нет.',
      'Аз stdin дар ҳар сатр як объекти JSON хонед. Сабти дуруст queue-и матнӣ бо ҳарфҳои хурди лотинӣ ва status-и фақат open ё closed дорад. Сатрҳои холӣ, JSON-и вайрон ва навъу қиматҳои нодурустро гузаронед. queue|openCount|closedCount-ро бо тартиби алифбо чоп кунед ё барои натиҷаи холӣ EMPTY диҳед.',
    ),
    stages: [
      text(
        'Read the stream with readline and handle a parse error on just that line.',
        'Читайте поток через readline и обрабатывайте ошибку разбора только для повреждённой строки.',
        'Ҷараёнро бо readline хонед ва хатои parse-ро танҳо барои ҳамон сатр ҳал кунед.',
      ),
      text(
        'Validate field types before updating a Map of queue counters.',
        'Проверяйте поля до обновления счётчиков очередей в Map.',
        'Пеш аз навсозии ҳисобҳои навбат дар Map навъи майдонҳоро санҷед.',
      ),
      text(
        'Confirm an invalid line in the middle does not stop the rest of the report.',
        'Убедитесь, что неверная строка в середине не останавливает весь отчёт.',
        'Санҷед, ки сатри нодуруст дар миёна гузориши боқимондаро намебандад.',
      ),
    ],
    filename: 'monitor.mjs',
    starter: `import { createInterface } from 'node:readline';

const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of lines) {
  // Parse this record and count its status.
}
// Print the report.
`,
    commands: [['node', '{source}']],
    cases: [
      {
        input:
          '{"queue":"tech","status":"open"}\n{"queue":"billing","status":"closed"}\nbad json\n{"queue":"tech","status":"closed"}\n',
        output: 'billing|0|1\ntech|1|1\n',
      },
      {
        input:
          '{"queue":"ops","status":"open"}\n{"queue":"ops","status":"open"}\n{"queue":"ops","status":"archived"}\n{"queue":3,"status":"closed"}\n{"queue":"sales","status":"closed"}\n',
        output: 'ops|2|0\nsales|0|1\n',
      },
      { input: 'null\n[]\n{"queue":"OPS","status":"open"}\n{"queue":"ops"}\n', output: 'EMPTY\n' },
    ],
  },
  swift: {
    title: text(
      'Category expense report',
      'Отчёт по категориям расходов',
      'Гузориши хароҷот аз рӯи гурӯҳ',
    ),
    brief: text(
      'Read expenses from stdin as category|cents. The category is lowercase ASCII and cents is a whole number from 0 to 100000. Skip blank or invalid lines. Print category|count|totalCents by total descending and then category ascending. Include categories that have a valid zero-cent expense. Print EMPTY if no expense is valid.',
      'Читайте расходы из stdin в формате category|cents. category — строчные латинские буквы, cents — целое число от 0 до 100000. Пропускайте пустые и неверные строки. Выведите category|count|totalCents по убыванию суммы, при равенстве — по алфавиту. Включите категории с корректным расходом на ноль. Если расходов нет, выведите EMPTY.',
      'Хароҷотро аз stdin бо шакли category|cents хонед. category танҳо ҳарфҳои хурди лотинӣ ва cents адади бутуни 0 то 100000 аст. Сатрҳои холӣ ё нодурустро гузаронед. category|count|totalCents-ро аз рӯи маблағ камшаванда ва барои баробарҳо аз рӯи алифбо чоп кунед. Гурӯҳи хароҷоти дурусти сифриро ҳам гиред. Агар сабти дуруст нест, EMPTY диҳед.',
    ),
    stages: [
      text(
        'Use readLine(), split with empty fields preserved, and handle failed Int conversion safely.',
        'Используйте readLine(), сохраняйте пустые поля при split и безопасно обрабатывайте ошибку Int.',
        'readLine()-ро истифода баред, дар split майдонҳои холиро нигоҳ доред ва хатои Int-ро бехатар ҳал кунед.',
      ),
      text(
        'Accumulate a count and total per category, then implement the two-key sort.',
        'Подсчитайте количество и сумму по каждой категории, затем отсортируйте по двум ключам.',
        'Шумора ва маблағи ҳар гурӯҳро ҳисоб кунед ва натиҷаро бо ду калид ҷобаҷо кунед.',
      ),
      text(
        'Check a sorting tie, a valid zero amount and a damaged row.',
        'Проверьте равные суммы, допустимый ноль и повреждённую строку.',
        'Маблағҳои баробар, сифри дуруст ва сатри вайронро санҷед.',
      ),
    ],
    filename: 'report.swift',
    starter: `while let line = readLine() {
    // Parse one expense and update its category.
}

// Print the sorted report.
`,
    commands: [['swift', '{source}']],
    cases: [
      {
        input: 'food|250\ntravel|900\nfood|650\nbooks|0\n',
        output: 'food|2|900\ntravel|1|900\nbooks|1|0\n',
      },
      {
        input: 'tools|100000\nother|10\ntools|100001\nother|25\nBooks|2\nother|-2\n',
        output: 'tools|1|100000\nother|2|35\n',
      },
      { input: '|5\nfood|\nfood|x\nfood|1|2\n', output: 'EMPTY\n' },
    ],
  },
  ruby: {
    title: text(
      'Workshop capacity rollup',
      'Сводка загрузки мастерских',
      'Гузориши ҷойҳои устохонаҳо',
    ),
    brief: text(
      'Read workshop bookings from stdin as workshop|state|seats. A workshop uses lowercase ASCII letters. state is booked or cancelled, and seats is an integer from 1 to 50. Skip invalid rows. For every workshop with a valid row, print workshop|bookedSeats|cancelledSeats sorted by workshop name. A workshop with only cancellations still appears. Print EMPTY if there are no valid rows.',
      'Читайте из stdin бронирования в формате workshop|state|seats. workshop — строчные латинские буквы, state — booked или cancelled, seats — целое число от 1 до 50. Пропускайте неверные строки. Для каждой мастерской с корректной записью выведите workshop|bookedSeats|cancelledSeats по алфавиту. Покажите и мастерскую с одними отменами. Если корректных записей нет, выведите EMPTY.',
      'Сабтҳои ҷойро аз stdin бо шакли workshop|state|seats хонед. workshop ҳарфҳои хурди лотинӣ дорад, state booked ё cancelled ва seats адади бутуни 1 то 50 аст. Сатри нодурустро гузаронед. Барои ҳар устохонаи сабти дуруст workshop|bookedSeats|cancelledSeats-ро бо тартиби алифбо чоп кунед. Устохонаи фақат бекоршуда ҳам меояд. Агар сабти дуруст нест, EMPTY диҳед.',
    ),
    stages: [
      text(
        'Parse exactly three fields and validate the seat count before updating anything.',
        'Разбирайте ровно три поля и проверяйте число мест до любого обновления.',
        'Маҳз се майдон хонед ва шумораи ҷойро пеш аз навсозӣ санҷед.',
      ),
      text(
        'Use a Hash with a separate pair of counters for each workshop.',
        'Храните отдельную пару счётчиков для каждой мастерской в Hash.',
        'Дар Hash барои ҳар устохона ду ҳисобкунаки ҷудо нигоҳ доред.',
      ),
      text(
        'Test a cancellation-only workshop, a large booking and the empty report.',
        'Проверьте мастерскую с одними отменами, большую бронь и пустой отчёт.',
        'Устохонаи фақат бекоршуда, сабти калон ва гузориши холиро санҷед.',
      ),
    ],
    filename: 'workshops.rb',
    starter: `STDIN.each_line do |line|
  # Read an individual booking.
end

# Print the totals by workshop name.
`,
    commands: [['ruby', '{source}']],
    cases: [
      {
        input: 'craft|booked|8\nart|cancelled|3\ncraft|booked|5\ncraft|cancelled|2\n',
        output: 'art|0|3\ncraft|13|2\n',
      },
      {
        input:
          'code|booked|50\ncode|booked|51\nwood|cancelled|1\ncode|waitlist|5\ncode|cancelled|10\n',
        output: 'code|50|10\nwood|0|1\n',
      },
      { input: 'bad\nart|booked|0\nart|cancelled|x\n|booked|4\n', output: 'EMPTY\n' },
    ],
  },
  bash: {
    title: text(
      'Request log incident report',
      'Отчёт по журналу запросов',
      'Гузориши дархостҳои сабтшуда',
    ),
    brief: text(
      'Read synthetic request lines from stdin as method|status. Accept only GET and POST and a three-digit status 100–599. Skip blank lines but count every other invalid line as skipped. Print four lines in this order: get_ok=N, post_ok=N, errors=N, skipped=N. A success is 200–299 for the given method. An error is 400–599 for either method. Other valid statuses affect no counter. Use Bash 4 or later.',
      'Читайте учебные запросы из stdin в формате method|status. Допустимы только GET и POST и трёхзначный статус 100–599. Пустые строки пропускайте, остальные неверные считайте в skipped. Выведите четыре строки по порядку: get_ok=N, post_ok=N, errors=N, skipped=N. Успех — 200–299 для метода, ошибка — 400–599 для любого метода. Остальные корректные статусы не меняют счётчики. Нужен Bash 4 или новее.',
      'Дархостҳои омӯзиширо аз stdin ҳамчун method|status хонед. Танҳо GET ва POST бо status-и серақамаи 100–599 дурустанд. Сатрҳои холиро гузаронед, дигар сатрҳои нодурустро дар skipped ҳисоб кунед. Чор сатрро бо тартиби get_ok=N, post_ok=N, errors=N, skipped=N чоп кунед. Муваффақият 200–299 барои ҳамон метод аст, хато 400–599 барои ҳар ду метод. Status-ҳои дигари дуруст ҳисобро тағйир намедиҳанд. Bash 4 ё навтар лозим аст.',
    ),
    stages: [
      text(
        'Read a full line with IFS= and read -r. Handle a final line without a newline.',
        'Читайте строку целиком через IFS= и read -r. Обработайте последний ввод без перевода строки.',
        'Сатрро пурра бо IFS= ва read -r хонед. Сатри охирини бе newline-ро ҳам гиред.',
      ),
      text(
        'Separate validation from counting with case or Bash pattern matching.',
        'Отделите валидацию от подсчёта через case или проверку шаблона Bash.',
        'Бо case ё pattern-и Bash санҷишро аз ҳисоб ҷудо кунед.',
      ),
      text(
        'Compare a mixed file, boundary codes and empty input.',
        'Сравните результаты для смешанного лога, граничных кодов и пустого ввода.',
        'Натиҷаи файли омехта, кодҳои канорӣ ва вуруди холиро санҷед.',
      ),
    ],
    filename: 'report.sh',
    starter: `#!/usr/bin/env bash

while IFS= read -r line || [[ -n $line ]]; do
  # Validate a complete request line and update the counters.
  :
done

# Print the four counters in the required order.
`,
    commands: [['bash', '{source}']],
    cases: [
      {
        input: 'GET|200\nPOST|201\nGET|302\nGET|404\nPOST|503\nBAD|200\n\n',
        output: 'get_ok=1\npost_ok=1\nerrors=2\nskipped=1\n',
      },
      {
        input: 'GET|299\nPOST|199\nPOST|400\nPOST|599\nGET|600\nGET|20a\nGET|500|x\nPOST|204',
        output: 'get_ok=1\npost_ok=1\nerrors=2\nskipped=3\n',
      },
      { input: '', output: 'get_ok=0\npost_ok=0\nerrors=0\nskipped=0\n' },
    ],
  },
  mongodb: {
    title: text(
      'Paid order quantities by SKU',
      'Количество товаров в оплаченных заказах',
      'Шумораи мол дар фармоишҳои пардохтшуда',
    ),
    brief: text(
      'Read one JSON array of synthetic orders from stdin. Each has status paid or pending and an items array of { sku, qty }, with ASCII uppercase letters and digits in sku and positive whole qty. Use a MongoDB 6.0+ local training server. Start a database-level aggregation with $documents. Keep only paid orders, unwind items, and sum quantities by SKU. Print sku|totalQty by SKU ascending, or EMPTY when no paid order has items. Use only the inline fixture and a read-only aggregation.',
      'В stdin передаётся один JSON-массив учебных заказов. Каждый содержит status paid или pending и массив items с { sku, qty }. sku — заглавные латинские буквы и цифры, qty — положительное целое. Нужен локальный учебный MongoDB 6.0+. Начните агрегацию уровня базы с $documents. Оставьте оплаченные заказы, разверните items и просуммируйте количество по SKU. Выведите sku|totalQty по возрастанию либо EMPTY, если оплаченных позиций нет. Используйте только входные документы и агрегацию на чтение.',
      'Аз stdin як массиви JSON-и фармоишҳои омӯзиширо хонед. Ҳар фармоиш status-и paid ё pending ва items бо { sku, qty } дорад. sku аз ҳарфҳои калони лотинӣ ва рақам иборат аст, qty адади бутуни мусбат. MongoDB 6.0+-и маҳаллии омӯзишӣ лозим аст. Агрегатсияи сатҳи базаро аз $documents оғоз кунед. Танҳо paid-ро гиред, items-ро ҷудо кунед ва шумораро барои ҳар SKU ҷамъ кунед. sku|totalQty-ро болорав чоп кунед, агар мол нест EMPTY диҳед. Танҳо сабтҳои вурудӣ ва агрегатсияи хонданро истифода баред.',
    ),
    stages: [
      text(
        'Supply the parsed documents to db.aggregate() as the first $documents stage.',
        'Передайте разобранные документы в db.aggregate() первой стадией $documents.',
        'Ҳуҷҷатҳои хондашударо дар db.aggregate() ҳамчун марҳилаи аввалини $documents диҳед.',
      ),
      text(
        'Select paid orders, expand their items, then group and sort by SKU.',
        'Отберите оплаченные заказы, разверните позиции, затем сгруппируйте и отсортируйте по SKU.',
        'Фармоишҳои paid-ро интихоб кунед, items-ро ҷудо кунед, баъд аз рӯи SKU ҷамъ ва ҷобаҷо кунед.',
      ),
      text(
        'Compare repeated SKU quantities across orders and the case with no paid items.',
        'Сверьте повторяющиеся SKU в разных заказах и отчёт без оплаченных позиций.',
        'Шумораи SKU-и такроршударо байни фармоишҳо ва ҳолати бе моли пардохтшуда санҷед.',
      ),
    ],
    filename: 'orders.js',
    starter: `const fs = require('fs');
const orders = JSON.parse(fs.readFileSync(0, 'utf8'));

// Build the database-level pipeline with these inline documents.
// Run db.aggregate(pipeline) and print only the report rows.
`,
    commands: [
      [
        'mongosh',
        '--quiet',
        '--norc',
        'mongodb://127.0.0.1:27017/devatlas_training?serverSelectionTimeoutMS=2000',
        '--file',
        '{source}',
      ],
    ],
    cases: [
      {
        input:
          '[{"status":"paid","items":[{"sku":"B2","qty":2},{"sku":"A1","qty":1}]},{"status":"pending","items":[{"sku":"A1","qty":50}]},{"status":"paid","items":[{"sku":"B2","qty":3},{"sku":"C3","qty":4}]}]\n',
        output: 'A1|1\nB2|5\nC3|4\n',
      },
      {
        input:
          '[{"status":"paid","items":[]},{"status":"paid","items":[{"sku":"Z9","qty":1},{"sku":"Z9","qty":2},{"sku":"A1","qty":4}]},{"status":"pending","items":[{"sku":"NEW","qty":6}]}]\n',
        output: 'A1|4\nZ9|3\n',
      },
      {
        input:
          '[{"status":"paid","items":[]},{"status":"pending","items":[{"sku":"A1","qty":7}]}]\n',
        output: 'EMPTY\n',
      },
    ],
  },
};
