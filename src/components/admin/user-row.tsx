'use client';
import { memo, useEffect, useId, useRef, useState } from 'react';
import {
  banLabel,
  day,
  hasModeration,
  planActions,
  rolePlan,
  TIER_NAME,
  type AdminUser,
  type Intent,
} from './admin-api';
import styles from './admin.module.css';

type Props = {
  user: AdminUser;
  busy: boolean;
  viewerId: string;
  viewerIsOwner: boolean;
  onIntent: (intent: Intent) => void;
};

type MenuItem = { label: string; intent: Intent; danger?: boolean; separated?: boolean };

/** Every action an admin may take on this account. The server enforces the same rules. */
function menuItems(user: AdminUser, viewerId: string, viewerIsOwner: boolean): MenuItem[] {
  const self = user.id === viewerId;
  const membership = user.membership;
  const plan = planActions(user, viewerIsOwner);
  const canChangeRole = viewerIsOwner && !user.isOwner && !self;
  const canBanOrDelete = !user.isOwner && !user.isAdmin && !self;
  const items: MenuItem[] = [];

  if (plan.extend) {
    items.push({ label: 'Дароз кардан…', intent: { kind: 'plan', user, mode: 'extend' } });
    if (plan.revoke)
      items.push({ label: 'Кам кардани рӯзҳо…', intent: { kind: 'plan', user, mode: 'shorten' } });
  } else if (plan.grant) {
    items.push({
      label: user.paid
        ? 'Дастрасии дастӣ додан…'
        : membership
          ? 'Подпискаи нав…'
          : 'Додани подписка…',
      intent: { kind: 'plan', user, mode: 'grant' },
    });
  }
  if (plan.revoke)
    items.push({ label: 'Бекор кардани подписка', intent: { kind: 'revoke', user } });

  if (hasModeration(user)) {
    items.push({
      label: 'Тоза кардани огоҳӣ / блоки AI-чат',
      intent: { kind: 'reset_moderation', user },
      separated: true,
    });
  }

  items.push({
    label: 'Паём фиристодан…',
    intent: { kind: 'notify', user },
    separated: true,
  });
  if (canChangeRole)
    items.push({
      label: user.isAdmin ? 'Гирифтани нақши админ' : 'Админ кардан',
      intent: { kind: 'role', user, grant: !user.isAdmin },
    });
  if (canBanOrDelete) {
    items.push(
      user.bannedUntil
        ? { label: 'Аз блок баровардан', intent: { kind: 'unban', user } }
        : { label: 'Блок кардан…', intent: { kind: 'ban', user } },
    );
    if (user.email)
      items.push({
        label: 'Нест кардани аккаунт…',
        intent: { kind: 'delete', user },
        danger: true,
        separated: true,
      });
  }
  return items;
}

