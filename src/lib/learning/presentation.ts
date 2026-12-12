import type { LearningQuestion, LearningTopic } from '@/content/course';
import { exercisesForTopic } from '@/content/practice';
import type { PublishedRow } from '@/lib/courses/editor-fields';
import { reactFieldEdits, reactPractice } from '@/lib/courses/react-revisions';
import { reactQuizFeedback } from '@/content/react-quiz-feedback';
import { REACT_PRESENTATION_CASES, REACT_PRESENTATION_TAJIK_TITLES } from '@/content/react-presentation-cases';
import { REFERENCE_PRESENTATIONS_EN } from '@/content/reference-presentations-en';
import { courseText, courseTextLanguage, type CourseLesson } from '@/lib/courses/schema';
import { tr, type ContentLanguage } from '@/lib/translate';

type LocalizedText = { text: string; language: ContentLanguage };
export type LessonSlide =
  | {
      kind: 'explanation';
      title: string;
      titleLanguage: ContentLanguage;
      paragraphs: string[];
      bodyLanguage: ContentLanguage;
    }
  | ({ kind: 'example'; code: string; output?: LocalizedText } | ({ kind: 'example' } & LocalizedText))
  | { kind: 'goals' | 'practice' | 'summary'; steps: string[]; language: ContentLanguage }
  | ({ kind: 'mistake'; correction?: string; prompt?: string } & LocalizedText)
  | {
      kind: 'check';
      question: string;
      questionLanguage: ContentLanguage;
      answer: string;
      answerLanguage: ContentLanguage;
      feedback?: string;
    };

export type PresentationCase = {
  title: string;
  explanation: string;
  example: string;
  mistake: string;
  practice: string;
};

function brief(text: string) {
  const lines = text.trim().split(/\r?\n+|(?<=[.!?…])\s+(?=[\p{Lu}\d])/u).filter(Boolean);
  return lines.slice(0, lines[0]?.length > 240 ? 1 : 3);
}

function caseSlides(
  entry: PresentationCase,
  language: ContentLanguage,
  code?: string,
): LessonSlide[] {
  const { title, explanation, example, mistake, practice } = entry;
  return [
    { kind: 'explanation', title, titleLanguage: language, paragraphs: [explanation], bodyLanguage: language },
    code
      ? { kind: 'example', code, output: { text: example, language } }
      : { kind: 'example', text: example, language },
    { kind: 'mistake', text: mistake, language },
    { kind: 'practice', steps: [practice], language },
  ];
}

export function reactLessonSlides(
  topic: LearningTopic,
  language: ContentLanguage,
  questions: LearningQuestion[],
  rows: PublishedRow[] = [],
): LessonSlide[] {
  const authored = REACT_PRESENTATION_CASES[topic.id]?.[language];
  const records = rows.filter((row) => row.record_id.endsWith('/' + topic.id));
  const edits = reactFieldEdits(records);
  const translate = (text: string) => tr(text, language);
  const title = edits[topic.id + '.title']?.[language] ?? (language === 'ru' ? topic.titleRu :
    language === 'tg' ? REACT_PRESENTATION_TAJIK_TITLES[topic.id] ?? topic.title : translate(topic.title));
  if (authored) {
    const [explanation, example, mistake, practice] = authored;
    return caseSlides({ title, explanation, example, mistake, practice }, language);
  }
  const slides: LessonSlide[] = [{ kind: 'goals', steps: [title], language }];
  slides.push(...topic.explanation.map((section, index): LessonSlide => ({
    kind: 'explanation',
    title: edits[topic.id + '.section.' + index + '.title']?.[language] ?? translate(section.title),
    titleLanguage: language,
    paragraphs: brief(edits[topic.id + '.section.' + index + '.text']?.[language] ?? translate(section.text)),
    bodyLanguage: language,
  })));
  for (const code of topic.code) slides.push({ kind: 'example', code });
  const check = questions.find(({ explanation, options }) => explanation.trim() && options.length > 1)
    ?? questions.find(({ options }) => options.length > 1);
  if (check) {
    const question = edits[check.id + '.question']?.[language] ?? translate(check.question);
    const answer = translate(check.answer);
    const feedback = edits[check.id + '.explanation']?.[language] ?? reactQuizFeedback.get(check.sourceId)?.[language] ?? translate(check.explanation).trim();
    slides.push({ kind: 'check', question, questionLanguage: language, answer, answerLanguage: language, feedback });
    const wrong = check.options.find((option) => option !== check.answer && translate(option) !== answer);
    if (wrong) slides.push({ kind: 'mistake', prompt: question, text: translate(wrong), correction: answer, language });
  }
  const practice = records.some((row) => row.record_id === 'practice/' + topic.id)
    ? reactPractice(topic, records)[language][0]
    : exercisesForTopic(topic, language)[0];
  if (practice) slides.push({ kind: 'practice', steps: [practice.task, ...practice.criteria], language });
  if (topic.flow.length) slides.push({ kind: 'summary', steps: topic.flow.map(translate), language });
  return slides;
}

