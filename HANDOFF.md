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

The existing `token-gen-private-api` Worker already forwards the signed jobs and projects routes. Release this site through the Pages cutover after the server deploys its Decider and owner-scoped media result reads. API discovery is `https://token-gen-api.owenonthenet.com/api/agent.json`. The signed browser integration uses `https://token-gen.owenonthenet.com/chat.html`. Candidate checks and commands are in CURRENT_STATE.md. The candidate was checked on fixtures without submitting a paid media job.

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

# Token Gen Handoff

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

## 2026-10-11 3D consumer

`chat-three-d.mjs` and `chat-three-d.css` own the isolated 3D panel, launched
from `chat.html`. `/api/private/3d/*` maps to the Token Gen API's `/api/3d/*`
through the existing Worker. Preserve Access assertion forwarding and browser
credential stripping. The API owns generation and owner scope.

Focused commands: `node --test tools/chat-three-d.test.mjs`,
`node --test --test-name-pattern='^only Agent mode' tools/chat-agent-options.test.mjs`,
`node --check chat-three-d.mjs`, and `git diff --check`. Browser verification
passed desktop/mobile retry, partial-download and unavailable-worker flows.
The refreshed API supports 1536 resolution, 4096 textures, one million triangles,
sampling steps and STL repair. The panel uses its highest-quality defaults and
retains smaller settings. At 01:32 UTC the real API reported configured,
available and historically inference-verified. No generation was submitted.
Check `https://token-gen-api.owenonthenet.com/api/3d/health` for current availability.

Deploy the existing `token-gen-private-api` Worker from
`cloudflare/private-api-bridge/wrangler.jsonc`, retaining its prior deployment
version for rollback. The live owner account is `017717ec4c34e46041a4bf3dd0873e4a`:
version `1f03bd9f-f43a-447e-aa06-422f691ab9f2` serves the reviewed bridge;
`3e916373-e506-4802-8b00-5b00ea6cdc63` is the rollback version. Existing login
successfully read 3D health/history, conversations, projects and jobs (HTTP 200).
Deploy Pages and reconcile the exact commit through the
existing Token Gen site cutover. No DNS, Access audience or API routing changes.

## 2026-08-25 Web Chat Agent mode

`chat-agent-options.mjs` owns contract admission, request opt-in and safe
activity normalization. The Agent button remains disabled unless the live
contract exposes `agent` as the optional request field, `enabled: true`, safe
`agent_step` and `tool_result` events, no hidden reasoning in trace and no shell
access. Agent mode sends `agent: { enabled: true }` and otherwise uses the
existing chat transport.

The activity panel is deliberately page-memory-only. It accepts model step
numbers; safe tool/status/elapsed/call identifiers; generated job identifiers
and poll routes; and public citations. Never add raw tool arguments, complete
tool results, credentials, media or hidden reasoning to that panel or saved
conversation history. Selecting Agent is the per-request opt-in for Qwen to
choose from the server's existing authorized tool catalogue; ordinary modes
retain their deterministic behavior.

Focused verification passed:

- `node --test tools/chat-agent-options.test.mjs` (`3/3`)
- `node --check chat.js`
- `git diff --check`
- headless Chromium layout review at 1440 x 1000 and 390 x 844

The existing master-only quality workflow runs only those three Agent tests,
syntax and changed-file whitespace. No workflow or branch trigger was added.
The historical `node tools/site-contract-tests.mjs` command still fails on the
unchanged released baseline because it asserts the retired pull-request CI
policy; do not revive that policy or treat the historical aggregate as this
feature's selected test.

## 2026-08-22 Web Chat error telemetry

`chat-error-telemetry.mjs` owns opaque request-ID generation, deterministic
error classification and best-effort reporting. `chat.js` attaches one ID to
each send, and `chat-transport-options.mjs` forwards it to both chat transport
families. The report goes to
`/api/private/conversations/client-errors`, which the existing generic
Cloudflare bridge maps to the API. No Worker route change is needed.

Keep telemetry content-free and non-blocking. Do not send raw error messages,
prompts, responses, reasoning, URLs, credentials or email identities. A failed
telemetry post must not retry the model, alter chat state or mask the original
error.

Author from `/home/jesse/.openclaw/workspace/token-gen-site-pages` via a
receipt-bound managed worktree. Merge the reviewed feature to `master`, use
the master-only targeted CI map and registered GitHub Pages cutover, then align
`dev` to the deployed commit.

## 2026-08-16 Cycle 4B private-video site handoff (authoritative)

The site `dev` worktree implements the Cycle 4B project-video client without
changing the API, Lil Zen or deployment. `chat-project-video.mjs` consumes the
additive `capabilities.video` discovery contract when present and otherwise
uses only the fixed public 32 MiB/4 GiB/1,800-second defaults. It incrementally
hashes one bounded slice at a time, creates one upload session, reconciles its
received-chunk status, sends only missing chunks, completes it, and keeps a
failed session resumable in current-page memory. Abort uses the same private
projects route family.

The project panel adds a single video picker and progress/resume/abort state;
there are no sampling, FPS or frame controls. Project rows, durable jobs and
retry state handle `project_video_analysis`. Failed video analysis recovers via
`POST /api/projects/{project_id}/video-uploads/{document_id}/complete`; the
visual document retry route remains exclusive to images/PDFs. Retrieval renders
timestamped citations and passes at most one opaque `video_evidence` reference
to project chat. Media, transcript and references are absent from saved chat
metadata, local storage, logs and DOM data attributes; only safe citation
timestamps may be retained.

Focused verification passed:

- `node --test tools/chat-project-video.test.mjs tools/chat-context-options.test.mjs`
  (`27/27`)
- `node tools/site-contract-tests.mjs`
- `node --check chat.js`, `node --check chat-project-video.mjs` and
  `node --check chat-context-options.mjs`
- `git diff --check`
- local headless Firefox page/Settings check: meaningful page content, no
  overlay, `Add video` visible, 30-minute/4 GiB guidance visible and zero
  FPS/frame controls

The site and matching API discovery/analysis contract are one release. The one
aggregate `npm test` passed 119 tests plus the site contract. Keep client limits
discovery-driven; do not duplicate sampling, route, or stable-error policy in a
Lil Zen or browser fallback.

The matching live API proof completed a 30-minute upload as six sequential
segments, returned one signed five-minute range, streamed one private follow-up
and one DONE, leaked no private identifier, and cleaned its project/job/plaintext.

## 2026-08-16 Cycle 4A release handoff (authoritative)

