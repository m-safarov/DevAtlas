'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, Download, Search, CheckCircle2 } from 'lucide-react';
import type { AnswerSource, AnswerSummary } from '@/content/answers';
import { useLearningStore } from '@/stores/learning-store';
import { COPY } from '@/lib/i18n';
import { tr } from '@/lib/translate';
import { ANSWERS_LIBRARY_COPY } from './answers-library-copy';
import { PageHeading } from './page-heading';

type Props = {
  topics: AnswerSummary[];
  source: AnswerSource;
  group: number;
  query: string;
  page: number;
  pageCount: number;
  totalTopics: number;
  totalAnswers: number;
  deepAnswers: number;
  progressIds: string[][];
  groups: { id: number; count: number }[];
};
export function AnswersLibrary(props: Props) {
  const router = useRouter();
  const {
    topics,
    source,
    group,
    query,
    page,
    pageCount,
    totalTopics,
    totalAnswers,
    deepAnswers,
    progressIds,
    groups,
  } = props;
  const language = useLearningStore((state) => state.language);
  const contentLanguage = useLearningStore((state) => state.contentLanguage);
  const studied = useLearningStore((state) => state.studied);
  const studiedIds = new Set(studied);
  const learnedCount = progressIds.filter((ids) => ids.some((id) => studiedIds.has(id))).length;
  const copy = COPY[language];
  const text = ANSWERS_LIBRARY_COPY[language];
  function href(values: { source?: AnswerSource; group?: number; page?: number; q?: string }) {
    const params = new URLSearchParams();
    const selectedSource = values.source ?? source;
    const selectedGroup = values.group ?? group;
    const selectedQuery = values.q ?? query;
    if (selectedSource !== 'all') params.set('source', selectedSource);
    if (selectedGroup) params.set('group', String(selectedGroup));
    if (selectedQuery) params.set('q', selectedQuery);
    if (values.page && values.page > 1) params.set('page', String(values.page));
    return '/answers' + (params.size ? '?' + params.toString() : '');
  }
  const currentFilters = href({ page }).slice('/answers'.length);
  const hasLibrarySelection = source !== 'all' || group > 0 || page > 1;
  return (
    <>
      <PageHeading title={text.title} subtitle={text.subtitle}>
        <a className="button subtle" href="/answers/export" download>
          <Download size={17} />
          {text.download}
        </a>
      </PageHeading>
      <section className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="grid min-w-0 gap-1">
          <span className="badge w-fit">
            <BookOpen size={14} />
            {copy.recommended}
          </span>
          <h2 className="text-base font-semibold">{text.prepareTitle}</h2>
          <span className="text-sm text-muted-foreground">
            79 {text.topics} · {deepAnswers} {copy.questionsOf}
          </span>
        </div>
        <Link className="button primary" href={'/answers/deep-1' + currentFilters} prefetch={false}>
          {text.startReading}
          <ArrowRight size={17} />
        </Link>
      </section>
      <div className="answers-intro">
        <span>
          {totalAnswers} {text.uniqueQuestions} · 3 {text.sources}
        </span>
        <span>
          <CheckCircle2 size={15} />
          {learnedCount} {copy.learned.toLowerCase()}
        </span>
      </div>
      <nav className="answers-source-filters" aria-label={copy.source}>
        {(['all', 'deep', 'quiz', 'interview'] as const).map((value) => (
          <Link
            key={value}
            href={href({ source: value, group: 0 })}
            className={'button ' + (source === value ? 'primary' : 'subtle')}
            aria-current={source === value ? 'page' : undefined}
          >
            {value === 'all'
              ? copy.all
              : value === 'deep'
                ? text.deepRecommended
                : value === 'quiz'
                  ? copy.tests
                  : copy.interview}
          </Link>
        ))}
      </nav>
      <div className="month-grid answers-groups">
        {groups.map((item) => (
          <Link
            key={item.id}
            href={href({ group: group === item.id ? 0 : item.id })}
            className={'panel answer-group ' + (group === item.id ? 'selected' : '')}
            aria-current={group === item.id ? 'page' : undefined}
          >
            <span className="eyebrow">
              {copy.group} {item.id}
            </span>
            <h3>{copy[('group' + item.id) as 'group1' | 'group2' | 'group3']}</h3>
            <span>
              {item.count} {copy.questionsOf}
            </span>
          </Link>
        ))}
      </div>
      <section className="panel answers-directory">
        <form action="/answers" className="answers-search" key={query + source + group}>
          <label className="sr-only" htmlFor="answers-query">
            {copy.search}
          </label>
          <input
            id="answers-query"
            name="q"
            type="search"
            defaultValue={query}
            placeholder={text.searchPlaceholder}
            maxLength={200}
          />
          <input type="hidden" name="source" value={source} />
          <input type="hidden" name="group" value={group} />
          <button className="button primary" type="submit">
            <Search size={16} />
            {text.searchButton}
          </button>
        </form>
        <div className="section-heading">
          <h2>
            {copy.topics} <span className="count">{totalTopics}</span>
          </h2>
          {(group > 0 || query) && (
            <Link href={href({ group: 0, q: '' })}>{text.resetFilters}</Link>
          )}
        </div>
        <div className="answers-topic-grid">
          {topics.map((topic) => (
            <Link
              className="answer-topic-card"
              key={topic.id}
              href={'/answers/' + topic.id + (hasLibrarySelection ? currentFilters : '')}
              onNavigate={
                !hasLibrarySelection && currentFilters
                  ? (event) => {
                      event.preventDefault();
                      router.push('/answers/' + topic.id + currentFilters);
                    }
                  : undefined
              }
              prefetch={false}
            >
              <span className="eyebrow">
                {topic.sources.includes('quiz')
                  ? 'Deep + quiz'
                  : topic.sources.includes('deep')
                    ? 'Deep'
                    : 'Interview'}{' '}
                · {copy.group} {topic.group}
              </span>
              <h3>{tr(topic.title, contentLanguage)}</h3>
              <p lang={contentLanguage}>{tr(topic.preview, contentLanguage)}</p>
              <span>
                {topic.count
                  ? topic.count + ' ' + copy.questionsOf
                  : topic.relatedCount
                    ? text.sharedAnswer
                    : text.architectureExample}
                <ArrowRight size={16} />
              </span>
            </Link>
          ))}
        </div>
        {!topics.length && <p role="status">{copy.empty}</p>}
        <nav className="answers-pagination" aria-label={text.pages}>
          {page > 1 && (
            <Link className="button subtle" href={href({ page: page - 1 })}>
              {copy.previous}
            </Link>
          )}
          <span>
            {page} / {pageCount}
          </span>
          {page < pageCount && (
            <Link className="button subtle" href={href({ page: page + 1 })}>
              {copy.next}
            </Link>
          )}
        </nav>
      </section>
    </>
  );
}
