// Tweaks for Ardia - Local Site Boosts HTTP Server (v1.4.0)
// Serves the always-on-top native Boosts window on 127.0.0.1 with per-session token auth.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const token = process.argv[2] || "boosts";
const htmlPath = path.join(__dirname, "boosts-ui.html");

let reqSeq = 1;
const pending = new Map();

function sendToHost(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function callHost(topic, payload, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const reqId = reqSeq++;
    const timer = setTimeout(() => {
      pending.delete(reqId);
      reject(new Error("Boosts host timeout"));
    }, timeoutMs);
    pending.set(reqId, {
      resolve: (data) => { clearTimeout(timer); resolve(data); },
      reject: (err) => { clearTimeout(timer); reject(err); }
    });
    sendToHost({ type: "rpc", reqId, topic, payload: payload || {} });
  });
}

let stdinBuf = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  stdinBuf += chunk;
  const lines = stdinBuf.split(/\r?\n/);
  stdinBuf = lines.pop() || "";
  for (const ln of lines) {
    if (!ln.trim()) continue;
    try {
      const msg = JSON.parse(ln);
      if (msg.type === "reply" && pending.has(msg.reqId)) {
        const p = pending.get(msg.reqId);
        pending.delete(msg.reqId);
        p.resolve(msg.data);
      }
    } catch {}
  }
});
process.stdin.on("end", () => process.exit(0));

function readBody(req) {
  return new Promise((resolve, reject) => {
    let b = "";
    req.on("data", (c) => { b += c.toString("utf8"); });
    req.on("end", () => resolve(b));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || "/", "http://127.0.0.1");
    const ok = urlObj.searchParams.get("token") === token || req.headers["x-ardia-token"] === token;
    if (!ok) { res.writeHead(403); res.end("Forbidden"); return; }

    if (req.method === "GET" && (urlObj.pathname === "/" || urlObj.pathname === "/index.html")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      res.end(fs.readFileSync(htmlPath, "utf8"));
      return;
    }
    if (req.method === "POST" && urlObj.pathname === "/api/rpc") {
      const { topic, payload } = JSON.parse((await readBody(req)) || "{}");
      const data = await callHost(topic, payload);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify(data ?? {}));
      return;
    }
    res.writeHead(404); res.end("Not found");
  } catch (e) {
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: String(e?.message || e) }));
  }
});

server.listen(0, "127.0.0.1", () => {
  sendToHost({ type: "ready", port: server.address().port });
});