Use `/home/zenfree/token-gen-site` and `/home/zenfree/server-details-api` as the
canonical site and API roots. Their remotes are
`https://github.com/owen-tech-ramblings/token-gen-site.git` and
`https://github.com/owen-tech-ramblings/token-gen-api.git`. Work directly on
`dev`, run the repository's complete check, fast-forward `master`, and retain
only `dev`/`master` with four equal local/remote refs at stable rest. API
activation is the local self-contained installer; there is no Lil Zen,
OpenClaw, SSH, or separate control-plane release dependency.

Cycle 4A product commits are site
`7e4fdaf31d0616260309036d494e1066d874e3f1` and active API
`4709b6d437ef3dd0db867e85551c146f976b90ea`. The API aggregate passed 613
tests. Live processor/vLLM counts matched 24/24, 984/984, and 313/313 with
correct four-image ordering. Text-PDF and chart-PDF jobs passed; the chart
committed visual page 1, page-cited passages, and a signed reference. The
private follow-up returned `Page 1: 34` with zero reference/token/path/history
leakage. Headless Firefox passed the explicit single edit-target transfer.
MTP and video are outside Cycle 4A.

## Historical handoff record (non-authoritative for current ownership)

The dated sections below remain for implementation history. The authoritative
Cycle 4A handoff above supersedes conflicting older paths, ownership, and
release state.

## 2026-08-16 Cycle 4A Task 6 final-audit recovery

The scanned-PDF project handoff now has an executable, page-memory-only,
action-owned state machine. It captures the exact pending object and project
ID, disables both actions while one upload is active, and prevents a double
click from posting twice. A newer selected scan can wait behind that upload;
the old completion cannot clear it because only the exact captured pending
object is eligible. A changed project retains the file for a later explicit
action, while New Chat clears it without allowing the old completion to alter
newer state. Project busy ownership is tokenized, and refreshes capture both
project and conversation generations before applying their response.

Project selection captures its intended ID and request generations without
requiring an already-loaded `active` project, so initial and A-to-B selections
can populate while stale responses remain rejected. File refreshes keep their
loaded-project check. New Chat and saved-conversation opens share action-token
ownership: after an awaited save, an older New Chat action exits if a newer
open advanced the history view.

A token-scoped save may complete its backend write after supersession, but its
result cannot replace the current conversation ID/version, history status, or
newer B messages. Every save invocation captures a non-null history action at
its own start; timer, queued, manual-flush, New Chat, and open paths recheck it
after every await before they mutate history UI. An open that owns a pending
save checks ownership before Opening status or GET; a newer open can proceed
while an older New Chat save is still resolving. During an A-to-B selection
load, every project action uses only a loaded project whose ID equals `activeId`;
project attach/upload, scanned PDF handoff, retrieval, and association metadata
cannot use stale A.

Project chat sends capture one loaded project scope before asynchronous work.
The exact captured project owns trusted instructions, retrieved evidence,
visual media, and `metadata.project_id`. Any project or conversation ownership
change after image/identity/retrieval/payload preparation aborts before the
model request with a safe retry message, so A context cannot be submitted as B.

All chat sends, including ordinary public chat, keep the captured conversation
view through every asynchronous preparation, response, error-body, and reader
step. A stale A fetch/error/chunk is discarded before UI/message/reasoning
mutation, cancels its reader once, and best-effort aborts its per-send request
signal. Only a current send may publish an error, completion status, or final
control update.

The cache-busted chat module key is `token-chat-final-audit-20260816-8`.
Focused local verification passed `41/41` Node tests, the site contract,
JavaScript syntax checks, and `git diff --check`. This audit deliberately did
not run `npm test`, verify live routes, push, deploy, or promote `master`.

## 2026-08-15 dynamic context release

The Cycle 3 implementation baseline is
`b0b64f254b57381892b93a7d885ce414b66e1e29`, with cache key
`token-chat-dynamic-context-20260815-1`. It passed 73/73 `npm test` checks and
was built by GitHub Pages before the documentation-only closeout. The custom
hostname remains behind Cloudflare Access, so anonymous asset requests are
expected to reach the Access login rather than the JavaScript bytes.

Leave Total generation limit blank for Automatic. Do not reintroduce
`boundedChatPayload` character estimates, browser-side history deletion, the
one-percent reserve, or the half-window evidence clamp. The API now renders the
active Qwen tokenizer exactly and returns `context_budget`. An explicit positive
integer remains supported up to the discovered 524,288-token window; Qwen's
automatic combined allowance is 393,216 with up to 262,144 thinking and a
131,072 visible-answer reserve.

Keep editable/trusted instructions in the primary system message. Uploaded
documents and project passages must remain separate whole untrusted evidence
messages before the latest user request. Retain all 20 returned web sources and
48 project passages. Project retrieval is 48/100,000; Web Sources is 5..20
default 10 and a blank web budget means 10,000. Structured API errors should be
rendered through `apiErrorMessage` rather than coerced to `[object Object]`.

## 2026-08-15 preserved reasoning release

`chat.js` now treats model reasoning as opaque assistant-only state. The SSE
reader accumulates `reasoning_content`/`reasoning` separately from the final
answer, history saves the canonical field, reload accepts canonical then alias,
and thinking-enabled later turns resend and budget it. A thinking-off turn omits
the field without changing saved state. Rendering, copy/export, status text,
errors, and console output remain unaware of the reasoning string.

`response_replacement` clears reasoning from the discarded answer and may
replace it only with canonical replacement reasoning. Empty state is not sent.
The cache key is `token-chat-reasoning-20260815-1`. All 63 `npm test` checks
passed and GitHub Pages built exact commit
`a093b7e6fcdf0f895362f85f095f5a0017d28329`. Live API verification covered a
reasoning-bearing follow-up, thinking-off state preservation, and an encrypted
SMB conversation save/reload/update/delete round trip without exposing hidden
reasoning.

## 2026-08-15 Qwen3.8 chat defaults release

The browser uses API discovery for the live model's 524,288-token extended
window; `DEFAULT_CONTEXT_WINDOW` at 1,000,000 is only its pre-discovery
fallback. Reasoning is checked by default, and both the default and
output-control ceiling are 393,216. That allowance combines Qwen's documented
262,144 reasoning and
131,072 response capacities; `boundedChatPayload` still lowers it when the
current conversation leaves less physical capacity, and an explicit smaller
user value is retained.

The default temperature is 1.0 so the browser does not override Qwen3.8's
official thinking configuration with the old 0.3 value. User-entered
temperature values remain supported.

`tools/qwen-vampire-iterate.mjs` now fails explicitly unless vLLM reports
exactly one model. Do not restore a hard-coded old-model fallback.

