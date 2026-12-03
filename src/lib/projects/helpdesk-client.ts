import type { ActiveInterfaceLocale } from '@/lib/locale';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';

export type HelpdeskChapter = {
  title: string;
  outcome: string;
  sections: readonly { title: string; body: string }[];
  checks: readonly string[];
  hint: string;
};
export type PublicHelpdeskChapter = {
  id: string;
  minutes: number;
  content: Record<ActiveInterfaceLocale, Omit<HelpdeskChapter, 'hint'>>;
};

export type ChapterEvidence = {
  chapterId: string;
  url: string;
  notes: string;
  checks: number[];
};

export type SavedEvidence = ChapterEvidence & { updatedAt: string };
export type HelpdeskWorkspace = {
  plan: 'pro' | 'ultra';
  chapters: {
    id: string;
    hint: string;
    example: { file: string; code: string };
    content?: HelpdeskChapter;
    minutes?: number;
  }[];
  evidence: SavedEvidence[];
};

export class HelpdeskRequestError extends Error {
  constructor(public readonly status: number) {
    super(`Helpdesk request failed (${status})`);
  }
}

export async function fetchHelpdesk<T>(
  locale: ActiveInterfaceLocale,
  accountId: string | undefined,
  evidence?: ChapterEvidence,
): Promise<T> {
  const client = getSupabaseBrowserClient();
  if (!client) throw new HelpdeskRequestError(401);
  const { data, error } = await getSessionWithTimeout(client);
  const token = data.session?.access_token;
  if (error || !token || data.session?.user.id !== accountId) throw new HelpdeskRequestError(401);
  const response = await fetch(`/api/projects/helpdesk?locale=${locale}`, {
    method: evidence ? 'PUT' : 'GET',
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(evidence ? { 'Content-Type': 'application/json' } : {}),
    },
    body: evidence ? JSON.stringify(evidence) : undefined,
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new HelpdeskRequestError(response.status);
  return (await response.json()) as T;
}
