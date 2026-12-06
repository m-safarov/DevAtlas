'use client';

import { useEffect, useState } from 'react';
import {
  TELEGRAM_NOTIFICATION_KINDS,
  type TelegramNotificationKind,
} from '@/lib/integrations/telegram-preferences';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import type { InterfaceLocale } from '@/lib/locale';

const copy = {
  ru: {
    heading: 'Уведомления в Telegram',
    learning_reminder: 'Напоминания об учёбе',
    referral_milestone: 'Прогресс по приглашениям',
    referral_reward: 'Награды за приглашения',
    product_update: 'Обновления DevAtlas',
    unavailable: 'Не удалось загрузить или сохранить настройки.',
    blocked: 'Telegram отклонил доставку. Разблокируйте бота и подключите его снова.',
    retry: 'Проверить настройки',
  },
  tg: {
    heading: 'Огоҳиҳо дар Telegram',
    learning_reminder: 'Ёдраскунии омӯзиш',
    referral_milestone: 'Пешрафти даъватҳо',
    referral_reward: 'Мукофот барои даъватҳо',
    product_update: 'Навсозиҳои DevAtlas',
    unavailable: 'Танзимотро бор ё захира карда натавонистем.',
    blocked: 'Telegram паёмро рад кард. Ботро аз блок бароред ва дубора пайваст кунед.',
    retry: 'Санҷидани танзимот',
  },
  en: {
    heading: 'Telegram notifications',
    learning_reminder: 'Learning reminders',
    referral_milestone: 'Invite progress',
    referral_reward: 'Invite rewards',
    product_update: 'DevAtlas updates',
    unavailable: 'Could not load or save your settings.',
    blocked: 'Telegram declined delivery. Unblock the bot and reconnect your account.',
    retry: 'Check settings',
  },
  es: {
    heading: 'Notificaciones de Telegram',
    learning_reminder: 'Recordatorios de estudio',
    referral_milestone: 'Progreso de invitaciones',
    referral_reward: 'Recompensas por invitaciones',
    product_update: 'Novedades de DevAtlas',
    unavailable: 'No se pudieron cargar o guardar tus preferencias.',
    blocked: 'Telegram rechazó la entrega. Desbloquea el bot y vuelve a conectar tu cuenta.',
    retry: 'Comprobar preferencias',
  },
} satisfies Record<
  InterfaceLocale,
  Record<TelegramNotificationKind | 'heading' | 'unavailable' | 'blocked' | 'retry', string>
>;

async function requestPreferences(
  userId: string,
  signal: AbortSignal,
  selection?: { kind: TelegramNotificationKind; enabled: boolean; language: InterfaceLocale },
) {
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('Account unavailable');
  const { data, error } = await getSessionWithTimeout(client);
  if (error || data.session?.user.id !== userId) throw new Error('Account changed');
  const response = await fetch('/api/integrations/telegram/preferences', {
    method: selection ? 'PUT' : 'GET',
    headers: {
      Authorization: 'Bearer ' + data.session.access_token,
      ...(selection && { 'Content-Type': 'application/json' }),
    },
    ...(selection && { body: JSON.stringify(selection) }),
    cache: 'no-store',
    signal,
  });
  if (!response.ok) throw new Error('Preferences unavailable');
  return response.json();
}

export function TelegramNotificationSettings({
  userId,
  language,
}: {
  userId: string;
  language: InterfaceLocale;
}) {
  const [enabled, setEnabled] = useState<TelegramNotificationKind[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const text = copy[language];

  useEffect(() => {
    const stop = new AbortController();
    void requestPreferences(userId, AbortSignal.any([stop.signal, AbortSignal.timeout(15_000)]))
      .then((result: { enabled: TelegramNotificationKind[]; blocked: boolean }) => {
        if (stop.signal.aborted) return;
        setEnabled(result.enabled);
        setBlocked(result.blocked);
      })
      .catch(() => {
        if (!stop.signal.aborted) setFailed(true);
      });
    return () => stop.abort();
  }, [attempt, userId]);

  async function change(kind: TelegramNotificationKind, on: boolean) {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await requestPreferences(userId, AbortSignal.timeout(15_000), {
        kind,
        enabled: on,
        language,
      });
      setEnabled((options) =>
        on ? [...(options ?? []), kind] : (options ?? []).filter((value) => value !== kind),
      );
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <fieldset className="account-fields mt-3" disabled={busy} aria-busy={busy}>
      <legend>{text.heading}</legend>
      {blocked && <p role="status">{text.blocked}</p>}
      {failed && (
        <p className="error-message" role="alert">
          {text.unavailable}
        </p>
      )}
      {enabled
        ? TELEGRAM_NOTIFICATION_KINDS.map((kind) => (
            <label className="flex items-center gap-2" key={kind}>
              <input
                type="checkbox"
                checked={enabled.includes(kind)}
                onChange={(event) => void change(kind, event.target.checked)}
              />
              {text[kind]}
            </label>
          ))
        : failed && (
            <button
              type="button"
              className="button subtle"
              onClick={() => {
                setFailed(false);
                setAttempt((value) => value + 1);
              }}
            >
              {text.retry}
            </button>
          )}
    </fieldset>
  );
}
