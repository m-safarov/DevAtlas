import { z } from 'zod';
import { readBoundedJson } from '@/lib/security/request';
import { telegramBotToken } from './telegram-notify';
import type {
  TelegramNotificationKind,
  TelegramNotificationLanguage,
} from './telegram-preferences';

const messages = {
  ru: {
    learning_reminder: 'Продолжите обучение в DevAtlas, когда вам удобно.',
    referral_milestone:
      'Ваш прогресс по приглашениям обновился. Откройте DevAtlas, чтобы посмотреть результат.',
    referral_reward: 'Вы получили награду за приглашения. Проверьте свой тариф в DevAtlas.',
    product_update: 'В DevAtlas опубликовано обновление.',
  },
  tg: {
    learning_reminder: 'Вақте ки бароятон қулай аст, омӯзишро дар DevAtlas идома диҳед.',
    referral_milestone: 'Пешрафти даъватҳо нав шуд. Барои дидани натиҷа DevAtlas-ро кушоед.',
    referral_reward: 'Шумо барои даъватҳо мукофот гирифтед. Тарофаи худро дар DevAtlas санҷед.',
    product_update: 'Дар DevAtlas навсозӣ нашр шуд.',
  },
  en: {
    learning_reminder: 'Continue learning in DevAtlas when it suits you.',
    referral_milestone: 'Your invite progress changed. Open DevAtlas to check it.',
    referral_reward: 'You earned an invite reward. Check your plan in DevAtlas.',
    product_update: 'A DevAtlas update is available.',
  },
  es: {
    learning_reminder: 'Sigue aprendiendo en DevAtlas cuando te venga bien.',
    referral_milestone:
      'Tu progreso de invitaciones ha cambiado. Consulta el resultado en DevAtlas.',
    referral_reward: 'Has ganado una recompensa por invitar. Consulta tu plan en DevAtlas.',
    product_update: 'Hay una actualización de DevAtlas disponible.',
  },
} satisfies Record<TelegramNotificationLanguage, Record<TelegramNotificationKind, string>>;

const telegramResult = z.object({
  ok: z.boolean(),
  parameters: z.object({ retry_after: z.number().int().nonnegative() }).optional(),
});

export async function deliverTelegramNotification(recipient: {
  chat_id: number;
  language: TelegramNotificationLanguage;
  kind: TelegramNotificationKind;
}) {
  try {
    const response = await fetch(
      'https://api.telegram.org/bot' + telegramBotToken() + '/sendMessage',
      {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(5_000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: recipient.chat_id,
          text: messages[recipient.language][recipient.kind],
          link_preview_options: { is_disabled: true },
        }),
      },
    );
    if (response.status === 403) {
      void response.body?.cancel().catch(() => undefined);
      return { outcome: 'blocked', retrySeconds: 0 };
    }
    if (response.status === 429) {
      const result = telegramResult.safeParse(
        await readBoundedJson(response, 4096).catch(() => null),
      );
      return {
        outcome: 'transient',
        retrySeconds: result.success ? (result.data.parameters?.retry_after ?? 0) : 0,
      };
    }
    if (response.status === 401 || response.status >= 500) {
      void response.body?.cancel().catch(() => undefined);
      return { outcome: 'transient', retrySeconds: 0 };
    }
    const result = telegramResult.safeParse(
      await readBoundedJson(response, 8192).catch(() => null),
    );
    return {
      outcome: response.ok && result.success && result.data.ok ? 'delivered' : 'permanent',
      retrySeconds: 0,
    };
  } catch {
    return { outcome: 'transient', retrySeconds: 0 };
  }
}
