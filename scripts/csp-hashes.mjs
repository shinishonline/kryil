// Post-prerender CSP hardening.
//
// script-src cannot use 'unsafe-inline' and still be worth anything: it is the
// directive that actually stops injected script running. This replaces it with
// a SHA-256 hash of every inline <script> the page ships, which allows exactly
// those blocks and nothing else.
//
// Hashes are computed AFTER prerendering, per file, because the prerenderer
// saves page.content() — the DOM as Chrome serialised it — which does not match
// the source byte for byte. Hashing index.html's source would produce a policy
// that blocks the very scripts it was meant to allow.
//
// style-src keeps 'unsafe-inline' deliberately: the components use React
// style={{…}} attributes throughout, and a style *attribute* cannot be hashed.
// Removing it would need every inline style moved into CSS first.
//
// frame-ancestors is absent on purpose — browsers ignore it in a meta tag. It
// lives in public/_headers, for when the site sits behind a CDN.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");

const policy = (hashes) => [
  "default-src 'none'",
  `script-src 'self' https://www.googletagmanager.com ${hashes.join(" ")}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://images.unsplash.com https://www.google-analytics.com https://*.google-analytics.com",
  "font-src 'self'",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.googletagmanager.com",
  "manifest-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'none'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

function htmlFiles(dir, out = []) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) htmlFiles(p, out);
    else if (e.endsWith(".html")) out.push(p);
  }
  return out;
}

let done = 0, skipped = 0;
for (const file of htmlFiles(DIST)) {
  let html = readFileSync(file, "utf8");
  // inline <script> only: anything with a src= is covered by the host allowlist
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const hashes = [...new Set(inline.map((s) => `'sha256-${createHash("sha256").update(s, "utf8").digest("base64")}'`))];

  const re = /(<meta http-equiv="Content-Security-Policy" content=")([^"]*)(")/i;
  if (!re.test(html)) { skipped++; continue; }
  html = html.replace(re, (_m, a, _old, c) => a + policy(hashes) + c);
  writeFileSync(file, html);
  done++;
}
console.log(`CSP: hashed inline scripts in ${done} file(s)${skipped ? `, ${skipped} without a CSP meta` : ""}.`);
