'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import type { InterfaceLocale } from '@/lib/locale';

async function requestProfile(accountId: string, path = '', init: RequestInit = {}) {
  const client = getSupabaseBrowserClient();
  const session = client && (await getSessionWithTimeout(client)).data.session;
  if (!session || session.user.id !== accountId) throw Error('authentication_required');
  const response = await fetch('/api/community/profile' + path, {
    ...init,
    headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    cache: 'no-store',
    signal: init.signal || AbortSignal.timeout(12000),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}

const copy = {
  ru: { title: 'Профиль в сообществе', bio: 'О себе', av: 'Показывать аватар', share: 'Показывать описание', birth: 'Дата рождения (видна только вам)', save: 'Сохранить', invalid: 'Проверьте дату рождения.', error: 'Профиль недоступен.', loading: 'Загрузка…', close: 'Закрыть', saved: 'Настройки сохранены' },
  tg: { title: 'Профил дар ҷомеа', bio: 'Дар бораи худ', av: 'Нишон додани акс', share: 'Нишон додани шарҳ', birth: 'Рӯзи таваллуд (танҳо барои шумо)', save: 'Захира кардан', invalid: 'Рӯзи таваллудро санҷед.', error: 'Профил дастнорас аст.', loading: 'Боркунӣ…', close: 'Пӯшидан', saved: 'Танзимот захира шуд' },
  en: { title: 'Community profile', bio: 'Bio', av: 'Show avatar', share: 'Show bio', birth: 'Date of birth (visible only to you)', save: 'Save', invalid: 'Check the date of birth.', error: 'Profile unavailable.', loading: 'Loading…', close: 'Close', saved: 'Settings saved' },
  es: { title: 'Perfil de la comunidad', bio: 'Biografía', av: 'Mostrar avatar', share: 'Mostrar biografía', birth: 'Fecha de nacimiento (visible solo para ti)', save: 'Guardar', invalid: 'Revisa la fecha de nacimiento.', error: 'Perfil no disponible.', loading: 'Cargando…', close: 'Cerrar', saved: 'Preferencias guardadas' },
};

type ProfileSettings = { bio: string; show_bio: boolean; show_avatar: boolean; birth_date: string | null };
type PublicProfile = { name: string; bio: string | null; avatar: string | null; badge: string | null };

export function CommunityProfileSettings({ accountId, locale }: { accountId: string; locale: InterfaceLocale }) {
  const text = copy[locale];
  const [settings, setSettings] = useState<ProfileSettings | null>(null);
  const [status, setStatus] = useState<'loading' | 'idle' | 'saving' | 'error' | 'saved' | 'invalid'>('loading');
  useEffect(() => {
    const controller = new AbortController();
    requestProfile(accountId, '', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]) })
      .then((data) => {
        if (controller.signal.aborted) return;
        setSettings(data.settings);
        setStatus(data.settings ? 'idle' : 'error');
      })
      .catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, [accountId]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!settings || status === 'saving') return;
    setStatus('saving');
    try {
      const data = await requestProfile(accountId, '', { method: 'PUT', body: JSON.stringify(settings) });
      setSettings(data.settings);
      setStatus('saved');
    } catch (error) {
      setStatus(error instanceof Error && error.message === 'invalid_birth_date' ? 'invalid' : 'error');
    }
  }

  return (
    <section className="panel account-panel">
      <h2>{text.title}</h2>
      {settings && (
        <form className="grid gap-3" onSubmit={save}>
          <label className="grid gap-1">{text.bio}
            <textarea className="rounded border border-border bg-background p-2" value={settings.bio} maxLength={280}
              onChange={(e) => setSettings({ ...settings, bio: e.target.value })} />
          </label>
          <label className="flex gap-2"><input type="checkbox" checked={settings.show_bio}
            onChange={(e) => setSettings({ ...settings, show_bio: e.target.checked })} />{text.share}</label>
          <label className="flex gap-2"><input type="checkbox" checked={settings.show_avatar}
            onChange={(e) => setSettings({ ...settings, show_avatar: e.target.checked })} />{text.av}</label>
          <label className="grid gap-1">{text.birth}
            <input type="date" max={new Date().toISOString().slice(0, 10)} value={settings.birth_date ?? ''}
              className="max-w-52 rounded border border-border bg-background p-2"
              onChange={(e) => setSettings({ ...settings, birth_date: e.target.value || null })} />
          </label>
          <button type="submit" disabled={status === 'saving'} className="button primary justify-self-start">{text.save}</button>
        </form>
      )}
      {status === 'loading' && <p role="status">{text.loading}</p>}
      {status === 'saved' && <p role="status">{text.saved}</p>}
      {(status === 'error' || status === 'invalid') && <p role="alert">{text[status]}</p>}
    </section>
  );
}

export function CommunityProfileTrigger({ accountId, authorId, children, locale }: {
  accountId: string; authorId: string; children: ReactNode; locale: InterfaceLocale;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lookup = useRef<AbortController | null>(null);
  const [active, setActive] = useState(false);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState(false);
  const text = copy[locale];
  useEffect(() => () => lookup.current?.abort(), []);

  async function open() {
    setActive(true);
    lookup.current?.abort();
    const controller = new AbortController();
    lookup.current = controller;
    setError(false);
    setProfile(null);
    try {
      const data = await requestProfile(accountId, '?id=' + encodeURIComponent(authorId), {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
      });
      if (!controller.signal.aborted) setProfile(data.profile);
    } catch {
      if (!controller.signal.aborted) setError(true);
    }
  }

  return (
    <>
      <button type="button" className="cursor-pointer text-left font-semibold hover:underline min-h-11 min-w-11"
        onClick={open}>{children}</button>
      {active && <dialog aria-label={text.title} ref={(element) => {
        dialog.current = element;
        if (element && !element.open) element.showModal();
      }} onClose={() => { lookup.current?.abort(); setActive(false); }}
        className="m-auto w-[min(22rem,calc(100%-2rem))] rounded-2xl border border-border bg-card p-5 text-foreground backdrop:bg-black/60">
        <form method="dialog" className="flex justify-end"><button className="button subtle">{text.close}</button></form>
        {error && <p role="alert">{text.error}</p>}
        {!profile && !error && <p role="status">{text.loading}</p>}
        {profile && (
          <div className="grid gap-2">
            {profile.avatar && (
              // eslint-disable-next-line @next/next/no-img-element -- short-lived signed private storage URL
              <img src={profile.avatar} width={64} height={64} alt="" className="size-16 rounded-full object-cover" />
            )}
            <strong className="break-words text-lg">{profile.name}</strong>
            {profile.badge && <span className="account-badge justify-self-start">{profile.badge}</span>}
            {profile.bio && <p className="whitespace-pre-wrap break-words">{profile.bio}</p>}
          </div>
        )}
      </dialog>}
    </>
  );
}
