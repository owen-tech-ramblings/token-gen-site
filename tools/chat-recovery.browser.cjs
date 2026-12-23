// Run with node tools/chat-recovery.browser.cjs. All traffic is intercepted.
// Use ENGINE=webkit where the Playwright WebKit browser is installed.
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const sample = "Channel by channel\n\n| Channel | Official programmatic access | Practical route | |---|---|---| | Spotify | None for analytics | Spotify for Artists dashboard → CSV export | | Apple Music | ✅ Music Analytics API | API with generated keys | | Apple Podcasts | ❓ Not covered in my sources | Verify directly; assume CSV for now | | Amazon Music/Audible | ❓ Not covered in my sources | Verify directly; assume CSV for now | | Instagram | Native: Meta Business Suite | Aggregator or manual | | X | Native: X Analytics | Aggregator (Typefully is X-specific) or manual | | YouTube | Native: YouTube Studio | Aggregator or manual | | Website | ❓ Not covered | Likely GA4 or similar — verify |\n\nSpotify is the hard one";
const site = "https://token-gen.owenonthenet.com";
const frame = content => "data: " + JSON.stringify({choices:[{delta:{content}}]}) + "\n\n";
const done = "data: [DONE]\n\n";
const completed = frame(sample) + done;
const settings = [
  {viewport:{width:1365,height:900}},
  {...devices["iPhone 13"], deviceScaleFactor:1},
];

