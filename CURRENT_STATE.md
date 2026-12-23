## Revised answers and saved citations — 24 December 2026

The signed gateway can send a full replacement source list before revising a
research answer. The browser now accepts both `web_context` and
`web_context_update`. This keeps the final sources with the answer even if
the browser saves it first. No historical record was edited or regenerated.

On 2fa4621, a synthetic browser-first save missed the second source. The
updated history check reopens the seven-message chat after a reload and
verifies both final sources, the previous reply's citation, the revised
answer once and no draft. It waits for the matching preference and answer
writes before checking them. Phone-width and desktop Chromium passed with
two intentional fixture sends and no sends on navigation. The earlier
server-first path passed in the same test.

Verified with `node tools/chat-history-replies.browser.cjs`,
`node --test --test-name-pattern='^(Saved history |Signed chat recovers|History stops waiting)' tools/chat-history-replies.test.mjs tools/chat-recovery.test.mjs tools/chat-history-loading.test.mjs`,
`node --check chat.js` and `git diff --check`. Gateway discovery at
https://token-gen-api.owenonthenet.com/api/agent.json advertised both
resume and saved completion. The site and gateway had passed their protected
release checks at 2fa4621 and 8ba7080. A signed human session was unavailable
to determine which original answers or sources survive in private history.
A source never recorded cannot be inferred from the question.

## Saved replies and conversation selection — 24 December 2026

Chat verifies the selected conversation and its message count before replacing
the view. Saved questions with no recorded answer have a visible note. Media
and pending jobs stay distinct. An expired replay triggers a final signed
history read. Reading an incomplete chat or leaving an unchanged one no longer
saves over the missing reply. Exact matching IDs let a tab accept a newer
saved answer and later turns when another writer finishes first.

With both `chat_resume` and `chat_history_completion` advertised, a retained
and acknowledged question and pending reply can be completed by Token Gen
after the browser leaves. The signed stream includes the acknowledged
conversation ID. Unsaved or unconfirmed turns omit this header. The browser
continues saving successful responses and respects version conflicts.

Against the PR 34 baseline, the history fixture saw three unintended writes
and missed a newer reply. The same sequence now restores four turns with zero
writes and zero generations. A separate intentional fixture send verifies a
server completion race, including a later turn, citations and reload. A second
send verifies that a stale version can append a matching follow-up. A retention
conflict sends only the selected preference. No live chats were rewritten, regenerated or deleted. No original answer can
be inferred from a question alone. A signed human browser was unavailable
for an account-specific check at authoring time.

Verified with `node --check chat.js`, `git diff --check`,
`node --test --test-name-pattern='^(Saved history |Signed chat recovers|History stops waiting)' tools/chat-history-replies.test.mjs tools/chat-recovery.test.mjs tools/chat-history-loading.test.mjs`,
`node --test --test-name-pattern='^(chat renders a disabled|Image delivery survives dropped reads on both routes)' tools/chat-scanned-pdf-handoff.test.mjs tools/chat-image-delivery.test.mjs`,
`node tools/chat-history-replies.browser.cjs`, `node tools/chat-recovery.browser.cjs`
and `node tools/chat-web-presentation.browser.cjs`. Chromium passed at 1365 and
390 pixels. The baseline at `https://token-gen.owenonthenet.com/chat.html`
was c2f9eb3. Checked `https://token-gen-api.owenonthenet.com/api/agent.json`
and `https://token-gen-api.owenonthenet.com/api/web-search/health`. Verify the
new discovery flag, protected asset digests and exact master CI on release.
The independent dependency PR 29 remains outside this change.

## Recovering signed replies and displaying tables — 23 December 2026

When the gateway advertises `capabilities.chat_resume`, signed chats submit
once with a stable request ID. A dropped connection, incomplete stream or
stalled reader after returning to the page triggers a read of the same job.
The reply replaces its placeholder. Stop cancels the job and changing chats
detaches the reader. A saved chat can recover an unfinished answer on reopen.
History has up to eight seconds to save the pending turn before submission.
A timed-out write leaves the answer in the tab and offers history retry.
The tab remembers only the saved conversation ID. Unsaved chats cannot be
restored after a reload. Gateway replay is held in memory for up to 30 minutes
after completion and can be lost on restart. Recovery never resubmits a prompt.

The existing Markdown renderer recognises ordinary pipe tables and flattened
rows with clear boundaries and matching widths. Source text stays unchanged.
Wide tables scroll within the reply. Fenced code and escaped pipes stay literal.

Verified locally with `node --check chat.js`, `git diff --check`,
`node --test --test-name-pattern='^(Signed chat recovers|Chat respects|Channel comparison renders|Table streaming respects|chat renders a disabled)' tools/chat-recovery.test.mjs tools/chat-tables.test.mjs tools/chat-scanned-pdf-handoff.test.mjs`,
`node --test --test-name-pattern='^(Image delivery survives dropped reads on both routes|Auto and project streams share signed transport|History stops waiting)' tools/chat-image-delivery.test.mjs tools/chat-transport-options.test.mjs tools/chat-history-loading.test.mjs`,
`node tools/chat-recovery.browser.cjs` and `node tools/chat-web-presentation.browser.cjs`.
Chromium at 1365 and 390 pixels passed interrupted, stalled and completed streams,
reopening, Stop, stalled history writes and table checks. The phone test simulates suspension and uses
the iPhone 13 profile. Physical iPhone Safari remains unverified.

Checked the baseline at `https://token-gen.owenonthenet.com/chat.html`,
`https://token-gen-api.owenonthenet.com/api/agent.json` and
`https://token-gen-api.owenonthenet.com/api/web-search/health`. Gateway PR #153
owns signed replay and cancellation. Verify its live capability, the protected
site bytes and exact master CI during release. The standalone branch audit
also flags the separate Dependabot PR #29. Preserve that work and use the
registered Pages release transaction for the definitive gate and rollback record.

## Optional image audience presets — 17 December 2026

Image mode starts with **Audience** set to **No preset**. In FLUX 3, choosing
an audience adds its guidance to the prompt. Clearing the choice removes it
from the next request. Style, source preservation and FLUX 3 caption expansion
remain available as before. MiniMax H3 still uses the exact draft with a
checksum and hides unsupported options.

Verified with `node --test --test-name-pattern='^(FLUX 3 discovery|FLUX 3 edits|FLUX 3 only adds audience|FLUX 3 keeps|MiniMax H3 keeps)' tools/chat-flux3.test.mjs`, `node --check chat.js`
and `git diff --check`. Five focused tests passed. A separate dry run checked
24 synthetic generation and edit requests through the browser and gateway
builders on both submission paths. No paid images were generated. These checks
verify the request text. The image model can still interpret details differently.

## MiniMax H3 Image support — 17 December 2026

When the gateway advertises MiniMax H3-Image, Image mode sends the original
prompt directly with a SHA-256 check. It hides unsupported prompt modifiers
and keeps native image delivery, masks and 4K size selection. The gateway
chooses the active model. FLUX discovery preserves the existing interface.

## Saved chat loading — 16 December 2026

Chat waits up to 20 seconds for the saved list or an individual chat read,
including the response body. If the list fails, Recent offers **Retry loading
chats** and warns that new messages won’t be saved. Retrying preserves the
draft and leaves an unsaved conversation in this tab. It sends no writes.
Saving, deleting and uploading still use the existing request path.

Verified with `node --check chat.js`, `git diff --check` and
`node --test --test-name-pattern='^(History stops waiting|A history retry|a deferred first open)' tools/chat-history-loading.test.mjs tools/chat-scanned-pdf-handoff.test.mjs`.
An intercepted Chromium fixture at 1365 × 900 and 390 × 844 exercised a stalled
read, keyboard retry, HTTP 503, successful retry, draft retention and reopening
a saved chat. All history requests in the fixture were versioned GETs.

On the previous release at `https://token-gen.owenonthenet.com/chat.html`,
signed-in history, projects and jobs stalled even though
`https://token-gen-api.owenonthenet.com/api/chat/models` returned HTTP 200.
The private storage stall requires separate server recovery. The browser
checks use synthetic conversations and cannot confirm that recovery.

## Image instructions and interrupted delivery — 2026-12-16

Chat Image mode keeps the FLUX 3 native quality settings and sends multiline
instructions first. Iterate selects the result for editing and preserves the
draft and precision preference. Image mode can work with text models offline.
New edit inputs go directly to the image service without a second history
upload. The uploaded original will therefore stay out of saved source previews.

Only status reads retry. Reopening a saved conversation in the same tab can
resume an accepted request for up to an hour using the assistant message ID.
The tab record holds IDs and expiry only. Unsaved chats and browsers blocking
session storage rely on the open page. Stop ends the watch. No POST is replayed.

Checked with `node --check chat.js`, `git diff --check` and
`node --test --test-name-pattern='^(FLUX 3|Iterate selects|Image delivery)' tools/chat-flux3.test.mjs tools/chat-image-routing.test.mjs tools/chat-image-delivery.test.mjs`.
A 390 × 844 Chromium fixture intercepted all requests to
`https://token-gen.owenonthenet.com/chat.html` and its APIs. With text discovery
unavailable it recovered a dropped read across reload and completed three
successive edits. Four synthetic submissions preserved the source and prompt
layout. This verifies browser behavior only. No live inference or visual
assessment was performed for this site change.

