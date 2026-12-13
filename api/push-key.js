/* Returns the VAPID public key so the browser can subscribe. The public key is
   public by design; the private key never leaves the function environment. */
export default function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  res.setHeader('content-type', 'application/json; charset=utf-8');
  const key = process.env.VAPID_PUBLIC_KEY || '';
  if (!key) {
    res.status(503).json({ error: 'push_not_configured', key: '' });
    return;
  }
  res.status(200).json({ key: key });
}
