export interface TutorSource {
  questionId: string;
  topicId: string;
  title: string;
  file: string;
  sourceId: string;
  href?: string;
  lessonHref?: string;
  courseId?: string;
  courseTitle?: string;
  day?: number;
  matchedQuestion?: string;
}

export interface TutorStrikeNotice {
  kind?: 'off_topic' | 'profanity';
  strikes: number;
  maxStrikes: 3 | 5;
  blocked: boolean;
  blockedUntil: string | null;
}

export interface ModerationSummary {
  offTopic: TutorStrikeNotice;
  profanity: TutorStrikeNotice;
  blocked: boolean;
  blockReason: 'profanity' | 'off_topic' | null;
  blockedUntil: string | null;
}

export interface TutorWebSource {
  title: string;
  url: string;
}

export type TutorExplainStyle = 'default' | 'simpler' | 'another_example' | 'from_zero';

export function detectExplainStyle(text: string): TutorExplainStyle {
  const value = text.trim();
  if (
    /(?:сода\s*(?:кн|кун|тар)|нафаҳмидам|нафахмидам|проще|объясни\s+проще|не\s+понял|simpler|explain\s+simply|eli5|m[aá]s\s+sencillo|no\s+entend[ií])/iu.test(
      value,
    )
  ) {
    return 'simpler';
  }
  if (
    /(?:дигар\s+мисол|мисоли\s+дигар|боз\s+мисол|мисол\s+(?:бте|биор|деҳ|кати)|другой\s+пример|ещ[её]\s+пример|на\s+другом\s+примере|another\s+example|different\s+example|otro\s+ejemplo)/iu.test(
      value,
    )
  ) {
    return 'another_example';
  }
  if (
    /(?:аз\s+(?:нол|сифр|аввал)|ай\s+(?:нол|сифр)|с\s+нуля|from\s+(?:zero|scratch)|desde\s+cero)/iu.test(
      value,
    )
  ) {
    return 'from_zero';
  }
  return 'default';
}

// Short valid follow-ups ONLY when there is already a verified on-topic previous question.
const FOLLOW_UP_CLARIFICATION =
  /^(?:а\s+|ва\s+|и\s+)?(?:почему|зачем|как\s+это|как\s+работает|как\s+исправить|что\s+значит|в\s+ч[её]м\s+разница|приведи\s+пример|дай\s+пример|другой\s+пример|ещ[её]\s+пример|покажи\s+пример|покажи\s+код|пример|с\s+примером|проще|с\s+нуля|не\s+понял\w*|ещ[её]\s+раз|объясни\s+(?:проще|ещ[её]|с\s+нуля|на\s+(?:другом\s+)?примере)|чаро|чиба|чӣ\s+хел|чи\s+хел|фарқаш\s+чист|фаркаш\s+чист|аз\s+аввал|сода\s*(?:кн|кун|тар)|аз\s+(?:нол|сифр)|ай\s+(?:нол|сифр)|дигар\s+мисол|мисоли\s+дигар|бо\s+дигар\s+мисол|мисол\s+(?:биор|деҳ|бте|нишон\s+деҳ|кати)|бо\s+мисол|нафаҳмидам|нафахмидам|боз\s+содатар|содатар\s+фаҳмон|кодашро\s+нишон\s+деҳ|why|how\s+does\s+(?:it|that)\s+work|give\s+(?:me\s+)?an?\s+example|(?:another|different)\s+example|eli5|from\s+(?:zero|scratch)|show\s+(?:an?\s+)?example|show\s+code|simpler|explain\s+simply|i\s+don'?t\s+understand|what'?s\s+the\s+difference|por\s+qu[eé]|dame\s+un\s+ejemplo|otro\s+ejemplo|desde\s+cero|m[aá]s\s+sencillo|no\s+entend[ií])[\s?!.,]*$/iu;

export function isClarification(text: string): boolean {
  return FOLLOW_UP_CLARIFICATION.test(text.trim());
}

export function isStyleFollowUp(text: string): boolean {
  // “From scratch” refers to the last subject. “Explain CSS from scratch” has its own.
  return isClarification(text) && detectExplainStyle(text) !== 'default';
}

export function isDeepFollowUp(text: string): boolean {
  return (
    /^(?:ч[уқукӯ]+ур(?:тар)?\s*(?:фаҳмон|фахмон)?|глубже|подробнее|объясни подробнее|deeper|explain more|expand|más a fondo|con más detalle|explica más|profundiza)[.!?\s]*$/i.test(
      text.trim(),
    ) || /^саволи пешинаро(?:\s|$)/i.test(text.trim())
  );
}

export function wantsDeepExplanation(text: string): boolean {
  return /ч[уқукӯ]+ур|муфассал|подробн|глубже|in depth|deeper|explain more|a fondo|más detalle|en profundidad|profundiza|explica más/i.test(
    text,
  );
}
