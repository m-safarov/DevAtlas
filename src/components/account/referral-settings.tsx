'use client';

import { useEffect, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { billingFetch } from '@/lib/billing/billing-client';
import { useLearningStore } from '@/stores/learning-store';

const COPY = {
  en: {
    title: 'Invitations and rewards', link: 'Invitation link', qualified: 'Qualified invites',
    rule: 'An invite qualifies when a new learner follows your link, verifies their account and passes the server-checked first HTML lesson assessment.',
    copy: 'Copy link', copied: 'Copied', copyFailed: 'Select the link to copy it manually.',
    rotate: 'Replace link', rotating: 'Replacing…', revoked: 'The previous link is revoked.',
    error: 'Invitations are unavailable right now.', retry: 'Retry', loading: 'Loading invitations…',
    pro: '7 invites · 7 days of Pro', ultra: '15 invites · 10 days of Ultra',
  },
  ru: {
    title: 'Приглашения и награды', link: 'Ссылка-приглашение', qualified: 'Засчитанные приглашения',
    rule: 'Приглашение засчитывается, когда новый ученик переходит по ссылке, подтверждает аккаунт и проходит проверяемое сервером задание первого урока HTML.',
    copy: 'Скопировать ссылку', copied: 'Скопировано', copyFailed: 'Выделите ссылку и скопируйте вручную.',
    rotate: 'Заменить ссылку', rotating: 'Заменяем…', revoked: 'Предыдущая ссылка отозвана.',
    error: 'Приглашения сейчас недоступны.', retry: 'Повторить', loading: 'Загружаем приглашения…',
    pro: '7 приглашений · 7 дней Pro', ultra: '15 приглашений · 10 дней Ultra',
  },
  tg: {
    title: 'Даъватҳо ва мукофотҳо', link: 'Пайванди даъват', qualified: 'Даъватҳои ҳисобшуда',
    rule: 'Даъват вақте ҳисоб мешавад, ки хонандаи нав пайвандро кушода, ҳисобашро тасдиқ кунад ва аз санҷиши серверии дарси якуми HTML гузарад.',
    copy: 'Нусхабардории пайванд', copied: 'Нусха гирифта шуд', copyFailed: 'Пайвандро интихоб кунед ва дастӣ нусха гиред.',
    rotate: 'Иваз кардани пайванд', rotating: 'Иваз мешавад…', revoked: 'Пайванди қаблӣ бекор шуд.',
    error: 'Даъватҳо ҳоло дастнорасанд.', retry: 'Боз кӯшиш кунед', loading: 'Боргирии даъватҳо…',
    pro: '7 даъват · 7 рӯзи Pro', ultra: '15 даъват · 10 рӯзи Ultra',
  },
  es: {
    title: 'Invitaciones y recompensas', link: 'Enlace de invitación', qualified: 'Invitaciones válidas',
    rule: 'Una invitación cuenta cuando un estudiante nuevo sigue tu enlace, verifica su cuenta y supera la evaluación de la primera lección de HTML que verifica el servidor.',
    copy: 'Copiar enlace', copied: 'Copiado', copyFailed: 'Selecciona el enlace para copiarlo manualmente.',
    rotate: 'Reemplazar enlace', rotating: 'Reemplazando…', revoked: 'El enlace anterior se ha revocado.',
    error: 'Las invitaciones no están disponibles ahora.', retry: 'Reintentar', loading: 'Cargando invitaciones…',
    pro: '7 invitaciones · 7 días de Pro', ultra: '15 invitaciones · 10 días de Ultra',
  },
};

type ReferralStatus = {
  code: string;
  qualified: number;
  rewards: { threshold: 7 | 15; startsAt: string; expiresAt: string }[];
};

export function ReferralSettings({ enabled }: { enabled: boolean }) {
  const { user, loading } = useAccount();
  const locale = useLearningStore((state) => state.language);
  if (loading || !user || user.is_anonymous) return null;
  if (!enabled) return (
    <section id="referrals" className="panel account-panel scroll-mt-24">
      <h2>{COPY[locale].title}</h2>
      <p>{COPY[locale].error}</p>
    </section>
  );
  return <ReferralPanel key={user.id} />;
}

function ReferralPanel() {
  const locale = useLearningStore((state) => state.language);
  const copy = COPY[locale];
  const [retry, setRetry] = useState(0);
  const [status, setStatus] = useState<ReferralStatus | null>(null);
  const [message, setMessage] = useState<'copied' | 'copyFailed' | 'revoked' | 'error' | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    billingFetch<ReferralStatus>('/api/referrals', { signal: controller.signal })
      .then((result) => { if (!controller.signal.aborted) setStatus(result); })
      .catch(() => { if (!controller.signal.aborted) setMessage('error'); });
    return () => controller.abort();
  }, [retry]);
  const link = status ? new URL('/invite/' + status.code, window.location.origin).href : '';

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage('copied');
    } catch {
      setMessage('copyFailed');
    }
  }

  async function rotate() {
    setBusy(true);
    setMessage(null);
    try {
      setStatus(await billingFetch<ReferralStatus>('/api/referrals', {
        method: 'POST', body: { action: 'rotate' },
      }));
      setMessage('revoked');
    } catch {
      setMessage('error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="referrals" className="panel account-panel scroll-mt-24">
      <h2>{copy.title}</h2>
      <p>{copy.rule}</p>
      {!status ? (
        message === 'error' ? (
          <button type="button" className="button subtle" onClick={() => {
            setMessage(null);
            setRetry((count) => count + 1);
          }}>{copy.retry}</button>
        ) : <p role="status">{copy.loading}</p>
      ) : (
        <>
          <p><strong>{copy.qualified}</strong> {status.qualified}</p>
          {[7, 15].map((threshold) => {
            const label = threshold === 7 ? copy.pro : copy.ultra;
            const reward = status.rewards.find((item) => item.threshold === threshold);
            const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
            return (
              <div key={threshold}>
                <p>{label} · {Math.min(status.qualified, threshold)} / {threshold}</p>
                <progress className="w-full" aria-label={label} value={Math.min(status.qualified, threshold)} max={threshold} />
                {reward && <p>{date.formatRange(new Date(reward.startsAt), new Date(reward.expiresAt))}</p>}
              </div>
            );
          })}
          <label className="grid gap-2">
            {copy.link}
            <input className="rounded border border-border p-2" value={link} readOnly onFocus={(event) => event.currentTarget.select()} />
          </label>
          <div className="button-row">
            <button type="button" className="button primary" onClick={() => void copyLink()}>
              {copy.copy}
            </button>
            <button type="button" className="button subtle" disabled={busy} onClick={() => void rotate()}>
              {busy ? copy.rotating : copy.rotate}
            </button>
          </div>
        </>
      )}
      {message && <p role={message === 'error' ? 'alert' : 'status'}>{copy[message]}</p>}
    </section>
  );
}