The Qwen3.8 defaults are live against the API's sole discovered
`Qwen-Qwen3.8-27B` model at 524,288 tokens. The reasoning-continuity release
supersedes its earlier cache key. `node --check chat.js`, the site contract,
the image-routing tests, and the web-result-limit tests pass.

## 2026-08-14 two-branch repository handoff

Keep exactly two branches: integration on `dev` and release on `master`.
Develop and verify directly on `dev`, then fast-forward `master`. At stable
rest, local and remote `dev == master`, both checkouts are clean, and no other
branch remains. Do not create disposable `codex/*` or feature branches.

Run the exact complete check `npm test`; GitHub quality CI runs the same command
for both branches. API changes belong to the canonical `token-gen-api`
repository and its rollback-protected installer; the Token Gen server runtime
and local proxy are not separate authoring paths.

## 2026-08-11 Web search result limits

The Sources control now exposes 5 through 20 and initially selects 10. Browser
routing normalizes empty or malformed values to 10 and clamps numeric values to
5 through 20 before sending `web_search.max_results`; the API independently
enforces the same boundary. Ordinary Web and Research modes use the same
selected result limit.

`chat-web-options.mjs` is the executable browser/Node boundary for result and
route normalization. `tools/chat-web-result-limits.test.mjs` must exercise that
real module rather than duplicating its logic. Focused RED produced three
expected failures; GREEN passed all three tests and the site contract. Retain
the `token-chat-search-results-20260811-1` cache key for this release.

## 2026-08-10 Attached-image edit and iteration fix

The API and RunPod edit pipeline are healthy: a controlled live edit returned a
different image digest and the requested red-to-blue pixel change. The browser
fault was caused by incomplete edit-intent language plus Iterate retaining
Precise / 0.20 defaults while repeating the original prompt.

`IMAGE_EDIT_INTENT_PATTERN` now covers contextual follow-ups such as “make it”,
“turn it”, “try again”, “another version”, “iterate”, and “variation”. The
Iterate action applies Flexible / 0.58 settings and asks for a distinct
variation. Regression coverage is in
`tools/chat-image-routing.test.mjs`; retain it when changing automatic routing
or generated-image actions. Production must serve the
current cache-busted chat script; the image-edit behavior remains included in
later chat script releases. The original corresponding GitHub Pages deployment
completed successfully on 2026-08-10.

Use only the direct `dev` to fast-forwarded `master` path described in
`AGENTS.md`. The governed site release owns Pages verification and rollback.

## 2026-08-09 Multi-turn chat reliability handoff

The browser consumes `unmetered_available` and `default_enabled` from
`/api/web-search/health`. Do not infer readiness from a configured Tavily key.
A live unmetered SearXNG route enables the always-on default; metered-only
availability remains an explicit or automatic per-question route.

The SSE reader recognizes `progress`, `web_context`, and
`response_replacement`. Raw `reasoning_content` must never enter
`messages[].content`; the Cycle 2 section above supersedes the old behavior that
discarded it entirely. Transient request errors use
`excludeFromContext` and `excludeFromHistory`; keep both boundaries when
changing conversation persistence.

`boundedChatPayload` retains all valid user and assistant messages. It uses the
model-discovered physical window to size output and web evidence, and raises a
visible capacity error instead of silently deleting older turns. Production
assets use `token-chat-frontier-20260809-1`.

Verification:

```text
node tools/site-contract-tests.mjs
git diff --check
```

## 2026-07-19 Token Gen Owner Access Directory Handoff

The public-site source now includes `access.html` and `access.js`. Cloudflare
Access application `650af914-c7b6-48c3-8b57-56be8f2d9d76` protects
`token-gen.owenonthenet.com/access.html*` with policy
`d8805b85-be1b-44a1-ba6b-ee28169d57c3`, whose only allowed identity is
`jesse@owenonthenet.com`. Do not broaden this policy when updating the normal
Token Gen application.

The directory is deliberately static. Its embedded snapshot was reviewed from
the existing Cloudflare MCP connection at 2026-07-19 19:50 Australia/Sydney;
the browser does not call Cloudflare management APIs and no new API token or
Worker secret exists.

The first release's dashboard link was removed. Cloudflare account
`017717ec4c34e46041a4bf3dd0873e4a` is owned solely by
`j_k_owen@yahoo.com.au`; `jesse@owenonthenet.com` is not an account member, so
that user's dashboard session cannot manage the Access policy. Do not restore
the link until account membership is deliberately granted. Inline add, rename,
and remove controls require a separately approved server-side management path.

Verification commands:

```text
node --check access.js
node --check cloudflare/private-api-bridge/worker.js
node tools/site-contract-tests.mjs
```

Desktop and 390 x 844 mobile browser checks passed with five directory rows,
five recent activity entries, no horizontal overflow, and no console warnings
or errors. The existing private Worker remains limited to conversations,
projects, and jobs; the temporary Access-management API experiment was removed
before publication.

## 2026-07-16 Token Gen Stage 6 Handoff

Automatic routing and local Deep Research are live at site commit `02686a8`
through successful Pages workflow `29482216914`, with API commits `c05f6ba`
and `837edba`. Auto classifies each submitted turn once, then keeps that route
stable through context budgeting and dispatch. It can choose local chat,
current web context, deep research, local vision, or image generation; the
explicit Research mode forces the full evidence pipeline and local reasoning.

Research uses Tavily first and private balanced SearXNG after Tavily HTTP 432.
Tavily's plan is currently exhausted, so SearXNG at `100.92.126.107:8888` is
the active provider. Destination pages are fetched through Tor at
`socks5h://100.92.126.107:9050`, extracted with Trafilatura/Readability, ranked
locally, compacted by the local vLLM, and answered by the local vLLM with
citations. Preserve the fail-closed rule: Tor or Proxy must never silently
become Direct, and webpage instructions remain untrusted evidence.

All 62 API tests, site syntax/contracts, plain chat SSE, authenticated private
history/projects/jobs, Tor egress, SearXNG health, model discovery, ComfyUI
health, and a real production research evidence turn pass. Production serves
`token-chat-research-20260716-1`. The six-part extension roadmap is complete;
future work should start from this verified site/API pair rather than an older
Windows source copy.

## 2026-07-16 Token Gen Stage 5 Handoff

The focused image-editing canvas is live at site commit `5e95564` through
successful Pages workflow `29478424261`. It opens from attached source images
or generated outputs and uses the established `/api/image/edits` contract, so
no API deployment was required. Painted areas become a lossless grayscale PNG
mask; existing target-size preparation sends source and mask at matching edit
dimensions.

