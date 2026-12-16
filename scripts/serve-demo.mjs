// Serves both built apps from one origin so demo mode (localStorage) is shared:
//   http://localhost:4173/        -> customer catalog
//   http://localhost:4173/owner/  -> owner studio
import http from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const frontendDist = path.join(root, "frontend", "dist");
const ownerDist = path.join(root, "owner", "dist");
const port = Number(process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

if (!existsSync(frontendDist) || !existsSync(ownerDist)) {
  console.error("Build folders not found. Run `npm run build` first, or just `npm run demo`.");
  process.exit(1);
}

function safeJoin(base, rel) {
  const target = path.normalize(path.join(base, rel));
  if (target === base || target.startsWith(base + path.sep)) return target;
  return null;
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "no-cache",
  });
  createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400);
    res.end("Bad request");
    return;
  }

  const isOwner = pathname === "/owner" || pathname.startsWith("/owner/");
  const base = isOwner ? ownerDist : frontendDist;
  const rel = isOwner ? pathname.slice("/owner".length) || "/" : pathname;

  let filePath = safeJoin(base, rel);
  if (!filePath) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  if (existsSync(filePath) && statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }

  if (!existsSync(filePath)) {
    // Single-page app fallback: routes without a file extension load index.html.
    const fallback = path.join(base, "index.html");
    if (existsSync(fallback) && !path.extname(rel)) {
      sendFile(res, fallback);
      return;
    }
    res.writeHead(404);
    res.end("Not found");
    return;
  }

  sendFile(res, filePath);
});

server.listen(port, () => {
  console.log("\nOriginal By Kalina — demo mode (localStorage, no backend)");
  console.log(`  Customer catalog: http://localhost:${port}/`);
  console.log(`  Owner studio:     http://localhost:${port}/owner/`);
  console.log("  Owner passcode:   kalina-demo");
  console.log("  Both apps share the same browser data on this address.\n");
});
