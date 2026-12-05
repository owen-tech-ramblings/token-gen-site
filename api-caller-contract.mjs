// This browser release implements this wire contract independently of discovery.
export const CALLER_VERSION = "3.0";
export const VERSION_HEADER = "X-Token-Gen-API-Version";
export const NATIVE_PREFIX = `/api/private/v${CALLER_VERSION}`;
const API = "https://token-gen-api.owenonthenet.com";
const SITE = "https://token-gen.owenonthenet.com";

export function apiFetch(url, init = {}, fetchImpl = globalThis.fetch) {
  const site = globalThis.location?.origin || SITE;
  const target = new URL(url, site);
  if ((target.origin === API && target.pathname.startsWith("/api/")) ||
      (target.origin === site && target.pathname.startsWith("/api/private/"))) {
    const headers = new Headers(init.headers);
    headers.set(VERSION_HEADER, CALLER_VERSION);
    return fetchImpl(url, {...init, headers: Object.fromEntries(headers)});
  }
  return fetchImpl(url, init);
}

// Keep canonical URLs in saved data. Native browser loads use same-origin
// versioned read routes because HTML media and navigation cannot set headers.
export function nativeMediaUrl(value) {
  if (!value || value.startsWith("data:") || value.startsWith("blob:")) return value;
  const site = globalThis.location?.origin || SITE;
  let url;
  try {
    url = new URL(value, site);
  } catch {
    return value;
  }
  const local = url.origin === site;
  if (!local && url.origin !== API) return value;
  const path = url.pathname;
  const suffix = url.search + url.hash;
  if (/^\/api\/(?:private\/)?conversations\/assets\/[0-9a-f-]{36}$/i.test(path)) {
    return NATIVE_PREFIX + path.replace(/^\/api\/(?:private\/)?/, "/") + suffix;
  }
  if (path === "/api/image/view") return NATIVE_PREFIX + "/image/view" + suffix;
  if (/^\/api\/artifacts\/[0-9a-f-]{36}\/content$/i.test(path)) {
    return NATIVE_PREFIX + "/jobs/media-results/" + path.slice(5) + suffix;
  }
  if (local && path.startsWith("/api/private/jobs/media-results/")) {
    return NATIVE_PREFIX + path.slice("/api/private".length) + suffix;
  }
  return value;
}