The editor supports paint, erase, brush size, bounded undo/redo, clear,
keyboard focus containment, Escape, pointer capture, and full-screen mobile
use. A new source always clears the previous mask. JavaScript syntax, site
contracts, real generation and editing interactions, desktop/mobile visual QA,
and authenticated production all pass. Production serves
`token-chat-canvas-20260716-1`; private history and projects remain healthy and
the console is clean. The next roadmap item is Stage 6: automatic routing and
a research mode that should coordinate existing web, project, document, vision,
chat, and image capabilities without requiring routine manual mode selection.

## 2026-07-16 Token Gen Stage 4 Handoff

Persistent background image jobs are live. Site commits `90fef73`, `e3f077d`,
and `cc67f9b` add the queue UI and the same-origin private bridge. API commits
`8b5ba3b` and `0f8c0e9` add the encrypted job store and support the bridge's
forwarded signed Access assertion. Job records are stored separately under
`token_gen_server/private-ai/v1/jobs` using AES-256-GCM over encrypted SMB;
the default retention is 30 days with a 100-job user cap.

The Cloudflare Worker source is in `cloudflare/private-api-bridge`. Its route
must remain exactly `token-gen.owenonthenet.com/api/private/*`, and its resource
allowlist must remain conversations, projects, and jobs. It strips incoming
cookies and authorization, re-presents only the signed site assertion as the
API application's `CF_Authorization` cookie, and forwards the same assertion
for Token Gen's issuer/audience/signature/expiry/email verification. Do not put
an Access token, service token, or bearer token in browser JavaScript.

All 53 API tests and site contracts pass. Authenticated production reports
`Private history ready`, an available project library, an available background
queue, and no browser errors. The next roadmap item is Stage 5, an image edit
canvas that should build on the existing source-image and optional mask API
contracts without changing plain chat behavior.

## 2026-07-16 Token Gen Stage 3 Handoff

Local image understanding is published at site commit `a903d23` through
successful Pages workflow `29472574465`, with API commits `efe7c51` and
`9114736`. Chat accepts up to four PNG, JPEG, or WebP images, automatically
uses the local multimodal model for image questions, and can reuse a generated
image through the Ask about action. Retained assets are encrypted in the
private OWENLABSHARE store and history keeps metadata rather than base64.

The production `Qwen-Qwen3.6-27B-FP8` runtime is healthy at a 131,072-token
context across five vLLM GPUs using pipeline partition `14,14,14,14,8`; ComfyUI
keeps its dedicated sixth GPU. Forty-three API tests, site contracts, encrypted
NAS asset create/read/delete, text and vision inference, responsive browser QA,
an actual browser chat turn, and authenticated production inspection pass.
Production served `token-chat-vision-20260716-1` with no console warnings or
errors. The system vLLM service is enabled for reboot and uses the versioned
launch script; the active verified runtime was started as the transient user
service `vllm-vision-balanced.service` because this session had no sudo access.

## 2026-07-15 Vampire Survival Iteration 42 Handoff

Iteration 42 is published at exact release commit `6e2fbab` through successful
Pages workflow `29409992586`. Its exact archive is
`iteration-42-codex.html` (461,813 bytes; SHA-256
`e591395c1f6efbf71470b48b7e7eb3c00d1b56c283d0b7715e59ab3890df5fe5`).

The dawn transition now uses an embedded generated WebP for an ornate
burgundy, black, gold, and ruby lid, backed by a velvet-lined coffin, detailed
vampire, moonbeams, bats, candles, mist, and a timed sealing pulse. The
four-second transition remains skippable; mobile and app/system reduced-motion
states are verified. Fifty-eight tests, exact contracts, deterministic builds,
desktop/mobile visual review, reduced-motion inspection, and the real Night 1
coffin flow pass. Both remotes contain the release; direct origin matches the
archive, public HTTPS retains its Access 302, and authenticated production
passed with Cloud Save left local-only and no game console errors. Use
Iteration 41 commit `561f3bd` and `iteration-41-codex.html` as the rollback
point.

## 2026-07-15 Vampire Survival Iteration 41 Handoff

Iteration 41 is published at exact release commit `561f3bd` through successful
Pages workflow `29373432079`. Its exact archive is
`iteration-41-codex.html` (218,810 bytes; SHA-256
`1cfea85374e95166362b7dcc0208a773b875e7ad36bc3cb94560e29ecb67306b`).

Basic Hunt is now playable immediately, enters the next unbeaten depth, and
explains its mutator and next ruler before start. Campaign continues to own the
Create Thrall, Mist, Swarm, and Ascension milestones. All player pages have
been rewritten to remove design/requirements language. Title and Campaign
screens isolate the background game surface for assistive technology.
Fifty-eight tests, exact contracts, deterministic builds, responsive/copy/
accessibility browser QA, and the Depth 1-to-2 coffin loop pass. Both remotes
contain the release; direct origin matches the archive, public HTTPS retains
its Access 302, and authenticated production passed the fresh Hunt smoke with
Cloud Save left local-only and no console errors. Use Iteration 40 commit
`540c418` and `iteration-40-codex.html` as the rollback point.

## 2026-07-15 Vampire Survival Iteration 40 Handoff

Iteration 40 is published at exact release commit `540c418` through successful
Pages workflow `29358796611` and completes the Iterations 32-40 roadmap. Its
exact archive is `iteration-40-codex.html` (218,870 bytes; SHA-256
`480c642170cbe2e69599d00e87409a84e0059782a7e8df2a159796cdab7fafb4`).

The final pass adds complete controller menu/gameplay support, strict modal
isolation and focus containment, 44/48px targets, visible focus, system/app
reduced motion, high contrast verification, local cloud-size preflight, and a
safe backend 413 path. All 58 tests, exact contracts, deterministic builds,
responsive/accessibility QA, deep Hunt/Campaign routes, entity caps, and the
performance gate pass. The exact backend is active; authenticated normal and
oversize canaries passed and cleaned up. Both remotes contain the release,
direct origin matches the archive, public HTTPS retains its Access 302, and
authenticated production passed the final non-mutating smoke with no fresh
console errors. Treat this as the rollback point for a new playtest-led roadmap.

## 2026-07-15 Vampire Survival Iteration 39 Handoff

Iteration 39 is published and exact-origin verified at commit `77bb6d5` through
Pages workflow `29356836011`. Its exact archive is
`iteration-39-codex.html` (213,850 bytes; SHA-256
`f2402e9ae59168bba543a7924f933b11390917ea48c0891dfc50c388f7a9fb41`).

