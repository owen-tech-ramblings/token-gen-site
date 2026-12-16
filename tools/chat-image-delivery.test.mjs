import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../chat.js", import.meta.url), "utf8");
const response = (status, body) => new Response(JSON.stringify(body), { status });
const result = { status: "completed", outputs: [{ url: "/fixture.png" }] };

function harness(fetch, storage = new Map()) {
  const messages = [{role:"user", content:"fixture prompt"}, {id:"assistant-1", role:"assistant"}];
  const ctx = vm.createContext({
    API_BASE: "", JOBS_API_PATH: "/jobs", IMAGE_POLL_INTERVAL_MS: 1,
    AbortController, Headers, TypeError, SyntaxError, setTimeout, clearTimeout, apiFetch: fetch,
    jobState: {available: false}, upsertBackgroundJob() {}, updateSendState() {}, setStatus() {},
    scheduleConversationSave() {}, renderMessages() {}, messages, activeImageAbortController: null,
    els: {input: {focus() {}}}, historyState: {available:true, currentRetention:"30_days"},
    absoluteImageUrl: url => url, outputImageReference: () => null, imageSummary: () => "fixture",
    updateAssistantImageMessage: (index, update) => Object.assign(messages[index], update),
    sessionStorage: {getItem:key => storage.get(key) ?? null,
      setItem:(key,value) => storage.set(key,value), removeItem:key => storage.delete(key)},
  });
  for (const name of ["jobRequest", "createBackgroundJob", "submitImageGeneration"]) {
    vm.runInContext(source.match(new RegExp("async function " + name + "\\([^]*?\\n}"))[0], ctx);
  }
  vm.runInContext(source.slice(source.indexOf("function imageStoppedError("), source.indexOf("function autosizeInput(")), ctx);
  return ctx;
}

test("Image delivery survives dropped reads on both routes without repeating submission", async () => {
  for (const managed of [false, true]) {
    const requests = [];
    const ctx = harness(async (url, options) => {
      requests.push([url, options.method || "GET"]);
      if (requests.length === 1) return response(202, managed ? {job:{id:"job"}} : {prompt_id:"temporary"});
      if (requests.length === 2) throw new TypeError("offline");
      if (requests.length === 3) return response(503, {error:{code:"unavailable"}});
      if (requests.length === 4 && !managed) return response(502, {ok:false, status:"failed", error:"image job status is unavailable"});
      if (requests.length === 5 && !managed) return response(202, {status:"retrying", outputs:[]});
      return response(200, managed ? {job:{id:"job", ...result}} : result);
    });
    ctx.jobState.available = managed;
    ctx.scheduleActiveJobRefresh = () => {};
    ctx.buildImagePayload = () => ({});
    ctx.imageSettings = () => ({samples:1});
    await ctx.generateImageSamplesSequentially("fixture", 1, new AbortController().signal);
    assert.equal(ctx.messages[1].imageOutputs[0].url, "/fixture.png");
    assert.equal(requests.filter(([,method]) => method === "POST").length, 1);
    assert.ok(requests.slice(1).every(([url, method]) => method === "GET" &&
      url === (managed ? "/jobs/job" : "/api/image/history/temporary")));
  }
});

test("Image delivery stops on rejection, provider failure and cancellation", async () => {
  for (const [status, body] of [[403, {}], [200, {status:"failed"}], [200, {ok:false, status:"failed"}]]) {
    let reads = 0;
    const ctx = harness(async () => {
      if (++reads > 1) throw new Error("unexpected second read");
      return response(status, body);
    });
    await assert.rejects(ctx.pollImageGeneration("temporary", new AbortController().signal));
    assert.equal(reads, 1);
  }
  const stop = new AbortController();
  const ctx = harness(async () => { stop.abort(); throw new TypeError("offline"); });
  await assert.rejects(ctx.pollImageGeneration("temporary", stop.signal), {name:"AbortError"});
});

test("Image delivery restores accepted handles only in the matching saved tab conversation", async () => {
  const storage = new Map();
  const fail = () => { throw new Error("unexpected request"); };
  const page = harness(fail, storage);
  const handles = [{promptId:"abc", prompt:"fixture prompt", bytes:"fixture bytes"}, {jobId:"def", promptId:"hidden"}];
  page.rememberImageHandles("assistant-1", handles);
  assert.equal(storage.size, 1);
  const stored = [...storage.values()][0];
  assert.doesNotMatch(stored, /fixture|hidden/);
  const reads = [];
  const reloaded = harness(async (url, options) => {
    assert.equal(options.method || "GET", "GET");
    reads.push(url);
    return response(200, url.startsWith("/jobs") ? {job:{id:"def", ...result}} : result);
  }, storage);
  reloaded.messages[1].id = "other";
  await reloaded.resumeImageDelivery();
  assert.equal(reads.length, 0);
  reloaded.messages[1].id = "assistant-1";
  await reloaded.resumeImageDelivery();
  assert.deepEqual(reads, ["/api/image/history/abc", "/jobs/def"]);
  assert.equal(reloaded.messages[1].imageOutputs.length, 2);
  assert.equal(storage.size, 0);
  page.historyState.currentRetention = "none";
  page.rememberImageHandles("assistant-1", handles);
  assert.equal(storage.size, 0);
});
