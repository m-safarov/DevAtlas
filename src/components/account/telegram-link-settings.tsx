'use client';

import { useEffect, useState } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getSessionWithTimeout } from '@/lib/supabase/session';
import type { InterfaceLocale } from '@/lib/locale';
import { TelegramNotificationSettings } from './telegram-notification-settings';

const copy = {
  ru: {
    connect: 'Подключить Telegram',
    disconnect: 'Отключить Telegram',
    open: 'Открыть бота',
    confirm: 'Подтвердить',
    code: 'Код из Telegram',
    newLink: 'Создать новую ссылку',
    retry: 'Проверить подключение',
    connected: 'Telegram подключён.',
    disconnected: 'Подключите свой аккаунт через бота DevAtlas.',
    loading: 'Проверяем подключение…',
    waiting: 'Нажмите Start в боте и введите код из сообщения. Ссылка действует 10 минут.',
    awaiting_confirmation: 'Введите код из сообщения бота.',
    expired_or_used: 'Ссылка истекла или уже использована.',
    unavailable: 'Подключение временно недоступно.',
    already_linked: 'Этот аккаунт уже подключён.',
    invalid_code: 'Код не совпадает. Проверьте сообщение бота.',
    rate_limited: 'Подождите несколько секунд и повторите.',
  },
  tg: {
    connect: 'Пайваст кардани Telegram',
    disconnect: 'Ҷудо кардани Telegram',
    open: 'Кушодани бот',
    confirm: 'Тасдиқ кардан',
    code: 'Рамз аз Telegram',
    newLink: 'Сохтани пайванди нав',
    retry: 'Санҷидани пайваст',
    connected: 'Telegram пайваст аст.',
    disconnected: 'Ҳисобатонро тавассути боти DevAtlas пайваст кунед.',
    loading: 'Пайвастро месанҷем…',
    waiting:
      'Дар бот Start-ро пахш кунед ва рамзи паёмро ворид кунед. Пайванд 10 дақиқа амал мекунад.',
    awaiting_confirmation: 'Рамзи паёми ботро ворид кунед.',
    expired_or_used: 'Муҳлати пайванд гузашт ё он истифода шуд.',
    unavailable: 'Пайваст муваққатан дастрас нест.',
    already_linked: 'Ин ҳисоб аллакай пайваст аст.',
    invalid_code: 'Рамз мувофиқ нест. Паёми ботро санҷед.',
    rate_limited: 'Чанд сония интизор шавед ва такрор кунед.',
  },
  en: {
    connect: 'Connect Telegram',
    disconnect: 'Disconnect Telegram',
    open: 'Open the bot',
    confirm: 'Confirm',
    code: 'Code from Telegram',
    newLink: 'Create a new link',
    retry: 'Check connection',
    connected: 'Telegram is connected.',
    disconnected: 'Connect your account through the DevAtlas bot.',
    loading: 'Checking connection…',
    waiting: 'Tap Start in the bot and enter the code it sends. The link expires in 10 minutes.',
    awaiting_confirmation: 'Enter the code from the bot’s message.',
    expired_or_used: 'The link has expired or was already used.',
    unavailable: 'Connection is temporarily unavailable.',
    already_linked: 'This account is already connected.',
    invalid_code: 'The code does not match. Check the bot’s message.',
    rate_limited: 'Wait a few seconds and try again.',
  },
  es: {
    connect: 'Conectar Telegram',
    disconnect: 'Desconectar Telegram',
    open: 'Abrir el bot',
    confirm: 'Confirmar',
    code: 'Código de Telegram',
    newLink: 'Crear un enlace nuevo',
    retry: 'Comprobar la conexión',
    connected: 'Telegram está conectado.',
    disconnected: 'Conecta tu cuenta mediante el bot de DevAtlas.',
    loading: 'Comprobando la conexión…',
    waiting:
      'Pulsa Start en el bot e introduce el código recibido. El enlace caduca en 10 minutos.',
    awaiting_confirmation: 'Introduce el código del mensaje del bot.',
    expired_or_used: 'El enlace ha caducado o ya se ha utilizado.',
    unavailable: 'La conexión no está disponible temporalmente.',
    already_linked: 'Esta cuenta ya está conectada.',
    invalid_code: 'El código no coincide. Comprueba el mensaje del bot.',
    rate_limited: 'Espera unos segundos y vuelve a intentarlo.',
  },
} satisfies Record<InterfaceLocale, Record<string, string>>;

