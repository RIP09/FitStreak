import { configCheck, json } from '../lib/push-routes.js';

// The public key is safe to return; the VAPID private key stays server-side.
export default function handler(req, res) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return json(res, 405, { error: 'method_not_allowed' }); }
  if (configCheck(req, res)) return json(res, 200, { key: process.env.VAPID_PUBLIC_KEY });
}
