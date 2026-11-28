'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { PageHeading } from '@/components/learning/page-heading';
import { ACCOUNT_COPY, accountErrorKey, type AccountCopyKey } from '@/lib/account-copy';
import { prepareAvatar } from '@/lib/account/avatar';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLearningStore } from '@/stores/learning-store';
import { AccountAvatar } from './account-avatar';
import { useAccount, type AccountProfile } from './account-provider';
import { PROFILE_COPY } from './profile-copy';

const AVATAR_BUCKET = 'react-mentor-avatars';

export function ProfileEditor() {
  const account = useAccount();
  const language = useLearningStore((state) => state.language);
  return (
    <>
      <PageHeading
        title={PROFILE_COPY[language].edit}
        back="/profile"
        backLabel={ACCOUNT_COPY[language].profile}
      />
      {account.user && account.profile ? (
        <ProfileForm key={account.user.id} owner={account.user.id} profile={account.profile} />
      ) : (
        <section className="panel grid justify-items-start gap-4 p-5">
          <p>{ACCOUNT_COPY[language].guestDescription}</p>
          <Link className="button primary" href="/login?next=%2Fprofile%2Fedit">
            {ACCOUNT_COPY[language].guestLogin}
          </Link>
        </section>
      )}
    </>
  );
}

function ProfileForm({ owner, profile }: { owner: string; profile: AccountProfile }) {
  const account = useAccount();
  const language = useLearningStore((state) => state.language);
  const copy = ACCOUNT_COPY[language];
  const [name, setName] = useState(profile.displayName);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState<AccountCopyKey | ''>('');
  const [message, setMessage] = useState<AccountCopyKey | ''>('');

  async function perform(
    work: () => Promise<void>,
    success: AccountCopyKey,
    failure: AccountCopyKey,
  ) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await work();
      setMessage(success);
    } catch (cause) {
      setError(accountErrorKey(cause, failure));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  async function upload(file: File) {
    const client = getSupabaseBrowserClient();
    if (!client) throw new Error(ACCOUNT_COPY.ru.loginUnavailable);
    const blob = await prepareAvatar(file);
    const path = owner + '/' + crypto.randomUUID() + '.webp';
    const bucket = client.storage.from(AVATAR_BUCKET);
    const { error: uploadError } = await bucket.upload(path, blob, {
      contentType: 'image/webp',
      upsert: false,
    });
    if (uploadError) throw new Error(ACCOUNT_COPY.ru.photoUploadRetry);
    try {
      await account.saveProfile(profile.displayName, path);
    } catch (cause) {
      await bucket.remove([path]).catch(() => null);
      throw cause;
    }
    if (profile.avatarPath) await bucket.remove([profile.avatarPath]).catch(() => null);
  }

  async function removePhoto() {
    const path = profile.avatarPath;
    if (!path) return;
    await account.saveProfile(profile.displayName, null);
    await getSupabaseBrowserClient()
      ?.storage.from(AVATAR_BUCKET)
      .remove([path])
      .catch(() => null);
  }

  return (
    <section className="panel account-panel grid gap-4 p-5 sm:p-7" aria-busy={busy}>
      <form
        className="account-form profile-form"
        onSubmit={(event) => {
          event.preventDefault();
          const trimmedName = name.trim();
          void perform(
            async () => {
              await account.saveProfile(trimmedName);
              setName(trimmedName);
            },
            'profileSaved',
            'profileError',
          );
        }}
      >
        <label>
          {copy.name}
          <input
            autoComplete="name"
            minLength={2}
            maxLength={60}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <button className="button primary" disabled={busy || name.trim().length < 2}>
          {copy.saveName}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-3">
        <AccountAvatar className="size-14!" />
        <label
          className={
            'button subtle upload-button focus-within:ring-2 focus-within:ring-ring ' +
            (busy ? 'is-disabled' : '')
          }
        >
          <Camera size={17} aria-hidden="true" /> {busy ? copy.wait : copy.addPhoto}
          <input
            type="file"
            aria-label={copy.addPhoto}
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void perform(() => upload(file), 'photoUploaded', 'photoUploadError');
            }}
          />
        </label>
        {profile.avatarPath && (
          <button
            type="button"
            className="button subtle"
            disabled={busy}
            onClick={() => void perform(removePhoto, 'photoRemoved', 'photoRemoveError')}
          >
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
  );
}
