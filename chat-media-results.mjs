import { NATIVE_PREFIX } from "./api-caller-contract.mjs";
const API_ORIGIN = "https://token-gen-api.owenonthenet.com";
const RESULT_PATH = /^\/api\/(?:image\/(?:view|history\/[a-zA-Z0-9][\w:-]*)|tts\/generations\/[a-zA-Z0-9][\w:-]*(?:\/audio)?|(?:video|3d)\/generations\/[a-f0-9]{32}(?:\/content)?|artifacts\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\/content)$/;

export function privateResultUrl(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value, API_ORIGIN);
    const path = url.pathname.replace(/%3a/gi, ":");
    if (url.origin !== API_ORIGIN || !RESULT_PATH.test(path)) return "";
    return path.replace("/api/", NATIVE_PREFIX + "/jobs/media-results/") + url.search;
  } catch {
    return "";
  }
}

export function resultFile(item, label = item.format || item.kind) {
  return {href: privateResultUrl(item.content_url), label, kind: item.kind, bytes: item.bytes ?? item.size_bytes, sha256: item.sha256};
}

export function mediaResult(jobResponse) {
  const job = jobResponse.job || jobResponse;
  const assets = (job.generated_artifacts || []).map(item => resultFile(item)).filter(item => item.href);
  if (!assets.length) {
    for (const item of jobResponse.outputs || []) {
      assets.push({href: privateResultUrl(item.url), label: "image", kind: "image"});
    }
    for (const [label, item] of Object.entries(job.artifacts || {})) {
      assets.push(resultFile(item, label));
    }
    if (job.audio_url) assets.push({href: privateResultUrl(job.audio_url), label: "audio", kind: "audio"});
    if (!assets.some(item => item.href) && job.content_url) {
      assets.push({href: privateResultUrl(job.content_url), label: "file"});
    }
  }
  const status = String(job.status || job.state || "pending");
  const files = assets.filter(item => item.href);
  const terminal = ["completed", "failed", "error", "cancelled", "timed_out", "expired", "deleted", "submission_unknown"];
  // Image history returns completed outputs directly; job snapshots can contain partial files.
  const done = terminal.includes(status.toLowerCase()) || (!jobResponse.job && Boolean(jobResponse.outputs?.length))
    || (!job.status && !job.state && files.length > 0);
  return {status, files, done};
}
