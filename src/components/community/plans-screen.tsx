'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Award, Briefcase, Check, Copy, Gift, Share2, Sparkles } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import { useLearningStore } from '@/stores/learning-store';
import { BillingRequestError, billingFetch } from '@/lib/billing/billing-client';
import type { BillingStatus } from '@/lib/billing/billing-server';
import { MEMBERSHIP_COPY, type MembershipCopy } from '@/lib/billing/copy';
import { isDodoUrl } from '@/lib/billing/dodo-client';
import { PLAN_PRICE_USD, planName, planOwnFeatures, type PlanId } from '@/lib/billing/plans';
import { isSmartPayUrl } from '@/lib/billing/smartpay-url';
import type { InterfaceLocale } from '@/lib/locale';
import { HELPDESK_COPY, HELPDESK_PATH } from '@/lib/projects/helpdesk-copy';
import styles from './membership.module.css';

const PLAN_NAME: Record<PlanId, string> = { start: 'Start', pro: 'Pro', ultra: 'Ultra' };
type PaidPlan = 'pro' | 'ultra';
type CheckoutProvider = 'dodo' | 'smartpay';
type Checkout = { plan: PaidPlan; provider: CheckoutProvider };
type PaymentAction = `${PaidPlan}-${CheckoutProvider}` | 'portal';
/** Stored tier names: `expert` is Ultra. */
const TIER: Record<PaidPlan, 'pro' | 'expert'> = { pro: 'pro', ultra: 'expert' };
const RANK: Record<string, number> = { pro: 1, expert: 2 };
const DATE_LOCALE: Record<InterfaceLocale, string> = {
  en: 'en-US',
  ru: 'ru-RU',
  tg: 'tg-TJ',
  es: 'es-ES',
};
const POLL_MS = 3000;
const POLL_TRIES = 20;
const PLAN_SIGN_IN = '/login?next=%2Fplans';
const GROWTH_COPY: Record<
  InterfaceLocale,
  {
    toolsTitle: string;
    certTitle: string;
    certDesc: string;
    portfolioTitle: string;
    portfolioDesc: string;
    ultraTitle: string;
    ultraDesc: string;
    openTool: string;
    referralTitle: string;
    referralText: string;
    copyInvite: string;
    copied: string;
    shareTelegram: string;
  }
> = {
  tg: {
    toolsTitle: 'Инструментҳои воқеӣ барои Pro ва Ultra',
    certTitle: 'QR-Сертификатҳо (Pro)',
    certDesc: 'Зеркашии PNG барои резюме ва Stories + саҳифаи тасдиқи оммавӣ.',
    portfolioTitle: 'Портфолио ва Резюме (Pro)',
    portfolioDesc: 'Сохтани CV-и автоматӣ аз пешрафти шумо + линки оммавии /u/...',
    ultraTitle: 'Студияи Ultra (Ultra)',
    ultraDesc: 'Мок-мусоҳибаи техникӣ, аудити лоиҳа ва спринти 30-рӯза ба кор.',
    openTool: 'Кушодан',
    referralTitle: 'Дӯстатро ба DevAtlas даъват кун',
    referralText:
      'Линки шахсии худро ба дӯстон ва гурӯҳҳои Telegram фирист, то якҷоя омӯзед.',
    copyInvite: 'Нусхаи линки даъват',
    copied: 'Нусхабардорӣ шуд!',
    shareTelegram: 'Фиристодан ба Telegram',
  },
  ru: {
    toolsTitle: 'Инструменты внутри Pro и Ultra',
    certTitle: 'QR-сертификаты (Pro)',
    certDesc: 'PNG для резюме и Stories + публичная страница проверки подлинности.',
    portfolioTitle: 'Портфолио и CV (Pro)',
    portfolioDesc: 'Автоматический конструктор резюме из прогресса + публичный профиль.',
    ultraTitle: 'Ultra Студия (Ultra)',
    ultraDesc: 'Тренажёр мок-интервью, аудит проектов и 30-дневный спринт к работе.',
    openTool: 'Открыть',
    referralTitle: 'Пригласите друзей в DevAtlas',
    referralText:
      'Поделитесь личной ссылкой-приглашением с друзьями или в учебной группе Telegram.',
    copyInvite: 'Скопировать ссылку',
    copied: 'Скопировано!',
    shareTelegram: 'Поделиться в Telegram',
  },
  en: {
    toolsTitle: 'Live Tools Inside Pro & Ultra',
    certTitle: 'QR Certificates (Pro)',
    certDesc: 'Export CV & Story PNG cards with a public QR verification link.',
    portfolioTitle: 'Portfolio & CV Builder (Pro)',
    portfolioDesc: 'Turn verified study progress into a printable CV and public /u/ link.',
    ultraTitle: 'Ultra Career Studio (Ultra)',
    ultraDesc: 'Rubric-scored mock interviews, project audits, and a 30-day job sprint.',
    openTool: 'Open',
    referralTitle: 'Invite friends to DevAtlas',
    referralText:
      'Share your personal invite link with friends or study groups to learn together.',
    copyInvite: 'Copy invite link',
    copied: 'Copied!',
    shareTelegram: 'Share on Telegram',
  },
  es: {
    toolsTitle: 'Herramientas incluidas en Pro y Ultra',
    certTitle: 'Certificados QR (Pro)',
    certDesc: 'Descarga PNG para CV o Stories con enlace público de verificación QR.',
    portfolioTitle: 'Portafolio y CV (Pro)',
    portfolioDesc: 'Convierte tu progreso real en un CV imprimible y enlace público.',
    ultraTitle: 'Estudio Ultra (Ultra)',
    ultraDesc: 'Entrevistas simuladas con rúbrica, auditoría de proyectos y sprint de 30 días.',
    openTool: 'Abrir',
    referralTitle: 'Invita a tus amigos a DevAtlas',
    referralText:
      'Comparte tu enlace personal en Telegram o con tus compañeros para estudiar juntos.',
    copyInvite: 'Copiar enlace',
    copied: '¡Copiado!',
    shareTelegram: 'Compartir en Telegram',
  },
};

