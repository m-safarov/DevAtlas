import { AlertTriangle, ArrowUpRight, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import type { InterfaceLocale } from '@/lib/locale';
import { TUTOR_COPY } from '@/lib/tutor/copy';
import type { ChatMessage } from './use-tutor-chat';

function safeInternalPath(href: string | undefined): string | null {
  if (!href || !href.startsWith('/') || href.startsWith('//') || /[\\\u0000-\u001f]/.test(href))
    return null;
  return href;
}

/** Splits assistant replies into plain paragraphs and formatted fenced code blocks safely. */
function MessageBody({ text }: { text: string }) {
  if (!text.includes('```')) {
    return <p className="whitespace-pre-wrap">{text}</p>;
  }
  const parts = text.split(/(```[a-z0-9+#-]*\n[\s\S]*?```)/gi);
  return (
    <div className="grid gap-2">
      {parts.map((part, index) => {
        const match = part.match(/^```([a-z0-9+#-]*)\n([\s\S]*?)```$/i);
        if (match) {
          const lang = match[1] || 'code';
          const code = match[2].trimEnd();
          return (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-slate-700/60 bg-[#0b1120] text-[#e2e8f0]"
            >
              <div className="border-b border-slate-700/60 px-3 py-1 font-mono text-[11px] text-sky-300">
                {lang}
              </div>
              <pre className="m-0 max-h-64 overflow-auto p-3 font-mono text-xs leading-5">
                <code>{code}</code>
              </pre>
            </div>
          );
        }
        const trimmed = part.trim();
        return trimmed ? (
          <p key={index} className="m-0 whitespace-pre-wrap">
            {trimmed}
          </p>
        ) : null;
      })}
    </div>
  );
}

export function TutorMessage({
  message,
  language,
  close,
}: {
  message: ChatMessage;
  language: InterfaceLocale;
  close: () => void;
}) {
  const ui = LEARNING_UI_COPY[language];
  const chatCopy = TUTOR_COPY[language];
  const primaryHref = safeInternalPath(
    message.source?.lessonHref ||
      message.source?.href ||
      (message.source?.topicId
        ? '/lesson/' + encodeURIComponent(message.source.topicId)
        : undefined),
  );
  const answersHref = safeInternalPath(message.source?.href);
  const showAnswersLink = Boolean(answersHref && answersHref !== primaryHref);
  return (
    <div
      className={
        'tutor-message ' +
        message.sender +
        (message.warning ? ' tutor-warning' : '') +
        (message.error ? ' tutor-error' : '')
      }
    >
      {message.warning && (
        <div className="tutor-warning-badge" role="status">
          <AlertTriangle size={14} aria-hidden="true" />
          <span>
            {chatCopy.warningBadge} {message.warning.strikes}/{message.warning.maxStrikes}
          </span>
        </div>
      )}

      {message.mode && !message.warning && (
        <span className="tutor-origin">
          {message.mode === 'online' ? chatCopy.online : chatCopy.local}
        </span>
      )}
      <MessageBody
        text={
          message.id === 'welcome'
            ? chatCopy.welcome
            : message.errorKey
              ? ui[message.errorKey]
              : message.text
        }
      />
      {message.source && primaryHref && (
        <div className="tutor-source tutor-source-card">
          <div className="tutor-source-meta">
            <BookOpen size={14} aria-hidden="true" />
            <span>
              {ui.source} {message.source.courseTitle ? `${message.source.courseTitle} · ` : ''}
              {message.source.title}
            </span>
          </div>
          <div className="tutor-source-links">
            <Link className="tutor-source-link" href={primaryHref} onClick={close}>
              <span>{chatCopy.openLesson}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            {showAnswersLink && answersHref && (
              <Link className="tutor-source-link subtle" href={answersHref} onClick={close}>
                <span>{chatCopy.openAnswers}</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      )}
      {message.webSources && message.webSources.length > 0 && (
        <div className="tutor-web-sources">
          <span>{chatCopy.webSources}</span>
          {message.webSources.map((src) => (
            <a
              key={src.url}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="tutor-web-link"
            >
              {src.title}
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
