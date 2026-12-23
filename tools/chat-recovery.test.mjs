import assert from "node:assert/strict";
import test from "node:test";
import { deliverChatReply, requestChatStream, UnconfirmedReply } from "../chat-transport-options.mjs";

const requestId = "8adef02e-0012-4d85-a290-318eb6955f90";

test("Signed chat recovers a lost acknowledgement or partial body by ID with no second generation", async () => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  for (const phase of ["ack", "body", "EOF", "background"]) {
    let submitted = 0;
    let reads = 0;
    let answer;
    const controller = new AbortController();
    const send = async (url, options) => {
      submitted++;
      assert.equal(url, "/api/private/projects/chat/stream");
      assert.equal(options.headers["x-token-gen-resume"], "1");
      assert.equal(options.headers["idempotency-key"], requestId);
      assert.equal(JSON.parse(options.body).agent.enabled, false);
      if (phase === "ack") throw new TypeError("Load failed");
      return new Response("partial");
    };
    const fetchImpl = async (url, options) => {
      assert.equal(url, "/api/private/jobs/chat/" + requestId);
      assert.equal(options.method || "GET", "GET");
      assert.equal(options.credentials, "include");
      assert.equal(options.headers["x-token-gen-api-version"], "3.0");
      return ++reads === 1 ? Response.json({}, {status:202}) : new Response("complete", {headers:{"content-type":"text/event-stream"}});
    };
    await deliverChatReply({
      requestId, signal: controller.signal, fetchImpl, onReconnect() {},
      submit: signal => requestChatStream({agent:{enabled:false}}, "user", false, send, signal, requestId, true),
      consume: async (response, replay) => {
        answer = await response.text();
        if (replay) return true;
        if (phase === "background") {
          document.hidden = true;
          setTimeout(() => {document.hidden = false; document.dispatchEvent(new Event("visibilitychange"));}, 20);
          throw new DOMException("Aborted", "AbortError");
        }
        if (phase === "body") throw new TypeError("Load failed");
        return false;
      },
    });
    assert.equal(answer, "complete");
    assert.equal(submitted, 1);
    assert.equal(reads, 2);
  }
});

test("Chat respects a terminal model error, expired login, cancellation and a stale view", async () => {
  globalThis.window = new EventTarget();
  globalThis.document = new EventTarget();
  const controller = new AbortController();
  let reads = 0;
  const options = {requestId, signal:controller.signal, onReconnect() {},
    submit: async () => new Response("event"),
    consume: async () => { throw new Error("Model rejected this prompt"); },
    fetchImpl: async () => { reads++; return new Response("expired", {status:410}); }};
  await assert.rejects(deliverChatReply(options), /Model rejected/);
  await assert.rejects(deliverChatReply({...options,submit:async()=>new Response("auth",{status:403})}), UnconfirmedReply);
  assert.equal(reads, 0);
  await assert.rejects(deliverChatReply({...options,submit:null}), /expired or was cancelled/);
  controller.abort();
  await deliverChatReply({...options,submit:null});
  assert.equal(reads, 1);
});