## Chat media result polling — 2026-12-05

Chat displays partial 3D files and continues polling until the job finishes. The signed stream and media-results test covers both an in-progress GLB and the completed GLB/STL pair.

Chat verifies GLB/STL download length and SHA-256 through the same helper as the 3D panel. The desktop and phone fixture checks a saved GLB download and rejects incorrect bytes. The deployed Worker is `55b9aee7-2b78-4f66-a71a-8e55ff51a94c`, deployment `22f1da65-44fd-48cf-a0bc-397bdacaf342`, bundle SHA-256 `1a7472a91ed44b8c413a7c1d52f8a54665312031b421d7983e88aaed92abbf17`. Its prior version is `1f03bd9f-f43a-447e-aa06-422f691ab9f2`. Both the versioned and existing jobs media reads reached the owner API and returned its expected `401 invalid_authentication` for the Access service identity.

## Browser caller contract 3.0 — 2026-12-04

The monitor, chat, 3D, images, projects, history, jobs and telemetry declare the
implemented version on their API requests. Native media links and saved image
previews use the versioned Access Worker route. The Worker preserves HTTP Range
and forwards unversioned browser traffic with its original version header.
The Worker must precede the matching Pages assets when the Decider and
caller-contract releases are ready.

All four `node --test tools/chat-transport-options.test.mjs` cases passed.
`node tools/chat-web-presentation.browser.cjs` passed at 1365×900 and 390×844,
including the signed media poll, native audio link and saved source history.
The checks used local fixtures.

## 4 December 2026 — server-routed chat

All conversational modes request server routing for automatic reasoning. Chat and Research explicitly request text output, Research requires full search, and Agent explicitly enables its tools. Auto lets Token Gen choose the workflow. Auto and Agent use the signed project chat stream for owner-bound media. Model, reasoning, search and image tool overrides come from the user's selections. Web search offers Automatic, Always search and Off. Explicit Image mode still uses the native FLUX editor. The pending reply shows stream progress at desktop and phone widths. Generated media uses the existing signed Worker to check jobs and open the files returned by the API. Saved chats bind generated files to their assistant message.

The desktop and phone fixture passed with `node tools/chat-web-presentation.browser.cjs`. Signed transport and file retrieval passed with `node --test --test-name-pattern='^Auto and project streams' tools/chat-transport-options.test.mjs`. The explicit edit neighbour passed with `node --test --test-name-pattern='^FLUX 3 edits preserve' tools/chat-flux3.test.mjs`. The checks use fixture streams and jobs. Integration uses the server's Decider release and its owner-scoped `/api/jobs/media-results/` reads through the deployed Worker.

## FLUX 3 image client — 2026-10-17

Image requests discover the active model and use its native quality canvas by default,
including FLUX 3 at 4K. Lower sizes and qualities remain explicit choices. FLUX 3
requests omit incompatible legacy sampler, negative-prompt and denoise fields;
style, creativity and preservation preferences remain in descriptive prompts.
Original source/mask bytes are retained, and unmasked edit canvases preserve source
aspect at the selected native quality. Masked results retain original dimensions.
The unavailable numeric strength/sampler controls are hidden for this model.

Verification: `node --test tools/chat-flux3.test.mjs` (generation/discovery and
source/mask edit contracts), protected `only Agent mode` selector, syntax and
whitespace. No paid generation in fixtures. Model discovery refreshes before an
image send so already-open clients follow an activated model. API/worker inference
and comparison are verified separately in the paired release.

## Search context on follow-up questions — 2026-10-13

Chat requests now carry the previous assistant's query and source metadata
through both history serialization steps. Saved and reopened chats use the
same compact metadata projection, without page bodies or provider diagnostics.
The existing desktop/mobile browser scenarios now send a timezone follow-up
and reopen a saved Warriors conversation, verifying the actual POST payload's
prior answer, query and NBA link. Source presentation remains unchanged.

Selected verification: `node --test tools/chat-web-presentation.test.mjs`,
`node --test --test-name-pattern='^only Agent mode' tools/chat-agent-options.test.mjs`,
and `node tools/chat-web-presentation.browser.cjs` with the existing isolated
Playwright runtime. These remain five outcomes. Module syntax and whitespace
checks also pass. Cache keys for chat and its context helper were advanced.

Authoring continues in the existing isolated GitHub checkout under the local
owner-authorised workflow recorded above; no control-plane receipt is claimed.
Unrelated edits in `/home/zenfree/token-gen-site` remain untouched. Reviewed
PR, exact-master CI/Pages and protected asset verification govern release.

# Token Gen Current State

## Clear public chat sources — 2026-10-12

Public chat shows source links, readable coverage labels and result-affecting
notices. Provider names, billing, fetch routes, parser names and ranking counts
are removed from the conversation panel and routine availability status.
Saved conversations containing old diagnostic notices use the same presentation
filter. Advanced user-selected connection controls retain their privacy guidance.
The default assistant instructions lead with the answer and suppress unrequested
implementation narration. Source metadata and citations remain intact.

Selected verification: two `tools/chat-web-presentation.test.mjs` checks,
`node --test --test-name-pattern='^only Agent mode' tools/chat-agent-options.test.mjs`,
and desktop/mobile `tools/chat-web-presentation.browser.cjs` scenarios all passed.
The browser fixtures preserve citations, complete/partial/preview labels and
unreadable-source notices while hiding backend diagnostics. JavaScript syntax
and whitespace checks passed. Master-only CI runs these same five outcomes.

Authoring uses an isolated GitHub checkout under Jesse's existing instruction
to continue ecosystem work without a developer-PC dependency. No control-plane
receipt is claimed. Prior dirty site edits remain at their original base with
an exact preserved patch under `/home/zenfree/codex/web-page-reading-20261012`.
Release evidence, API reading verification and exact commit/build identities
are recorded there; the UI fixtures themselves do not claim live model inference.


## Original image references — 2026-10-11

Image edit, restyle and style-reference requests preserve original encoded
bytes and transparency, including images first attached for chat vision.
Direct image uploads also pass unchanged; the API reports native upload-limit
errors instead of a browser resize/recompression retry. Edits retain source
aspect and native quality, so Size/Shape controls are disabled for those three
tasks and their prompt/summary no longer promise a chosen square canvas.
Generation and upscale's explicit Fit selected size retain sizing controls.
Factor 2×/4× upscale disables Size/Shape and omits width/height from requests,
so a fixed canvas cannot override the chosen factor or downscale a large source.
Upscale result summaries distinguish the factor from explicit fit dimensions.

Private attachment assets now save the original under existing retention and
size limits. Conversation JSON contains canonical API asset references and
original metadata; browser display/retrieval uses the existing private bridge.
New and restored LLM inputs preserve the same original bytes, MIME, dimensions
and alpha. The browser rejects originals beyond the existing 8 MiB per-image
and 24 MiB aggregate guards; it never downsizes, flattens alpha or recompresses
to fit. Spatial preprocessing belongs to the active server-owned model
processor. Missing discovery disables chat, and missing, malformed or disabled
vision support blocks image context without dropping the typed prompt.

The existing desktop/mobile browser selector passed a 3072×2048 transparent
PNG through all three edit tasks and direct upload, checked exact source
digests and private asset bytes, exercised upload-limit errors, reopened saved
assets, and confirmed exact original new/restored LLM input digests and alpha
with native 16,777,216-pixel processor discovery. It checks explicit original
byte-limit rejection and unavailable/missing/malformed vision capability,
including restored image context and failed model discovery. The previous
browser resize regression was observed failing before the correction.
The two existing 3D/bridge checks and protected Agent check also pass on
Node 24.21.0, using the exact commands in the next section. No named tests or
paid jobs were added. The obsolete historical source-resize guards were
removed; the historical aggregate remains unrun under the targeted-test policy.
The same browser selector reproduced the old fixed-width override, then passed
2×/4×/Fit payload and enabled/disabled control assertions after the correction;
all five selected outcomes pass with no additional named checks.
Integration of current master `62316e1` preserves its native 12-step sampling
and repaired/raw STL controls; the same selected checks pass after integration.
Legacy resized assets cannot recover already discarded pixels. GPU inference
and the separate LLM capacity/worker precision releases remain unverified here.

## Highest-quality browser defaults — 2026-10-11

The owner's explicit highest-quality policy now applies to both image and 3D
controls. Image requests start at 2048 pixels / ultra and use the API's native
sampling recipe unless the user selects a sampler or scheduler. Lower sizes
and quality tiers remain explicit choices. TRELLIS starts at resolution 1536,
4096 textures and a one-million-triangle target; existing request identities,
polling, cancellation and verified partial-artifact downloads are preserved.

Validation: two named 3D/bridge Node checks, the protected Agent-mode request
check, and the desktop/mobile Chromium consumer workflow. The browser check
inspects actual default 3D and image POST payloads and verifies GLB download
integrity, replay identity, health-dependent submission and mobile layout.
No paid generation occurs in these browser fixtures. Source cache keys changed.

