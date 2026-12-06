import { createHash, randomInt } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { sendTelegramMessage } from './telegram-notify';
import type { TelegramLanguage } from './telegram-continue';

export function telegramLinkHash(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

const messages = {
  ru: {
    confirmation: 'Код подтверждения DevAtlas: {code}. Введите его в настройках DevAtlas.',
    alreadyLinked:
      'Этот аккаунт Telegram уже подключён. Отключите его в настройках DevAtlas перед повторным подключением.',
    expired: 'Ссылка истекла или уже использована. Создайте новую ссылку в настройках DevAtlas.',
  },
  tg: {
    confirmation: 'Рамзи тасдиқи DevAtlas: {code}. Онро дар танзимоти DevAtlas ворид кунед.',
    alreadyLinked:
      'Ин ҳисоби Telegram аллакай пайваст аст. Пеш аз пайвасти нав онро дар танзимоти DevAtlas ҷудо кунед.',
    expired: 'Муҳлати пайванд гузашт ё он истифода шуд. Дар танзимоти DevAtlas пайванди нав созед.',
  },
  en: {
    confirmation: 'DevAtlas confirmation code: {code}. Enter it in your DevAtlas settings.',
    alreadyLinked:
      'This Telegram account is already connected. Disconnect it in DevAtlas settings before connecting it again.',
    expired: 'This link has expired or was already used. Create a new link in DevAtlas settings.',
  },
};

export async function claimTelegramLink(
  admin: SupabaseClient | null,
  challenge: string,
  telegramId: number,
  lang: TelegramLanguage,
) {
  if (!admin) return 'unavailable';
  const confirmation = String(randomInt(100_000_000)).padStart(8, '0');
  const { data, error } = await admin.rpc('devatlas_claim_telegram_link', {
    link_hash: telegramLinkHash(challenge),
    verified_id: telegramId,
    confirmation_hash: telegramLinkHash(confirmation),
  });
  if (error) return 'unavailable';
  const copy = messages[lang];
  const text =
    data === 'awaiting_confirmation'
      ? copy.confirmation.replace('{code}', confirmation)
      : data === 'already_linked'
        ? copy.alreadyLinked
        : copy.expired;
  const sent = await sendTelegramMessage({ chatId: telegramId, text });
  return sent ? 'delivered' : 'unavailable';
}