type State =
  | 'loading'
  | 'connected'
  | 'disconnected'
  | 'waiting'
  | 'awaiting_confirmation'
  | 'expired_or_used';
type Issue = 'unavailable' | 'already_linked' | 'invalid_code' | 'rate_limited';
type LinkReply = { state: State | Issue; href?: string };
const states = new Set([
  'connected',
  'disconnected',
  'waiting',
  'awaiting_confirmation',
  'expired_or_used',
]);
const issues = new Set(['already_linked', 'invalid_code', 'rate_limited']);

async function telegramLink(
  userId: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  signal: AbortSignal,
  code?: string,
): Promise<LinkReply> {
  const unavailable = { state: 'unavailable' } as const;
  const client = getSupabaseBrowserClient();
  if (!client) return unavailable;
  try {
    const { data, error } = await getSessionWithTimeout(client);
    if (signal.aborted || error || data.session?.user.id !== userId) return unavailable;
    const response = await fetch('/api/integrations/telegram/link', {
      method,
      headers: {
        Authorization: 'Bearer ' + data.session.access_token,
        ...(code && { 'Content-Type': 'application/json' }),
      },
      ...(code && { body: JSON.stringify({ code }) }),
      signal,
      cache: 'no-store',
    });
    const result = (await response.json()) as LinkReply;
    return states.has(result.state) || issues.has(result.state) ? result : unavailable;
  } catch {
    return unavailable;
  }
}

export function TelegramLinkSettings({
  userId,
  language,
}: {
  userId: string;
  language: InterfaceLocale;
}) {
  const text = copy[language];
  const [status, setStatus] = useState<State>('loading');
  const [issue, setIssue] = useState<Issue | null>(null);
  const [href, setHref] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const stop = new AbortController();
    void telegramLink(
      userId,
      'GET',
      AbortSignal.any([stop.signal, AbortSignal.timeout(15_000)]),
    ).then((result) => {
      if (stop.signal.aborted) return;
      if (result.state === 'unavailable') setIssue(result.state);
      else setStatus(result.state as State);
    });
    return () => stop.abort();
  }, [refresh, userId]);

  async function change(method: 'POST' | 'PUT' | 'DELETE') {
    if (busy) return;
    setBusy(true);
    setIssue(null);
    const result = await telegramLink(
      userId,
      method,
      AbortSignal.timeout(15_000),
      method === 'PUT' ? code : undefined,
    );
    if (states.has(result.state)) {
      setStatus(result.state as State);
      if (method !== 'PUT' || result.state === 'connected') {
        setCode('');
        setHref(result.href ?? '');
      }
    } else {
      setIssue(result.state as Issue);
    }
    setBusy(false);
  }

  const awaiting = status === 'waiting' || status === 'awaiting_confirmation';
  return (
    <section
      id="telegram"
      className="panel account-panel scroll-mt-24"
      aria-labelledby="telegram-heading"
    >
      <div className="section-heading">
        <h2 id="telegram-heading">Telegram</h2>
      </div>
      {(!issue || status !== 'loading') && <p role="status">{text[status]}</p>}
      {issue && (
        <p className="error-message" role="alert">
          {text[issue]}
        </p>
      )}
      {status === 'connected' ? (
        <>
          <button
            type="button"
            className="button subtle"
            onClick={() => void change('DELETE')}
            disabled={busy}
          >
            {text.disconnect}
          </button>
          <TelegramNotificationSettings userId={userId} language={language} />
        </>
      ) : status === 'loading' || issue === 'already_linked' ? (
        issue && (
          <button
            type="button"
            className="button subtle"
            onClick={() => {
              setIssue(null);
              setRefresh((value) => value + 1);
            }}
          >
            {text.retry}
          </button>
        )
      ) : (
        <>
          <div className="button-row">
            {awaiting && href && (
              <a className="button primary" href={href} target="_blank" rel="noopener noreferrer">
                {text.open}
              </a>
            )}
            <button
              type="button"
              className={awaiting ? 'button subtle' : 'button primary'}
              onClick={() => void change('POST')}
              disabled={busy}
            >
              {status === 'disconnected' ? text.connect : text.newLink}
            </button>
          </div>
          {awaiting && (
            <form
              className="account-form mt-3"
              onSubmit={(event) => {
                event.preventDefault();
                void change('PUT');
              }}
            >
              <label>
                {text.code}
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{8}"
                  maxLength={8}
                  required
                />
              </label>
              <button
                type="submit"
                className="button subtle"
                disabled={busy || !/^\d{8}$/.test(code)}
              >
                {text.confirm}
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
