// Keep private history separate from the short-lived stream cache. A missing
// answer is a property of this saved turn, never an instruction to generate.
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function pendingReplyId(message) {
  const id = message?.id?.startsWith("reply-") && message.id.slice(6);
  if (message?.role !== "assistant" || !id || !uuid.test(id)) return;
  if (message.savedArtifacts?.length || message.artifacts?.length || message.images?.length
      || message.image || message.imageOutputs?.length) return;
  if (!message.content || message.retryReply) return id;
}

export function hasHistoryGap(message, next) {
  if (message.role === "user") return !next || next.role === "user";
  return message.role === "assistant" && !message.content?.trim() && !pendingReplyId(message)
    && !message.images?.length && !message.image && !message.artifacts?.length;
}

export function checkConversation(record, id, summary) {
  const messages = record?.messages;
  if (!id || record?.id !== id || !Array.isArray(messages)
      || (messages.length === 0 && summary?.message_count > 0)
      || messages.some(m => !["assistant","user"].includes(m?.role) || typeof m.content !== "string")
      || (Number.isInteger(record.message_count) && record.message_count !== messages.length)
      || (summary?.version === record.version && summary?.message_count > messages.length)) {
    throw new Error("The saved chat was incomplete. Try opening it again.");
  }
  return record;
}

export function savedReplyTarget(record, currentId, question, requestId) {
  if (!currentId || !uuid.test(currentId) || record?.id !== currentId || !record.version
      || !["30_days","forever"].includes(record.retention)) return;
  const previous = record.messages?.at(-2);
  if (previous?.role !== "user" || !question?.id || previous.id !== question.id
      || previous.content !== question.content || !requestId
      || pendingReplyId(record.messages.at(-1)) !== requestId) return;
  return currentId;
}

// Reconcile only the exact reply to the same question. Never combine chats
// by title, text similarity or a shared position in the list.
export function reconcileReply(record, local, id) {
  if (!id?.startsWith("reply-")) return;
  const index = local.findIndex(m => m.id === id && m.role === "assistant");
  if (index < 1 || local[index-1].role !== "user") return;
  const stored = record.messages;
  const target = stored[index];
  if (target?.id !== id || target.role !== "assistant") return;
  if (!local.every((m,i) => m.id === stored[i]?.id && m.role === stored[i].role
    && (i === index || m.content === stored[i].content))) return;
  const reply = local[index];
  if (target.content || (!reply.content && (target.artifacts?.length || target.images?.length || target.image))) {
    return {complete:true};
  }
  if (!uuid.test(id.slice(6)) || !reply.content || reply.retryReply || reply.awaitingReply || reply.isError) return;
  // Rebase the answer alone. The API preserves existing artifact bindings by
  // message ID when public artifact metadata is omitted from a write.
  const messages = stored.map(({artifacts, ...message}) => message);
  messages[index] = {...messages[index], content:reply.content};
  for (const key of ["reasoning_content","web_context"]) {
    if (reply[key] != null && messages[index][key] == null) messages[index][key] = reply[key];
  }
  return {complete:false, messages};
}

// Rebase only changes made by this tab. An empty patch means the latest
// version already has our change. A null result is an unsafe conflict.
export function historyConflictPatch(base, record, body, replyId) {
  if (!base || base.id !== record.id || !["30_days","forever"].includes(body.retention)) return null;
  const patch = {};
  if (body.retention !== base.retention && body.retention !== record.retention) {
    patch.retention = body.retention;
  }
  const sameProject = (a,b) => (a.project_id || null) === (b.project_id || null)
    && (a.project_name || null) === (b.project_name || null);
  if (!sameProject(body,record)) {
    if (!sameProject(base,record)) return null;
    patch.project_id = body.project_id;
    patch.project_name = body.project_name;
  }
  const local = body.messages;
  const saved = record.messages;
  const sameTurn = (m,other) => Boolean(m.id && m.id === other?.id
    && m.role === other.role && m.content === other.content);
  if (local.length > saved.length) {
    if (!saved.length || saved.length < base.message_count || !saved.every((m,i) => sameTurn(m,local[i]))) return null;
    // Preserve server citations, images and project metadata on the prefix.
    // Omitted artifact references stay bound by their stable message IDs.
    patch.messages = saved.map(({artifacts,...m}) => m).concat(local.slice(saved.length));
    return patch;
  }
  const update = reconcileReply(record,local,replyId);
  if (update?.messages) patch.messages = update.messages;
  else if (!update?.complete && (saved.length !== local.length || !saved.every((m,i) => sameTurn(m,local[i])))) return null;
  return patch;
}
