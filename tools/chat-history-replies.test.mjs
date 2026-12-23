import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { checkConversation, hasHistoryGap, pendingReplyId, reconcileReply, savedReplyTarget } from "../chat-history-replies.mjs";
import { requestChatStream } from "../chat-transport-options.mjs";
import bridge from "../cloudflare/private-api-bridge/worker.js";

function fixture(){
  const id = randomUUID();
  const question = {id:randomUUID(),role:"user",content:"First question"};
  const pending = {id:"reply-"+id,role:"assistant",content:""};
  const record = {id:randomUUID(),version:randomUUID(),retention:"30_days",messages:[question,pending],message_count:2};
  return {id,question,pending,record};
}

test("Saved history validates the selected detail and distinguishes unanswered, pending and media turns",()=>{
  const {id,question,pending,record}=fixture();
  assert.equal(checkConversation(record,record.id),record);
  assert.throws(()=>checkConversation(record,randomUUID()));
  assert.throws(()=>checkConversation({...record,messages:[question]},record.id));
  assert.throws(()=>checkConversation({...record,message_count:undefined},record.id,{version:record.version,message_count:4}));
  assert.equal(hasHistoryGap(question),true);
  assert.equal(hasHistoryGap(question,pending),false);
  assert.equal(hasHistoryGap({...pending,id:randomUUID()}),true);
  assert.equal(hasHistoryGap(pending),false);
  assert.equal(pendingReplyId(pending),id);
  for(const extra of [{images:[{}]},{image:{}},{artifacts:[{}]},{content:"Saved answer"}]){
    assert.equal(hasHistoryGap({...pending,...extra}),false);
    assert.equal(pendingReplyId({...pending,...extra}),undefined);
  }
});

test("Saved history binds a signed submission only to the acknowledged retained question and empty reply",async()=>{
  const {id,question,pending,record}=fixture();
  const target=savedReplyTarget(record,record.id,question,id);
  assert.equal(target,record.id);
  for(const r of [null,{...record,retention:"none"},{...record,id:randomUUID()},{...record,version:""},
    {...record,messages:[{...question,id:randomUUID()},pending]},
    {...record,messages:[question,{...pending,content:"Full reply"}]}]){
    assert.equal(savedReplyTarget(r,record.id,question,id),undefined);
  }
  assert.equal(savedReplyTarget(record,record.id,question,randomUUID()),undefined);
  const original=globalThis.fetch;
  const headers=[];
  try {
    globalThis.fetch=async (_,init)=>{headers.push(init.headers);return new Response("ok");};
    const signed=(path,init)=>bridge.fetch(new Request("https://token-gen.owenonthenet.com"+path,{
      ...init,headers:{...init.headers,"Cf-Access-Jwt-Assertion":"fixture-user"},
    }));
    for(const [resume,cid] of [[true,target],[true,undefined],[false,target]]){
      await requestChatStream({routing:{mode:"auto"}},null,false,signed,undefined,id,resume,cid);
    }
    assert.deepEqual(headers.map(h=>h.get("x-token-gen-conversation-id")),[record.id,null,null]);
    assert.equal(headers[0].get("x-token-gen-request-id"),id);
    assert.equal(headers[0].get("idempotency-key"),id);
    assert.equal(headers[0].get("x-token-gen-site-access-jwt"),"fixture-user");
  } finally {globalThis.fetch=original;}
});

test("Saved history reconciles one pending answer while preserving the authoritative turns and metadata",()=>{
  const {question,pending,record}=fixture();
  const local=[question,{...pending,content:"Reply",web_context:{sources:[{title:"Calendar"}]}}];
  const later=[{role:"user",id:randomUUID(),content:"Next"},{role:"assistant",id:randomUUID(),content:"Second reply"}];
  record.messages[1]={...pending,project_context:{project_name:"Schedule"},artifacts:[{artifact_id:randomUUID()}]};
  record.messages.push(...later);
  const before=structuredClone(record);
  const result=reconcileReply(record,local,pending.id);
  assert.equal(result.messages[1].content,"Reply");
  assert.deepEqual(result.messages[1].project_context,record.messages[1].project_context);
  assert.deepEqual(result.messages[1].web_context,local[1].web_context);
  assert.deepEqual(result.messages.slice(2),later);
  assert.equal("artifacts" in result.messages[1],false,"owner retains the current binding by message ID");
  assert.deepEqual(record,before);
  record.messages[1].content="Final answer from the server";
  assert.deepEqual(reconcileReply(record,local,pending.id),{complete:true});
  assert.equal(reconcileReply(record,[{...question,id:randomUUID()},local[1]],pending.id),undefined);
  assert.equal(reconcileReply(record,[{...question,content:"Other question"},local[1]],pending.id),undefined);
  assert.equal(reconcileReply(record,local,"reply-"+randomUUID()),undefined);
});
