/* One-time claim for the owner app.

   The owner URL carries a random token. Only its SHA-256 digest lives here, and
   a digest cannot be turned back into the token, so publishing this file gives
   nobody the claim URL. The claim dies the moment the passphrase is set, because
   setup only runs while no owner record exists, and it expires on its own at
   `expires` whether or not it was used. */
export const CLAIM = {
  hash: '497574d99d29c30b4d4837a2d101033decf45ecaf9225008fe6276268e79dfed',
  expires: '2026-12-14T16:31:55.173Z'
};