The explicit preview browser scenario now opens the settings drawer and
Advanced image controls through their visible UI before choosing Euler,
then closes the drawer before sending. Passed on Node 24.21.0: two named
3D/bridge checks, one protected Agent check, and desktop/mobile browser
scenarios at 1365×900 and 390×844. Exact commands (Node executable
`/home/zenfree/codex/site-quality-browser-20261011/node_modules/node/bin/node`):

- `node --test tools/chat-three-d.test.mjs`
- `node --test --test-name-pattern='^only Agent mode' tools/chat-agent-options.test.mjs`
- `PLAYWRIGHT_MODULE=/home/zenfree/codex/site-quality-browser-20261011/node_modules/playwright node tools/chat-three-d.browser.cjs`
- `node --check chat.js`, `node --check chat-three-d.mjs`,
  `node --check tools/chat-three-d.browser.cjs`, and
  `node --check cloudflare/private-api-bridge/worker.js`
- `git diff --check`

No failures remain in these selected fixtures. The browser preserves original
conditioning for both image tools and the LLM under existing byte limits;
the active API/model owns token admission and native preprocessing. Actual GPU
inference, native LLM capacity and worker precision remain separately governed.

Authoring follows Jesse's explicit GitHub-source/continue-without-PC-blockers
instructions using an isolated Token Gen checkout and reviewed PR; this work
has no Lil Zen managed-worktree receipt and does not claim one. Existing local
site edits are preserved separately and excluded from this release.

Last updated: 2026-10-11 Australia/Sydney

## 3D model consumer — 2026-10-11

The chat toolbar adds a separate 3D panel for transparent PNG input, GLB/STL
settings, owner-scoped history, cancellation and verified downloads. It uses
the existing Access bridge with the additive `3d` resource. The main chat
module and its modes, projects, images and video requests are unchanged.

Requests retain one idempotency key and input digest for explicit retries.
Active jobs poll their saved status endpoint; a failed STL export can still
offer its verified GLB. No provider job is submitted on load or health checks.

Passed: the two `tools/chat-three-d.test.mjs` checks, existing Agent/chat
compatibility checks and two Chromium scenarios at 1365×900 and 390×844.
The browser scenarios cover retry identity, status refresh, partial GLB
download, unavailable generation, normal chat selection and keyboard close.
Fixtures make no paid calls. At 01:32 UTC, live `/api/3d/health` reports the worker
configured, available and historically inference-verified. No generation was
submitted by this consumer integration.

The refreshed API contract supports 1536 resolution, 4096 textures and one
million triangles as highest-quality defaults. The panel also exposes sampling
steps and repaired or raw STL, retaining all smaller settings for game assets.
Desktop/mobile fixtures verify the exact new request and retained retry key.

The private bridge was deployed from reviewed commit `2732268238cb` as Worker
version `1f03bd9f-f43a-447e-aa06-422f691ab9f2`; rollback is
`3e916373-e506-4802-8b00-5b00ea6cdc63`. Its route and Access policy remain unchanged.
Live authenticated health, 3D history, conversations, projects and jobs all
returned HTTP 200 with `ok: true`. Rider/OpenClaw tooling
is released separately by the control plane's `token-gen-3d` capability.

## Web Chat Agent mode - 2026-08-25

- Chat now exposes a fifth, explicit Agent mode when the live
  `/api/agent.json` contract advertises the documented opt-in and both safe
  stream event types. Selecting it adds only `agent: { enabled: true }`; Auto,
  Chat, Research and Image retain their existing request paths.
- Agent mode makes Qwen responsible for choosing and chaining the server-owned
  tools. The activity panel renders only model-step numbers and the documented
  safe tool, status, elapsed-time, call-ID, artifact and citation fields. Raw
  arguments, complete results, media, credentials and hidden reasoning are
  neither rendered nor added to conversation history.
- The existing master-only quality workflow was retargeted to three focused
  Agent checks plus syntax and whitespace. No CI workflow or branch trigger was
  added.
- Focused verification passed `node --test tools/chat-agent-options.test.mjs`,
  `node --check chat.js`, `git diff --check`, and headless Chromium review at
  1440 x 1000 and 390 x 844. The unchanged historical aggregate
  `node tools/site-contract-tests.mjs` remains pre-existingly incompatible with
  the current master-only CI policy because it still demands pull-request runs
  on `dev` and `master`; it is outside this change's verification map.

## Web Chat error telemetry - 2026-08-22

- Each send creates one opaque request UUID and carries it through both public
  chat and private project-media transports.
- A failed current send reports only the UUID, failure stage, stable error
  class, HTTP status, stream-started state, browser online state and chat mode
  through the existing authenticated private API bridge. It never reports the
  prompt, response, reasoning, raw exception text, URL, credential or email.
- Telemetry failure is best-effort and cannot replace, retry or block the chat
  result. Existing chat, history, Projects, images, video and web-search
  behaviour remains unchanged.

## Cycle 4B private-video site release - 2026-08-16

- The `dev` worktree now has the private project-video client for MP4, WebM,
  MOV and MKV uploads up to the discovered limit (fixed older-contract defaults:
  32 MiB chunks, 4 GiB and 1,800 seconds). SHA-256 is computed incrementally;
  the browser creates one owner/project upload session, asks for its received
  chunks before sending missing chunks, and exposes progress, resume and abort.
- Video files and upload state remain in current-page memory only. No media
  bytes, transcript, opaque media reference or video-evidence object is saved
  to chat history, local storage, DOM data attributes or logs. Project chat
  sends at most one current opaque video reference through the existing private
  project-media route and deletes it from the in-memory payload after
  serialization.
- Project rows and the background-job drawer now show video processing,
  segment/scene counts and retry state. Failed video analysis uses the API's
  idempotent video-completion recovery route, while images and PDFs retain the
  visual-document retry route. Project citations render video time
  ranges; saved citation metadata retains only safe timestamps and identifiers.
- Focused verification passed 27 Node tests, the site contract, JavaScript
  syntax and `git diff --check`. A local headless Firefox check loaded the page,
  opened Settings, rendered `Add video`, showed the 30-minute/4 GiB guidance,
  found no error overlay and confirmed there are no FPS/frame controls. The one
  aggregate `npm test` release check passed 119 tests plus the site contract.
- The matching API live canary completed one exact 1,800-second upload as six
  sequential five-minute Qwen calls, published six timestamp-cited scenes and
  one signed range, streamed one private follow-up plus one DONE, leaked no
  private identifier, and removed the project, job and staged plaintext.

## Historical Cycle 4A release - 2026-08-16

- Canonical site source is `/home/zenfree/token-gen-site`, remote
  `https://github.com/owen-tech-ramblings/token-gen-site.git`; canonical API
  source/runtime is `/home/zenfree/server-details-api`, remote
  `https://github.com/owen-tech-ramblings/token-gen-api.git`.
- Cycle 4A product commits were site
  `7e4fdaf31d0616260309036d494e1066d874e3f1` and active API
  `4709b6d437ef3dd0db867e85551c146f976b90ea`. The API aggregate passed 613
  tests.
- Live processor/vLLM parity passed at 24/24, 984/984, and 313/313 with exact
  four-image ordering. Text-PDF fast-path retrieval passed. The chart-PDF job
  completed with visual page 1, page-cited passages, and a signed reference;
  the private follow-up returned `Page 1: 34` with zero
  reference/token/path/history leakage.
- Headless Firefox passed the explicit edit-target interaction with two ordered
  image chips and exactly one selected target before and after transfer.
- Both repositories use direct `dev` work followed by a verified fast-forward
  to `master`; stable state has only those branches and four-way local/remote
  equality. API activation uses its local self-contained installer. Lil Zen,
  OpenClaw, SSH, and a separate control plane are not release dependencies.
- MTP and video are outside Cycle 4A.

## Historical implementation record (non-authoritative for current ownership)

The dated sections below are retained as product history. The Cycle 4A block
above supersedes conflicting older paths, ownership, or release status.

## Cycle 4A Task 6 final-audit recovery - locally verified 2026-08-16

- A scanned PDF awaiting explicit project upload remains only in current-page
  memory. Its action token captures the pending object and destination project
  ID and prevents duplicate submission. A newer selected scan can wait for its
  own explicit action; completion clears only the exact object it started
  with, so it cannot discard that newer scan. A switched project retains the
  pending file for a later explicit action; New Chat clears it without letting
  the old completion alter newer state.
- Add and Cancel controls are disabled during the owned action. Project busy
  state is also token-owned, so an old upload finally block cannot clear a
  newer operation. File refreshes capture both project and conversation
  generations and never reselect or apply a stale destination after awaiting.
- Project selection now captures its intended project and request generations,
  allowing the successful initial or A-to-B response to populate `active` while
  rejecting an older selection. Already-active file refreshes retain their
  stricter loaded-project guard. New Chat and opening saved conversations share
  an action token plus generation; after an awaited save, stale New Chat exits
  before clearing a newer opened conversation.
- A token-scoped New Chat save may still finish its backend write, but a
  superseded result cannot replace the newer conversation ID/version or status.
  A saved-conversation open checks ownership again after its pending flush and
  before opening status or GET. While a selection is loading, only a project
  whose loaded ID matches `activeId` can drive project context, upload, scanned
  PDF handoff, or attachment controls; stale A cannot act for selected B.
