'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Sparkles, HelpCircle } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { TutorComposer } from '@/components/agent/tutor-composer';
import { TutorMessage } from '@/components/agent/tutor-message';
import { useTutorChat } from '@/components/agent/use-tutor-chat';
import { useTutorSize } from '@/components/agent/use-tutor-size';
import { AtlasLoader3D } from '@/components/learning/atlas-loader-3d';
import { RulesModal, RULES_COPY } from '@/components/layout/rules-modal';
import { LEARNING_UI_COPY } from '@/lib/learning-ui-copy';
import { TUTOR_COPY } from '@/lib/tutor/copy';
import { useAppStore } from '@/stores/app-store';
import { useLearningStore } from '@/stores/learning-store';

export function TutorDrawer() {
  const { user } = useAccount();
  const course = useLearningStore((state) => state.selectedCourse);
  return <TutorSession key={(user?.id ?? 'guest') + ':' + course} />;
}

function TutorSession() {
  const open = useAppStore((state) => state.tutorDrawerOpen);
  const setOpen = useAppStore((state) => state.setTutorDrawerOpen);
  const chat = useTutorChat(open);
  const { messages, loading, uiLanguage } = chat;
  const { panelWidth, handle } = useTutorSize(open, TUTOR_COPY[uiLanguage].resize);
  const ui = LEARNING_UI_COPY[uiLanguage];
  const rulesCopy = RULES_COPY[uiLanguage];
  const [rulesOpen, setRulesOpen] = useState(false);
  const close = () => setOpen(false);
  const dialog = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messageList = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (inputRef.current?.disabled) dialog.current?.focus();
    else inputRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !rulesOpen) setOpen(false);
      if (event.key !== 'Tab') return;
      const controls = dialog.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), textarea:not([disabled]), a[href], [role="separator"][tabindex="0"]',
      );
      if (!controls?.length) return;
      const first = controls[0],
        last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
      previousFocus?.focus();
    };
  }, [open, setOpen, rulesOpen]);

  useEffect(() => {
    if (messageList.current) messageList.current.scrollTop = messageList.current.scrollHeight;
  }, [messages, loading, open]);
  if (!open) return null;
  return (
    <div className="tutor-backdrop" onClick={() => setOpen(false)}>
      <aside
        id="tutor-panel"
        className="tutor-panel"
        role="dialog"
        tabIndex={-1}
        aria-modal="true"
        aria-labelledby="tutor-title"
        ref={dialog}
        style={{ width: panelWidth }}
        onClick={(event) => event.stopPropagation()}
      >
        {handle}
        <div className="tutor-heading">
          <div>
            <h2 id="tutor-title">
              <Sparkles size={19} /> AI Tutor
            </h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="icon-button"
              onClick={() => setRulesOpen(true)}
              aria-label={rulesCopy.buttonLabel}
              title={rulesCopy.buttonLabel}
            >
              <HelpCircle size={18} />
            </button>
            <button
              className="icon-button"
              onClick={() => setOpen(false)}
              aria-label={ui.tutorClose}
            >
              <X size={20} />
            </button>
          </div>
        </div>
        <div
          className="tutor-messages"
          aria-live="polite"
          aria-relevant="additions"
          ref={messageList}
        >
          {messages.map((message) => (
            <TutorMessage key={message.id} message={message} language={uiLanguage} close={close} />
          ))}
          {loading && (
            <div role="status" className="tutor-loading flex items-center justify-center py-3">
              <AtlasLoader3D size="sm" />
              <span className="sr-only">{ui.tutorLoading}</span>
            </div>
          )}
        </div>

        <TutorComposer chat={chat} inputRef={inputRef} close={close} />
      </aside>
      <RulesModal open={rulesOpen} language={uiLanguage} onClose={() => setRulesOpen(false)} />
    </div>
  );
}