/** A small accessible dropdown: Escape or a click outside closes it. */
function ActionsMenu({
  items,
  busy,
  onPick,
}: {
  items: MenuItem[];
  busy: boolean;
  onPick: (intent: Intent) => void;
}) {
  const [place, setPlace] = useState<{ top: number; right: number; anchor: DOMRect } | null>(null);
  const open = place !== null;
  const box = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const close = () => setPlace(null);
  function toggle() {
    if (open || !trigger.current) return setPlace(null);
    const rect = trigger.current.getBoundingClientRect();
    const height = items.length * 40 + 24;
    const below = rect.bottom + 6;
    setPlace({
      anchor: rect,
      top: below + height > window.innerHeight ? Math.max(8, rect.top - height - 6) : below,
      right: Math.max(8, window.innerWidth - rect.right),
    });
  }
  useEffect(() => {
    if (!place) return;
    const { anchor } = place;
    function onDown(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setPlace(null);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setPlace(null);
    }
    const hide = () => setPlace(null);
    function onScroll(event: Event) {
      // The table can deliver a queued scroll after revealing the trigger on mobile.
      if (!(event.target instanceof Element)) return hide();
      const rect = trigger.current?.getBoundingClientRect();
      if (rect?.top !== anchor.top || rect.right !== anchor.right) hide();
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', hide);
    box.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', hide);
    };
  }, [place]);

  return (
    <div className={styles.menuBox} ref={box}>
      <button
        type="button"
        ref={trigger}
        className={`button subtle ${styles.menuButton}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={busy}
        onClick={toggle}
      >
        {busy ? 'Иҷро мешавад…' : 'Амалҳо'}
        <span aria-hidden="true"> ▾</span>
      </button>
      {place && (
        <div
          className={styles.menu}
          style={{ top: place.top, right: place.right }}
          role="menu"
          id={menuId}
          aria-label="Амалҳо"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={`${styles.menuItem} ${item.danger ? styles.menuDanger : ''} ${
                item.separated ? styles.menuSeparated : ''
              }`}
              onClick={() => {
                close();
                onPick(item.intent);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * One table row. Memoized: after an action only the changed user object is replaced,
 * so the other rows keep their props and do not re-render.
 * Expired plans display honestly as "Start (бе подписка)" instead of active Pro/Ultra.
 */
export const UserRow = memo(function UserRow({
  user,
  busy,
  viewerId,
  viewerIsOwner,
  onIntent,
}: Props) {
  const self = user.id === viewerId;
  const membership = user.membership;
  const mod = user.moderation;
  const role = rolePlan(user);
  const grantedBy =
    membership?.source === 'admin'
      ? `Дод: ${membership.grantedByEmail ?? (membership.grantedById ? 'админи нестшуда' : 'номаълум')}${membership.grantedAt ? `, ${day(membership.grantedAt)}` : ''}`
      : undefined;

  return (
    <tr className={busy ? styles.rowBusy : undefined} aria-busy={busy}>
      <td>
        <div className={styles.email}>
          <button
            type="button"
            onClick={() => onIntent({ kind: 'details', user })}
            className="cursor-pointer border-0 bg-transparent p-0 text-left font-inherit text-inherit hover:underline"
          >
            {user.email ?? 'Бе email'}
          </button>
          {self && <span className={styles.you}> (шумо)</span>}
        </div>
        <div className={styles.badges}>
          {user.isOwner && <span className={`${styles.badge} ${styles.badgeOwner}`}>Соҳиб</span>}
          {user.isAdmin && !user.isOwner && (
            <span className={`${styles.badge} ${styles.badgeAdmin}`}>Админ</span>
          )}
          {user.bannedUntil && (
            <span className={`${styles.badge} ${styles.badgeDanger}`}>
              {banLabel(user.bannedUntil)}
            </span>
          )}
          {mod && (mod.offTopicStrikes > 0 || mod.offTopicBlocked) && (
            <span
              className={`${styles.badge} ${mod.offTopicBlocked ? styles.badgeDanger : styles.badgeWarn}`}
            >
              AI {mod.offTopicStrikes}/3{mod.offTopicBlocked ? ' · блок' : ''}
            </span>
          )}
          {mod && (mod.profanityStrikes > 0 || mod.profanityBlocked) && (
            <span
              className={`${styles.badge} ${mod.profanityBlocked ? styles.badgeDanger : styles.badgeWarn}`}
            >
              Ҳақорат {mod.profanityStrikes}/5{mod.profanityBlocked ? ' · блок' : ''}
            </span>
          )}
          {!user.emailConfirmed && (
            <span className={`${styles.badge} ${styles.badgeWarn}`}>Email тасдиқ нашуд</span>
          )}
          <span className={styles.subtle}>
            {user.providers.join(', ') || '—'} · сабт {day(user.createdAt)}
          </span>
        </div>
      </td>
      <td>
        {role || membership?.active ? (
          <div className={styles.badges}>
            <span className={`${styles.badge} ${styles.badgePaid}`}>
              {role ?? (membership && TIER_NAME[membership.tier])}
            </span>
            {membership?.active && membership.source === 'payment' && (
              <span className={`${styles.badge} ${styles.badgeAdmin}`}>Пардохт</span>
            )}
          </div>
        ) : (
          <span className={styles.badge}>Start</span>
        )}
      </td>
      <td title={grantedBy}>
        {role && <div className={styles.ok}>Дастрасии бемӯҳлат</div>}
        {membership?.active ? (
          <>
            {role && <div className={styles.subtle}>Обунаи {TIER_NAME[membership.tier]}</div>}
            <div className={styles.ok}>{membership.daysLeft} рӯз монд</div>
            <div className={styles.subtle}>то {day(membership.expiresAt)}</div>
          </>
        ) : membership ? (
          <>
            <div className={styles.subtle}>Бе подписка</div>
            <div className={styles.warn}>
              қаблан {TIER_NAME[membership.tier]} · тамом шуд {day(membership.expiresAt)}
            </div>
          </>
        ) : (
          <span className={styles.subtle}>Бе подписка</span>
        )}
      </td>
      <td className={styles.nowrap}>{day(user.lastSignInAt)}</td>
      <td className={styles.actionsCell}>
        <ActionsMenu
          items={menuItems(user, viewerId, viewerIsOwner)}
          busy={busy}
          onPick={onIntent}
        />
      </td>
    </tr>
  );
});