- Every save path now captures a non-null history action at its own start.
  Timer, queued, explicit-flush, New Chat, and open saves recheck it after each
  awaited private request; a completed stale A write may persist remotely but
  cannot update B's identity, version, status, or rendered conversation.
  Project sends similarly capture one loaded project scope. A changed
  project/conversation view after image, identity, retrieval, or payload
  preparation stops before model submission with a safe retry message, while a
  stable request keeps the same A instructions/evidence/media and metadata ID.
- Every ordinary and project chat send now also owns its captured conversation
  view through image/identity/project/payload preparation, stream response,
  error body, and every SSE reader await. A stale completion cancels its reader
  once and aborts the per-send request signal best-effort; it cannot append an
  error, status, reasoning, response, or final control update into B.
- Verified locally with the focused Node test set (`41/41`),
  `node tools/site-contract-tests.mjs`, `node --check` for changed modules and
  the private bridge, and `git diff --check`. `npm test`, live checks, deploy,
  push, deployment, and branch promotion were intentionally not run in this
  audit pass. The current chat cache key is
  `token-chat-final-audit-20260816-8`.

## Dynamic 524,288-token allocation - live 2026-08-15

- The Cycle 3 implementation baseline is
  `b0b64f254b57381892b93a7d885ce414b66e1e29`. GitHub Pages built that exact
  code commit before the documentation-only closeout; the custom domain
  remains correctly protected by Cloudflare Access.
- Total generation limit is optional and defaults to Automatic, so the API's
  exact tokenizer allocator supplies Qwen3.8's 393,216-token combined default.
  The control accepts an explicit positive integer up to the discovered
  524,288-token physical window and explains the 262,144 thinking plus 131,072
  visible-answer capacities. A smaller user value is preserved.
- The browser no longer estimates tokens with characters, reserves one percent,
  clamps web evidence to half the model window, or silently drops older turns.
  It sends complete history and the selected evidence budget; the API returns
  authoritative `context_budget` metadata and readable structured errors.
- Trusted project instructions remain in the primary system message. Uploaded
  documents and each retrieved project passage are separate whole untrusted
  evidence messages before the real latest user turn, allowing server-side
  relevance/recency selection without making evidence mandatory.
- The UI retains all API-returned 20 web sources and 48 project passages.
  Project retrieval requests up to 48 passages/100,000 tokens. Web Sources
  remains 5 through 20 with default 10; blank evidence budget restores 10,000
  and numeric values are normalized to 500 through 100,000.
- Final verification: `npm test` 73/73, JavaScript syntax/site contracts green,
  and live API automatic, explicit-400K, thinking-off, native/OpenAI stream,
  five-source SearXNG, and agent canaries passed. Production cache key:
  `token-chat-dynamic-context-20260815-1`.

## Preserved reasoning continuity - live 2026-08-15

- Streamed `reasoning_content` (and the legacy `reasoning` alias) is accumulated
  separately from visible answer text and retained only as assistant message
  state. It is never rendered, copied, exported, or logged.
- Private history saves canonical `reasoning_content` and reload accepts the
  canonical field before the alias. Thinking-enabled later turns resend and
  budget the opaque state; turning Reasoning off omits it from that request
  without mutating or deleting the saved value.
- A repaired response discards reasoning from the rejected answer and retains
  only canonical reasoning supplied with the replacement. Assistant messages
  without reasoning do not gain an empty compatibility field.
- The complete `npm test` suite passed all 63 tests. GitHub Pages built exact
  commit `a093b7e6fcdf0f895362f85f095f5a0017d28329` with cache key
  `token-chat-reasoning-20260815-1`; the public hostname remains correctly
  protected by Cloudflare Access.
- Live API verification confirmed reasoning-bearing follow-up continuity,
  thinking-off state preservation, and an encrypted SMB conversation
  save/reload/update/delete round trip without printing the hidden reasoning.

## Qwen3.8 chat defaults - live 2026-08-15

- The site uses API model discovery for the live 524,288-token extended
  Qwen3.8 window, enables Reasoning by default, and requests a 393,216-token
  maximum output allowance so the model can use up to 262,144 reasoning tokens
  plus up to 131,072 final-response tokens when capacity permits. The
  1,000,000-token browser constant is only a pre-discovery fallback.
- The default temperature is 1.0, matching Qwen3.8's thinking generation
  configuration. A user-entered alternative is still sent unchanged.
- A user-selected smaller maximum is preserved, and turning Reasoning off is
  still explicit and supported. The browser continues to send only the one
  model returned by API discovery.
- The iterative Qwen developer tool also requires exactly one discovered model;
  its former hard-coded Qwen3.6 fallback has been removed.
- The Qwen3.8 defaults are live against the sole discovered
  `Qwen-Qwen3.8-27B` model. JavaScript syntax, the full site contract,
  image-routing regressions, and web-result-limit regressions pass; the later
  reasoning-continuity release supersedes the old Qwen3.8-only cache key.

## Two-branch repository governance - 2026-08-14

- `master` is the sole release branch and `dev` is the sole integration branch.
- This one-developer repository develops directly on `dev`, verifies there,
  then fast-forwards `master`. Do not create disposable working branches.
- Stable rest means clean, aligned local and remote `master` and `dev` branches
  with no other branches.
- `npm test` remains the single aggregate complete check. GitHub quality CI
  runs that exact command for both `dev` and `master` without changing any site
  behavior or deployment authority.

## Governed source and release alignment - 2026-08-11

- The repository has one development path: direct work on `dev`, followed by
  complete verification and a fast-forward promotion to `master`.
- The Token Gen server and local proxy are deployed targets, not parallel
  release authorities. API source remains the canonical `token-gen-api`
  repository.
- `npm test` is the complete local suite and `.github/workflows/quality.yml`
  enforces the same suite. Feature-specific browser verification remains
  additional. Historical `services/` examples are not a production authority.

## Web search result limits - 2026-08-11

- The Sources control exposes 5 through 20 and initially selects 10. Browser
  routing normalizes empty or malformed values to 10 and clamps numeric values
  to 5 through 20 before sending `web_search.max_results`; the API independently
  enforces the same boundary.
- Ordinary Web and Research modes use the same selected result limit. Research
  retains its 16,000-token minimum evidence budget but no longer silently
  changes a five-source selection to six.
- Focused TDD produced three expected RED failures against the prior markup and
  missing behavior module, then passed all three tests plus the site contract.
- Production browser assets use `token-chat-search-results-20260811-1` so the
  prior five-source default is not retained by browser cache.

## Reliable attached-image edits and iteration - 2026-08-10

- The unchanged-image report was isolated to the website rather than the API
  or RunPod pipeline. A controlled live API edit changed a synthetic red source
  to a blue result with a different digest and no exact normalized pixel
  matches.
- Auto mode now recognizes common contextual edit language including “make
  it”, “turn it”, “try again”, “another version”, “iterate”, and “variation”.
  Attached images using those prompts route to image editing rather than local
  vision chat.
- Iterate now changes the source settings from Precise / 0.20 to Flexible /
  0.58 and prepares an explicit request for a distinct variation. It no longer
  asks FLUX.2 to repeat the same prompt under the most conservative settings.
- The focused routing regressions, JavaScript syntax check, and complete site
  contract suite pass. The chat script has a new cache key so browsers do not
  retain the faulty interaction logic.
- GitHub Pages successfully deployed the promoted `master` commit; the image
  routing and iteration fix is live behind the existing Cloudflare Access
  boundary.
- Repository development uses only `dev` and `master`: work directly on `dev`,
  verify it, then fast-forward `master`. The exact Pages deployment must match
  the aligned branch commit.

## Frontier-style multi-turn chat reliability - 2026-08-09

- The chat uses the API's live 262,144-token model window and retains the full
  conversation. It no longer silently drops old turns using a character-count
  estimate. If the physical model limit is reached, the UI says so and confirms
  that no turns were discarded.
- Internal reasoning is never rendered or mixed into ordinary conversation
  content. Cycle 2 now preserves it separately as opaque encrypted assistant
  state while only final answer tokens remain visible.
- Search and generation progress events keep the page responsive during long
  web work. A same-model repaired final response replaces a malformed fragment
  without repeating the web search.
- Request failures are visible but transient. They are excluded from private
  history and all later model payloads, so one failed turn cannot poison the
  next prompt.
- Web defaults on only when API health says the unmetered SearXNG provider is
  live. SearXNG is described as primary and Tavily as the metered fallback.
  Metered-only availability remains usable but is not silently made the default.
- Web evidence can use up to half of the discovered model window rather than a
  fixed 24,000-token HTML cap. Output and conversation budgeting use the same
  live model metadata.
- `node tools/site-contract-tests.mjs` covers the new default, private
  reasoning, transient errors, repaired responses, complete-history behavior,
  and cache-busted assets alongside every existing site contract.

## Token Gen Owner Access Directory - 2026-07-19

- `access.html` is a professional owner directory for the five explicit email
  addresses in the Token Gen Cloudflare Access allow policy. It shows the
  latest Cloudflare snapshot of successful and unsuccessful sign-ins, supports
  directory search and activity filters.
- A dedicated Cloudflare Access application protects only `access.html*` and
  permits only `jesse@owenonthenet.com`. The established Token Gen application
  and its other authorised users are unchanged.