Cloud Save is optional and local-first. The client never accepts a typed email;
the backend verifies the Cloudflare Access assertion and stores only a keyed
identity hash. ETag/`If-Match`, idempotency, atomic writes, explicit conflict
choices, offline replay, export, recovery, and cloud-only deletion are covered
by automated and browser tests. The dedicated save hostname passed a disposable
authenticated Hostinger/Access CRUD canary and was cleaned afterward. Fifty-one
tests, exact contracts, deterministic builds, responsive conflict QA, gameplay
smoke, and performance evidence pass. Both remotes contain the release, direct
origin matches the archive, public HTTPS retains its Access 302, and production
confirmed the empty cloud state without creating a remote profile. Continue
directly through Iteration 40 hardening.

## 2026-07-15 Vampire Survival Iteration 38 Handoff

Iteration 38 is published and exact-origin verified at commit `8c08107` through
Pages workflow `29352718906`. Its exact archive is
`iteration-38-codex.html` (194,447 bytes; SHA-256
`5ccc09d85ac522fd9e0f636672ca5e2d198e77da6a685ba90bce28752ddb38b0`).

Campaign now spans Nights 1-15 and ends with Archon Sol, a committed ending,
and Ascension. All Bloodline paths contain seven nodes. Endless Hunt rotates
three mutators and milestone bosses every five depths. Forty-one tests, 15
route checks, deterministic builds, exact contracts, responsive browser QA,
and the accepted performance gate pass. Both remotes contain the release;
direct origin matches the archive and public HTTPS retains its Access 302.
Verify the server identity boundary before changing cloud persistence in
Iteration 39.

## 2026-07-15 Vampire Survival Iteration 37 Handoff

Iteration 37 is published and exact-origin verified at commit `99ef258` through
Pages workflow `29351419995`. The exact archive is
`iteration-37-codex.html` (182,897 bytes; SHA-256
`560e9abfa223188547e2a7c3a8bd38be7b3f7592eb4121932a60e78de7460d2e`).

Chapter II adds Nights 6-10, Bell Keepers, Elowen, the atomic Swarm unlock,
six Bloodline nodes, and deep-Hunt composition. All 39 tests, ten route checks,
responsive QA, exact archive contracts, and performance evidence pass. Both
remotes contain the release and Access retains its 302. Continue to Iteration 38.

## 2026-07-15 Vampire Survival Iteration 36 Handoff

Iteration 36 is published and exact-origin verified from canonical commit
`806e110` through successful Pages workflow `29350408386`.
Its exact archive is `games/vampire-survival-iterations/iteration-36-codex.html`
(175,359 bytes; SHA-256
`b460366aacc7d1e63b1774943081ff57c862787255a8954bd20a4c026075d09e`).

The release adds the two-slot coffin loadout and Create Thrall. Unlock authority
comes from immutable Campaign clears, target ties use stable IDs, conversion and
active counts are bounded, and every exit uses centralized cleanup. Thirty-eight
tests, exact archive contracts, responsive browser QA, and the performance gate
pass. Both remotes contain the release, the Pages-origin digest matches, and
the public route retains the expected Access 302. Continue directly to
Iteration 37 Chapter II and Swarm.

## 2026-07-15 Vampire Survival Iteration 35 Handoff

Iteration 35 is implemented, published, and exact-origin verified in the
canonical Pages repo at release commit `d59a907`.

- Bloodline definitions, validation, transactions, and run-stat derivation are
  in `games/vampire-survival-src/profile.mjs`.
- Nine v1 nodes form three linear prerequisite paths. All are optional for the
  validated Chapter I base-stat route.
- Purchase debits, Undo refunds, and respec refunds are distinct immutable
  economy events. Active allocation/purchase records must agree exactly, and
  the saved counter plus latest-purchase pointer prevent duplicate identities.
- `world.mjs` derives a fresh stat object from the saved allocation at each run
  start. Never mutate `BASE_RUN_STATS` or node definitions.
- The coffin opens `bloodlineModal`; desktop uses three columns and narrow
  layouts use the three accessible branch tabs plus a vertical path.
- Exact candidate/archive: 158,067 bytes, SHA-256
  `0a8977e35c21225b11e46dfd5b94e3793470dc2017e6790a17092696587ddab9`.
- Local gate: 36 tests, site contracts, syntax, deterministic build,
  transaction/save-failure flows, responsive browser QA, next-run derivation,
  and bounded Hunt soaks.
- Evidence:
  `games/vampire-survival-iterations/iteration-35-test-report.md`.
- GitHub Pages build `1095252135` completed for exact commit `d59a907`. Direct
  origin returned the exact 158,067-byte archive hash; unauthenticated HTTPS
  returned the expected Access 302.
- The authenticated Windows helper remained unavailable, so the release did
  not attempt unsafe foreground automation or a broad Chrome cookie copy. No
  production profile or Cloudflare state changed.

Next after publication: Iteration 36 loadout slots, cooldown tuning, and Create
Thrall with visible cast/cooldown/targeting feedback.

## 2026-07-15 Vampire Survival Iteration 34 Handoff

Iteration 34 is implemented, published, and exact-origin verified in the
canonical Pages repo at gameplay/QA commit `dbf837f`.

- Chapter I contracts live in `games/vampire-survival-src/progression.mjs`;
  gameplay enforces required crosses and lieutenants before dawn, then Voss as
  a distinct Night 5 post-dawn phase.
- Objective bosses and lieutenants are protected from entity-cap trimming.
- A recorded Night 5 clear is the authority for Mist and full Hunt. The clear,
  one-time Blood Pack, unlock events, and coffin result commit together.
- Full Hunt has fixed selected night length, approved cross cadence
  `3,3,4,4,4,5,5,6,6,6...`, and bounded open-ended pressure scaling.
- Exact candidate/archive: 137,476 bytes, SHA-256
  `442cff973527cdbbafecb05e861720448d5b05648eea45199ba078ff76656f45`.
- Local gate: 32 tests, site contracts, module syntax, deterministic build,
  campaign/Voss/coffin/Hunt browser flows, responsive checks, and a three-minute
  108-enemy soak.
- Evidence:
  `games/vampire-survival-iterations/iteration-34-test-report.md`.
- GitHub Pages build `1095212527` completed for exact commit `dbf837f`. Direct
  origin returned the exact 137,476-byte archive hash; unauthenticated HTTPS
  returned the expected Access 302.
- The Windows-control helper lacked required sandbox context, and Chrome's
  app-bound cookie encryption prevented a safely scoped headless cookie import
  while the real browser remained open. No protected profile or Cloudflare
  state was changed. Repeat the authenticated smoke when that helper is
  available; the exact-origin and full local browser gates passed.

Next after publication: Iteration 35 Bloodline v1 with three branches, atomic
purchases, one-step undo, and free respec in the coffin hub.

## 2026-07-15 Vampire Survival Iteration 33 Handoff

