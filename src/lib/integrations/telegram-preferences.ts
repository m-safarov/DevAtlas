import { LOCALES } from '@/lib/locale';
export const TELEGRAM_NOTIFICATION_KINDS = [
  'learning_reminder',
  'referral_milestone',
  'referral_reward',
  'product_update',
] as const;

export type TelegramNotificationKind = (typeof TELEGRAM_NOTIFICATION_KINDS)[number];

export const TELEGRAM_NOTIFICATION_LANGUAGES = LOCALES;
export type TelegramNotificationLanguage = (typeof TELEGRAM_NOTIFICATION_LANGUAGES)[number];