- The page is a reviewed static snapshot and does not call the Cloudflare API,
  persist personal data in browser storage, or contain a management credential.
  The snapshot was captured through the existing Cloudflare MCP connection on
  2026-07-19 at 19:50 Australia/Sydney.
- The initial dashboard link was removed because the Access account is owned by
  `j_k_owen@yahoo.com.au`; the authenticated `jesse@owenonthenet.com` Cloudflare
  user is not currently a member of that account. Runtime add, rename, and
  remove controls remain pending an explicit choice of account membership or a
  least-privilege Worker credential.
- Validation passed: `node --check access.js`, Worker syntax, site contracts,
  desktop/mobile browser review, search and activity-filter interactions, zero
  horizontal overflow, and a clean browser console.

## Token Gen Stage 6 - Automatic Routing and Local Research - 2026-07-16

- Auto now chooses plain local chat, current web context, deep research, local
  vision, or image generation from the request without mutating the user's
  saved settings. Research remains available as an explicit fourth mode.
- Deep Research searches through Tavily then private balanced SearXNG, fetches
  selected pages through the chosen route, extracts and locally reranks useful
  passages, compacts evidence with the local vLLM, and generates the final
  citation-aware answer with the local vLLM.
- The live private page-fetch route is Tor. The site explains that the search
  provider sees the query, destination pages use the selected fetch route, and
  Tor or Proxy never silently falls back to Direct.
- Published site commit: `02686a8` through successful Pages workflow
  `29482216914`. API commits: `c05f6ba` and `837edba`.
- Validation passed: JavaScript syntax, site contracts, 62 API tests, plain
  chat SSE, authenticated production history/projects/jobs, research health,
  a real six-source research evidence turn, Tor egress verification, model
  discovery, ComfyUI health, and desktop composer regression. Production serves
  `token-chat-research-20260716-1`.

## Token Gen Stage 5 - Focused Image Editing Canvas - 2026-07-16

- Generated and uploaded source images can now open in a dedicated mask
  editor without changing the normal chat composer or quick Iterate action.
  Paint and erase tools, adjustable brush size, bounded undo/redo, clear, and
  responsive desktop/mobile layouts feed the existing image-edit API.
- The editor keeps source pixels visually intact and exports only a lossless
  grayscale mask: light areas may change and dark areas are preserved. A new
  source image clears an old mask so selections cannot leak between images.
- The modal restores and contains keyboard focus, supports Escape and pointer
  input, caps its working canvas at 2,048 pixels on the longest side, and keeps
  the API's existing target-size preparation in charge of final dimensions.
- Published site commit: `5e95564` through successful Pages workflow
  `29478424261`.
- Validation passed: JavaScript syntax, site contracts, diff checks, real local
  image generation, paint/apply, undo/redo, focus wrapping, 390 x 844 mobile
  layout, desktop composer regression, and authenticated production. The live
  site serves `token-chat-canvas-20260716-1`; private history and projects remain
  available and the browser console is clean.

## Token Gen Stage 4 - Background Image Jobs - 2026-07-16

- Image generation, edit, restyle, and upscale work is persisted before
  ComfyUI submission in a signed-in user's encrypted OWENLABSHARE job area.
  Active jobs resume after navigation and completed results can be added to
  chat, downloaded, opened separately, or dismissed.
- The compact queue control shows active work without changing the composer.
  Stopping local monitoring leaves submitted server work running, and 1-4
  samples are queued together then displayed as each completes.
- Conversation history, projects, and jobs now use the narrow same-origin
  `/api/private/*` Cloudflare Worker route. It strips browser credentials,
  re-presents only the signed Token Gen Access assertion to the API Access
  application, and forwards that assertion for API signature, audience,
  expiry, and user-ownership verification.
- Published site commits: `90fef73`, `e3f077d`, and `cc67f9b`. API commits:
  `8b5ba3b` and `0f8c0e9`. Cloudflare route scope is exactly
  `token-gen.owenonthenet.com/api/private/*`.
- Validation passed: 53 API tests, site contracts and syntax, encrypted NAS
  job canary, responsive queue QA, successful Pages deployments, and an
  authenticated production check showing private history ready, projects
  available, jobs available, and no browser errors.

## Token Gen Stage 3 - Local Image Understanding - 2026-07-16

- Token Gen chat now accepts up to four PNG, JPEG, or WebP images per message
  and routes image questions to the local multimodal model automatically.
- Retained image attachments are encrypted before storage in the private
  OWENLABSHARE area; conversation history stores asset metadata rather than
  inline image data. Remote image URLs are rejected by the API.
- The production model is `Qwen-Qwen3.6-27B-FP8`, serving a 131,072-token
  context across five vLLM GPUs while the sixth GPU remains dedicated to
  ComfyUI. The balanced pipeline partition is `14,14,14,14,8`.
- Published site commit: `a903d23` through successful Pages workflow
  `29472574465`. API commits: `efe7c51` and `9114736`.
- Validation passed: 43 API tests, site contracts and syntax, encrypted NAS
  asset smoke, direct text and vision inference, desktop/mobile browser QA,
  a browser chat response, and authenticated production inspection. The live
  site served cache marker `token-chat-vision-20260716-1` with no console
  warnings or errors.

## Vampire Survival Iteration 42 - 2026-07-15

- Iteration 42 is published and exact-origin verified at commit `6e2fbab`
  through Pages workflow `29409992586`, with a 461,813-byte archive and
  SHA-256
  `e591395c1f6efbf71470b48b7e7eb3c00d1b56c283d0b7715e59ab3890df5fe5`.
- The survived-night scene now uses a generated ornate burgundy, black, gold,
  and ruby coffin lid over a velvet-lined base. The asset remains available as
  `games/vampire-survival-assets/coffin-lid-v42.webp` and is embedded into
  the standalone game at build time.
- Moonbeams, stars, bats, candles, ground mist, a detailed vampire sprite, and
  a sealing pulse complete the four-second skippable hop-and-close sequence.
- Mobile keeps the scene centered and fully visible. App and system
  reduced-motion modes settle directly on the closed coffin with zero scene
  animations.
- Validation: 58/58 tests, site contracts, source syntax, deterministic exact
  archive equality, desktop/mobile animation review, reduced-motion
  inspection, and the real Night 1 victory-to-coffin flow.
- Direct origin matches the archive, public HTTPS retains its expected Access
  302, and authenticated production passed the embedded-asset and visual smoke
  with Cloud Save local-only and a clean game console.

## Vampire Survival Iteration 41 - 2026-07-15

- Iteration 41 is published and exact-origin verified at commit `561f3bd`
  through Pages workflow `29373432079`, with a 218,810-byte archive and
  SHA-256
  `1cfea85374e95166362b7dcc0208a773b875e7ad36bc3cb94560e29ecb67306b`.
- Basic Hunt is open from a fresh profile. Create Thrall, Mist, Swarm, and
  Ascension still come from their Campaign milestones.
- The Hunt action names and starts the next unbeaten depth. The title explains
  its mutator, following depth, and ruler milestone before play begins.
- Player surfaces now use only story, instructions, rewards, and progression
  language; requirements, validation, and implementation wording is removed.
- Title/Campaign accessibility no longer exposes the background game HUD or
  canvas. Starting a night restores both and focuses the game surface.
- Validation: 58/58 tests, site contracts, source syntax, deterministic exact
  archive equality, responsive review, rendered-copy audit, Depth 1-to-2
  coffin progression, and clean local/production consoles.
- Direct origin matches the archive, public HTTPS retains its expected Access
  302, and authenticated production passed the fresh Hunt smoke without
  enabling Cloud Save or writing a remote profile.

## Vampire Survival Iteration 40 - 2026-07-15

- Iteration 40 is published and exact-origin verified at commit `540c418`
  through Pages workflow `29358796611`, with a 218,870-byte archive and SHA-256
  `480c642170cbe2e69599d00e87409a84e0059782a7e8df2a159796cdab7fafb4`.
- Full controller navigation/gameplay, modal isolation and focus containment,
  visible keyboard focus, 44/48px targets, system/app reduced motion, and
  high-contrast QA are complete.
- All Campaign nights and representative Hunt depths through 10,000 retain
  reachable collision-free routes. Quotas rise to six while duration remains
  fixed and bounded pressure continues to increase.
- Cloud payloads are capped before fetch. Oversized saves stay local and
  exportable; the backend safely returns 413 without a partial write.
- Validation: 58/58 tests, site contracts, 12 syntax checks, deterministic
  build/archive equality, responsive and accessibility browser QA, a bounded
  180-second soak, and a 67 ms p95 versus Iteration 39's 146 ms.
- The exact runtime module is active. Authenticated CRUD/conflict/delete and
  oversized-request canaries passed and left the cloud account empty.
- Direct origin matches the archive, public HTTPS retains its expected Access
  302, and authenticated production passed focus/isolation/cloud-state smoke
  with an empty remote account and no fresh console errors.
- The planned Iterations 32-40 roadmap is complete. Further work should begin
  as a new playtest-driven roadmap from this verified rollback point.

## Vampire Survival Iteration 39 - 2026-07-15

- Iteration 39 is published and exact-origin verified at commit `77bb6d5`
  through Pages workflow `29356836011`.
