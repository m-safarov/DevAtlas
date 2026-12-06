'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLearningStore } from '@/stores/learning-store';

import { adminSections } from '@/lib/account/admin-sections';

const copy = {
  ru: ['Обзор', 'Пользователи', 'Подписки', 'Модерация', 'Уведомления', 'Журнал'],
  tg: ['Шарҳ', 'Корбарон', 'Обунаҳо', 'Модератсия', 'Паёмҳо', 'Журнал'],
  en: ['Overview', 'Users', 'Subscriptions', 'Moderation', 'Notifications', 'Audit log'],
  es: ['Resumen', 'Usuarios', 'Suscripciones', 'Moderación', 'Notificaciones', 'Auditoría'],
};

export function AdminNavigation() {
  const pathname = usePathname();
  const language = useLearningStore((state) => state.language);
  return (
    <nav aria-label="DevAtlas Admin" className="flex flex-wrap gap-2">
      {adminSections.map((section, index) => {
        const href = section === 'overview' ? '/admin' : '/admin/' + section;
        return (
          <Link key={section} href={href} prefetch={false}
            aria-current={pathname === href ? 'page' : undefined}
            className={pathname === href ? 'button primary' : 'button subtle'}>
            {copy[language][index]}
          </Link>
        );
      })}
    </nav>
  );
}
