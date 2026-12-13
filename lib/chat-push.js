import webpush from 'web-push';
import { subscription } from './push-store.js';

/* Chat notifications ride the same VAPID keys the evening reminder already
   uses. The payload is encrypted to the browser's subscription, so the push
   service only ever carries ciphertext. */

export function pushConfigured(env) {
  return Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT);
}

export async function sendChatPush(targets, payload, env, send = webpush.sendNotification) {
  if (!pushConfigured(env) || !Array.isArray(targets) || !targets.length) return { sent: 0, failed: 0 };
  const vapidDetails = { subject: env.VAPID_SUBJECT, publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY };
  const body = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  await Promise.all(targets.slice(0, 10).map(async target => {
    const sub = subscription(target);
    if (!sub) return;
    try {
      await send(sub, body, { TTL: 600, timeout: 1500, vapidDetails });
      sent++;
    } catch { failed++; }
  }));
  return { sent, failed };
}