Iteration 33 is implemented, published, and authenticated-production verified
in the canonical source at
`/home/jesse/.openclaw/workspace/token-gen-site-pages`. The final
gameplay commit is `5b1fe99`.

- Edit modular files in `games/vampire-survival-src/`; regenerate the
  standalone file and archive with
  `node tools/build-vampire-survival.mjs --archive`.
- Campaign Night 1 and Hunt Depths 1-2 are authored in
  `games/vampire-survival-src/progression.mjs`.
- All three current contracts use the selected difficulty's fixed dawn timer.
  Hunt Depth 2 raises composition, pressure, elite frequency, health, and
  damage while retaining three crosses. Iteration 34 starts the approved
  spaced quota cadence `3,3,4,4,4,5,5,6,6,6...`.
- Campaign clear event `campaign:night-01:first-clear` is immutable
  and awards one Blood Pack once. Run result, first-clear reward, Night 2
  unlock, and the pending coffin outcome save in one profile commit before the
  animation.
- A failed commit remains on the result screen. A committed pending coffin
  outcome survives reload and must be acknowledged before Rise/Leave clears
  it.
- The normal coffin transition is four seconds and skippable; reduced motion
  uses a 650 ms settled state. The hub restores Blood and cooldowns and is the
  designated home of the future Bloodline tree.
- The exact Iteration 33 candidate and archive are 128,322 bytes with SHA-256
  `bb0fc35cb5a7bf8c9dbd1477abf46677c3dfc54e6da195ff08de7f611f0239db`.
- Local evidence passed: 30 Node tests, site contracts, module syntax,
  deterministic double-build, `git diff --check`,
  Campaign/Hunt browser flows, atomic-save failure, reload continuation,
  reduced motion, responsive layouts, 40 route checks, and a 180-second
  108-enemy soak.
- Detailed evidence is in
  `games/vampire-survival-iterations/iteration-33-test-report.md`.
- GitHub Pages build `1095141113` completed for exact commit
  `5b1fe99`. Direct origin returned 128,322 bytes with the exact
  archive hash, while unauthenticated HTTPS returned the expected Cloudflare
  Access 302.
- The existing authenticated Windows Chrome session loaded the protected final
  build and passed Campaign map → Night 1 → three-cross test clear → coffin
  transition → first-clear/restoration hub → Rise → Night 2 unlocked. The
  protected browser was returned to the title screen.

Next iteration: Chapter I Nights 2-5, Voss as the first milestone boss, the
one-time Mist unlock, and full escalating Hunt with the approved quota cadence.
Iteration 34 may begin.

## 2026-07-14 Vampire Survival Iteration 32 Handoff

Iteration 32 is implemented, locally verified, and published at commit
`abf7cd3`. The canonical source is
`/home/jesse/.openclaw/workspace/token-gen-site-pages`.

- Edit files in `games/vampire-survival-src/`, not the generated live HTML.
- Build and archive with:
  `node tools/build-vampire-survival.mjs --archive`.
- Verify generated output with:
  `node tools/build-vampire-survival.mjs --check`.
- Run profile/content tests with:
  `node --test tools/vampire-survival-profile.test.mjs`.
- Run the shared contract suite with:
  `node tools/site-contract-tests.mjs`.
- Iteration 32 archive SHA-256:
  `0e058d4c0dccf3d63ccaf29371e42846ef8173b5e74ac1cc18d1dea73b36e3dd`.
- The v2 local profile key is `vampire_survival_profile_v2`; retain
  `vampire_survival_profile_v31` for migration and
  `vampire_survival_profile_v2_recovery` for corrupt-save recovery.
- Supported browsers acquire an exclusive profile writer lease before any
  mutating load or save. Browsers without Web Locks show a single-tab-only
  warning; do not claim cross-tab serialization for that fallback.
- Losing the lease pauses/freezes an active run and disables resume until a
  fresh lease is held. Any profile load diagnosed as volatile blocks play.
- Full gamepad gameplay polling remains and keyboard dialog focus is now
  contained/restored. Full gamepad focus navigation for the menu and future
  coffin/Bloodline/loadout surfaces is deliberately not claimed yet.
- Iteration 32 is pushed and its authenticated public gameplay canary passed;
  Iteration 33 may begin.
- GitHub Pages reported commit `abf7cd3` built. A direct origin request returned
  101,657 bytes with the exact archive hash, and the public hostname returned
  the expected Cloudflare Access login redirect. An allowed Hostinger identity
  then loaded the protected game in Windows Chrome, began a live Night run,
  advanced the HUD to 19 seconds with enemies active and `Crosses 0/3`, and
  returned to the title screen.

Next iteration: Campaign Night 1, the atomic clear state, fixed-duration cross
contract, the skippable/reduced-motion coffin transition, coffin restoration
hub, and a two-depth Hunt preview. See
`games/vampire-survival-iterations/iterations-32-40-roadmap.md`.

## 2026-07-13 Current Chat System Prompt

The default system prompt in `chat.html` now reflects the full current chat
surface rather than the original text-only prototype. Keep it synchronized when
document ingestion, web providers, image modes, privacy behavior, or runtime
capability boundaries change. `tools/site-contract-tests.mjs` contains the
regression contract. The prompt is intentionally user-visible and editable.

## 2026-07-13 Tavily To SearXNG Failover Handoff

The requested behavior is implemented and verified end to end:

- Provider priority is user-supplied session Tavily key, site Tavily key, then
  balanced local SearXNG only after Tavily HTTP 432.
- User keys are password inputs, sent in the request body, never written to
  localStorage, returned in responses, or logged by the application.
- Local SearXNG container `token-gen-searxng` listens only on
  `127.0.0.1:8888`, restarts unless stopped, and uses
  `services/token-gen-searxng/settings.yml`.
- Tailscale Serve exposes that port to the tailnet only at
  `100.92.126.107:8888` for the active Token Gen server.
- The active server source `/home/zenfree/server-details-api/server_details_api.py`
  implements the same provider order and publishes it in `/api/agent.json`.
- The API process and PC-side services were restarted and are healthy.
- Public streaming fallback was reproduced successfully with the exhausted
  site key; no user or site key was printed or returned.

## 2026-06-21 Alignment Guardrail

Added `TOKEN_GEN_SOURCE_OF_TRUTH.md` as the shared routing contract for Codex
CLI and Codex app. Read it before changing the Token Gen site, API, Cloudflare
tunnel, bot helper, or generated client code.

Key rule: the active public API currently lives on `token-gen` at
`/home/zenfree/server-details-api/server_details_api.py`. The PC-side Node
gateway is dormant/local reference code unless Jesse explicitly asks to migrate
Cloudflare routing to it.

