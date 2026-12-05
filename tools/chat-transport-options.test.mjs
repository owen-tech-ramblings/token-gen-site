import assert from "node:assert/strict";
import test from "node:test";
import { apiFetch, nativeMediaUrl } from "../api-caller-contract.mjs";
import worker from "../cloudflare/private-api-bridge/worker.js";
import { mediaResult, privateResultUrl } from "../chat-media-results.mjs";

async function loadTransport() {
  return import("../chat-transport-options.mjs");
}

test("Auto and project streams share signed transport and generated files use the owner-scoped jobs route", async () => {
  const { requestChatStream } = await loadTransport();
  const origin = "https://token-gen.owenonthenet.com";
  const videoId = "a".repeat(32);
  const requests = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    requests.push({url: String(url), init});
    return new Response("ok");
  };
  try {
    for (const payload of [{routing: {mode: "auto"}}, {project_media: [{reference: "opaque"}]}]) {
      const fetchBridge = async (url, options) => {
        assert.equal(url, "/api/private/projects/chat/stream");
        assert.equal(options.credentials, "include");
        assert.equal(options.headers["x-token-gen-user"], undefined);
        const headers = { ...options.headers, "Cf-Access-Jwt-Assertion": "signed-user" };
        return worker.fetch(new Request(origin + url, {...options, headers}));
      };
      await requestChatStream(payload, "browser-label", false, fetchBridge, undefined, "turn-1");
      const {url, init} = requests.at(-1);
      assert.equal(url, "https://token-gen-api.owenonthenet.com/api/projects/chat/stream");
      assert.equal(init.headers.get("x-token-gen-site-access-jwt"), "signed-user");
      assert.equal(init.headers.get("idempotency-key"), "turn-1");
      assert.equal(init.headers.get("x-token-gen-api-version"), "3.0");
      assert.equal("project_media" in payload, false);
    }
    const routes = [
      "/api/image/history/image-1", "/api/image/view?filename=one.png",
      "/api/tts/generations/local:voice-1/audio", `/api/video/generations/${videoId}/content?format=delivery`,
      `/api/3d/generations/${videoId}/content?format=glb`, "/api/artifacts/01234567-89ab-cdef-0123-456789abcdef/content"
    ];
    for (const apiPath of routes) {
      const endpoint = origin + privateResultUrl(apiPath);
      const headers = {"Cf-Access-Jwt-Assertion": "signed-user", Range: "bytes=0-9"};
      assert.equal((await worker.fetch(new Request(endpoint, {headers}))).status, 200);
      assert.equal(requests.at(-1).init.headers.get("range"), "bytes=0-9");
      assert.equal(requests.at(-1).init.headers.get("x-token-gen-api-version"), "3.0");
      assert.equal(requests.at(-1).url, "https://token-gen-api.owenonthenet.com/api/jobs/media-results/" + apiPath.slice("/api/".length));
      assert.equal(requests.at(-1).init.method, "GET");
      assert.equal((await worker.fetch(new Request(endpoint))).status, 401);
    }
    assert.equal(privateResultUrl("/api/tts/generations/local%3Avoice-1/audio?artifact=original"), "/api/private/v3.0/jobs/media-results/tts/generations/local:voice-1/audio?artifact=original");
    const access = {"Cf-Access-Jwt-Assertion": "signed-user"};
    for (const previous of [undefined, "2.0"]) {
      const headers = new Headers(access);
      if (previous !== undefined) headers.set("X-Token-Gen-API-Version", previous);
      await worker.fetch(new Request(origin + "/api/private/jobs/media-results/image/view", {headers}));
      assert.equal(requests.at(-1).init.headers.get("x-token-gen-api-version"), previous ?? null);
    }
    const asset = "/api/conversations/assets/01234567-89ab-cdef-0123-456789abcdef";
    for (const path of [asset, "/api/image/view?filename=fixture.png"]) {
      const url = nativeMediaUrl("https://token-gen-api.owenonthenet.com" + path);
      await worker.fetch(new Request(origin + url, {method: "HEAD", headers: access}));
      assert.equal(requests.at(-1).url, "https://token-gen-api.owenonthenet.com" + path);
      assert.equal(requests.at(-1).init.method, "HEAD");
      assert.equal(requests.at(-1).init.headers.get("x-token-gen-api-version"), "3.0");
      assert.equal((await worker.fetch(new Request(origin + url, {
        headers: {...access, "X-Token-Gen-API-Version": "2.0"},
      }))).status, 409);
      assert.equal((await worker.fetch(new Request(origin + url, {method: "POST", headers: access}))).status, 404);
    }
    assert.equal(nativeMediaUrl("https://example.com/api/image/view"), "https://example.com/api/image/view");
    await apiFetch("https://example.com/image", {headers: {Range: "bytes=0-3"}}, async (_url, init) => {
      assert.equal(new Headers(init.headers).get("x-token-gen-api-version"), null);
    });
    assert.equal(privateResultUrl("https://example.com/api/image/view"), "");
    assert.equal(privateResultUrl(`/api/video/generations/${videoId}/cancel`), "");
    const exporting = mediaResult({job: {status: "IN_PROGRESS", artifacts: {glb: {content_url: routes[4]}}}});
    assert.equal(exporting.done, false);
    assert.deepEqual(exporting.files.map(item => item.label), ["glb"]);
    const result = mediaResult({job: {status: "COMPLETED", artifacts: {
      glb: {content_url: routes[4]}, stl: {content_url: routes[4].replace("glb", "stl")},
    }}});
    assert.deepEqual(result.files.map(item => item.label), ["glb", "stl"]);
    assert.equal(result.done, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("project media selects private credentials without browser identity and clears after success", async () => {
  const { requestChatStream } = await loadTransport();
  const payload = { project_media: [{ type: "image", reference: "opaque", label: "chart" }] };
  let request;
  await requestChatStream(payload, "browser-user", false, async (url, options) => {
    request = { url, options };
    return new Response("stream");
  });
  assert.equal(request.url, "/api/private/projects/chat/stream");
  assert.equal(request.options.credentials, "include");
  assert.deepEqual(request.options.headers, { "content-type": "application/json", "x-token-gen-api-version": "3.0" });
  assert.match(request.options.body, /opaque/);
  assert.equal("project_media" in payload, false);
});

test("ordinary chat retains its exact public transport and cleanup runs after a thrown fetch", async () => {
  const { requestChatStream } = await loadTransport();
  const publicPayload = { messages: [] };
  let request;
  await requestChatStream(publicPayload, "browser-user", true, async (url, options) => {
    request = { url, options };
    return new Response("stream");
  });
  assert.equal(request.url, "https://token-gen-api.owenonthenet.com/api/chat/stream");
  assert.deepEqual(request.options.headers, {
    "content-type": "application/json",
    "x-token-gen-api-version": "3.0",
    "x-token-gen-user": "browser-user",
    "x-token-gen-user-source": "local-development",
  });

  const privatePayload = { project_media: [{ type: "image", reference: "opaque", label: "chart" }] };
  await assert.rejects(
    requestChatStream(privatePayload, "browser-user", false, async () => { throw new Error("network down"); }),
    /network down/,
  );
  assert.equal("project_media" in privatePayload, false);
});

test("chat transport forwards the per-send cancellation signal", async () => {
  const { requestChatStream } = await loadTransport();
  const controller = new AbortController();
  let request;
  await requestChatStream({ messages: [] }, "browser-user", false, async (url, options) => {
    request = { url, options };
    return new Response("stream");
  }, controller.signal);
  assert.equal(request.options.signal, controller.signal);
});
