'use client';

import { useEffect, useRef, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import type { InterfaceLocale } from '@/lib/locale';
import {
  EXPLANATION_COPY, rubricExample, rubricLocation, type HtmlExplanationCheckId,
  type HtmlExplanationFocus,
} from '@/lib/practice/explanation-copy';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';

type Props = { checkId: HtmlExplanationCheckId; locale: InterfaceLocale; revision: number };

export function PracticeExplanation({ revision, ...props }: Props) {
  const { user, loading } = useAccount();
  if (!user || loading) return null;
  // Never show a response for a different account, submission, or interface language.
  return <ExplanationButton key={user.id + ':' + props.checkId + ':' + props.locale + ':' + revision} accountId={user.id} {...props} />;
}

function ExplanationButton({ accountId, checkId, locale }: Omit<Props, 'revision'> & { accountId: string }) {
  const copy = EXPLANATION_COPY[locale];
  const [focus, setFocus] = useState<HtmlExplanationFocus | 'unavailable' | null>(null);
  const [pending, setPending] = useState(false);
  const inFlight = useRef<AbortController | null>(null);
  useEffect(() => () => inFlight.current?.abort(), []);

  async function explainFailure() {
    if (inFlight.current) return;
    const client = getSupabaseBrowserClient();
    if (!client) {
      setFocus('unavailable');
      return;
    }
    const controller = new AbortController();
    inFlight.current = controller;
    setPending(true);
    setFocus(null);
    try {
      const { data, error } = await getSessionWithTimeout(client);
      if (controller.signal.aborted) return;
      if (error || data.session?.user.id !== accountId) throw new Error('Explanation unavailable');
      const response = await fetch('/api/practice/explain', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + data.session.access_token,
        },
        body: JSON.stringify({ checkId, locale }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12_000)]),
      });
      if (!response.ok) throw new Error('Explanation unavailable');
      const { focus } = await response.json();
      if (focus !== 'location' && focus !== 'example') throw new Error('Invalid explanation');
      if (!controller.signal.aborted) setFocus(focus);
    } catch {
      if (!controller.signal.aborted) setFocus('unavailable');
    } finally {
      inFlight.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="button subtle"
        disabled={pending || focus === 'example' || focus === 'location'}
        aria-busy={pending}
        onClick={() => void explainFailure()}
      >
        {copy.explain}
      </button>
      {focus === 'unavailable' && <p role="status">{copy.unavailable}</p>}
      {focus === 'location' && <p role="status">{rubricLocation(locale, checkId)}</p>}
      {focus === 'example' && (
        <p role="status">{copy.example}{' '}<code className="break-all">{rubricExample(locale, checkId)}</code></p>
      )}
    </>
  );
}
