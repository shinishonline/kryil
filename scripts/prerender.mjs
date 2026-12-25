// Post-build pre-rendering for GitHub Pages.
//
// A Vite + react-router SPA serves one shell for every route, so deep routes
// (products, services, blog posts) are invisible to crawlers — on GitHub Pages
// they even 404. This renders each route in a real headless browser after the
// build and writes dist/<route>/index.html, so every route ships complete,
// crawlable HTML while the client app still takes over on load.
//
// Drives the system Google Chrome via puppeteer-core (no Chromium download).
// Routes are derived from the data files so blog/news stay in sync automatically.

import { createServer } from "node:http";
import { readFileSync, mkdirSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const DIST = join(ROOT, "dist");
const PORT = 4188;

const CHROME =
  process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// ---- routes -----------------------------------------------------------------
const STATIC_ROUTES = [
  "/", "/careers", "/brand",
  "/services/enterprise-solutions", "/services/professional-services",
  "/services/aimlservices", "/services/cybersecurity",
  "/services/automation", "/services/database", "/products/nextdooh",
  "/defense",
  "/blog", "/news",
  "/privacy-policy", "/terms-of-use", "/anti-slavery-policy",
  "/carbon-reduction-plan",
];

function slugsFrom(file, prefix) {
  const src = readFileSync(join(ROOT, "src/data", file), "utf8");
  const slugs = [...src.matchAll(/slug:\s*['"]([a-z0-9-]+)['"]/g)].map((m) => m[1]);
  return [...new Set(slugs)].map((s) => `${prefix}/${s}`);
}

const ROUTES = [
  ...STATIC_ROUTES,
  ...slugsFrom("blogPosts.ts", "/blog"),
  ...slugsFrom("newsArticles.ts", "/news"),
];

// ---- sitemap ----------------------------------------------------------------
// Built from the same ROUTES the prerenderer walks, because the hand-written
// public/sitemap.xml drifted: it omitted the three /services pages that carry
// the most commercial intent and left 11 entries on a January lastmod.
const SITE = "https://www.kryil.com";

function priorityFor(route) {
  if (route === "/") return "1.0";
  if (route.startsWith("/services/") || route.startsWith("/products/")) return "0.9";
  if (route === "/blog" || route === "/news") return "0.8";
  if (route.startsWith("/blog/") || route.startsWith("/news/")) return "0.7";
  return "0.5";
}

function changefreqFor(route) {
  if (route === "/" || route === "/blog" || route === "/news") return "weekly";
  if (route.startsWith("/blog/") || route.startsWith("/news/")) return "yearly";
  return "monthly";
}

// Posts carry their own publication date; everything else is dated by this build.
function lastmodFor(route) {
  const m = route.match(/^\/(blog|news)\/(.+)$/);
  if (m) {
    const file = m[1] === "blog" ? "blogPosts.ts" : "newsArticles.ts";
    const src = readFileSync(join(ROOT, "src/data", file), "utf8");
    const entry = src.split(/slug:\s*['"]/).find((chunk) => chunk.startsWith(m[2]));
    const date = entry?.match(/date:\s*['"](\d{4}-\d{2}-\d{2})['"]/)?.[1];
    if (date) return date;
  }
  return new Date().toISOString().slice(0, 10);
}

function writeSitemap() {
  const urls = ROUTES.map((route) => {
    const loc = route === "/" ? `${SITE}/` : `${SITE}${route}/`;
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmodFor(route)}</lastmod>\n`
      + `    <changefreq>${changefreqFor(route)}</changefreq>\n`
      + `    <priority>${priorityFor(route)}</priority>\n  </url>`;
  }).join("\n");
  writeFileSync(
    join(DIST, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );
  console.log(`Wrote sitemap.xml with ${ROUTES.length} URLs.`);
}

// ---- a tiny static server with SPA fallback (so BrowserRouter routes load) ---
const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2",
  ".txt": "text/plain", ".xml": "application/xml",
};
function serve() {
  return createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    let file = join(DIST, url);
    if (existsSync(file) && statSync(file).isFile()) {
      res.setHeader("Content-Type", MIME[extname(file)] || "application/octet-stream");
      res.end(readFileSync(file));
      return;
    }
    // SPA fallback — serve index.html so the client router can render the route
    res.setHeader("Content-Type", "text/html");
    res.end(readFileSync(join(DIST, "index.html")));
  });
}

// ---- prerender --------------------------------------------------------------
async function main() {
  if (!existsSync(CHROME)) {
    console.error(`Chrome not found at ${CHROME}. Set CHROME_PATH.`);
    process.exit(1);
  }
  if (!existsSync(join(DIST, "index.html"))) {
    console.error("dist/index.html missing — run the build first.");
    process.exit(1);
  }

  const server = serve();
  await new Promise((r) => server.listen(PORT, r));

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  let ok = 0, failed = 0;
  for (const route of ROUTES) {
    const page = await browser.newPage();
    try {
      // Block analytics during prerender. Two reasons, both load-bearing:
      // 1. page.content() captures the DOM *after* scripts run, so the tag
      //    gtag.js injects at runtime was being baked into every saved page.
      //    Visitors then loaded gtag.js twice.
      // 2. Rendering 72 routes fired 72 page_views into the live properties
      //    on every single deploy, from localhost.
      // The inline snippet still runs; it just has no network to talk to.
      await page.setRequestInterception(true);
      page.on("request", (req) => {
        if (/googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|\/ads\//.test(req.url())) {
          req.abort().catch(() => {});
        } else {
          req.continue().catch(() => {});
        }
      });
      await page.goto(`http://localhost:${PORT}${route}`, {
        waitUntil: "networkidle0",
        timeout: 30000,
      });
      // give React a beat to settle any post-mount effects
      await new Promise((r) => setTimeout(r, 250));
      let html = await page.content();
      // Strip any gtag-injected loader that still reached the DOM, so the
      // saved page keeps only the one hand-written tag from index.html.
      html = html.replace(
        /<script[^>]*src="https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=[^"]*(?:&amp;|&)[^"]*"[^>]*><\/script>/gi,
        ""
      );
      html = "<!DOCTYPE html>\n" + html.replace(/^<!DOCTYPE html>/i, "").trim();

      const outDir = route === "/" ? DIST : join(DIST, route);
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, "index.html"), html);
      ok++;
      process.stdout.write(`  ✓ ${route}\n`);
    } catch (e) {
      failed++;
      process.stdout.write(`  ✗ ${route} — ${String(e.message).slice(0, 60)}\n`);
    } finally {
      await page.close();
    }
  }

  // 404.html = the app shell, so genuinely-unknown routes still boot the SPA
  writeFileSync(join(DIST, "404.html"), readFileSync(join(DIST, "index.html")));

  writeSitemap();

  await browser.close();
  server.close();
  console.log(`\nPrerendered ${ok}/${ROUTES.length} routes (${failed} failed).`);
  if (failed) process.exit(1);
}

main();