type Membership = NonNullable<BillingStatus['membership']>;
type Returned = Checkout & { state: 'return' | 'cancelled' | 'failed' };

/** The paid plan (or a higher one) is in the database, from a real payment. */
function reached(status: BillingStatus | null, checkout: Checkout) {
  const membership = status?.membership;
  return Boolean(
    membership?.active &&
    membership.source === 'payment' &&
    (membership.provider ?? 'dodo') === checkout.provider &&
    RANK[membership.tier] >= RANK[TIER[checkout.plan]],
  );
}

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
}

function formatDate(iso: string, locale: InterfaceLocale) {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return '';
  return new Intl.DateTimeFormat(DATE_LOCALE[locale], { dateStyle: 'medium' }).format(time);
}

function describeMembership(membership: Membership, copy: MembershipCopy, locale: InterfaceLocale) {
  const date = formatDate(membership.expiresAt, locale);
  if (membership.source === 'admin') return fill(copy.giftUntil, { date });
  if (membership.status === 'on_hold' || membership.status === 'past_due') return copy.onHold;
  if (!membership.active) return '';
  if (membership.provider === 'smartpay') return fill(copy.activeUntil, { date });
  if (membership.cancelAtPeriodEnd) return fill(copy.endsOn, { date });
  return fill(copy.renewsOn, { date });
}

/** Start, Pro and Ultra. Buying only starts a checkout: the plan itself is switched on by the
 * provider's verified webhook, and this page shows it only after the database says so. */