- Optional cloud profiles are local-first. Play and local saves never depend
  on the network, empty accounts never auto-upload, and conflicts require a
  deliberate choice.
- Identity is derived only from a verified Cloudflare Access JWT. The server
  persists a keyed identity hash, not the mailbox address, and enforces ETag,
  `If-Match`, idempotency, atomic writes, a 512 KiB limit, and explicit 409/412
  conflicts.
- Cloud saves use the isolated Access-protected hostname
  `vampire-save.owenonthenet.com`; the established Token Gen API route was not
  replaced.
- An authenticated disposable canary passed create, replay, stale conflict,
  strong-ETag read-back, delete, and final absence, leaving no profile behind.
- Validation: 51/51 tests, deterministic 213,850-byte artifact, exact archive
  contracts, desktop/mobile conflict and gameplay QA, and a 57 ms accepted p95
  versus Iteration 38's 83 ms under the same warmed harness.
- Published SHA-256:
  `f2402e9ae59168bba543a7924f933b11390917ea48c0891dfc50c388f7a9fb41`.
- Authenticated production confirmed the empty cloud state without creating a
  remote profile; public HTTPS retained its expected Access 302.
- Next: complete Iteration 40's final hardening and full regression matrix.

## Vampire Survival Iteration 38 - 2026-07-15

- Iteration 38 is published and exact-origin verified at commit `8c08107`
  through Pages workflow `29352718906`.
- It completed the 15-night Campaign. Nights 11-15 introduce mixed
  endgame encounters and culminate in Archon Sol's separate post-dawn phase.
- The first Sol victory commits one finite reward, the ending, and Ascension
  before presentation. Replays cannot duplicate the ending or Blood Pack.
- Bloodline now has seven chained nodes per branch (21 total). Hunt rotates
  Blood Famine, Silver Rain, and Swift Hunters and stages milestone bosses at
  every fifth depth.
- All normal-night lengths remain fixed. The five new routes are unique,
  collision-free, and use at most 12.9% of the base travel budget.
- Validation: 41/41 tests, exact archive contracts, deterministic 194,447-byte
  artifact, responsive Chromium finale/endgame QA, and a 175 ms accepted p95
  versus the archived release's 205 ms under the same warmed harness.
- Published SHA-256:
  `5ccc09d85ac522fd9e0f636672ca5e2d198e77da6a685ba90bce28752ddb38b0`.
- Next: verify the API/Access boundary, then implement Iteration 39 cloud
  identity and saves without making play network-dependent.

## Vampire Survival Iteration 37 - 2026-07-15

- Iteration 37 is published and exact-origin verified at commit `99ef258`
  through Pages workflow `29351419995`.
- Campaign now contains Nights 1-10. Nights 6-10 add Bell Keepers, four authored
  objective nights, and Sister Elowen in a separate Night 10 dawn phase.
- Elowen uses timing zones, radial peals, charge lanes, and summons; her first
  defeat atomically unlocks Swarm exactly once.
- Bloodline now has five nodes per branch (15 total). Deep Hunt includes the
  Chapter II enemy family while keeping the established fixed timer/quota.
- Validation: 39/39 tests, ten collision-free routes, exact contracts,
  responsive Chromium QA, zero console errors, 182,897 bytes, SHA-256
  `560e9abfa223188547e2a7c3a8bd38be7b3f7592eb4121932a60e78de7460d2e`.
- Next: Iteration 38 Chapter III, ending, and endgame.

## Vampire Survival Iteration 36 - 2026-07-15

- Iteration 36 is published and exact-origin verified from the canonical Pages
  repo at commit `806e110` (Pages workflow `29350408386`).
- The coffin now owns a two-slot talent loadout. Create Thrall unlocks from the
  authoritative Night 1 clear; Mist and Swarm retain Nights 5 and 10 authority.
- Create Thrall is deterministic and bounded: one conversion, three active
  thralls, stable-ID ties, 0.35-second retarget cadence, 28-second lifetime, and
  centralized cleanup/refund at run boundaries.
- All ability tiles and touch actions expose the highest-priority blocker and
  synchronize numeric cooldown/fill state with gameplay.
- Validation: 38/38 tests, site contracts, desktop/mobile Chromium QA, zero
  console errors, deterministic 175,359-byte artifact, SHA-256
  `b460366aacc7d1e63b1774943081ff57c862787255a8954bd20a4c026075d09e`.
- Performance accepted p95 increased 3.8% versus the archived Iteration 35
  baseline, below the 10% blocker.
- Next: Iteration 37 Chapter II, expanded Bloodline, and Swarm.

## Vampire Survival Iteration 35 - 2026-07-15

- Bloodline v1 now lives in the coffin with Crimson Hunger, Moonstride, and
  Nightborn Arts, each containing three prerequisite-linked nodes.
- Every node shows cost, rank, prerequisite state, concise flavor, and current
  versus next effect. Desktop shows three branches; 375x812 uses fitting tabs
  and one vertically scrollable path without horizontal overflow.
- Purchases debit the immutable economy ledger atomically. One-step Undo adds
  an exact compensating refund; free respec refunds every active node. Invalid,
  duplicate, orphaned, and stale transaction states are rejected.
- Run stats derive from a copy of frozen base definitions at night start. A
  coffin purchase never mutates the finished run; Crimson Reservoir changed
  the next run from 112 to 124 maximum Blood in browser QA.
- Verification passed: 36 Node tests, shared contracts, all module syntax,
  deterministic double-build, exact archive equality, desktop/mobile Bloodline
  flows, failed-save currency safety, and three 180-second cap soaks.
- Published artifact: 158,067 bytes, SHA-256
  `0a8977e35c21225b11e46dfd5b94e3793470dc2017e6790a17092696587ddab9`.
- Release commit `d59a907` is on both remotes. GitHub Pages build `1095252135`
  completed for the exact commit; direct origin returned the exact archive and
  the public hostname retained its expected Access 302.
- The authenticated Windows helper remained unavailable. No broad cookie copy
  or foreground automation was used; production profile and Cloudflare state
  were not changed.
- Detailed evidence:
  `games/vampire-survival-iterations/iteration-35-test-report.md`.

## Vampire Survival Iteration 34 - 2026-07-15

- Chapter I Nights 1-5 are implemented with distinct objectives,
  lieutenants, composition, map presentation, and fixed selected night length.
- Night 5 enters a separate post-dawn Captain Voss phase. His first defeat
  atomically grants one Blood Pack, Mist, and full Hunt; forged unlock fields
  and old pending coffin outcomes cannot bypass the clear requirement.
- Full Hunt stays open-ended. Its cross quotas follow
  `3,3,4,4,4,5,5,6,6,6...`, while bounded pressure, elites, health, damage,
  hunters, guards, and score multipliers continue to rise with depth.
- Review fixed objective-enemy removal at the entity cap, locked-Hunt bypass,
  stale post-dawn HUD data, and desktop/mobile boss-message overlap.
- Local verification passed: 32 Node tests, shared contracts, all module syntax,
  deterministic double-build, exact archive equality, browser Night 2 failure,
  Voss milestone/coffin flow, deep Hunt route checks, responsive layouts, and a
  180-second 108-enemy soak.
- Published artifact: 137,476 bytes, SHA-256
  `442cff973527cdbbafecb05e861720448d5b05648eea45199ba078ff76656f45`.
- Gameplay/QA commit `dbf837f` is on both remotes. GitHub Pages build
  `1095212527` completed for the exact commit; direct origin returned the exact
  artifact and the public hostname returned the expected Access 302.
- The authenticated Windows helper was unavailable for the protected-session
  smoke. App-bound Chrome cookies were not copied or exposed; the release used
  exact-origin proof plus the full generated-artifact browser gate instead.
- Detailed evidence:
  `games/vampire-survival-iterations/iteration-34-test-report.md`.

## Vampire Survival Iteration 33 - 2026-07-15

- Iteration 33 was published from the canonical Pages repo at final gameplay
  commit `5b1fe99` on 2026-07-15. It adds Campaign Night 1, a
  two-depth Hunt preview, and the full survived-night coffin loop.
- Campaign Night 1 starts with Feed and Dash. Mist is visibly locked behind
  the Night 5 boss and Swarm behind the Night 10 boss.
- Every run now uses an authored objective contract. Night length remains fixed
  for the selected difficulty while Hunt Depth 2 raises patrol count, director
  pressure, elites, enemy health, and damage. The broader Hunt quota cadence
  begins in Iteration 34.
- Dawn with crosses remaining produces a specific failure. A successful clear
  is committed atomically before the coffin appears; the first Campaign clear
  awards exactly one Blood Pack and replays cannot duplicate it.
- The vampire hops into an open coffin, the lid closes, Blood and cooldowns
  restore, and a compact coffin hub shows rewards, progression, and the next
  choice. The transition is skippable and has a short reduced-motion path.
- The coffin now owns the permanent-progression location. Iteration 33 shows
  the Bloodline entry point; the purchasable three-branch tree remains
  deliberately scheduled for Iteration 35 after Chapter I.
- A pending coffin result survives reload and can be resumed from the title
  screen. A failed clear save shows `Progress Not Saved` and never
  bypasses into the coffin.
