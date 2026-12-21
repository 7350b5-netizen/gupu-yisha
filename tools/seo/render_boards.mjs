/**
 * V5.20 SEO：擷取 12 局起始盤面，輸出 puzzles/img/<slug>.webp（寬 720px，品質 82）。
 * 用法：node tools/seo/render_boards.mjs
 * 本機起一個唯讀靜態伺服器，用 Playwright + 本機 Chrome 開啟 ?puzzle=<slug>；
 * 所有非 GET 請求一律攔截中止；關閉暱稱視窗後截取 .board-wrap。
 */
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir, stat } from "node:fs/promises";
import { extname, join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { PUZZLES } from "../../js/puzzles.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const outDir = join(root, "puzzles", "img");
const tmpDir = process.env.SEO_TMP || "/tmp/gupu-seo-boards";
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".wasm": "application/wasm", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon" };

const srv = createServer(async (q, s) => {
  let p = decodeURIComponent(q.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  try { const b = await readFile(join(root, p)); s.writeHead(200, { "content-type": mime[extname(p)] || "application/octet-stream" }); s.end(b); }
  catch { s.writeHead(404); s.end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => srv.once("listening", r));
const base = "http://127.0.0.1:" + srv.address().port;

await mkdir(outDir, { recursive: true });
await mkdir(tmpDir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const blocked = [];
for (const slug of Object.keys(PUZZLES)) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, reducedMotion: "reduce" });
  await ctx.route("**/*", (route) => {
    const m = route.request().method();
    if (m !== "GET" && m !== "HEAD") { blocked.push(m + " " + route.request().url()); return route.abort(); }
    return route.continue();
  });
  const pg = await ctx.newPage();
  await pg.goto(base + "/index.html?puzzle=" + slug);
  await pg.waitForSelector("#board *", { state: "attached", timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const nm = await pg.$("#nick-modal");
  if (nm && (await nm.isVisible())) { await pg.click("#nick-skip"); await pg.waitForTimeout(900); }
  await pg.waitForTimeout(600);
  const el = (await pg.$(".board-wrap")) || (await pg.$("#board"));
  const png = join(tmpDir, slug + ".png");
  await el.screenshot({ path: png });
  const webp = join(outDir, slug + ".webp");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-vf", "scale=720:-2:flags=lanczos", "-c:v", "libwebp", "-quality", "82", "-compression_level", "6", webp]);
  const sz = (await stat(webp)).size;
  const title = await pg.$eval("#title", (e) => e.textContent.trim());
  console.log(slug, title, sz, "bytes");
  await ctx.close();
}
await browser.close();
srv.close();
console.log("non-GET requests aborted:", blocked.length, blocked.slice(0, 5));
