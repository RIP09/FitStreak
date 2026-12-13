/* Sends one reminder with web-push. VAPID keys come from the environment.
   Subscriptions are supplied by the caller and are not stored here: this
   deployment has no database, so the function is stateless. That is stated in
   the README and the privacy page rather than pretended otherwise. */
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  res.setHeader('content-type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') { res.status(405).json({ error: 'method_not_allowed' }); return; }

  const pub = process.env.VAPID_PUBLIC_KEY || '';
  const priv = process.env.VAPID_PRIVATE_KEY || '';
  const subject = process.env.VAPID_SUBJECT || '';
  if (!pub || !priv || !subject) { res.status(503).json({ error: 'push_not_configured' }); return; }

  let webpush;
  try {
    webpush = (await import('web-push')).default;
  } catch (e) {
    res.status(503).json({ error: 'web_push_missing', detail: 'the web-push package is not installed in this deployment' });
    return;
  }
  webpush.setVapidDetails(subject, pub, priv);

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  const subs = body && Array.isArray(body.subscriptions) ? body.subscriptions : [];
  const payload = JSON.stringify({
    title: (body && body.title) || 'FitStreak reminder',
    body: (body && body.body) || 'Open FitStreak to log today.',
    tag: (body && body.tag) || 'fitstreak-reminder'
  });

  const results = [];
  for (const sub of subs.slice(0, 50)) {
    try {
      await webpush.sendNotification(sub, payload);
      results.push({ endpoint: String(sub.endpoint || '').slice(0, 40), ok: true });
    } catch (e) {
      results.push({ endpoint: String(sub.endpoint || '').slice(0, 40), ok: false, status: e && e.statusCode });
    }
  }
  res.status(200).json({ sent: results.filter(r => r.ok).length, attempted: results.length, results });
}
