#!/usr/bin/env node
/**
 * Forward updates from a named test bot to the local DevAtlas webhook.
 * Configure the local app with the same test bot and webhook secret.
 * npm run telegram:dev -- --test-bot=NAME --local-url=http://127.0.0.1:3000
 */
const testBot = process.argv.find((arg) => arg.startsWith('--test-bot='))?.slice(11).toLowerCase();
const token = process.env.TELEGRAM_TEST_BOT_TOKEN?.trim();
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();

async function telegram(method, payload, timeout = 10_000) {
  const response = await fetch('https://api.telegram.org/bot' + token + '/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    redirect: 'error',
    signal: AbortSignal.timeout(timeout),
  });
  const body = await response.json();
  if (!response.ok || !body.ok) throw new Error(method + ' failed');
  return body.result;
}

async function main() {
  if (!testBot || !/^[a-z0-9_]+bot$/.test(testBot) || testBot === 'devatlas_official_bot')
    throw new Error('Pass the username of a separate test bot with --test-bot=NAME.');
  if (!token || !secret || !/^[A-Za-z0-9_-]{1,256}$/.test(secret))
    throw new Error('Set TELEGRAM_TEST_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET in the environment.');

  const localUrl = process.argv.find((arg) => arg.startsWith('--local-url='))?.slice(12);
  const local = new URL(localUrl || 'http://127.0.0.1:3000');
  if (!['localhost', '127.0.0.1', '[::1]'].includes(local.hostname) || !['http:', 'https:'].includes(local.protocol))
    throw new Error('--local-url must be a loopback HTTP(S) address.');

  const webhook = new URL('/api/integrations/telegram/webhook', local);
  const metadata = await fetch(webhook, { redirect: 'error', signal: AbortSignal.timeout(5000) });
  if (!metadata.ok) throw new Error('The local DevAtlas webhook is unavailable.');
  const app = await metadata.json();
  if (!app.configured || app.botUsername?.toLowerCase() !== testBot)
    throw new Error('Configure the local DevAtlas app for the same named test bot.');
  const me = await telegram('getMe', {});
  if (me?.username?.toLowerCase() !== testBot)
    throw new Error('The token does not belong to the named test bot.');

  const existing = await telegram('getWebhookInfo', {});
  if (existing.url) throw new Error('The test bot has an active webhook. Polling was refused.');

  console.log('Forwarding test bot updates to the local DevAtlas webhook.');
  let offset = 0;
  while (true) {
    const updates = await telegram(
      'getUpdates', { offset, timeout: 25, allowed_updates: ['message', 'callback_query'] }, 35_000,
    );
    for (const update of updates) {
      const result = await fetch(webhook, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Telegram-Bot-Api-Secret-Token': secret,
        },
        body: JSON.stringify(update),
        redirect: 'error',
        signal: AbortSignal.timeout(30_000),
      });
      if (!result.ok) throw new Error('The local webhook refused the update (' + result.status + ').');
      offset = update.update_id + 1;
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Test bot stopped.');
  process.exitCode = 1;
});