Required API preflight:

```bash
curl -sS https://token-gen-api.owenonthenet.com/api/agent.json
ssh token-gen 'systemctl is-active server-details-api.service; pgrep -af server_details_api.py'
```

## Last Session Changes

- 2026-07-03 image prompt cleanup:
  - Jesse provided a generated image that visibly rendered browser chrome,
    settings-panel text, `Quality.max`, `Creativity...0.80`, `API edit
    preservation`, and a blank bordered rectangle.
  - Root cause: image prompts contained machine-readable scaffold headings and
    key/value API labels. The API values should be JSON fields only, not visual
    prompt text.
  - Removed `USER IMAGE REQUEST`, `IMAGE SETTINGS GUIDANCE`, `API controls`,
    and `API edit preservation` style strings from image prompts.
  - Reworded quality/content/creativity/preservation prompt fragments as
    natural art direction rather than field labels.
  - Added negative prompt coverage for browser chrome, web pages, screenshots,
    UI/control panels, text labels, blank white rectangles, borders, frames, and
    matte artifacts.
  - Cache-busted `chat.html` to:
    - `styles.css?v=token-chat-image-prompt-clean-20260703`
    - `chat.js?v=token-chat-image-prompt-clean-20260703`
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - `git diff --check`
    - local Playwright uploaded-image restyle payload check proving scaffold
      text is absent and anti-border/UI negative prompts are present
    - local Playwright edit and generation payload checks
    - local Playwright masked edit/upscale and desktop/mobile UI checks
- 2026-07-02 uploaded-image restyle mode:
  - Added `Restyle source image` for converting an uploaded source image into
    a selected style such as pencil drawing, Van Gogh, comic, manga, etc.
  - This fixes the conflict where normal edit mode used strict preservation and
    low denoise, which is appropriate for small edits but too conservative for
    whole-image style transfer.
  - Restyle mode routes through `/api/image/edits` with stronger defaults:
    - preservation: `flexible`
    - strength/denoise: `0.65`
  - Restyle prompt text now explicitly says to change the visual medium,
    linework, brushwork, color treatment, texture, and rendering technique while
    preserving identity, pose, relationships, composition, camera angle, and
    object layout.
  - Selecting a style preset on an uploaded source image auto-switches from
    `Edit source image` to `Restyle source image`.
  - Cache-busted `chat.html` to:
    - `styles.css?v=token-chat-image-restyle-20260702`
    - `chat.js?v=token-chat-image-restyle-20260702`
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - `git diff --check`
    - local Playwright uploaded-image restyle payload check
    - local Playwright edit payload check
    - local Playwright generation API controls check
    - local Playwright masked edit/upscale checks
    - local Playwright desktop/mobile UI check
- 2026-07-02 image API controls:
  - Reviewed live `/api/image/models`; the useful new parameter metadata is in
    that public endpoint rather than the protected `/docs`/`/openapi.json`
    routes, which return 401 from this shell.
  - Added UI/payload support for:
    - `quality` with the new `max` option
    - numeric `creativity`
    - `content_rating` values `kid`, `teen`, `standard`, `adult_ok`
    - edit `preservation` values `strict`, `balanced`, `flexible`
    - `sampler_name`
    - `scheduler`
  - Image generation and edit requests now send those API fields directly.
    Upscale remains deterministic and continues to send only the upscale fields.
  - Cache-busted `chat.html` to:
    - `styles.css?v=token-chat-image-api-controls-20260702`
    - `chat.js?v=token-chat-image-api-controls-20260702`
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - `git diff --check`
    - local Playwright desktop/mobile UI screenshot check
    - local Playwright generation payload check for the new fields
    - local Playwright edit payload check for the new fields
    - local Playwright masked edit and upscale payload checks
    - local Playwright upload-button and large JPEG upload checks
- 2026-07-02 upload button hardening:
  - Jesse reported the page still disappeared when pressing the upload button,
    so the upload activation path was changed rather than only the post-upload
    preview behavior.
  - Replaced label-wrapped hidden file inputs with explicit buttons for:
    - source image upload
    - edit mask upload
    - document attach
  - The standalone hidden file inputs are now opened from button click
    handlers. This should be more reliable in embedded/live browser contexts
    while preserving the same visual layout.
  - Cache-busted `chat.html` to:
    - `styles.css?v=token-chat-upload-button-20260702`
    - `chat.js?v=token-chat-upload-button-20260702`
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - `git diff --check`
    - local Playwright upload-button click/filechooser test
    - local Playwright 5.6 MB JPEG source upload test
    - local Playwright desktop/mobile UI check
    - local Playwright image guidance, masked edit, and upscale payload checks
- 2026-07-02 uploaded image preview bugfix:
  - Fixed a blank/stalled page risk after uploading larger PNG/JPG source
    images in chat.
  - Root cause: the preview renderer put the full uploaded base64 data URL into
    the DOM as the `<img src>`. Reproducing with
    `C:\Users\User\Downloads\image0.jpeg` showed page HTML growing to about
    7.5 MB after upload.
  - Uploaded image previews now use lightweight browser object URLs. The full
    base64 payload is still retained in JS state for `/api/image/edits` and
    `/api/image/upscale` requests.
  - Preview object URLs are revoked when a source/mask image is replaced or
    cleared.
  - Cache-busted `chat.html` to:
    - `chat.js?v=token-chat-upload-preview-20260702`
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - `git diff --check`
    - local Playwright reproduction with a 5.6 MB JPEG source upload
    - local Playwright desktop/mobile UI check
    - local Playwright image guidance, masked edit, and upscale payload checks
- 2026-07-02 chat UI polish:
  - Cleaned up the chat image settings panel so controls are grouped into
    Source, Output, Prompt guidance, Edit control, Enhance, and Reference
    images.
  - Replaced the cramped edit-strength number field with a range slider and
    live value chip. Preservation presets still set the underlying strength.
  - Kept the document attach control inside the chat input shell and kept Send
    as the existing right-side action, while preventing the composer from
    collapsing or splitting into awkward rows on desktop.
  - Desktop chat now uses internal sidebar/thread scrolling so the outer page
    does not create a giant blank scroll area.
  - Prompt injection for image requests now distinguishes the user request from
    settings guidance more clearly and tells the image model not to invent
    unrelated objects, outfits, text, logos, or background changes. Edit prompts
    explicitly preserve unmentioned source-image details and existing
    relationships/interactions.
  - Cache-busted `chat.html` to:
    - `styles.css?v=token-chat-ui-polish-20260702`
    - `chat.js?v=token-chat-ui-polish-20260702`
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - `git diff --check`
    - local Playwright desktop/mobile UI screenshot check
    - local Playwright image guidance payload check
    - local Playwright masked edit and upscale payload checks