export function PlansScreen() {
  const { user } = useAccount();
  const locale = useLearningStore((state) => state.language);
  const copy = MEMBERSHIP_COPY[locale];
  const userId = user?.id ?? null;
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [busy, setBusy] = useState<PaymentAction | null>(null);
  const [error, setError] = useState('');
  const [upgrading, setUpgrading] = useState(false);
  const [returned, setReturned] = useState<Returned | null>(null);
  const [waitFor, setWaitFor] = useState<Checkout | null>(null);
  const [slow, setSlow] = useState(false);
  const [inviteCopied, setInviteCopied] = useState(false);
  const growth = GROWTH_COPY[locale];
  const refCode = userId ? userId.replace(/[^a-z0-9]/gi, '').slice(0, 8) : 'devatlas';
  const inviteUrl =
    typeof window === 'undefined'
      ? `/career-test?ref=${refCode}`
      : `${window.location.origin}/career-test?ref=${refCode}`;

  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setInviteCopied(true);
      setTimeout(() => setInviteCopied(false), 2200);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
  }

  const load = useCallback(async () => {
    try {
      const next = await billingFetch<BillingStatus>('/api/billing/status', { login: false });
      setStatus(next);
      return next;
    } catch {
      return null;
    }
  }, []);

  // What the database says now. Runs again when the signed-in account changes.
  useEffect(() => {
    let active = true;
    billingFetch<BillingStatus>('/api/billing/status', { login: false })
      .then((next) => {
        if (active) setStatus(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [userId]);

  // Coming back from the provider's checkout: `?checkout=return&plan=pro|ultra`.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const state = params.get('checkout');
    if (state !== 'return' && state !== 'cancelled') return;
    const plan: PaidPlan = params.get('plan') === 'ultra' ? 'ultra' : 'pro';
    const provider = params.get('provider') === 'smartpay' ? 'smartpay' : 'dodo';
    const result = params.get('status');
    const failed = result === 'failed' || result === 'cancelled' || result === 'expired';
    const next: Returned = {
      state: state === 'cancelled' ? 'cancelled' : failed ? 'failed' : 'return',
      plan,
      provider,
    };
    queueMicrotask(() => {
      setReturned(next);
      if (next.state === 'return') setWaitFor(next);
    });
  }, []);

  // The webhook may arrive a few seconds after the redirect: ask the database, up to a minute.
  useEffect(() => {
    if (!waitFor || !userId) return;
    let stopped = false;
    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      const next = await load();
      if (stopped) return;
      if (reached(next, waitFor)) {
        setWaitFor(null);
        setUpgrading(false);
      } else if (tries >= POLL_TRIES) {
        setWaitFor(null);
        setSlow(true);
      }
    }, POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [waitFor, userId, load]);

  // Back button after the checkout page: the buttons must work again.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) setBusy(null);
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  function failure(cause: unknown) {
    const code = cause instanceof BillingRequestError ? cause.code : 'generic';
    setError(copy.errors[code] ?? copy.errors.generic);
  }

  async function beginCheckout(plan: PaidPlan, provider: CheckoutProvider) {
    setError('');
    setBusy(`${plan}-${provider}`);
    try {
      const result = await billingFetch<{ url?: string; upgraded?: boolean }>(
        provider === 'smartpay' ? '/api/billing/local-checkout' : '/api/billing/checkout',
        { method: 'POST', body: { tier: TIER[plan] } },
      );
      if (result.url) {
        const validUrl = provider === 'smartpay' ? isSmartPayUrl(result.url) : isDodoUrl(result.url);
        if (!validUrl) throw new BillingRequestError('provider_error', 502);
        window.location.assign(result.url);
        return;
      }
      if (provider === 'smartpay') throw new BillingRequestError('provider_error', 502);
      if (result.upgraded) {
        setUpgrading(true);
        setWaitFor({ plan, provider });
      }
    } catch (cause) {
      failure(cause);
    }
    setBusy(null);
  }

  async function manage() {
    setError('');
    setBusy('portal');
    try {
      const result = await billingFetch<{ url: string }>('/api/billing/portal', { method: 'POST' });
      if (!isDodoUrl(result.url)) throw new BillingRequestError('provider_error', 502);
      window.location.assign(result.url);
      return;
    } catch (cause) {
      failure(cause);
    }
    setBusy(null);
  }

  const membership = status?.membership ?? null;
  const configured = status?.configured === true;
  const localPrices = status?.localPrices;
  const signedIn = status?.signedIn === true;
  const myRank = membership?.active ? RANK[membership.tier] : 0;

  let banner: { tone: 'info' | 'success' | 'error'; text: string } | null = null;
  if (returned?.state === 'cancelled') banner = { tone: 'info', text: copy.returnCancelled };
  else if (returned?.state === 'failed') banner = { tone: 'error', text: copy.returnFailed };
  else if (returned?.state === 'return') {
    if (reached(status, returned) && membership) {
      banner = {
        tone: 'success',
        text: fill(copy.returnActive, {
          plan: planName(membership.tier),
          date: formatDate(membership.expiresAt, locale),
        }),
      };
    } else if (slow || (status && !status.signedIn)) {
      banner = { tone: 'info', text: copy.returnSlow };
    } else {
      banner = { tone: 'info', text: copy.returnWaiting };
    }
  } else if (upgrading) banner = { tone: 'info', text: copy.upgradeStarted };

  const plans: { id: PlanId; tag: string; badge: string; lead?: string }[] = [
    { id: 'start', tag: copy.startTag, badge: copy.free },
    { id: 'pro', tag: copy.proTag, badge: copy.main, lead: copy.everythingStart },
    { id: 'ultra', tag: copy.ultraTag, badge: copy.max, lead: copy.everythingPro },
  ];

  function paidAction(plan: PaidPlan) {
    const planRank = RANK[TIER[plan]];
    const priceInDiram = localPrices?.[TIER[plan]];
    const disabled = busy !== null || waitFor !== null;
    const unavailable = !configured && !localPrices;
    if (unavailable) {
      return (
        <>
          <p className="mt-auto mb-2 text-xs text-muted-foreground">{copy.planned}</p>
          <button disabled className={`button subtle ${styles.button}`}>
            {copy.unavailable}
          </button>
        </>
      );
    }
    if (myRank >= planRank) {
      return (
        <button disabled className={`button subtle mt-auto ${styles.button}`}>
          {myRank === planRank ? copy.currentPlan : copy.includedInPlan}
        </button>
      );
    }
    const hasActivePayment = membership?.active && membership.source === 'payment';
    const recurringAvailable = configured && !(hasActivePayment && membership?.provider === 'smartpay');
    const localPrice =
      priceInDiram !== undefined && !hasActivePayment
        ? new Intl.NumberFormat(DATE_LOCALE[locale], { style: 'currency', currency: 'TJS' }).format(
            priceInDiram / 100,
          )
        : null;
    const upgrade = plan === 'ultra' && myRank === RANK.pro;
    if (!recurringAvailable && !localPrice) {
      return (
        <p className="mt-auto text-sm text-muted-foreground">{copy.errors.local_payment_active}</p>
      );
    }
    return (
      <div className={`mt-auto grid gap-2 ${styles.checkoutActions}`}>
        {localPrice && (signedIn ? (
          <button
            type="button"
            className={`button primary ${styles.button}`}
            disabled={disabled}
            onClick={() => void beginCheckout(plan, 'smartpay')}
          >
            {busy === `${plan}-smartpay` ? copy.opening : fill(copy.payLocal, { price: localPrice })}
          </button>
        ) : (
          <Link href={PLAN_SIGN_IN} className={`button primary ${styles.button}`}>
            {fill(copy.signInToPayLocal, { price: localPrice })}
          </Link>
        ))}
        {recurringAvailable && (signedIn ? (
          <button
            type="button"
            className={`button ${localPrice ? 'subtle' : 'primary'} ${styles.button}`}
            disabled={disabled}
            onClick={() => void beginCheckout(plan, 'dodo')}
          >
            {busy === `${plan}-dodo` ? copy.opening : upgrade ? copy.upgrade : copy.subscribe}
          </button>
        ) : (
          <Link href={PLAN_SIGN_IN} className={`button ${localPrice ? 'subtle' : 'primary'} ${styles.button}`}>
            {copy.signInToBuy}
          </Link>
        ))}
      </div>
    );
  }

  return (
    <section>
      <header className={styles.hero}>
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
      </header>
      {banner && (
        <p
          role={banner.tone === 'error' ? 'alert' : 'status'}
          data-tone={banner.tone}
          className="mb-5 rounded-xl border border-border bg-muted p-4 text-sm leading-6 text-foreground"
        >
          {banner.text}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-5 rounded-xl border border-border bg-muted p-4 text-sm">
          {error}
        </p>
      )}
      {membership && (membership.active || membership.canManage) && (
        <div
          data-testid="current-plan"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 text-foreground"
        >
          <div>
            <p className="m-0 font-semibold">
              {copy.currentPlan}: {planName(membership.tier)}
            </p>
            <p className="m-0 mt-1 text-sm text-muted-foreground">
              {describeMembership(membership, copy, locale)}
            </p>
          </div>
          {membership.canManage && (
            <div className="flex flex-col items-start gap-1">
              <button
                type="button"
                className={`button subtle ${styles.button}`}
                disabled={busy !== null}
                onClick={() => void manage()}
              >
                {busy === 'portal' ? copy.opening : copy.manage}
              </button>
              <span className="text-xs text-muted-foreground">{copy.manageHint}</span>
            </div>
          )}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const free = plan.id === 'start';
          return (
            <article
              key={plan.id}
              data-plan={plan.id}
              className={
                'flex flex-col rounded-2xl border bg-card p-5 text-foreground md:p-6 ' +
                (plan.id === 'pro' ? 'border-primary' : 'border-border')
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-2xl font-semibold">{PLAN_NAME[plan.id]}</h2>
                <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                  {plan.badge}
                </span>
              </div>
              {!free && (configured || !localPrices) && (
                <p className="mt-3 mb-0 text-foreground" data-price={plan.id}>
                  <span className="text-3xl font-semibold">
                    ${PLAN_PRICE_USD[plan.id as PaidPlan]}
                  </span>{' '}
                  <span className="text-sm text-muted-foreground">{copy.perMonth}</span>
                </p>
              )}
              <p className="mt-2 mb-0 text-sm leading-6 text-muted-foreground">{plan.tag}</p>
              <ul className="my-5 grid list-none gap-3 p-0">
                {plan.lead && (
                  <li className="text-sm font-medium text-muted-foreground">{plan.lead}</li>
                )}
                {planOwnFeatures(plan.id).map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm leading-6">
                    <Check
                      size={17}
                      className="mt-[3px] shrink-0 text-success"
                      aria-hidden="true"
                    />
                    <span>{copy.features[feature]}</span>
                  </li>
                ))}
              </ul>
              {free ? (
                <Link href="/courses" className={`button primary mt-auto ${styles.button}`}>
                  {copy.start}
                </Link>
              ) : (
                paidAction(plan.id as PaidPlan)
              )}
            </article>
          );
        })}
      </div>
      {localPrices && <p className={styles.note}>{copy.localPaymentNote}</p>}
      {configured && (
        <div className={styles.note}>
          <p className="m-0">{copy.taxNote}</p>
          <p className="m-0">{copy.noteLive}</p>
        </div>
      )}
      {!configured && !localPrices && <p className={styles.note}>{copy.note}</p>}

      {/* Pro & Ultra Interactive Feature Hub (uses div, keeping 3 <article> plan cards) */}
      <div className="mt-8 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 text-lg font-semibold text-foreground">{growth.toolsTitle}</h2>
          <Link href={HELPDESK_PATH} className="button subtle text-sm no-underline">
            {HELPDESK_COPY[locale].open}
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="flex flex-col rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-brand">
              <Award size={18} aria-hidden="true" />
              <strong className="text-sm text-foreground">{growth.certTitle}</strong>
            </div>
            <p className="mt-2 mb-4 text-xs leading-5 text-muted-foreground">{growth.certDesc}</p>
            <Link href="/certificates" className="button subtle mt-auto self-start text-xs no-underline">
              {growth.openTool}
            </Link>
          </div>
          <div className="flex flex-col rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-brand">
              <Briefcase size={18} aria-hidden="true" />
              <strong className="text-sm text-foreground">{growth.portfolioTitle}</strong>
            </div>
            <p className="mt-2 mb-4 text-xs leading-5 text-muted-foreground">
              {growth.portfolioDesc}
            </p>
            <Link href="/portfolio" className="button subtle mt-auto self-start text-xs no-underline">
              {growth.openTool}
            </Link>
          </div>
          <div className="flex flex-col rounded-2xl border border-amber-400/35 bg-card p-4">
            <div className="flex items-center gap-2 text-amber-500">
              <Sparkles size={18} aria-hidden="true" />
              <strong className="text-sm text-foreground">{growth.ultraTitle}</strong>
            </div>
            <p className="mt-2 mb-4 text-xs leading-5 text-muted-foreground">{growth.ultraDesc}</p>
            <Link href="/ultra-studio" className="button subtle mt-auto self-start text-xs no-underline">
              {growth.openTool}
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-6 max-w-2xl rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2 text-brand">
          <Gift size={18} aria-hidden="true" />
          <h3 className="m-0 text-base font-semibold text-foreground">{growth.referralTitle}</h3>
        </div>
        <p className="mt-2 mb-4 text-xs leading-5 text-muted-foreground">{growth.referralText}</p>
        <div className={`flex flex-wrap gap-2 ${styles.growthActions}`}>
          <button
            type="button"
            onClick={() => void copyInviteLink()}
            className="button subtle inline-flex items-center gap-1.5 text-xs"
          >
            <Copy size={14} aria-hidden="true" />
            {inviteCopied ? growth.copied : growth.copyInvite}
          </button>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent('DevAtlas — Free IT Career Finder & Interactive Courses')}`}
            target="_blank"
            rel="noreferrer"
            className="button subtle inline-flex items-center gap-1.5 text-xs no-underline"
          >
            <Share2 size={14} aria-hidden="true" />
            {growth.shareTelegram}
          </a>
          <a
            href={`https://t.me/${process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'devatlas_official_bot'}?start=ref_${encodeURIComponent(refCode)}`}
            target="_blank"
            rel="noreferrer"
            className="button subtle inline-flex items-center gap-1.5 text-xs no-underline"
          >
            @{process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'devatlas_official_bot'}
          </a>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link className={`button subtle ${styles.button}`} href="/programs">
          {copy.classroomPrograms}
        </Link>
        <Link className={`button subtle ${styles.button}`} href="/community">
          {copy.community}
        </Link>
      </div>
    </section>
  );
}