- Verification: 30/30 Node tests, shared site contracts, syntax and
  deterministic build checks, exact live/archive equality, browser Campaign
  and Hunt flows, save-failure and reload recovery, reduced motion, desktop and
  mobile layouts, 40 cross-route generations, and a three-minute 108-enemy
  soak.
- The direct production origin returned the exact 128,322-byte artifact with
  SHA-256
  `bb0fc35cb5a7bf8c9dbd1477abf46677c3dfc54e6da195ff08de7f611f0239db`.
- GitHub Pages build `1095141113` completed successfully for exact
  commit `5b1fe99`. The unauthenticated HTTPS route returns the
  expected Cloudflare Access 302.
- The authenticated production canary passed through the Campaign map, live
  Night 1 HUD, three-cross objective, locked Mist/Swarm states, safe
  `?test=1` clear, coffin transition, first-clear reward, restoration
  hub, Rise action, and Night 2 unlocked/coming-soon map state. The browser was
  returned to the title screen. Iteration 34 is unblocked.
- Detailed evidence:
  `games/vampire-survival-iterations/iteration-33-test-report.md`.

## Vampire Survival Iteration 32 - 2026-07-14

- Iteration 32 was published from the canonical Pages repo at commit `abf7cd3`
  on 2026-07-14. GitHub Pages reported that exact commit built successfully.
- The standalone game is now generated from modular vanilla-JS source in
  `games/vampire-survival-src/`; the exact generated artifact is archived as
  `games/vampire-survival-iterations/iteration-32-codex.html`.
- Profile schema v2 adds revision-checked local transactions, Campaign,
  Bloodline, Hunt, unlock, settings, achievement, score, and idempotent economy
  scaffolding while preserving the current Iteration 31 play path.
- v31 saves migrate once, with fingerprint/snapshot reconciliation if progress
  is later earned during an Iteration 31 rollback. Malformed v2 values are
  copied exactly to recovery before a safe active fallback is installed.
- Player-facing build/development language and the injected Skybridge font
  override were removed. The objective is consistently described as warding
  crosses.
- Review fixed rollback/corrupt-save/cross-tab loss paths, serialized supported
  browser tabs behind an exclusive writer lease, and made pre-lease loading
  read-only. It also fixed the inherited enemy-cap loop, mobile action ordering,
  keyboard shortcut ownership, dialog focus, score retention, and cross-quota
  coupling.
- Verification: 26 Node profile/content tests, site contracts, deterministic
  build/archive hash, `git diff --check`, and real-browser gameplay,
  migration, responsive, settings, pause, writer-lease lifecycle, audio/save
  failure recovery, performance, and 108-entity soak checks.
- Roadmap: `games/vampire-survival-iterations/iterations-32-40-roadmap.md`.
- Detailed evidence:
  `games/vampire-survival-iterations/iteration-32-test-report.md`.
- Post-deploy origin verification returned the exact 101,657-byte release file
  and SHA-256 `0e058d4c0dccf3d63ccaf29371e42846ef8173b5e74ac1cc18d1dea73b36e3dd`.
  Cloudflare Access returns the expected protected-login redirect. The final
  authenticated gameplay canary passed on 2026-07-14: an allowed Hostinger
  identity loaded the protected production page, began a Night run, advanced
  the live HUD to 19 seconds with active enemies and a `0/3` cross objective,
  and returned to the title screen. Iteration 33 is unblocked.

## Current Chat System Prompt - 2026-07-13

- Replaced the original two-sentence, text-only default with a capability-aware
  prompt for the current Token Gen chat.
- The prompt now covers document context, Tavily/SearXNG web evidence and
  citations, image generation/edit/restyle/style-reference/mask/upscale flows,
  reasoning mode, self-hosted inference, request-scoped Tavily keys, prompt
  injection resistance, honest tool boundaries, and response quality.
- The prompt remains visible and editable in the chat sidebar.
- Site contract tests prevent regression to the original prompt and require the
  main capability and privacy sections.

## Web Search Failover - 2026-07-13

- The public provider chain is now:
  - session-only user Tavily key
  - site Tavily key
  - balanced SearXNG after Tavily HTTP 432
- The optional Tavily key input is a password field, is never written to
  localStorage, and is sent only inside the current chat request.
- Local SearXNG 2026.7.12 runs on `127.0.0.1:8888` and is shared with the Token
  Gen server only through Tailscale Serve at `100.92.126.107:8888`.
- The active Token Gen server source and discovery contract now accept the
  request-scoped key and implement the same fallback order.
- Verification passes:
  - 8 Python unit tests
  - `node --check chat.js`
  - `node tools/site-contract-tests.mjs`
  - `node --check` for the PC gateway
  - 11 Token Gen server unit tests
  - public health reports `searxng_available: true`
  - public streaming chat returned a SearXNG `web_context` event with
    `fallback_reason: tavily_plan_exhausted` followed by model output

## Alignment Update - 2026-06-21

`TOKEN_GEN_SOURCE_OF_TRUTH.md` is now the routing authority for Codex CLI,
Codex app, and other agents.

Current live API authority:

- `https://token-gen-api.owenonthenet.com`
- `token-gen:/home/zenfree/server-details-api/server_details_api.py`
- `server-details-api.service`

The PC-side Node API proxy is dormant/local reference code unless Jesse
explicitly asks for a Cloudflare routing migration.

Before any API behavior edit, agents must verify:

```bash
curl -sS https://token-gen-api.owenonthenet.com/api/agent.json
ssh token-gen 'systemctl is-active server-details-api.service; pgrep -af server_details_api.py'
```

## Repos And Surfaces

- Static site repo: `/home/jesse/.openclaw/workspace/token-gen-site-pages`
- Dormant PC API proxy workspace: `/home/jesse/.openclaw/workspace/token-gen-api-proxy`
- Site: `https://token-gen.owenonthenet.com`
- API: `https://token-gen-api.owenonthenet.com`

## Expected Architecture

`token-gen.owenonthenet.com/*` should be protected by Cloudflare Access using
Google auth. Initial allowed users:

- `jesse@owenonthenet.com`
- `li-zen@owenonthenet.com`
- `gusulei@gmail.com`

`token-gen-api.owenonthenet.com` routes to the token-gen server API. The
website is only a consumer of that API.

The PC-side Node gateway is dormant/obsolete unless deliberately reintroduced
for a specific future feature.

Cloudflare Access setup is still pending. Wrangler OAuth login works for zone
reads, but the current token returns Cloudflare `Authentication error` for
Access app endpoints. Configure Access in the Cloudflare dashboard or provide a
token/session with Zero Trust Access application/policy permissions.

## Development Responsibilities

These roles apply only to Token Gen API and Token Gen webpage development:

- Token-Gen Server Codex is the API producer. It owns API/runtime routing,
  upstream service connectivity, `.well-known`/agent API contract documents,
  CORS/auth behavior, Cloudflare tunnel target, and live API verification.
- This PC Codex is the web site builder. It owns static page rendering,
  browser-safe API consumption, UI degraded/error states, frontend verification,
  and cache-busting static assets.
- The website should consume the API contract and live public routes. It should
  not embed secrets, call private status routes directly, or invent values when
  API data is absent.

## Required Public Routes

- `/api/health`
- `/api/public-status`
- `/.well-known/token-gen-api.json`
- `/api/agent.json`
- `/api/chat/models`
- `/api/chat/completions`
- `/api/chat/stream`
- `/api/web-search/health`

Required protected Discord bot routes:

- `/api/discord-auth-check`
- `/api/discord/chat/models`
- `/api/discord/chat/completions`
- `/api/discord/chat/stream`

## Live Route Status

Checked from this workspace on 2026-06-08 09:16 Australia/Sydney:

```bash
for path in /api/health /api/public-status /.well-known/token-gen-api.json /api/agent.json /api/chat/models /api/web-search/health; do
  curl -sS -o /tmp/token-gen-route-body -w '%{http_code}' --max-time 12 "https://token-gen-api.owenonthenet.com${path}"
done
```

Observed status:

- `/api/health`: 200
- `/api/public-status`: 200
- `/.well-known/token-gen-api.json`: 200
- `/api/agent.json`: 200
- `/api/chat/models`: 200
- `/api/web-search/health`: 200

## Recent Site State

- 2026-07-03 update:
  - Fixed image prompts leaking machine-readable scaffold text into generated
    images. Jesse provided an output that rendered browser chrome, settings
    labels, `Quality.max`, `Creativity...0.80`, `API edit preservation`, and a
    blank bordered white rectangle inside the image.
  - Root cause: `buildStyledImagePrompt` included headings and key/value API
    control text such as `USER IMAGE REQUEST`, `IMAGE SETTINGS GUIDANCE`, and
    `API controls: quality=...`, which the image model could interpret as
    visual subject matter.
  - Image prompts are now natural-language art direction only. API controls are
    still sent as JSON fields, but not described as literal labels inside the
    prompt text.
  - Shared negative prompts now explicitly discourage browser chrome, web pages,
    screenshots, UI/control panels, labels, blank white rectangles, borders,
    frames, and matte artifacts.
  - Current chat assets:
    - `styles.css?v=token-chat-image-prompt-clean-20260703`
    - `chat.js?v=token-chat-image-prompt-clean-20260703`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    `git diff --check`, local Playwright restyle/edit/generation payload
    checks proving scaffold text is absent, and existing masked edit/upscale
    plus UI checks.
