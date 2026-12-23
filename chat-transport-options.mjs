import { apiFetch } from "./api-caller-contract.mjs";
const API_BASE = "https://token-gen-api.owenonthenet.com";

export async function requestChatStream(payload, userId, loopback, fetchImpl = fetch, signal = undefined, requestId = undefined, resume = false, conversationId = undefined) {
  const hasProjectMedia = Array.isArray(payload?.project_media) && payload.project_media.length > 0;
  let body = "";
  try {
    body = JSON.stringify(payload);
  } finally {
    delete payload.project_media;
  }
  const mayCreateArtifacts = payload.routing?.mode === "auto" && payload.agent?.enabled !== false;
  const privateStream = resume || hasProjectMedia || mayCreateArtifacts;
  const request = privateStream
    ? ["/api/private/projects/chat/stream", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(resume ? { "x-token-gen-resume": "1" } : {}),
          ...(resume && conversationId ? { "x-token-gen-conversation-id": conversationId } : {}),
          ...(requestId ? { "x-token-gen-request-id": requestId, "idempotency-key": requestId } : {}),
        },
        credentials: "include",
        body,
        ...(signal ? { signal } : {}),
      }]
    : [`${API_BASE}/api/chat/stream`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-token-gen-user": userId,
          "x-token-gen-user-source": loopback ? "local-development" : "cloudflare-access",
          ...(requestId ? { "x-token-gen-request-id": requestId } : {}),
        },
        body,
        ...(signal ? { signal } : {}),
      }];
  try {
    return await apiFetch(request[0], request[1], fetchImpl);
  } finally {
    body = "";
  }
}

// Only the first attempt can submit. A reconnect is an owner-scoped read of
// the original request, including when the POST acknowledgement was lost.
export class UnconfirmedReply extends Error {}

function interrupted(error) {
  return ["AbortError", "NetworkError", "TimeoutError"].includes(error?.name)
    || error instanceof TypeError && /load failed|network|fetch|terminated|stream|connection/i.test(error.message);
}

function waitToRead(delay, signal) {
  return new Promise(resolve => {
    function wake() {
      if (document.hidden && !signal.aborted) return;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
      window.removeEventListener("pageshow", wake);
      signal.removeEventListener("abort", wake);
      resolve();
    }
    const timer = setTimeout(wake, delay);
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    window.addEventListener("pageshow", wake);
    signal.addEventListener("abort", wake);
  });
}

export async function deliverChatReply({ requestId, submit, consume, signal, onReconnect, fetchImpl = fetch }) {
  let misses = 0;
  let delay = 0;
  while (!signal.aborted) {
    const first = submit;
    submit = null;
    const replay = !first;
    if (replay) {
      onReconnect();
      await waitToRead(delay, signal);
      if (signal.aborted) return;
      delay = Math.min(5000, delay ? Math.round(delay * 1.6) : 750);
    }
    const connection = new AbortController();
    const abort = () => connection.abort();
    signal.addEventListener("abort", abort);
    // Safari can restore a suspended page with a reader that never settles.
    // Give a working stream time to make progress before detaching that read.
    let timer;
    const returned = () => {
      if (document.hidden) return;
      clearTimeout(timer);
      timer = setTimeout(abort, 4000);
    };
    const progress = () => clearTimeout(timer);
    if (requestId) {
      document.addEventListener("visibilitychange", returned);
      window.addEventListener("pageshow", returned);
      if (replay) timer = setTimeout(abort, 20000);
    }
    try {
      const response = first ? await first(connection.signal)
        : await apiFetch("/api/private/jobs/chat/" + encodeURIComponent(requestId), {
          credentials: "include", cache: "no-store", signal: connection.signal,
        }, fetchImpl);
      if (signal.aborted || !response) return;
      const type = response.headers.get("content-type") || "";
      if (requestId && [502, 504, 520, 522, 524].includes(response.status)
          && !/application\/json|text\/event-stream/.test(type)) {
        throw new TypeError("Connection interrupted at the gateway.");
      }
      if (requestId && (response.redirected || [401, 403].includes(response.status) || (response.ok && type.includes("text/html")))) {
        throw new UnconfirmedReply("Sign in again to check this reply.");
      }
      if (replay && response.status === 202) {
        misses = 0;
        continue;
      }
      if (requestId && !replay && response.status === 409) continue;
      if (replay && response.status === 404) {
        if (++misses < 4) continue;
        throw new UnconfirmedReply("Token Gen couldn’t confirm this request. It hasn’t been sent again.");
      }
      if (replay && response.status === 410) throw new Error("This reply expired or was cancelled.");
      if (replay && response.ok && !type.includes("text/event-stream")) {
        throw new UnconfirmedReply("Token Gen didn’t return a reply stream. Check the reply again.");
      }
      const complete = await consume(response, replay, progress);
      if (complete || signal.aborted) return;
      throw new TypeError("The stream ended before the answer was complete.");
    } catch (error) {
      if (signal.aborted) return;
      if (!requestId || (!connection.signal.aborted && !interrupted(error))) throw error;
      if (replay && ++misses >= 6) {
        throw new UnconfirmedReply("The connection was interrupted. Check for the original reply when you’re back online.");
      }
    } finally {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", returned);
      window.removeEventListener("pageshow", returned);
      signal.removeEventListener("abort", abort);
    }
  }
}
