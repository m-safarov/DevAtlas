import { getTopic, questionsForTopic, type LearningTopic, type LearningQuestion } from '@/content/course';
import { reactQuizFeedback } from '@/content/react-quiz-feedback';
import { exercisesForTopic } from '@/content/practice';
import { tr } from '@/lib/translate';
import { publishedFields, type EditorFields, type PublishedRow } from './editor-fields';
import type { ReactFieldEdits, ReactLessonTranslations } from '@/lib/react-lesson-translations';
import type { ReactDay } from '@/lib/react-plan';

export function reactTopicRecord(
  topic: LearningTopic,
  questions: LearningQuestion[],
  part: 'lesson' | 'quiz' | 'practice',
  changes: EditorFields = {},
) {
  const fields: EditorFields = {};
  const translations: ReactLessonTranslations = { ru: {}, en: {} };
  function field(key: string, value: string) {
    fields[key] = value;
    return Object.hasOwn(changes, key) ? changes[key] : value;
  }
  function localized(key: string, text: string, ru = tr(text, 'ru'), en = tr(text, 'en')) {
    const tg = field(key + '.tg', text);
    const values = { tg, ru: field(key + '.ru', ru), en: field(key + '.en', en) };
    if (tg !== text || values.ru !== ru || values.en !== en) {
      const id = part === 'lesson' ? topic.id + '.' + key : key;
      (translations.edits ??= {})[id] = values;
    }
    return tg;
  }
  const revised = { ...topic };
  let revisedQuestions = questions;
  let exercises: ReturnType<typeof exercisesForTopic>[] = [];
  if (part === 'lesson') {
    revised.title = localized('title', topic.title, topic.titleRu);
    revised.titleRu = translations.edits?.[topic.id + '.title']?.ru ?? topic.titleRu;
    revised.explanation = topic.explanation.map((section, i) => ({
      title: localized('section.' + i + '.title', section.title),
      text: localized('section.' + i + '.text', section.text),
    }));
  }
  if (part === 'quiz') {
    revisedQuestions = questions.map((q) => {
      const feedback = reactQuizFeedback.get(q.sourceId);
      return {
        ...q,
        question: localized(q.id + '.question', q.question),
        explanation: localized(q.id + '.explanation', q.explanation, feedback?.ru, feedback?.en),
      };
    });
  }
  if (part === 'practice') {
    exercises = (['tg', 'ru', 'en'] as const).map((lang) =>
      exercisesForTopic(topic, lang).map((ex) => ({
        ...ex,
        task: field(ex.id + '.task.' + lang, ex.task),
        hint: field(ex.id + '.hint.' + lang, ex.hint),
        title: field(ex.id + '.title.' + lang, ex.title),
      })),
    );
  }
  return {
    id: part + '/' + topic.id,
    title: topic.titleRu,
    fields,
    topic: revised,
    questions: revisedQuestions,
    translations,
    exercises,
  };
}

export function reactRevised(
  topic: LearningTopic,
  questions: LearningQuestion[],
  part: 'lesson' | 'quiz' | 'practice',
  rows: PublishedRow[],
) {
  const record = reactTopicRecord(topic, questions, part);
  const snapshot = rows.find((row) => row.record_id === record.id)?.published;
  const changes = publishedFields(record.fields, snapshot);
  return changes && Object.keys(changes).length
    ? { ...reactTopicRecord(topic, questions, part, changes), revised: true }
    : { ...record, revised: false };
}

export function withReactTranslations(
  base: ReactLessonTranslations,
  extra: ReactLessonTranslations[],
) {
  const edits: ReactFieldEdits = Object.assign({}, base.edits, ...extra.map((item) => item.edits));
  return Object.keys(edits).length ? { ...base, edits } : base;
}

/** Read only valid, published records. Keep lookup keys independent of translated prose. */
export function reactFieldEdits(rows: PublishedRow[], part?: 'lesson' | 'quiz') {
  const edits: ReactFieldEdits = {};
  for (const row of rows) {
    const [kind, id] = row.record_id.split('/');
    if ((kind !== 'lesson' && kind !== 'quiz') || (part && kind !== part)) continue;
    const topic = getTopic(id);
    if (!topic || topic.month > 2) continue;
    const questions = kind === 'quiz' ? questionsForTopic(id) : [];
    const revised = reactRevised(topic, questions, kind, [row]);
    if (revised.revised) Object.assign(edits, revised.translations.edits);
  }
  return edits;
}

export function editedDayTitle(entry: ReactDay, edits: ReactFieldEdits) {
  if (!entry.topics.some((topic) => edits[topic.id + '.title'])) return;
  const prefix = entry.practiceOnly ? entry.title.slice(0, -entry.topics[0].titleRu.length) : '';
  const title = (lang: 'tg' | 'ru' | 'en') => prefix + entry.topics.map((topic) =>
    edits[topic.id + '.title']?.[lang] ?? (lang === 'ru' ? topic.titleRu : tr(topic.title, lang)),
  ).join(' · ');
  return { tg: title('tg'), ru: title('ru'), en: title('en') };
}

/** Small navigation lists need translated titles only, never the full lesson fields. */
export function reactTitleIndex<T extends Pick<LearningTopic, 'id' | 'title' | 'titleRu'>>(
  topics: T[], rows: PublishedRow[],
) {
  const all = reactFieldEdits(rows, 'lesson');
  const edits: ReactFieldEdits = {};
  const index = topics.map((topic) => {
    const key = topic.id + '.title';
    const values = all[key];
    if (!values) return topic;
    edits[key] = values;
    return { ...topic, title: values.tg, titleRu: values.ru };
  });
  return { index, edits };
}

export function reactPractice(topic: LearningTopic, rows: PublishedRow[]) {
  const { exercises: [tg, ru, en] } = reactRevised(topic, [], 'practice', rows);
  return { tg, ru, en };
}
