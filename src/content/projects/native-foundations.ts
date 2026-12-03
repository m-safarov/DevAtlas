import type { NativeFinal } from './native-finals';
import { words as t } from './browser-finals';

export const FOUNDATION_FINALS: Record<string, NativeFinal> = {
  python: {
    title: t('Expense report for a club', 'Отчёт о расходах клуба', 'Ҳисоботи хароҷоти маҳфил'),
    brief: t(
      'Read one expense per line from stdin as category|cents. A category consists of lowercase ASCII letters. Cents must be a nonnegative base-10 integer using ASCII digits. Skip invalid lines. Print total|N first, then category|sum in alphabetical order. For no valid input print only total|0.',
      'Читайте расходы из stdin в формате категория|центы, по одному в строке. Категория содержит только строчные латинские буквы, сумма — неотрицательное целое из цифр 0–9. Пропустите некорректные строки. Напечатайте total|N и далее категория|сумма по алфавиту. Если записей нет, напечатайте только total|0.',
      'Аз stdin дар ҳар сатр category|cents хонед. Номи гурӯҳ аз ҳарфҳои хурди лотинӣ ва маблағ аз рақамҳои 0–9 иборат аст. Сатрҳои нодурустро гузаред. Аввал total|N, баъд барои ҳар гурӯҳ category|sum бо тартиби алифбо чоп кунед. Агар сабти дуруст набошад, фақат total|0 чоп кунед.',
    ),
    stages: [
      t('Read and validate rows.', 'Прочитайте и проверьте строки.', 'Сатрҳоро хонед ва санҷед.'),
      t(
        'Accumulate cents by category and compute the total.',
        'Сложите суммы по категориям и общий итог.',
        'Маблағҳоро аз рӯйи гурӯҳ ва дар маҷмӯъ ҷамъ кунед.',
      ),
      t(
        'Print the final ledger; test repeated categories, zero and invalid input.',
        'Выведите отчёт. Проверьте повторы, ноль и испорченный ввод.',
        'Ҳисоботро чоп кунед. Гурӯҳи такрорӣ, сифр ва сатри хаторо санҷед.',
      ),
    ],
    filename: 'expenses.py',
    starter: 'import sys\n\nrows = sys.stdin.read().splitlines()\n# TODO\n',
    commands: [['{python}', '{source}']],
    cases: [
      { input: 'paper|25\nfood|12\nfood|8\n', output: 'total|45\nfood|20\npaper|25' },
      { input: 'bad\nfood|-2\nFood|5\n', output: 'total|0' },
      { input: 'pen|0\nbag|04\npen|9\na|1|2\n', output: 'total|13\nbag|4\npen|9' },
    ],
  },
  php: {
    title: t('Library reservations desk', 'Стол бронирования книг', 'Мизи бандкунии китобҳо'),
    brief: t(
      'Process stdin actions in order, one per line: hold|book or cancel|book. A book ID uses lowercase ASCII letters. Holding a held book or cancelling an unheld one is rejected. Ignore malformed lines. Print held|LIST (comma-separated IDs sorted alphabetically, or -), then rejected|COUNT.',
      'Выполните действия из stdin по порядку: hold|книга или cancel|книга, одно в строке. ID книги содержит строчные латинские буквы. Повторная бронь и отмена отсутствующей брони считаются отказом. Строки неверного формата игнорируйте. Выведите held|СПИСОК (ID по алфавиту через запятую или -), затем rejected|ЧИСЛО.',
      'Фармонҳоро бо навбат аз stdin хонед: дар ҳар сатр hold|book ё cancel|book. ID аз ҳарфҳои хурди лотинӣ иборат аст. Бандкунии такрорӣ ва бекор кардани банди вуҷуднадошта рад мешавад. Сатрҳои нодурустро гузаред. Аввал held|LIST (ID-ҳо бо вергул аз рӯйи алифбо ё -), сипас rejected|COUNT чоп кунед.',
    ),
    stages: [
      t('Parse valid actions.', 'Разберите команды.', 'Фармонҳои дурустро ҷудо кунед.'),
      t(
        'Track each reservation and count rejected actions.',
        'Обновляйте брони и считайте отказы.',
        'Ҳар банд ва шумораи дархостҳои радшударо ҳисоб кунед.',
      ),
      t(
        'Produce a stable report after cancellations and repeated requests.',
        'Соберите итог после отмен и повторных запросов.',
        'Баъди бекоркунӣ ва фармони такрорӣ ҳисоботи ниҳоиро бароред.',
      ),
    ],
    filename: 'desk.php',
    starter:
      '<?php\ndeclare(strict_types=1);\n$rows = file("php://stdin", FILE_IGNORE_NEW_LINES);\n// TODO\n',
    commands: [['php', '{source}']],
    cases: [
      { input: 'hold|pen\nhold|atlas\nhold|pen\n', output: 'held|atlas,pen\nrejected|1' },
      { input: 'cancel|map\nhold|map\ncancel|map\ncancel|map\n', output: 'held|-\nrejected|2' },
      { input: 'hold|A\nunknown|book\nhold|a|b\n', output: 'held|-\nrejected|0' },
    ],
  },
};