- 2026-07-02 update:
  - Added a dedicated uploaded-image `Restyle source image` mode for workflows
    such as converting an uploaded image to pencil drawing, Van Gogh, comic,
    manga, etc.
  - Root cause: normal `Edit source image` mode correctly used strict
    preservation and low denoise for localized edits, but that fought full-image
    style transfer. Restyle mode now uses the edit API with stronger defaults
    (`flexible` preservation and `0.65` strength/denoise) while preserving
    composition, identity, pose, hand placement, and object layout.
  - Selecting a style preset while a source image is loaded and Source is still
    `Edit source image` automatically switches to `Restyle source image`.
  - Current chat assets:
    - `styles.css?v=token-chat-image-restyle-20260702`
    - `chat.js?v=token-chat-image-restyle-20260702`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    `git diff --check`, local Playwright uploaded-image restyle payload check,
    normal edit payload checks, masked edit/upscale checks, generation API
    controls check, and desktop/mobile UI checks.
- 2026-07-02 update:
  - Reviewed the live public image model contract at
    `https://token-gen-api.owenonthenet.com/api/image/models`.
  - The chat image UI now supports the newly documented API controls:
    - `quality` including `max`
    - numeric `creativity`
    - `content_rating` values `kid`, `teen`, `standard`, `adult_ok`
    - edit `preservation` values `strict`, `balanced`, `flexible`
    - `sampler_name`
    - `scheduler`
  - Image generation and edit payloads now send these fields directly to the
    API instead of relying only on prompt text. Prompt guidance also names the
    API control values for transparency.
  - Current chat assets:
    - `styles.css?v=token-chat-image-api-controls-20260702`
    - `chat.js?v=token-chat-image-api-controls-20260702`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    `git diff --check`, local Playwright UI desktop/mobile screenshots,
    generation payload checks, edit payload checks, masked edit/upscale checks,
    upload click, and large JPEG upload checks.
- 2026-07-02 update:
  - Reworked the chat upload triggers to avoid label-wrapped hidden file inputs,
    because Jesse reported the page still disappeared when pressing the upload
    button.
  - Source image, mask image, and document attach now use explicit buttons with
    standalone hidden file inputs opened by click handlers. This keeps the UI
    looking the same while avoiding a brittle embedded-browser file input
    activation path.
  - Current chat assets:
    - `styles.css?v=token-chat-upload-button-20260702`
    - `chat.js?v=token-chat-upload-button-20260702`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    `git diff --check`, local Playwright upload-button click test, local
    Playwright large JPEG upload test, and existing local Playwright image
    payload/layout checks.
- 2026-07-02 update:
  - Fixed a blank/stalled chat screen risk after uploading larger PNG/JPG
    source images.
  - Root cause: uploaded image previews reused the full base64 data URL, which
    injected the entire image payload into the DOM. A 5.6 MB JPEG made the
    rendered page HTML grow to about 7.5 MB before this fix.
  - Uploaded source/mask previews now use lightweight `URL.createObjectURL`
    blob URLs, while the base64 data URL remains only in JS state for API
    payloads.
  - Replaced/cleared uploaded preview object URLs are revoked to avoid leaking
    browser memory.
  - Current chat asset:
    - `chat.js?v=token-chat-upload-preview-20260702`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    `git diff --check`, a local Playwright reproduction using
    `C:\Users\User\Downloads\image0.jpeg`, and the existing local Playwright
    UI/image payload checks.
- 2026-07-02 update:
  - Chat image settings have been polished into clear sections instead of a
    long mixed control grid:
    - Source
    - Output
    - Prompt guidance
    - Edit control
    - Enhance
    - Reference images
  - Edit strength is now a slider with a live value chip, and preservation
    presets still update the slider value.
  - The bottom chat composer is kept as one stable row on desktop, with the
    attach button inside the input shell and Send left in its original position.
  - Desktop chat layout now uses internal sidebar/thread scrolling to avoid the
    large blank outer-page scroll seen in browser screenshots.
  - Image prompt guidance was tightened so settings are treated as execution
    guidance and do not invent unrelated objects, outfits, logos, text, or
    background changes. Edit prompts explicitly preserve unmentioned parts of
    the source image and existing physical relationships/interactions.
  - Current chat assets:
    - `styles.css?v=token-chat-ui-polish-20260702`
    - `chat.js?v=token-chat-ui-polish-20260702`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    `git diff --check`, local Playwright UI screenshots for desktop/mobile,
    and local Playwright payload checks for image guidance, masks, and upscale.
- 2026-07-02 update:
  - The site now consumes the updated image API contract:
    - `/api/image/edits` with optional `mask_base64`
    - `/api/image/upscale` for deterministic, non-creative enhance/upscale
  - Chat image source mode now includes `Enhance/upscale selected`.
  - Image settings now include upscale scale and method controls.
  - Edit mode now supports an optional uploaded PNG/JPG mask. The UI explains
    that white/light mask areas change and black/dark mask areas are preserved.
  - Mask images are resized in-browser to the selected output dimensions before
    being sent as `mask_base64`.
  - Upscale/enhance requests send the selected source image to
    `/api/image/upscale` without creative prompt text, using configured
    `scale`, `width`, `height`, and `method`.
  - Current chat asset:
    - `chat.js?v=token-chat-image-mask-upscale-20260702`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    local Playwright payload checks for masked edit and upscale requests, and
    a local Playwright layout screenshot check.
- 2026-07-02 update:
  - Image settings in chat now include a collapsible settings area with
    creativity, preservation preset, and edit change strength controls.
  - Normal image edits now use the configured edit change value for both
    `strength` and `denoise` instead of a hardcoded `0.45`.
  - Image prompt injection is now structured as `USER IMAGE REQUEST` plus
    `IMAGE SETTINGS GUIDANCE`, and only applies to image generation/edit API
    calls, not normal text chat.
  - Edit prompts now explicitly ask the image model to preserve unmentioned
    identity, clothing, pose, hand placement, facial expression, object
    positions, camera angle, lighting, crop, composition, and unrelated
    background details.
  - Current chat asset:
    - `chat.js?v=token-chat-image-guidance-controls-20260702`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    and local Playwright checks for rendered controls plus edit payload
    strength/denoise/prompt guidance.
- 2026-07-02 update:
  - Image edit/style requests now resize the selected source image in the
    browser to the configured output dimensions before calling
    `/api/image/edits`. This prevents edits of a 512 x 384 uploaded/source
    image from saving at 512 x 384 when the user selected 1024 x 1024.
  - Current chat asset:
    - `chat.js?v=token-chat-image-edit-size-20260702`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    and a local Playwright check proving a 64 x 48 uploaded PNG is submitted to
    `/api/image/edits` as a 1024 x 1024 PNG data URL when 1024 square is
    selected.
- 2026-07-02 update:
  - Chat image Download now uses a browser blob download helper so it does not
    navigate away from the chat page.
  - Generated images also expose a separate open-in-new-tab icon link.
  - Uploaded PNG/JPG image edits now send a data URL `image_base64` plus
    `source_filename_prefix`; they no longer send `image.filename`, because the
    API treats that as an existing ComfyUI image reference.
  - Current chat asset:
    - `chat.js?v=token-chat-image-download-upload-20260702`
  - Verified with `node --check chat.js`, `node tools/site-contract-tests.mjs`,
    a local Playwright browser check, and a live `/api/image/edits` payload
    check returning 200 for uploaded base64 without `image.filename`.
- Monitor page was simplified to a direct public API renderer.
- Monitor counters now label their scope. If
  `public-status.vllm.lifetime_counters` is populated, the Counters card shows
  lifetime totals. If the API returns an empty/null lifetime object, the card
  explicitly says it is showing current vLLM process counters only.
- Chat page no longer uses fallback model discovery. If `/api/chat/models`
  fails, chat is disabled until the API works.
- Current chat asset:
  - `chat.js?v=token-chat-api-required-20260608`
  - `/api/chat/models` returning 200
- `/api/web-search/health` returns 200 but currently reports Tavily unavailable
  when the web-search service is not configured/running.

## Known Risks

- Cloudflare/API routing has changed during recent work. Always re-check live
  API routes before assuming the gateway state.
- Cloudflare Access is not verified as active yet. Do not assume the site is
  private until an unauthenticated browser is redirected to Access login.
- If `/api/chat/models` hangs or returns an error, the chat page disables chat.
- If `/api/public-status` or `/.well-known/token-gen-api.json` returns 404, the
  public API hostname is likely pointed at a stale service or wrong tunnel.
- Lifetime token totals are currently an API/storage issue, not a website
  renderer issue. On 2026-06-09, live `/api/public-status` exposed
  `vllm.lifetime_counters` as `{}` and private `/api/vllm`/`/api/usage`
  exposed lifetime as `null`. Private `/api/storage` reported
  `owenshare_reachable: false` and `last_storage_error: "network storage unavailable"`.
  Token-gen `/etc/fstab` points `//192.168.68.54/Owen_Share` at
  `/mnt/owenshare`, but `192.168.68.54:445` times out from token-gen and this
  PC. `192.168.68.59:445` is reachable from this PC, but the saved
  Owen_Share credentials fail there, so do not repoint the mount blindly.
