import { AlertTriangle, Layers, Send } from 'lucide-react';
import Link from 'next/link';
import type { Ref } from 'react';
import { BlockCountdown } from '@/components/ui/block-countdown';
import { MEMBERSHIP_COPY } from '@/lib/billing/copy';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { TUTOR_COPY } from '@/lib/tutor/copy';
import { STYLE_BUTTONS, type useTutorChat } from './use-tutor-chat';

export function TutorComposer({
  chat,
  inputRef,
  close,
}: {
  chat: ReturnType<typeof useTutorChat>;
  inputRef: Ref<HTMLTextAreaElement>;
  close: () => void;
}) {
  const {
    owner,
    access,
    uiLanguage,
    language,
    courseId,
    blockedNotice,
    setBlockedNotice,
    input,
    setInput,
    send,
    composerDisabled,
    hasSubject,
  } = chat;
  const ui = LEARNING_UI_COPY[uiLanguage];
  const chatCopy = TUTOR_COPY[uiLanguage];
  const prompts = LEARNING_UI_COPY[language];
  return (
    <div className="tutor-composer">
      {blockedNotice?.blocked && (
        <div className="mb-2 grid gap-2">
          <div className="tutor-blocked-banner" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <p>
              {chatCopy.blockedBanner} {chatCopy.warningBadge} {blockedNotice.strikes}/{blockedNotice.maxStrikes}
            </p>
          </div>
          <BlockCountdown
            blockedUntil={blockedNotice?.blockedUntil}
            language={uiLanguage}
            compact
            onExpire={() => setBlockedNotice(null)}
          />
        </div>
      )}
      {access === 'loading' ? (
        <p role="status">{MEMBERSHIP_COPY[uiLanguage].loading}</p>
      ) : access === 'locked' || !owner ? (
        <div className="tutor-signin">
          <p role="status">{owner ? MEMBERSHIP_COPY[uiLanguage].features.aiTutor : ui.tutorSignIn}</p>
          {!owner && (
            <Link className="button subtle" href="/login" onClick={close}>
              {ui.tutorLogin}
            </Link>
          )}
          {access === 'locked' && (
            <Link className="button subtle" href="/plans" onClick={close}>
              Pro
            </Link>
          )}
        </div>
      ) : null}
      <div className="tutor-shortcuts">
        <button
          className="button subtle"
          disabled={composerDisabled}
          onClick={() => setInput(courseId === 'react' ? prompts.promptReact : prompts.promptTopic)}
        >
          {courseId === 'react' ? 'useState?' : ui.tutorTopic}
        </button>
        <button
          className="button subtle"
          disabled={composerDisabled || !hasSubject}
          onClick={() => void send(true)}
        >
          <Layers size={15} />
          {ui.tutorDeep}
        </button>

        {hasSubject &&
          (Object.keys(STYLE_BUTTONS[uiLanguage]) as Array<keyof typeof STYLE_BUTTONS.en>).map(
            (style) => (
              <button
                key={style}
                type="button"
                className="button subtle"
                disabled={composerDisabled}
                onClick={() => void send(false, style)}
              >
                {STYLE_BUTTONS[uiLanguage][style]}
              </button>
            ),
          )}
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <label className="sr-only" htmlFor="tutor-input">
          {ui.tutorQuestion}
        </label>
        <textarea
          id="tutor-input"
          ref={inputRef}
          value={input}
          maxLength={1500}
          rows={3}
          disabled={composerDisabled}
          aria-describedby="tutor-key-hint"
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key !== 'Enter' ||
              event.shiftKey ||
              event.ctrlKey ||
              event.altKey ||
              event.metaKey ||
              event.nativeEvent.isComposing ||
              event.nativeEvent.keyCode === 229
            ) {
              return;
            }
            event.preventDefault();
            if (input.trim()) event.currentTarget.form?.requestSubmit();
          }}
          placeholder={ui.tutorPlaceholder}
        />
        <div className="tutor-composer-actions">
          <p id="tutor-key-hint" className="tutor-key-hint">
            {chatCopy.sendHint}
          </p>
          <button
            className="button primary"
            type="submit"
            disabled={composerDisabled || !input.trim()}
            aria-label={ui.tutorSend}
          >
            <Send size={17} />
            {ui.tutorSend}
          </button>
        </div>
      </form>
    </div>
  );
}
