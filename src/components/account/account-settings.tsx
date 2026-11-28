'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Camera, Cloud, Crown, RefreshCw, Smartphone } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { prepareAvatar } from '@/lib/account/avatar';
import { accountStorageKey, mergeProgress, progressSnapshot } from '@/lib/account/progress';
import { useMembershipStatus } from '@/components/courses/use-membership-status';
import { useLearningStore } from '@/stores/learning-store';
import { useAccount } from './account-provider';
import { AccountAvatar } from './account-avatar';
import { ACCOUNT_COPY, accountErrorKey, type AccountCopyKey } from '@/lib/account-copy';
import { SecuritySettings } from './security-settings';
import { SessionsSettings } from './sessions-settings';

const AVATAR_BUCKET = 'react-mentor-avatars';

/** Settings → account: profile, photo, devices, two-factor security and sign-out. */
export function AccountSettings() {
  const account = useAccount();
  const membership = useMembershipStatus();
  const language = useLearningStore((state) => state.language);
  const copy = ACCOUNT_COPY[language];

  const [name, setName] = useState(account.profile?.displayName || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AccountCopyKey | ''>('');
  const [message, setMessage] = useState<AccountCopyKey | ''>('');
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await account.saveProfile(name);
      setMessage('profileSaved');
    } catch (cause) {
      setError(accountErrorKey(cause, 'profileError'));
    } finally {
      setBusy(false);
    }
  }
  /** Uploads a new photo, saves it on the profile, then deletes the old photo. */
  async function upload(file: File | undefined) {
    if (!file || !account.user || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    const client = getSupabaseBrowserClient();
    const userId = account.user.id;
    let path: string | undefined;
    try {
      if (!client) throw new Error(ACCOUNT_COPY.ru.loginUnavailable);
      const blob = await prepareAvatar(file);
      path = userId + '/' + crypto.randomUUID() + '.webp';
      const { error: uploadError } = await client.storage
        .from(AVATAR_BUCKET)
        .upload(path, blob, { contentType: 'image/webp', upsert: false });
      if (uploadError) throw new Error(ACCOUNT_COPY.ru.photoUploadRetry);
      await account.saveProfile(account.profile!.displayName, path);
      if (account.profile?.avatarPath)
        await client.storage.from(AVATAR_BUCKET).remove([account.profile.avatarPath]);
      setMessage('photoUploaded');
    } catch (cause) {
      // Clean up a new upload when saving its profile failed.
      if (path && client) await client.storage.from(AVATAR_BUCKET).remove([path]);
      setError(accountErrorKey(cause, 'photoUploadError'));
    } finally {
      setBusy(false);
    }
  }
  async function removePhoto() {
    if (!account.profile?.avatarPath || busy) return;
    setBusy(true);
    setError('');
    try {
      const path = account.profile.avatarPath;
      await account.saveProfile(account.profile.displayName, null);
      await getSupabaseBrowserClient()?.storage.from(AVATAR_BUCKET).remove([path]);
      setMessage('photoRemoved');
    } catch {
      setError('photoRemoveError');
    } finally {
      setBusy(false);
    }
  }
  /** Merges progress made as a guest in this browser into the account. */
  async function importGuest() {
    if (busy) return;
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
        <div className="account-profile">
          <AccountAvatar />
          <div>
            <strong>{account.profile?.displayName}</strong>
            <p>{account.user.email}</p>
          </div>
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
                  ? `${{ tg: 'Фаъол то', ru: 'Активна до', en: 'Active until', es: 'Activa hasta' }[language]} ${new Date(membership.expiresAt).toLocaleDateString(language === 'en' ? 'en-US' : language === 'es' ? 'es-ES' : 'ru-RU')}`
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
        <form className="account-form profile-form" onSubmit={save}>
          <label>
            {copy.name}
            <input
              autoComplete="name"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <button className="button primary" disabled={busy || name.trim().length < 2}>
            {copy.saveName}
          </button>
        </form>
        <div className="button-row">
          <label className={'button subtle upload-button ' + (busy ? 'is-disabled' : '')}>
            <Camera size={17} />
            {busy ? copy.wait : copy.addPhoto}
            <input
              type="file"
              aria-label={copy.addPhoto}
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {account.profile?.avatarPath && (
            <button className="button subtle" disabled={busy} onClick={removePhoto}>
              {copy.removePhoto}
            </button>
          )}
        </div>
        <p className="account-hint">{copy.photoHint}</p>
        {error && (
          <p role="alert" className="error-message">
            {copy[error]}
          </p>
        )}
        {message && (
          <p role="status" className="account-success">
            {copy[message]}
          </p>
        )}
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
          <button className="button subtle" onClick={importGuest}>
            {copy.importGuest}
          </button>
        </div>
        <PhoneQr />
      </section>
      <SecuritySettings />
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