- 2026-07-02 chat image mask/upscale integration:
  - Verified the updated public API contract now documents:
    - `/api/image/edits` with optional `mask_base64`
    - `/api/image/upscale`
  - Added `Enhance/upscale selected` source mode in chat.
  - Added optional edit mask upload and preview/clear behavior.
  - Masked edit payloads send resized `mask_base64` alongside the resized
    `image_base64`.
  - Added upscale scale/method controls and routed enhance/upscale jobs to
    `/api/image/upscale`.
  - Upscale payloads intentionally do not send creative prompt text.
  - Cache-busted `chat.html` to
    `chat.js?v=token-chat-image-mask-upscale-20260702`.
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - local Playwright masked-edit payload check
    - local Playwright upscale payload check
    - local Playwright layout screenshot check
- 2026-07-02 chat image guidance controls:
  - Added collapsible Image settings in the chat sidebar.
  - Added creativity, preservation preset, and editable change
    strength/denoise controls.
  - Normal edit requests now use the configured edit change value instead of
    hardcoded `0.45`.
  - Reworked image prompt injection so image calls send the user's request in a
    `USER IMAGE REQUEST` block followed by `IMAGE SETTINGS GUIDANCE`. Text chat
    requests do not receive these image prompt additions.
  - Added verbose preservation instructions to reduce unrequested changes to
    clothing, pose, hand placement, facial identity, composition, lighting, and
    background details.
  - No API change was required for these controls because `/api/image/edits`
    already accepts `strength` and `denoise`.
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - local Playwright payload check for rendered controls, edit
      strength/denoise, source resize, and structured prompt guidance
    - local Playwright layout screenshot check for the sidebar settings
- 2026-07-02 chat image sizing bugfix:
  - Fixed image edit/style generation so the selected source image is resized
    in the browser to the configured output dimensions before submission to
    `/api/image/edits`.
  - This addresses edits saving at the source image size, such as 512 x 384,
    even when the user selected 1024 x 1024.
  - Cache-busted `chat.html` to
    `chat.js?v=token-chat-image-edit-size-20260702`.
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - local Playwright check proving a 64 x 48 uploaded PNG is submitted as a
      1024 x 1024 PNG data URL when 1024 square is selected
- 2026-07-02 chat image bugfix:
  - Fixed generated-image Download so it creates a blob URL and triggers a
    download without leaving `chat.html`.
  - Added a separate open-in-new-tab icon link for generated images.
  - Fixed uploaded PNG/JPG image edits by sending `image_base64` as a data URL
    and `source_filename_prefix`, without an `image.filename` object. The API
    interprets `image.filename` as an existing ComfyUI `/view` reference, which
    caused uploaded files to fail with `HTTP Error 404: Not Found`.
  - Verification:
    - `node --check chat.js`
    - `node tools/site-contract-tests.mjs`
    - local Playwright check for download behavior and upload edit payload
    - live `/api/image/edits` uploaded-base64 payload returned 200 when
      `image.filename` was omitted
- Updated the monitor page counter rendering:
  - `monitor-simple-20260607-token-rates.js`
  - `server-monitor.html`
- The Counters card now uses `vllm.lifetime_counters` when the public API
  provides a populated object. When the API returns no lifetime data, it labels
  the values as current runtime process counters and says lifetime counters are
  not provided by the API.
- Added shared Codex context files for the Token Gen project:
  - `AGENTS.md`
  - `CURRENT_STATE.md`
  - `HANDOFF.md`
- Documented that both Codex CLI sessions should read and update these files.
- Documented the required public API routes and current token-gen API producer
  architecture.
- Documented development responsibilities:
  - Token-Gen Server Codex owns the API producer/runtime side.
  - This PC Codex owns the static website/browser-consumer side.
- Current accepted architecture: website consumes the token-gen server API
  directly; the PC-side Node API proxy is dormant/obsolete unless explicitly
  reintroduced.
- Website should be protected by Cloudflare Access with Google login for:
  `jesse@owenonthenet.com`, `li-zen@owenonthenet.com`,
  `gusulei@gmail.com`.
- Cloudflare Access configuration is pending: Wrangler can read the
  `owenonthenet.com` zone, but Access app endpoints return Cloudflare
  `Authentication error` with the current OAuth token.

## Current Live Status

Fresh route check shows the required API routes are currently returning 200:

- `/api/health`
- `/api/public-status`
- `/.well-known/token-gen-api.json`
- `/api/agent.json`
- `/api/chat/models`
- `/api/web-search/health`

## Current Metrics Diagnosis

The website is not hiding the >25M lifetime counter. The API is not currently
providing it to the public monitor page.

Evidence checked on 2026-06-09:

- `https://token-gen-api.owenonthenet.com/api/public-status` contains current
  process counters under `vllm.runtime_counters` and no populated lifetime
  counter object.
- Token-gen local `http://100.98.87.102:8765/api/public-status` contains
  `vllm.lifetime_counters: {}`.
- Authenticated `/api/vllm` and `/api/usage` return lifetime as `null`.
- Authenticated `/api/storage` reports Owen_Share unavailable and metrics
  storage degraded.
- Token-gen fstab still points `/mnt/owenshare` at
  `//192.168.68.54/Owen_Share`; that host/port is timing out.
- `192.168.68.59:445` is reachable, but the saved Owen_Share credentials fail
  there, so the mount target should be confirmed before changing fstab.

API producer next step: restore the Owen_Share mount or update it to the
confirmed current SMB host for `Owen_Share`, then verify `/api/vllm` returns a
populated `lifetime_counters.total_tokens` and `/api/public-status` forwards
that value.

## Next Steps For Any Codex CLI Session

1. Read `TOKEN_GEN_SOURCE_OF_TRUTH.md`, `AGENTS.md`, `CURRENT_STATE.md`, and
   `HANDOFF.md`.
2. Run `git status --short --branch`.
3. Confirm whether the task belongs to the API producer role or website builder
   role. If the other role owns the fix, update the docs with evidence and hand
   it off instead of papering over the boundary.
4. Re-check live API routes before diagnosing monitor or chat issues:

```bash
for path in /api/health /api/public-status /.well-known/token-gen-api.json /api/agent.json /api/chat/models /api/web-search/health; do
  echo "### $path"
  curl -sS -i --max-time 12 "https://token-gen-api.owenonthenet.com${path}" | sed -n '1,35p'
done
```

5. Update this file before stopping with:
   - files changed
   - commits made
   - live verification output summary
   - remaining broken routes or risks