const EXAMPLE_TITLE = /\b(examples?|case study|scenario|demonstration|sample|worked|dialogue|model answer|handover card)\b/i;
const EXAMPLE_BODY = /\b(for example|for instance|imagine|e\.g\.|suppose|consider|demo|example|sample)\b/i;
const MISTAKE_TITLE = /\b((common|typical|frequent) (mistakes?|errors?|pitfalls?)|mistakes? in|what goes wrong)\b/i;

export function courseLessonSlides(lesson: CourseLesson, language: ContentLanguage): LessonSlide[] {
  const translatedReference = !lesson.title.en && language === 'en' && REFERENCE_PRESENTATIONS_EN[lesson.id];
  if (translatedReference)
    return caseSlides(translatedReference, language, lesson.sections.find(({ code }) => code?.trim())?.code);
  const text = (value: CourseLesson['title']) => courseText(value, language);
  const displayedLanguage = (value: CourseLesson['title']) => courseTextLanguage(value, language);
  const flow = lesson.learningFlow;
  const deck: LessonSlide[] = [{
    kind: 'goals',
    steps: [text(lesson.title), text(lesson.summary), ...(flow?.objectives.map(text) ?? [])],
    language,
  }];
  for (const section of lesson.sections) {
    const paragraphs = brief(text(section.body));
    if (paragraphs.length) {
      deck.push({
        kind: 'explanation',
        title: text(section.title),
        titleLanguage: displayedLanguage(section.title),
        paragraphs,
        bodyLanguage: displayedLanguage(section.body),
      });
    }
    if (section.code?.trim()) {
      const output = section.output && { text: text(section.output), language: displayedLanguage(section.output) };
      deck.push({ kind: 'example', code: section.code, output });
    }
  }
  if (!deck.some(({ kind }) => kind === 'example')) {
    if (flow?.demo.kind === 'code-trace') {
      deck.push({
        kind: 'example', code: flow.demo.code,
        output: { text: flow.demo.steps.map(({ explanation }) => text(explanation)).join('\n'), language },
      });
    } else {
      const example = flow?.miniChallenge?.example
        ?? lesson.sections.find(({ title }) => EXAMPLE_TITLE.test(title.en ?? ''))?.body
        ?? lesson.sections.find(({ body }) => EXAMPLE_BODY.test(body.en ?? ''))?.body
        ?? lesson.sections[1]?.body
        ?? lesson.sections[0].body;
      deck.push({ kind: 'example', text: text(example), language: displayedLanguage(example) });
    }
  }
  const prediction = flow?.prediction;
  const quiz = lesson.questions.find(({ hint }) => hint !== undefined) ?? lesson.questions[0];
  const check = prediction ? {
    question: prediction.prompt, answer: prediction.options[prediction.correctIndex],
    feedback: prediction.explanation, wrong: prediction.options.find((_, index) => index !== prediction.correctIndex),
  } : quiz && {
    question: quiz.question, answer: quiz.answer, feedback: quiz.hint,
    wrong: quiz.options.find((_, index) => index !== quiz.correctIndex),
  };
  if (check) deck.push({
    kind: 'check',
    question: text(check.question),
    questionLanguage: displayedLanguage(check.question),
    answer: text(check.answer),
    answerLanguage: displayedLanguage(check.answer),
    feedback: check.feedback && text(check.feedback),
  });
  const mistake = lesson.sections.find(({ title }) => MISTAKE_TITLE.test(title.en ?? ''))?.body;
  if (mistake) {
    deck.push({ kind: 'mistake', text: text(mistake), language: displayedLanguage(mistake) });
  } else if (check?.wrong) {
    deck.push({
      kind: 'mistake', prompt: text(check.question), text: text(check.wrong),
      correction: text(check.answer), language: displayedLanguage(check.wrong),
    });
  }
  const practice = flow?.miniChallenge ?? lesson.practice;
  if (practice) deck.push({ kind: 'practice', steps: [text(practice.task), ...practice.criteria.map(text)], language });
  deck.push({ kind: 'summary', steps: (flow?.summary ?? lesson.sections.map(({ title }) => title)).map(text), language });
  return deck;
}