async function verify(browser, options) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(10000);
  const errors = [], posts = [], reads = [];
  let saved, version = 0, blocked = false, cancellations = 0, stalledSave = false;
  const conversationId = "9df783db-3a7e-4ee7-be08-27daaaff0b87";
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", async route => {
    const request = route.request();
    const {origin, pathname} = new URL(request.url());
    if (origin === site && /^\/[\w.-]+\.(?:html|m?js|css)$/.test(pathname)) {
      const contentType = pathname.endsWith("css") ? "text/css" : pathname.endsWith("js") ? "text/javascript" : "text/html";
      return route.fulfill({contentType, body: fs.readFileSync(path.join(root, pathname.slice(1)))});
    }
    if (!pathname.startsWith("/api/")) return route.fulfill({status:204});
    const h = request.headers();
    let data = {ok:true};
    if (pathname.endsWith("/agent.json")) data.capabilities = {chat_resume:true};
    if (pathname.endsWith("/chat/models")) data.data = {data:[{id:"fixture"}]};
    if (pathname.endsWith("/web-search/health")) data.data = {available:true,research_available:true};
    if (pathname.endsWith("/projects")) data.projects = [];
    if (pathname.endsWith("/jobs")) data.jobs = [];
    if (pathname.includes("/conversations") && !pathname.endsWith("client-errors")) {
      if (request.method() !== "GET") {
        if (saved) assert.equal(request.method(), "PUT");
        saved = {...request.postDataJSON(), id:conversationId,version:String(++version)};
      }
      if (pathname.endsWith("/conversations") && request.method()==="GET") {
        data.preferences = {retention:"30_days"};
        data.conversations = saved ? [saved] : [];
      } else data.conversation = saved;
    }
    if (pathname.endsWith("/chat/stream")) {
      const id = h["x-token-gen-request-id"];
      assert.equal(pathname, "/api/private/projects/chat/stream");
      assert.equal(h["x-token-gen-resume"], "1");
      assert.equal(h["idempotency-key"],id);
      if (!stalledSave) {
        assert.equal(saved.messages.at(-1).id, "reply-"+id);
        assert.equal(saved.messages.at(-1).content, "");
      }
      posts.push(id);
      return route.fulfill({contentType:"text/event-stream",body:completed});
    }
    if (pathname.includes("/jobs/chat/")) {
      assert.equal(h["x-token-gen-api-version"],"3.0");
      assert.equal(pathname,"/api/private/jobs/chat/"+posts.at(-1));
      if (request.method()==="DELETE") {
        cancellations++;
        return route.fulfill({status:204});
      }
      assert.equal(request.method(),"GET");
      reads.push(posts.at(-1));
      if (reads.length===1 || blocked) return route.fulfill({status:202,json:{status:"running"}});
      return route.fulfill({contentType:"text/event-stream",body:completed});
    }
    return route.fulfill({json:data});
  });
  await page.addInitScript(() => {
    const real = window.fetch;
    let hidden = false;
    Object.defineProperty(document,"hidden",{get:()=>hidden});
    window.visibility = value => {hidden=value;document.dispatchEvent(new Event("visibilitychange"));};
    window.fetch = async (url, options) => {
      const response = await real(url,options);
      if (!String(url).endsWith("/chat/stream") || window.normal) return response;
      return new Response(new ReadableStream({
        start(c) {
          window.loseConnection=()=>c.error(new TypeError("Load failed"));
          options.signal.addEventListener("abort",()=>c.error(options.signal.reason));
          c.enqueue(new TextEncoder().encode("data: "+JSON.stringify({choices:[{delta:{content:"partial"}}]})+"\n\n"));
        }
      }),{headers:response.headers});
    };
  });
  const turn = async question => {
    await page.locator("#chatInput").fill(question);
    await page.locator("#chatSend").click();
  };
  const waitSave = async count => {
    await page.waitForFunction(() => !document.querySelector("#chatInput").disabled);
    await page.waitForFunction(() => document.querySelector("#chatHistoryStatus").textContent==="Saved");
    assert.equal(saved.messages.length, count*2);
    assert.equal(saved.messages.at(-1).content,sample);
    assert.equal(posts.length,count);
    assert.equal(new Set(posts).size,count);
  };
  await page.goto(site+"/chat.html");
  await page.waitForFunction(()=>document.querySelector("#chatHistoryStatus").textContent.includes("ready"));
  await turn("Compare the channels");
  await page.getByText("partial",{exact:true}).waitFor();
  await page.evaluate(()=>{window.visibility(true);window.loseConnection()});
  await page.waitForFunction(()=>document.querySelector("#chatStatus").textContent.includes("original reply"));
  await page.evaluate(()=>{window.visibility(false);window.dispatchEvent(new Event("pageshow"))});
  await page.locator("tbody tr").last().waitFor();
  await waitSave(1);
  assert.equal(reads.length,2);
  assert.equal(await page.locator("tbody tr").count(),8);
  assert.deepEqual(await page.locator("tbody td").allTextContents(),sample.split("\n\n")[1].split("| |").slice(2).flatMap(row=>row.split("|").map(v=>v.trim()).filter(Boolean)));
  const sizes = await page.locator(".chat-table-scroll").evaluate(t=>[t.scrollWidth,t.clientWidth,document.documentElement.scrollWidth,innerWidth]);
  assert(sizes[2]<=sizes[3]);
  if(options.isMobile) assert(sizes[0]>sizes[1]);
  if (process.env.CHECK_DIR) await page.screenshot({path:path.join(process.env.CHECK_DIR,"table-"+options.viewport.width+".png")});
  await page.locator('[data-chat-mode="chat"]').click();
  await turn("Try a reload");
  await page.getByText("partial",{exact:true}).waitFor();
  await page.reload();
  await page.locator(".chat-table-scroll").nth(1).waitFor();
  await waitSave(2);
  assert.equal(reads.length,3);
  await page.evaluate(()=>{window.normal=true});
  await turn("Foreground");
  await page.locator(".chat-table-scroll").nth(2).waitFor();
  await waitSave(3);
  assert.equal(reads.length,3);
  blocked=true;
  await page.evaluate(()=>{window.normal=false});
  await turn("Switch views");
  await page.getByText("partial",{exact:true}).waitFor();
  await page.evaluate(()=>{window.visibility(true);window.loseConnection();window.visibility(false)});
  await page.waitForFunction(()=>document.querySelector("#chatStatus").textContent.includes("original reply"));
  await page.locator("#chatClear").evaluate(b=>b.click());
  await page.waitForFunction(()=>!document.querySelector(".chat-message-user"));
  blocked=false;
  await page.locator("[data-history-open]").first().evaluate(b=>b.click());
  await page.locator(".chat-table-scroll").nth(3).waitFor();
  await waitSave(4);
  await turn("Leave the stream suspended");
  await page.getByText("partial",{exact:true}).waitFor();
  await page.evaluate(()=>{window.visibility(true);window.visibility(false)});
  await page.locator(".chat-table-scroll").nth(4).waitFor();
  await waitSave(5);
  assert.equal(cancellations,0);
  await turn("Cancel this answer");
  await page.getByText("partial",{exact:true}).waitFor();
  await page.getByRole("button", {name:"Stop reply"}).click();
  await page.getByText("Reply stopped.", {exact:true}).waitFor();
  assert.equal(cancellations,1);
  assert.equal(posts.length,6);
  await page.waitForFunction(()=>document.querySelector("#chatHistoryStatus").textContent==="Saved");
  // A hanging save must not prevent the chat POST or cause a second write
  // after a lost acknowledgement. Exercise both headers and response body.
  stalledSave = true;
  await page.locator('[data-chat-mode="chat"]').click();
  await page.evaluate(body=>{
    window.normal=true;
    window.stalledWrites=0;
    const real = window.fetch, timeout = AbortSignal.timeout.bind(AbortSignal);
    AbortSignal.timeout = ms => timeout(ms <= 8000 ? 60 : ms);
    window.fetch = async (url, options) => {
      if (!String(url).includes("/conversations") || options?.method !== "PUT") return real(url,options);
      window.stalledWrites++;
      const stall = () => new Promise((_, reject)=>options.signal?.addEventListener("abort",()=>reject(options.signal.reason)));
      return body ? {status:200,ok:true,text:stall} : stall();
    };
  },!!options.isMobile);
  await turn("History write is stalled");
  await page.locator(".chat-table-scroll").nth(5).waitFor({timeout:3000});
  await page.waitForFunction(()=>!document.querySelector("#chatInput").disabled);
  assert.equal(await page.locator("#chatHistoryStatus").textContent(),"Save unavailable");
  assert.equal(await page.locator("[data-history-retry]").count(),1);
  assert.equal(await page.evaluate(()=>window.stalledWrites),1);
  assert.equal(posts.length,7);
  assert.equal(new Set(posts).size,7);
  assert.deepEqual(errors,[]);
  assert.equal(await page.getByText(/Request failed|Load failed|partial/).count(),0);
  console.log(options.viewport.width,"passed",posts.length,"submissions",reads.length,"signed reads. Table and page widths",sizes);
  await page.close();
}
(async()=>{
  const browser=await (process.env.ENGINE==="webkit"?webkit:chromium).launch({headless:true});
  try { for(const options of settings) await verify(browser,options); }
  finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
