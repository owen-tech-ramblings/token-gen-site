const API_ORIGIN = "https://token-gen-api.owenonthenet.com";
const RESULT_PATH = /^\/api\/(?:image\/(?:view|history\/[\w-]+)|tts\/generations\/[\w-]+(?:\/audio)?|(?:video|3d)\/generations\/[a-f0-9]{32}(?:\/content)?|artifacts\/[a-f0-9-]{36}\/content)$/;

export function isMediaResultPath(path) {
  return RESULT_PATH.test(path);
}

export function privateResultUrl(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value, API_ORIGIN);
    if (url.origin !== API_ORIGIN || !isMediaResultPath(url.pathname)) return "";
    return url.pathname.replace("/api/", "/api/private/") + url.search;
  } catch {
    return "";
  }
}

export function mediaResult(jobResponse) {
  const job = jobResponse.job || jobResponse;
  const assets = (job.generated_artifacts || []).map(item => ({
    href: privateResultUrl(item.content_url), label: item.format || item.kind, kind: item.kind,
  })).filter(item => item.href);
  if (!assets.length) {
    for (const item of jobResponse.outputs || []) {
      assets.push({href: privateResultUrl(item.url), label: "image", kind: "image"});
    }
    for (const [label, item] of Object.entries(job.artifacts || {})) {
      assets.push({href: privateResultUrl(item.content_url), label});
    }
    if (job.audio_url) assets.push({href: privateResultUrl(job.audio_url), label: "audio", kind: "audio"});
    if (!assets.some(item => item.href) && job.content_url) {
      assets.push({href: privateResultUrl(job.content_url), label: "file"});
    }
  }
  const status = String(job.status || job.state || "pending");
  const files = assets.filter(item => item.href);
  const terminal = ["completed", "failed", "error", "cancelled", "timed_out", "expired", "deleted", "submission_unknown"];
  const done = files.length > 0 || terminal.includes(status.toLowerCase());
  return {status, files, done};
}
