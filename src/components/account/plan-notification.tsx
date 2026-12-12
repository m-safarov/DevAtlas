'use client';

import { useEffect, useState } from 'react';
import { refreshMemberPlan } from '@/components/courses/use-membership-status';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { planForTier, planName } from '@/lib/billing/plans';
import type { MembershipTier } from '@/lib/billing/entitlements';
import { useAppStore } from '@/stores/app-store';
import { useLearningStore } from '@/stores/learning-store';
import styles from './notification-toaster.module.css';

const TABLE = 'react_mentor_plan_events';
const labels = {
  en: {
    rise: 'Congratulations!',
    changed: 'Access updated',
    extend: 'Access extended',
    until: 'until',
    chat: 'Open AI Tutor',
    voice: 'Open voice assistant',
    close: 'Close',
  },
  ru: {
    rise: 'Поздравляем!',
    changed: 'Доступ обновлён',
    extend: 'Доступ продлён',
    until: 'до',
    chat: 'Открыть чат с наставником',
    voice: 'Открыть голосового помощника',
    close: 'Закрыть',
  },
  tg: {
    rise: 'Табрик!',
    changed: 'Дастрасӣ нав шуд',
    extend: 'Муҳлати дастрасӣ дароз шуд',
    until: 'то',
    chat: 'Кушодани чати устод',
    voice: 'Кушодани ёвари овозӣ',
    close: 'Пӯшидан',
  },
};

type PlanEvent = {
  id: string;
  user_id: string;
  old_tier: MembershipTier;
  new_tier: MembershipTier;
  action: 'grant' | 'extend' | 'shorten' | 'revoke';
  seen_at: string | null;
};
type Notice = PlanEvent & { expiresAt: string | null };

/** Realtime is a wake-up signal. Only the signed-in account's latest row can trigger a toast. */
export function PlanNotification({ userId }: { userId: string }) {
  const [notice, setNotice] = useState<Notice>();
  const language = useLearningStore((state) => state.language);

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) return;
    let channel: ReturnType<typeof client.channel> | undefined;
    let stopped = false;
    let busy = false;
    let queued = false;
    let processed: string | undefined;

    async function sync() {
      if (!client || stopped || document.visibilityState !== 'visible') return;
      if (busy) {
        queued = true;
        return;
      }
      busy = true;
      try {
        // Read the newest row even when another tab already claimed it. Older grants may be obsolete.
        const { data, error } = await client
          .from(TABLE)
          .select('id,user_id,action,old_tier,new_tier,seen_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(1);
        if (stopped) return;
        if (error) {
          if (['PGRST205', '42P01', '42501'].includes(error.code)) stopped = true;
          return;
        }
        if (!channel && client.channel) {
          channel = client
            .channel('plan-events-' + userId)
            .on(
              'postgres_changes',
              { event: 'INSERT', schema: 'public', table: TABLE, filter: 'user_id=eq.' + userId },
              sync,
            )
            .subscribe((state) => {
              if (state === 'SUBSCRIBED') void sync();
            });
        }
        const latest = data?.[0] as PlanEvent | undefined;
        if (!latest || latest.user_id !== userId || latest.id === processed) return;
        setNotice(undefined);
        const current = await refreshMemberPlan(userId);
        if (stopped || !current || document.visibilityState !== 'visible') return;
        if (latest.seen_at || current.plan !== planForTier(latest.new_tier)) {
          processed = latest.id;
          return;
        }
        const claim = await client.rpc('devatlas_claim_plan_event', { p_id: latest.id });
        if (stopped || claim.error) return;
        processed = latest.id;
        if (claim.data === true) setNotice({ ...latest, expiresAt: current.expiresAt });
      } catch {
        // Network failures leave the event eligible for reconnect or the next visible poll.
      } finally {
        busy = false;
        if (queued && !stopped) {
          queued = false;
          void sync();
        }
      }
    }

    void sync();
    const timer = setInterval(sync, 10_000);
    window.addEventListener('online', sync);
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      stopped = true;
      clearInterval(timer);
      if (channel) void client.removeChannel(channel);
      window.removeEventListener('online', sync);
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [userId]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 12_000);
    return () => clearTimeout(timer);
  }, [notice]);

  if (!notice || notice.user_id !== userId) return null;
  const copy = labels[language];
  const voice = notice.new_tier === 'expert';
  const upgrade =
    (notice.old_tier === 'starter' && notice.new_tier !== 'starter') ||
    (notice.old_tier === 'pro' && voice);
  return (
    <div className={styles.toast} role="status">
      <div className={styles.head}>
        <strong>
          {upgrade ? copy.rise : notice.action === 'extend' ? copy.extend : copy.changed}
        </strong>
        <button
          type="button"
          className={styles.close}
          aria-label={copy.close}
          onClick={() => setNotice(undefined)}
        >
          ×
        </button>
      </div>
      <p className={styles.body}>
        {planName(notice.new_tier)}
        {notice.expiresAt &&
          ' · ' + copy.until + ' ' + new Date(notice.expiresAt).toLocaleDateString(language)}
      </p>
      {upgrade && (
        <button
          type="button"
          className="button subtle mt-2"
          onClick={() => {
            if (voice)
              window.dispatchEvent(new CustomEvent('devatlas:open-voice', { detail: { userId } }));
            else useAppStore.getState().setTutorDrawerOpen(true);
            setNotice(undefined);
          }}
        >
          {voice ? copy.voice : copy.chat}
        </button>
      )}
    </div>
  );
}
