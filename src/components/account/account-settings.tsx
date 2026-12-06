'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Cloud, Crown, RefreshCw, Smartphone } from 'lucide-react';
import { accountStorageKey, mergeProgress, progressSnapshot } from '@/lib/account/progress';
import { useMembershipStatus } from '@/components/courses/use-membership-status';
import { useLearningStore } from '@/stores/learning-store';
import { useAccount } from './account-provider';
import { PROFILE_COPY } from './profile-copy';
import { ACCOUNT_COPY, type AccountCopyKey } from '@/lib/account-copy';
import { CommunityProfileSettings } from '@/components/community/community-profile';
import { adminCall } from '@/components/admin/admin-api';
import { SecuritySettings } from './security-settings';
import { SessionsSettings } from './sessions-settings';
import { TelegramLinkSettings } from './telegram-link-settings';

/** Settings → account: plan, devices, two-factor security and sessions. */
export function AccountSettings() {
  const account = useAccount();
  const membership = useMembershipStatus();
  const language = useLearningStore((state) => state.language);
  const copy = ACCOUNT_COPY[language];

  const [adminState, setAdminState] = useState<'idle' | 'loading' | 'error'>('idle');
  const adminCopy = {
    ru: ['Открыть админ-панель', 'Не удалось открыть панель. Проверьте вход с 2FA.'],
    tg: ['Кушодани админ-панел', 'Панел кушода нашуд. Воридшавиро бо 2FA санҷед.'],
    en: ['Open admin console', 'Could not open the console. Check your sign-in with 2FA.'],
    es: ['Abrir la consola de administración', 'No se pudo abrir la consola. Comprueba tu acceso con 2FA.'],
  }[language];
  async function openAdmin() {
    setAdminState('loading');
    try {
      await adminCall('/api/admin/page-session', { method: 'POST', body: {} });
      window.location.assign('/admin');
    } catch {
      setAdminState('error');
    }
  }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AccountCopyKey | ''>('');
  const [message, setMessage] = useState<AccountCopyKey | ''>('');
  /** Merges progress made as a guest in this browser into the account. */
  async function importGuest() {
    if (busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const stored = localStorage.getItem(accountStorageKey(null));
      if (!stored) {
        setMessage('noGuestProgress');
        return;
      }
      const guest = progressSnapshot(JSON.parse(stored).state);
      useLearningStore.setState(
        mergeProgress(progressSnapshot(useLearningStore.getState()), guest),
      );
      await account.syncNow();
      setMessage('guestImported');
    } catch {
      setError('guestImportError');
    } finally {
      setBusy(false);
    }
  }
  if (!account.user)
    return (
      <>
        <section id="account-profile" className="panel account-panel scroll-mt-24">
          <div className="section-heading">
            <h2>{copy.account}</h2>
            <span className="account-badge">{copy.guestMode}</span>
          </div>
          <p>{copy.guestDescription}</p>
          <Link className="button primary" href="/login?next=%2Fsettings%23account-profile">
            {copy.guestLogin}
          </Link>
        </section>
        <SessionsSettings />
      </>
    );
  return (
    <>
      <section id="account-profile" className="panel account-panel scroll-mt-24">
        <div className="section-heading">
          <h2>{copy.profile}</h2>
          <span className="account-badge">{copy.account}</span>
        </div>
        <div className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/45 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-brand">
              <Crown size={18} aria-hidden="true" />
            </span>
            <div className="grid">
              <strong className="text-sm">
                {membership.plan === 'ultra'
                  ? 'Ultra'
                  : membership.plan === 'pro'
                    ? 'Pro'
                    : {
                        tg: 'Start (бе подписка)',
                        ru: 'Start (без подписки)',
                        en: 'Start (Free)',
                        es: 'Start (Gratis)',
                      }[language]}
                {membership.isPrivileged
                  ? ` · ${{ tg: 'Соҳиб / Админ', ru: 'Владелец / Админ', en: 'Owner / Admin', es: 'Propietario / Admin' }[language]}`
                  : ''}
              </strong>
              <span className="text-xs text-muted-foreground">
                {membership.active && membership.expiresAt
                  ? `${{ tg: 'Фаъол то', ru: 'Активна до', en: 'Active until' }[language]} ${new Date(membership.expiresAt).toLocaleDateString(language === 'en' ? 'en-US' : 'ru-RU')}`
                  : {
                      tg: 'Тарифи асосии ройгон',
                      ru: 'Базовый бесплатный тариф',
                      en: 'Free starter plan',
                      es: 'Plan gratuito básico',
                    }[language]}
              </span>
            </div>
          </div>
          <Link href="/plans" className="button subtle">
            {{ tg: 'Тарифҳо', ru: 'Тарифы', en: 'Plans', es: 'Planes' }[language]}
          </Link>
        </div>
        <Link className="button subtle" href="/profile/edit">{PROFILE_COPY[language].edit}</Link>
      </section>
      <section className="panel account-panel">
        <div className="section-heading">
          <h2>
            <Cloud size={19} />
            {copy.devices}
          </h2>
          <span className="account-badge" role="status">
            {copy[account.syncStatus]}
          </span>
        </div>
        <p>{copy.deviceDescription}</p>
        <div className="button-row">
          <button
            className="button subtle"
            onClick={account.syncNow}
            disabled={account.syncStatus === 'syncing'}
          >
            <RefreshCw size={16} />
            {copy.sync}
          </button>
          <button className="button subtle" onClick={importGuest} disabled={busy}>
            {copy.importGuest}
          </button>
        </div>
        <PhoneQr />
        {error && <p role="alert" className="error-message">{copy[error]}</p>}
        {message && <p role="status" className="account-success">{copy[message]}</p>}
      </section>
      {!account.user.is_anonymous && <CommunityProfileSettings key={'community-profile:' + account.user.id} accountId={account.user.id} locale={language} />}
      {!account.user.is_anonymous && (
        <TelegramLinkSettings key={'telegram:' + account.user.id} userId={account.user.id} language={language} />
      )}
      <SecuritySettings />
      {account.user.app_metadata?.app_role === 'admin' && (
        <section className="panel account-panel">
          <button type="button" className="button subtle" onClick={openAdmin}
            disabled={adminState === 'loading'}>
            {adminCopy[0]}
          </button>
          {adminState === 'error' && <p role="alert">{adminCopy[1]}</p>}
        </section>
      )}
      <SessionsSettings key={account.user.id} />
    </>
  );
}

/** QR code that opens the sign-in page on a phone. It never contains credentials. */
function PhoneQr() {
  const copy = ACCOUNT_COPY[useLearningStore((state) => state.language)];
  const [image, setImage] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    import('qrcode')
      .then((qr) => qr.toDataURL(window.location.origin + '/login', { width: 192, margin: 2 }))
      .then((url) => {
        if (active) setImage(url);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="phone-connect">
      <div>
        <h3>
          <Smartphone size={18} />
          {copy.phone}
        </h3>
        <p>{copy.phoneDescription}</p>
        {error && <p role="alert">{copy.phoneError}</p>}
      </div>
      {image /* Locally generated QR, no credentials. */ && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} width={192} height={192} alt={copy.phoneAlt} />
      )}
    </div>
  );
}
