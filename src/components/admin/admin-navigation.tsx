'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLearningStore } from '@/stores/learning-store';
import { adminSections, type AdminSection } from '@/lib/account/admin-sections';
import type { Locale } from '@/lib/locale';
import styles from './admin.module.css';

const copy: Record<Locale, Record<AdminSection, string>> = {
  ru: { overview: 'Обзор', users: 'Пользователи', plans: 'Подписки', moderation: 'Модерация', notifications: 'Уведомления', audit: 'Журнал', courses: 'Курсы и материалы' },
  tg: { overview: 'Шарҳ', users: 'Корбарон', plans: 'Обунаҳо', moderation: 'Модератсия', notifications: 'Паёмҳо', audit: 'Журнал', courses: 'Курсҳо ва мавод' },
  en: { overview: 'Overview', users: 'Users', plans: 'Subscriptions', moderation: 'Moderation', notifications: 'Notifications', audit: 'Audit log', courses: 'Courses and materials' },
};

export function AdminNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const language = useLearningStore((state) => state.language);
  const items = adminSections.map((section) => ({
    href: section === 'overview' ? '/admin' : '/admin/' + section,
    label: copy[language][section],
  }));
  const current = items.find(({ href }) => href !== '/admin' &&
    (pathname === href || pathname.startsWith(href + '/')))?.href ?? '/admin';
  return (
    <>
      <label className={styles.mobileAdminNav}>
        DevAtlas Admin
        <select value={current} onChange={(event) => router.push(event.target.value)}>
          {items.map(({ href, label }) => <option key={href} value={href}>{label}</option>)}
        </select>
      </label>
      <nav aria-label="DevAtlas Admin" className={styles.consoleNav}>
        {items.map(({ href, label }) => (
          <Link key={href} href={href} prefetch={false}
            aria-current={current === href ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
