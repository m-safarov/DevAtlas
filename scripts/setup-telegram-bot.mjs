#!/usr/bin/env node
/**
 * Configures @devatlas_official_bot via Telegram Bot API:
 * - Clean RU (default) + EN localized descriptions, short descriptions, and command menus
 * - Attempts setting bot profile avatar via setMyProfilePhoto when public/telegram/bot-avatar.png exists
 * - Blue Mini App Menu Button ("DevAtlas") when an HTTPS site URL is provided
 * - Production Webhook (message + callback_query) with X-Telegram-Bot-Api-Secret-Token
 *
 * Usage:
 *   npm run telegram:setup -- --check
 *   npm run telegram:setup -- --apply --url=https://react-mentor-opal.vercel.app
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), '.env.local');
  if (!existsSync(envPath)) return;
  for (const rawLine of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && !(key in process.env)) process.env[key] = val;
  }
}

loadEnvLocal();

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
if (!token) {
  console.error('Missing TELEGRAM_BOT_TOKEN in .env.local or environment.');
  process.exit(1);
}

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const urls = args.filter((arg) => arg.startsWith('--url='));
const siteUrl = 'https://react-mentor-opal.vercel.app';
if (args.some((arg) => !['--check', '--apply'].includes(arg) && !arg.startsWith('--url=')) ||
    (apply && args.includes('--check')) || urls.length > 1 ||
    (apply && urls[0] !== '--url=' + siteUrl) ||
    (urls.length && urls[0] !== '--url=' + siteUrl)) {
  console.error('Use --check or --apply --url=' + siteUrl + '. Only production DevAtlas is supported.');
  process.exit(1);
}
const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || '';
if (apply && !/^[A-Za-z0-9_-]{1,256}$/.test(webhookSecret)) {
  console.error('Set the production TELEGRAM_WEBHOOK_SECRET before changing the webhook.');
  process.exit(1);
}

async function tg(method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) {
    throw new Error(`${method} failed (HTTP ${res.status}).`);
  }
  return data.result;
}

async function tryUploadAvatar() {
  const avatarPath = resolve(process.cwd(), 'public/telegram/bot-avatar.jpg');
  if (!existsSync(avatarPath)) {
    console.log('ℹ No avatar found at public/telegram/bot-avatar.jpg');
    return false;
  }
  try {
    const fileBytes = readFileSync(avatarPath);
    const form = new FormData();
    form.append('photo', JSON.stringify({ type: 'static', photo: 'attach://avatar' }));
    form.append('avatar', new Blob([fileBytes], { type: 'image/jpeg' }), 'bot-avatar.jpg');
    const res = await fetch(`https://api.telegram.org/bot${token}/setMyProfilePhoto`, {
      method: 'POST',
      body: form,
    });
    const data = await res.json();
    if (data.ok) {
      console.log('✓ Bot profile avatar uploaded automatically via setMyProfilePhoto!');
      return true;
    }
    console.log(`ℹ setMyProfilePhoto returned: ${data.description || 'unsupported'}`);
    return false;
  } catch (err) {
    console.log(`ℹ Avatar upload skipped: ${err.message}`);
    return false;
  }
}

async function main() {
  const me = await tg('getMe', {});
  if (me?.username?.toLowerCase() !== 'devatlas_official_bot')
    throw new Error('Bot token does not belong to the official DevAtlas bot.');
  const expectedWebhook = siteUrl + '/api/integrations/telegram/webhook';
  const webhook = await tg('getWebhookInfo', {});
  const health = await fetch(expectedWebhook, { redirect: 'error', signal: AbortSignal.timeout(8000) });
  const configured = health.ok && (await health.json())?.configured === true;
  console.log(JSON.stringify({ officialBot: true, currentWebhookMatches: webhook.url === expectedWebhook, configured }));
  if (!apply) {
    if (!configured || webhook.url !== expectedWebhook) process.exitCode = 1;
    return;
  }
  if (!configured) throw new Error('The production webhook endpoint is not ready.');

  // Russian (Default)
  await tg('setMyShortDescription', {
    short_description:
      'DevAtlas — курсы IT и AI, 6 воркшопов, Code Sandbox, QR-сертификаты, CV-портфолио и Арена 1v1.',
  });
  await tg('setMyDescription', {
    description:
      'DevAtlas — интерактивная образовательная платформа для карьеры в IT и AI.\n\n' +
      '• Каталог курсов: Frontend, Backend, Python, SQL, AI, UX, Маркетинг, Бизнес\n' +
      '• 6 практических воркшопов: Telegram-боты, Фриланс, AI без кода, No-Code, Excel+AI, Дети\n' +
      '• QR-сертификаты с публичной проверкой, конструктор CV и Арена 1v1\n\n' +
      'Нажмите START, чтобы открыть приложение прямо в Telegram.',
  });
  await tg('setMyCommands', {
    commands: [
      { command: 'start', description: 'Главное меню и запуск DevAtlas App' },
      { command: 'courses', description: 'Каталог всех курсов и Code Sandbox' },
      { command: 'daily', description: '5-минутное повторение и карточки' },
      { command: 'visualizers', description: 'Визуализаторы: Flexbox, Git, SQL, Event Loop' },
      { command: 'sandbox', description: 'Live HTML/CSS, SQLite WASM и JS Sandbox' },
      { command: 'programs', description: 'Профессии (Career Bundles) и буткемпы' },
      { command: 'certificates', description: 'QR-сертификаты и публичное резюме' },
      { command: 'workshops', description: '6 практических воркшопов' },
      { command: 'career', description: 'Тест выбора IT-профессии (2 мин)' },
      { command: 'arena', description: 'Арена 1v1 и недельный рейтинг' },
      { command: 'plans', description: 'Тарифы Start, Pro и Ultra' },
      { command: 'remind', description: 'Настройки уведомлений' },
      { command: 'lang', description: 'Переключить язык (RU / EN)' },
      { command: 'help', description: 'Список команд и справка' },
    ],
  });

  // English (Localized for EN Telegram clients)
  await tg('setMyShortDescription', {
    language_code: 'en',
    short_description:
      'DevAtlas — Coding & AI courses, 6 workshops, Code Sandbox, QR certificates, CV builder & 1v1 Arena.',
  });
  await tg('setMyDescription', {
    language_code: 'en',
    description:
      'DevAtlas — interactive learning platform for Coding, AI & Career.\n\n' +
      '• Course catalog: React, Next.js, Python, Backend, SQL, AI, UX, Business\n' +
      '• 6 market workshops: Telegram Bots, Freelancing, AI Automation, No-Code, Excel+AI, Kids\n' +
      '• QR-verified certificates, public CV portfolio & 1v1 Code Duel Arena\n\n' +
      'Tap START to launch DevAtlas inside Telegram.',
  });
  await tg('setMyCommands', {
    language_code: 'en',
    commands: [
      { command: 'start', description: 'Main menu & launch DevAtlas App' },
      { command: 'courses', description: 'Course catalog & Code Sandbox' },
      { command: 'workshops', description: '6 practical market workshops' },
      { command: 'career', description: '2-minute IT Career Finder quiz' },
      { command: 'arena', description: '1v1 Code Duel & weekly leaderboard' },
      { command: 'plans', description: 'Start, Pro & Ultra plans' },
      { command: 'remind', description: 'Notification settings' },
      { command: 'lang', description: 'Switch language (EN / RU)' },
      { command: 'help', description: 'Commands & help' },
    ],
  });
  console.log('✓ RU + EN descriptions and 9 commands configured.');

  await tryUploadAvatar();

  await tg('setChatMenuButton', {
    menu_button: { type: 'web_app', text: 'DevAtlas', web_app: { url: siteUrl + '/telegram/continue?screen=%2Fcourses' } },
  });
  await tg('setWebhook', {
    url: expectedWebhook,
    secret_token: webhookSecret,
    allowed_updates: ['message', 'callback_query'],
    drop_pending_updates: false,
  });
  const after = await tg('getWebhookInfo', {});
  if (after.url !== expectedWebhook) throw new Error('Telegram did not verify the production webhook URL.');
  console.log('Production webhook URL verified. Check /start and signed-in linking separately.');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
