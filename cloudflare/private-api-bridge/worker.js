import { CALLER_VERSION, NATIVE_PREFIX, VERSION_HEADER } from "../../api-caller-contract.mjs";
const PRIVATE_PREFIX = "/api/private";
const PRIVATE_RESOURCES = new Set(["conversations", "projects", "jobs", "3d"]);
const SITE_HOST = "token-gen.owenonthenet.com";
const API_ORIGIN = "https://token-gen-api.owenonthenet.com";

function json(status, code, message) {
  return new Response(JSON.stringify({ ok: false, error: { code, message } }), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    if (incoming.hostname !== SITE_HOST || !incoming.pathname.startsWith(`${PRIVATE_PREFIX}/`)) {
      return json(404, "not_found", "Private Token Gen route not found.");
    }

    const native = incoming.pathname.startsWith(NATIVE_PREFIX + "/");
    const relativePath = incoming.pathname.slice(native ? NATIVE_PREFIX.length : PRIVATE_PREFIX.length);
    const resource = relativePath.split("/").filter(Boolean)[0];
    const allowed = native
      ? ["GET", "HEAD"].includes(request.method) && (
        relativePath === "/image/view" || relativePath.startsWith("/jobs/media-results/") ||
        /^\/conversations\/assets\/[0-9a-f-]{36}$/i.test(relativePath))
      : PRIVATE_RESOURCES.has(resource);
    if (!allowed) {
      return json(404, "not_found", "Private Token Gen route not found.");
    }

    const assertion = request.headers.get("Cf-Access-Jwt-Assertion");
    if (!assertion) {
      return json(401, "access_required", "Cloudflare Access authentication is required.");
    }

    const target = new URL(API_ORIGIN);
    target.pathname = `/api${relativePath}`;
    target.search = incoming.search;

    const headers = new Headers(request.headers);
    if (native) {
      const explicit = headers.get(VERSION_HEADER);
      if (explicit !== null && explicit !== CALLER_VERSION) {
        return json(409, "caller_version_mismatch", "Reload Token Gen to use the supported media route.");
      }
      headers.set(VERSION_HEADER, CALLER_VERSION);
    }
    headers.delete("authorization");
    headers.delete("cookie");
    headers.delete("cf-access-jwt-assertion");
    headers.delete("host");
    headers.delete("x-token-gen-user");
    headers.delete("x-token-gen-user-source");
    headers.set("cookie", `CF_Authorization=${assertion}`);
    headers.set("X-Token-Gen-Site-Access-JWT", assertion);

    const init = { method: request.method, headers, redirect: "manual" };
    if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;
    return fetch(target, init);
  },
};
