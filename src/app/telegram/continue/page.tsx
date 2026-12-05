import type { Metadata } from 'next';
import { TelegramContinue } from '@/components/learning/telegram-continue';
import { TELEGRAM_CONTINUE_COPY, telegramScreen } from '@/lib/integrations/telegram-continue';

export const metadata: Metadata = { robots: { index: false } };

export default async function TelegramContinuePage({ searchParams }: PageProps<'/telegram/continue'>) {
  const { lang, screen } = await searchParams;
  return <TelegramContinue copy={TELEGRAM_CONTINUE_COPY[lang === 'tg' || lang === 'en' ? lang : 'ru']} screen={telegramScreen(screen)} />;
}
