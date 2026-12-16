import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { apiFetch } from "../api-caller-contract.mjs";

const source = readFileSync(new URL("../chat.js", import.meta.url), "utf8");

function historyPage(fetch) {
  const historyState = { available: false, loading: false, currentRetention: "30_days", conversations: [] };
  const els = { historyStatus: { dataset: {} }, historyList: {}, historyCount: {}, historyRetention: {} };
  const ctx = vm.createContext({
    historyState, els, Headers, FormData, apiFetch: (url, init) => apiFetch(url, init, fetch),
    HISTORY_API_PATH: "/api/private/conversations",
    currentMessages: () => [], escapeHtml: String,
    AbortSignal: { timeout(ms) {
      assert.ok(ms > 0 && ms <= 30000);
      const controller = new AbortController();
      setTimeout(() => controller.abort(), 5);
      return controller.signal;
    } },
  });
  for (const match of source.matchAll(/^(?:async )?function (?:historyRequest|readHistory|loadConversationHistory|setHistoryStatus|renderConversationHistory|updateHistoryControls|historyTimeLabel)\([^]*?^}/gm)) {
    vm.runInContext(match[0], ctx);
  }
  return ctx;
}

test("History stops waiting for stalled headers or body and retries only the signed list read", async () => {
  for (const phase of ["headers", "body"]) {
    const requests = [];
    const page = historyPage(async (url, options) => {
      requests.push([url, options.method || "GET", options.credentials, options.headers["x-token-gen-api-version"]]);
      if (requests.length === 1) {
        const stall = () => new Promise((resolve, reject) => {
          options.signal?.addEventListener("abort", () => reject(options.signal.reason));
        });
        return phase === "headers" ? stall() : { ok: true, status: 200, text: stall };
      }
      return Response.json({ ok: true, preferences: { retention: "none" },
        conversations: Array.from({ length: 120 }, (_, i) => ({ id: String(i), title: "Saved " + i })) });
    });
    const pending = page.loadConversationHistory();
    assert.match(page.els.historyList.innerHTML, /Loading chats/);
    await Promise.all([pending, page.loadConversationHistory()]);
    assert.equal(page.historyState.loading, false);
    assert.equal(page.historyState.available, false);
    assert.match(page.els.historyList.innerHTML, /Retry loading chats/);
    assert.equal(requests.length, 1);
    await page.loadConversationHistory();
    assert.equal(page.els.historyCount.textContent, "120");
    assert.match(page.els.historyList.innerHTML, /Saved 119/);
    assert.equal(page.els.historyRetention.value, "none");
    assert.deepEqual(requests, Array(2).fill(["/api/private/conversations", "GET", "include", "3.0"]));
  }
});

test("A history retry keeps a tab-only conversation private and distinguishes errors from an empty account", async () => {
  const replies = [new Response("Forbidden", {status: 403}), new Response("<html>Login</html>"),
    Response.json({ok: true, conversations: [], preferences: {retention: "forever"}})];
  const page = historyPage(async () => replies.shift());
  page.currentMessages = () => [{role: "user", content: "tab only"}];
  page.historyState.currentRetention = "30_days";
  for (let i = 0; i < 2; i++) {
    await page.loadConversationHistory();
    assert.equal(page.historyState.available, false);
    assert.match(page.els.historyList.innerHTML, /Retry loading chats/);
  }
  await page.loadConversationHistory();
  assert.equal(page.historyState.available, true);
  assert.match(page.els.historyList.innerHTML, /Your saved chats will appear here/);
  assert.equal(page.historyState.currentRetention, "none");
  assert.equal(page.els.historyStatus.textContent, "Not saved");
});
