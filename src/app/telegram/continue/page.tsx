import type { Metadata } from 'next';
import { TelegramContinue } from '@/components/learning/telegram-continue';
import { telegramScreen } from '@/lib/integrations/telegram-continue';

export const metadata: Metadata = { robots: { index: false } };

export default async function TelegramContinuePage({ searchParams }: PageProps<'/telegram/continue'>) {
  const { screen } = await searchParams;
  return <TelegramContinue screen={telegramScreen(screen)} />;
}
