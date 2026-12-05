import { t, type Text } from './placement-types';

// The linked teaching sections for these items illustrate the topic, but the immediate
// review needs to explain the distinction made by the question.
export const COURSE_ASSESSMENT_EXPLANATIONS: Readonly<Record<string, Text>> = {
  'ai-cartoon-shorts-day-26-q2': t(
    'Рӯйхати навозиш қисмҳои як силсиларо ҷамъ мекунад. Тамошобин қисми навбатӣ ё қисмҳои пешинаро осонтар меёбад.',
    'Плейлист собирает выпуски одной серии. Зрителю проще найти предыдущую или следующую часть.',
    'A playlist groups episodes in one place so viewers can find earlier episodes and continue to the next one.',
    'La lista reúne los episodios y permite encontrar fácilmente el anterior o el siguiente.',
  ),
  'ai-cartoon-shorts-day-16-q1': t(
    'Матни кӯтоҳро дар экрани телефон зуд хондан мумкин аст. Ин тавсияи таҳрир аст ва аз суръати нутқ вобаста аст.',
    'Короткую подпись легче прочесть на телефоне. Это ориентир для монтажа, который зависит от темпа речи.',
    'Short captions are easier to read on a phone. This is an editing guideline that depends on how quickly the speaker talks.',
    'Los subtítulos cortos se leen mejor en el móvil. Es una pauta de edición que depende del ritmo del habla.',
  ),
  'ai-cartoon-shorts-day-22-q3': t(
    'Натиҷаҳои соатҳои аввал тасвири пурра намедиҳанд. Барои муқоиса ба чанд рӯзи маълумот оид ба нигоҳдории тамошобин назар кунед.',
    'Первые часы дают неполную картину. Для сравнения посмотрите на удержание зрителей за несколько дней.',
    'The first hours give an incomplete picture. Compare audience retention across several days before drawing conclusions.',
    'Las primeras horas dan una imagen incompleta. Compara la retención durante varios días antes de sacar conclusiones.',
  ),
  'ai-coding-tools-day-14-q1': t(
    'Агар дархости муштарӣ ба шакли зарурии JSON мувофиқ набошад, сервер хатои дархости 400 бармегардонад.',
    'Если запрос клиента содержит некорректный JSON, сервер возвращает 400 Bad Request и не обрабатывает тело.',
    'Malformed JSON makes the request invalid. The server can return 400 Bad Request before processing the body.',
    'El JSON mal formado invalida la solicitud. El servidor puede devolver 400 Bad Request antes de procesar el cuerpo.',
  ),
  'ai-business-automation-day-03-q3': t(
    'Аломати + барои ду сатри JavaScript онҳоро мечаспонад. Пеш аз ҷамъкунӣ нархро ба адади дуруст ё сентҳои бутун табдил диҳед.',
    'Оператор + склеивает две строки. Проверьте и преобразуйте цены в числа, а для расчётов денег используйте целые центы.',
    'JavaScript + concatenates two strings. Validate the price and convert it to a number, preferably integer cents for money calculations.',
    'En JavaScript, + concatena dos cadenas. Valida el precio y conviértelo a un número, preferiblemente céntimos enteros.',
  ),
  'python-data-science-day-12-q1': t(
    'Қимати ниҳоӣ ҳам миёна ва ҳам инҳирофи стандартиро дигар мекунад. Дар намунаи хурд он метавонад Z-холи худро паст кунад.',
    'Выброс меняет среднее и увеличивает стандартное отклонение. На малой выборке его собственный Z-балл может остаться ниже порога.',
    'An extreme value shifts the mean and enlarges the standard deviation. In a small sample, its own Z-score can stay below the cutoff.',
    'Un valor extremo desplaza la media y aumenta la desviación estándar. En una muestra pequeña, su propio valor Z puede quedar por debajo del umbral.',
  ),
};
