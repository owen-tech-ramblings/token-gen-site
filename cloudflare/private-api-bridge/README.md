# Token Gen private API bridge

This Cloudflare Worker is the same-origin identity bridge for Token Gen's private conversations, projects, background jobs, 3D generation and media results.

The route is deliberately limited to `token-gen.owenonthenet.com/api/private/*`. Cloudflare Access supplies a signed user assertion to the Worker. The Worker strips browser cookies and authorization headers, then re-presents only that assertion as the API domain's `CF_Authorization` cookie because both hosts belong to the same Token Gen Access application. The assertion is also forwarded in `X-Token-Gen-Site-Access-JWT` so the Token Gen API can apply its existing issuer, audience, signature, expiry, and email checks to the end user.

Auto and project-media turns use `/api/private/projects/chat/stream` with the original request ID and signed Access identity. Other chat transports keep their existing routes.

The Worker forwards GET and HEAD for individual image history and image files, speech and video job status and content, and generated artifact content. The API validates ownership on each read. The Worker uses the same list of result paths as the browser.

The 3D panel maps `/api/private/3d/*` to `/api/3d/*`, retaining Idempotency-Key
and Range headers. Downloads and saved jobs use the same signed owner identity.
The API retains its separate privileged monitoring authorisation. Deploy the
reviewed Worker with the existing Wrangler configuration; record its previous
deployment version and use `wrangler rollback <version-id>` if post-checks fail.
