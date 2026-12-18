// A static server for this site, so it can be run with nothing but Node.
//
// A plain file server answers a request from another origin without the CORS header, and
// then no other agent site can read this one's manifest, network or bridge. This one sends
// the header on the public agent files and on everything else, and nothing else special.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const args = process.argv.slice(2);
function flag(name, fallback) {
  const at = args.indexOf(name);
  return at >= 0 && args[at + 1] ? args[at + 1] : fallback;
}

const port = Number(flag("--port", "8080")) || 8080;
const host = flag("--host", "127.0.0.1");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function safePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const wanted = normalize(decoded === "/" ? "/index.html" : decoded);
  if (wanted.includes("..")) return null;
  const full = join(ROOT, wanted);
  if (!full.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep)) return null;
  return full;
}

const server = createServer(async (request, response) => {
  const full = safePath(request.url || "/");
  if (!full) {
    response.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const info = await stat(full);
    const target = info.isDirectory() ? join(full, "index.html") : full;
    const body = await readFile(target);
    response.writeHead(200, {
      "Content-Type": TYPES[extname(target)] || "application/octet-stream",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Cache-Control": "no-cache",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch (error) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
  }
});

server.listen(port, host, () => {
  console.log("Open http://" + host + ":" + port + "/");
});
