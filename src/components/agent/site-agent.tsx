'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Sparkles } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { removeOldAgentChat } from '@/lib/agent/agent-reply';
import { useAppStore } from '@/stores/app-store';
import { useLearningStore } from '@/stores/learning-store';
import { AssistantPetAvatar } from './assistant-pet-avatar';
import { AGENT_COPY } from './site-agent-copy';
import type { VoicePhase } from './use-voice-assistant';

const VoiceAssistantPanel = dynamic(() =>
  import('./voice-assistant-panel').then((module) => module.VoiceAssistantPanel),
);

/** Switching the active account starts a fresh voice session. */
export function SiteAgent() {
  const { user } = useAccount();
  return <OwnedSiteAgent key={user?.id ?? 'guest'} owner={user?.id ?? null} />;
}

function OwnedSiteAgent({ owner }: { owner: string | null }) {
  const label = useLearningStore((state) => AGENT_COPY[state.language].assistant);
  const tutorOpen = useAppStore((state) => state.tutorDrawerOpen);
  const setTutorOpen = useAppStore((state) => state.setTutorDrawerOpen);
  const bubble = useRef<HTMLButtonElement>(null);
  const stopVoice = useRef<(() => void) | null>(null);
  const [panel, setPanel] = useState<'idle' | 'open' | 'closed'>('idle');
  const [preview, setPreview] = useState<{ phase: VoicePhase; audioLevel: number }>({
    phase: 'idle',
    audioLevel: 0,
  });

  const open = panel === 'open';
  if (tutorOpen && open) setPanel('closed');

  const dismiss = useCallback(() => setPanel('closed'), []);
  const close = useCallback(() => {
    stopVoice.current?.();
    setPanel('closed');
    bubble.current?.focus();
  }, []);

  // The old chat still needs to be removed even if this owner never opens the panel.
  useEffect(() => {
    try {
      removeOldAgentChat(localStorage, owner);
    } catch {
      // Blocked storage has nothing to clean.
    }
  }, [owner]);

  return (
    <>
      <button
        type="button"
        className="agent-bubble tutor-bubble"
        aria-label="AI Tutor"
        title="AI Tutor"
        onClick={() => setTutorOpen(true)}
      >
        <Sparkles size={22} />
      </button>
      {!tutorOpen && (
        <button
          ref={bubble}
          type="button"
          className={'agent-bubble' + (open ? ' is-open' : '')}
          aria-expanded={open}
          aria-label={label}
          title={label}
          onClick={() => (open ? close() : setPanel('open'))}
          onKeyDown={(event) => {
            // The panel handles Escape after its module has loaded.
            if (event.key === 'Escape' && open && !stopVoice.current) {
              event.preventDefault();
              close();
            }
          }}
        >
          <span
            className="assistant-pet assistant-pet-compact relative inline-flex items-center justify-center"
            style={{ width: 38, height: 38 }}
            aria-hidden="true"
            data-phase={preview.phase}
          >
            <AssistantPetAvatar phase={preview.phase} size={38} level={preview.audioLevel} />
          </span>
          <span className="agent-pulse" aria-hidden="true" />
        </button>
      )}
      {panel !== 'idle' && (
        <VoiceAssistantPanel
          owner={owner}
          open={open && !tutorOpen}
          stopRef={stopVoice}
          onClose={close}
          onDismiss={dismiss}
          onPreviewChange={setPreview}
        />
      )}
    </>
  );
}
