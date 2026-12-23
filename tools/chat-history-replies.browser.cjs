// Exercise the real chat entrypoint with no network egress or model calls.
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const site = "https://token-gen.owenonthenet.com";
const root = path.resolve(__dirname, "..");
const message = (role, content, extra={}) => ({role, content, id:randomUUID(), ...extra});
const ask = content => message("user",content);
const answer = (content,extra) => message("assistant",content,extra);
const chat = (title,messages,extra={}) => ({
  title, id:randomUUID(), messages, message_count:messages.length, retention:"30_days", version:randomUUID(),
  created_at:"2026-12-20T11:00:00Z", updated_at:"2026-12-20T11:00:01Z", ...extra,
});
const source = {query:"Schedule",sources:[{index:1,title:"Calendar",url:"https://example.org/calendar"}]};
const picture = {url:"/api/image/view?filename=paper.png",filename:"paper.png",prompt:"An origami bird"};
const project = {name:"Calendar",id:randomUUID(),version:"1"};
const full = chat("Complete",[
  ask("First question"),answer("First saved reply",{web_context:source}),
  ask("Follow-up"),answer("Item | Count\n--- | ---\nTea | 2",{images:[picture],project_context:{project_id:project.id,project_name:project.name,passages:[]}}),
],{project_id:project.id,project_name:project.name});
const bare = chat("No assistant",[ask("Original question")]);
const empty = chat("Older blank",[ask("Earlier question"),answer(""),ask("Next question"),answer("Later answer")]);
const media = chat("Image only",[ask("Image request"),answer("",{images:[picture]})]);
const expired = chat("Expired replay",[ask("Expired question"),answer("",{id:"reply-"+randomUUID()})]);
const raced = chat("Saved elsewhere",[ask("Interrupted question"),answer("",{id:"reply-"+randomUUID()})]);
const stale = chat("Wrong detail",[ask("Wrong question")]);
const records=[full,bare,empty,media,expired,raced,stale];
const original = JSON.stringify(records);
const assertComplete=async page=>{
  assert.deepEqual(await page.locator("#chatThread .chat-content").allTextContents(),
    ["First question","First saved reply","Follow-up","ItemCountTea2"]);
  assert.equal(await page.locator("#chatThread tbody tr").count(),1);
  assert.equal(await page.locator("#chatThread .chat-image-results img").count(),1);
  assert.equal(await page.locator('#chatThread a[href="https://example.org/calendar"]').count(),1);
  assert.equal(await page.locator("#chatThread .chat-project-context").count(),1);
};
async function verify(browser,options) {
  const page=await browser.newPage(options);
  page.setDefaultTimeout(5500);
  const writes=[],generations=[],errors=[],reads=[];
  let otherTab=false, submitted=false, appendPhase=false, serverCopy;
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",async route=>{
    const req=route.request(),{origin,pathname}=new URL(req.url());
    if(origin===site && /^\/[\w.-]+\.(?:html|m?js|css)$/.test(pathname)) {
      const contentType=pathname.endsWith("css")?"text/css":pathname.endsWith("js")?"text/javascript":"text/html";
      return route.fulfill({contentType,body:fs.readFileSync(path.join(root,pathname.slice(1)))});
    }
    if(!pathname.startsWith("/api/"))return route.fulfill({status:204});
    let data={ok:true};
    if(pathname.endsWith("/agent.json"))data.capabilities={chat_resume:true,chat_history_completion:true};
    if(pathname.endsWith("/chat/models"))data.data={data:[{id:"fixture"}]};
    if(pathname.endsWith("/projects"))data.projects=[project];
    if(pathname.endsWith("/"+project.id))data.project=project;
    if(pathname.endsWith("/documents"))data.documents=[];
    if(pathname.endsWith("/jobs"))data.jobs=[];
    if(pathname.endsWith("/chat/stream")){
      generations.push(req.method());
      assert.equal(req.headers()["x-token-gen-conversation-id"],serverCopy.id);
      assert.equal(serverCopy.messages.at(-1).id,"reply-"+req.headers()["x-token-gen-request-id"]);
      assert.equal(serverCopy.messages.at(-1).content,"");
      const delta={choices:[{delta:{content:"Stream answer"}}]};
      if (appendPhase) {
        // Here the browser writes first. The replacement uses a revised
        // source list from the gateway, including the source it added.
        const revised={...source,sources:[...source.sources,
          {index:2,title:"Revised dates",url:"https://example.org/revised"}]};
        const events=[
          {type:"web_context",data:source},
          {choices:[{delta:{content:"Superseded draft"}}]},
          {type:"web_context_update",data:revised},
          {type:"response_replacement",content:"Last answer"},
        ];
        const body=events.map(event=>"data: "+JSON.stringify(event)+"\n\n").join("")+"data: [DONE]\n\n";
        return route.fulfill({contentType:"text/event-stream",body});
      }
      // Server finishes before the tab saves and a second client adds a turn.
      serverCopy.version=randomUUID();
      serverCopy.messages.at(-1).content="Stream answer";
      serverCopy.messages.at(-1).citations=[{index:1,title:"Saved link",url:"https://example.org/verified"}];
      serverCopy.messages.push(ask("Another client"),answer("Newer answer"));
      serverCopy.message_count=serverCopy.messages.length;
      return route.fulfill({contentType:"text/event-stream",body:"data: "+JSON.stringify(delta)+"\n\ndata: [DONE]\n\n"});
    }
    if(pathname.endsWith("/conversations/preferences")) {
      assert.equal(req.postDataJSON().retention,"forever");
      serverCopy.version=randomUUID();
      return route.fulfill({json:{ok:true}});
    }
    if(pathname.includes("/conversations") && !pathname.endsWith("/client-errors")) {
      if(req.method()!=="GET")writes.push(req.method());
      assert.equal(req.headers()["x-token-gen-api-version"],"3.0");
      if(submitted && pathname.endsWith("/"+bare.id)) {
        if(req.method()==="PUT") {
          if(serverCopy) {
            if(req.headers()["if-match"]!==serverCopy.version) {
              return route.fulfill({status:409,json:{error:{code:"version_conflict"}}});
            }
            if (appendPhase) {
              const body=req.postDataJSON();
              assert.equal(body.messages.length,7);
              assert.equal(body.messages[4].content,"Newer answer");
              assert.equal(body.messages[5].content,"Another follow-up");
              if (!body.messages[6].content) {
                assert.deepEqual(Object.keys(body),["messages"]);
                assert.equal(body.messages[2].citations[0].title,"Saved link");
              }
              serverCopy={...serverCopy,...body,message_count:7,version:randomUUID()};
              return route.fulfill({json:{ok:true,conversation:serverCopy}});
            }
            assert.deepEqual(req.postDataJSON(),{retention:"forever"});
            serverCopy.retention="forever";
            serverCopy.version=randomUUID();
            return route.fulfill({json:{ok:true,conversation:serverCopy}});
          }
          const body=req.postDataJSON();
          assert.equal(req.headers()["if-match"],bare.version);
          serverCopy={...body,id:bare.id,version:randomUUID(),message_count:body.messages.length};
        }
        return route.fulfill({json:{ok:true,conversation:serverCopy}});
      }
      if(pathname.endsWith("/conversations")) {
        data.preferences={retention:"30_days"};
        data.conversations=records.map(({messages,...summary})=>summary);
      } else {
        const item=records.find(c=>pathname.endsWith("/"+c.id));
        reads.push(item.title);
        data.conversation=structuredClone(item);
        if(item===stale)data.conversation.messages=[];
        if(item===raced && otherTab){
          data.conversation.version="newer";
          data.conversation.messages[1].content="Authoritative reply";
          data.conversation.messages.push(ask("A later question"),answer("A later reply"));
          data.conversation.message_count=4;
        }
      }
    }
    if(pathname.includes("/jobs/chat/")){
      if(pathname.endsWith(raced.messages[1].id.slice(6)))otherTab=true;
      return route.fulfill({status:410,json:{error:{code:"chat_gone"}}});
    }
    return route.fulfill({json:data});
  });
  await page.goto(site+"/chat.html");
  const open=async item=>{
    await page.locator('[data-history-open="'+item.id+'"]').evaluate(b=>b.click());
    await page.waitForFunction(id=>document.querySelector(".chat-history-item.is-current [data-history-open]")?.dataset.historyOpen===id,item.id);
  };
  await open(full);
  await assertComplete(page);
  await open(media);
  assert.equal(await page.locator(".chat-image-results img").count(),1);
  assert.equal(await page.locator("[data-history-gap]").count(),0);
  await open(bare);
  const gapCounts=[await page.locator("[data-history-gap]").count()];
  await open(empty);
  gapCounts.push(await page.locator("[data-history-gap]").count());
  assert.equal(await page.getByText("Later answer",{exact:true}).count(),1);
  await open(expired);
  await page.waitForFunction(()=>!document.querySelector("#chatInput").disabled);
  await page.locator("#chatClear").evaluate(b=>b.click());
  await page.waitForFunction(()=>!document.querySelector("#chatThread .chat-message-user"));
  await open(raced);
  await page.waitForFunction(()=>!document.querySelector("#chatInput").disabled);
  const found=await page.locator("#chatThread .chat-content").allTextContents();
  console.log("Gaps, writes, recovered turns, model submissions",gapCounts,writes,found.length,generations.length);
  assert.deepEqual(writes,[]);
  assert.deepEqual(gapCounts,[1,1]);
  assert.deepEqual(found,["Interrupted question","Authoritative reply","A later question","A later reply"]);
  await page.locator('[data-history-open="'+stale.id+'"]').evaluate(b=>b.click());
  await page.getByText("Could not open chat",{exact:true}).waitFor();
  assert.equal(await page.getByText("A later reply",{exact:true}).count(),1);
  await open(full);
  await assertComplete(page);
  assert.deepEqual(writes,[]);
  assert.deepEqual(generations,[]);
  assert.deepEqual(errors,[]);
  assert.equal(JSON.stringify(records),original);
  await open(bare);
  submitted=true;
  await page.locator('[data-chat-mode="chat"]').click();
  await page.locator("#chatInput").fill("New question");
  await page.locator("#chatSend").click();
  await page.getByText("Newer answer",{exact:true}).waitFor();
  assert.equal(await page.locator('#chatThread a[href="https://example.org/verified"]').count(),1);
  assert.equal(await page.getByText("Stream answer",{exact:true}).count(),1);
  assert.deepEqual(writes,["PUT","PUT"]);
  assert.deepEqual(generations,["POST"]);
  await page.reload();
  await open(bare);
  assert.deepEqual(await page.locator("#chatThread .chat-content").allTextContents(),
    ["Original question","New question","Stream answer","Another client","Newer answer"]);
  assert.equal(await page.locator('#chatThread a[href="https://example.org/verified"]').count(),1);
  assert.deepEqual(writes,["PUT","PUT"]);
  assert.deepEqual(generations,["POST"]);
  assert.deepEqual(errors,[]);
  const savedTurn = check => page.waitForResponse(response =>
    response.url().endsWith("/conversations/"+bare.id) && response.request().method()==="PUT"
    && response.ok() && check(response.request().postDataJSON()));
  const savedPreference = savedTurn(body=>body.retention==="forever" && !body.messages);
  await page.locator("#chatHistoryRetention").evaluate(select=>{
    select.value="forever";
    select.dispatchEvent(new Event("change",{bubbles:true}));
  });
  await savedPreference;
  await page.waitForFunction(()=>document.querySelector("#chatHistoryStatus").textContent==="Saved");
  assert.equal(serverCopy.retention,"forever");
  assert.equal(serverCopy.messages.length,5);
  assert.deepEqual(writes,["PUT","PUT","PUT","PUT"]);
  assert.deepEqual(generations,["POST"]);
  // The server stored the exact prefix, but the tab missed its new ETag.
  serverCopy.version=randomUUID();
  appendPhase=true;
  await page.locator('[data-chat-mode="chat"]').click();
  await page.locator("#chatInput").fill("Another follow-up");
  const savedReplacement = savedTurn(body=>body.messages?.at(-1).content==="Last answer");
  await page.locator("#chatSend").click();
  await savedReplacement;
  await page.getByText("Last answer",{exact:true}).waitFor();
  await page.waitForFunction(()=>document.querySelector("#chatHistoryStatus").textContent==="Saved");
  assert.equal(serverCopy.messages.at(-1).content,"Last answer");
  assert.deepEqual(serverCopy.messages.at(-1).web_context.sources.map(item=>item.url),
    ["https://example.org/calendar","https://example.org/revised"]);
  await page.reload();
  await open(bare);
  assert.equal(await page.getByText("Last answer",{exact:true}).count(),1);
  assert.equal(await page.getByText("Superseded draft",{exact:true}).count(),0);
  for(const path of ["verified","calendar","revised"]) {
    assert.equal(await page.locator('#chatThread a[href="https://example.org/'+path+'"]').count(),1);
  }
  assert.equal(serverCopy.retention,"forever");
  assert.deepEqual(writes,Array(7).fill("PUT"));
  assert.deepEqual(generations,["POST","POST"]);
  assert.deepEqual(errors,[]);
  console.log("History passed",options.viewport.width,"px",reads.length,"fixture detail reads, two intentional sends, no fork");
  await page.close();
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const opts of [{viewport:{width:1365,height:900}},devices["iPhone 13"]])await verify(browser,opts);}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
