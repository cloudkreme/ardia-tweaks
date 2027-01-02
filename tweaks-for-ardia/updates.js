// Tweaks for Ardia - Background Host (v1.4.0)
// Manages Site Boosts (always-on-top native Windows WebView2 window + live CSS + Element Zapper) and GitHub auto-updates.
import * as fs from "ardia/fs";
import { fetch as request } from "ardia/net";
import * as chrome from "ardia/chrome";
import * as tabs from "ardia/tabs";
import * as scripts from "ardia/scripts";
import { spawn, write as procWrite, output as procOutput, exit as procExit } from "ardia/process";
import { defaults, hostFromUrl, applyBoostStyle, loadAllBoosts, saveAllBoosts, syncAllBoosts, isDefaultBoost } from "./boosts-core.js";

syncAllBoosts().catch(e => console.warn("Boosts init skipped", String(e)));

async function registerBoostsPageScript() {
  try {
    const dir = fs.paths().pluginDir + "/";
    const code = await fs.readText(dir + "boosts-page.js");
    try { scripts.unregisterScript("tweaks-boosts-page"); } catch {}
    scripts.registerScript({
      id: "tweaks-boosts-page",
      matches: ["http://*/*", "https://*/*"],
      code,
      runAt: "document_idle",
      world: "ISOLATED",
      allFrames: false
    });
  } catch (e) { console.warn("Could not register Boosts page script", String(e)); }
}
registerBoostsPageScript();

// ---------- Always-on-top Native Site Boosts Window ----------
const boostsToken = Math.random().toString(36).slice(2) + Date.now().toString(36);
let srvPid = null;
let srvPort = 0;
let srvStarting = null;
let srvBuf = "";
let overlayPid = null;
let zapSeq = 0;

function pluginDir() {
  const p = fs.paths?.() || {};
  if (p.pluginDir) return p.pluginDir.replace(/[\\/]+$/, "");
  const cfg = p.configDir || ((p.homeDir || "") + "/.config/ardia");
  return cfg.replace(/[\\/]+$/, "") + "/plugins/tweaks-for-ardia";
}

function sendZapSignal(host, action) {
  zapSeq++;
  const matches = host ? ["http://" + host + "/*", "https://" + host + "/*"] : ["http://*/*", "https://*/*"];
  const css = ":root { --ardia-zap-cmd: " + action + "-" + Date.now() + "-" + zapSeq + "; }";
  try { scripts.unregisterStyle("tweaks-zap-signal"); } catch {}
  scripts.registerStyle({ id: "tweaks-zap-signal", matches, css, allFrames: false });
}

async function handleBoostsRpc(topic, payload = {}) {
  if (topic === "boosts.active") {
    try {
      const tab = await tabs.active();
      const host = hostFromUrl(tab?.url || "");
      if (!host) return { host: "", boost: null };
      const all = await loadAllBoosts();
      return { host, boost: { ...defaults, ...(all[host] || {}) } };
    } catch { return { host: "", boost: null }; }
  }
  if (topic === "boosts.save") {
    const host = String(payload.host || "").toLowerCase();
    if (!host) return { ok: false };
    const next = { ...defaults, ...(payload.boost || {}) };
    const all = await loadAllBoosts();
    if (isDefaultBoost(next)) delete all[host];
    else all[host] = next;
    await saveAllBoosts(all);
    applyBoostStyle(host, next);
    return { ok: true };
  }
  if (topic === "boosts.reset") {
    const host = String(payload.host || "").toLowerCase();
    if (!host) return { ok: false };
    const all = await loadAllBoosts();
    delete all[host];
    await saveAllBoosts(all);
    applyBoostStyle(host, { ...defaults });
    sendZapSignal(host, "clear");
    return { ok: true, boost: { ...defaults } };
  }
  if (topic === "boosts.zap") {
    const host = String(payload.host || "").toLowerCase();
    const action = String(payload.action || "stop");
    sendZapSignal(host, action);
    return { ok: true };
  }
  return { ok: false };
}

function ensureBoostsServer() {
  if (srvPort && srvPid != null) return Promise.resolve(srvPort);
  if (srvStarting) return srvStarting;
  srvStarting = new Promise((resolve, reject) => {
    const scriptPath = pluginDir() + "/boosts-server.mjs";
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) { settled = true; srvStarting = null; reject(new Error("Boosts server timed out")); }
    }, 8000);

    const offOut = procOutput.on((ev) => {
      if (ev?.stream === "stderr") return;
      if (srvPid != null && ev?.id !== srvPid) return;
      srvBuf += ev.data || "";
      const lines = srvBuf.split(/\r?\n/);
      srvBuf = lines.pop() || "";
      for (const ln of lines) {
        if (!ln.trim()) continue;
        try {
          const msg = JSON.parse(ln);
          if (msg.type === "ready" && msg.port) {
            if (srvPid == null && ev?.id != null) srvPid = ev.id;
            srvPort = msg.port;
            if (!settled) { settled = true; clearTimeout(timer); srvStarting = null; resolve(srvPort); }
          } else if (msg.type === "rpc" && msg.reqId != null) {
            handleBoostsRpc(msg.topic, msg.payload || {}).then((data) => {
              try { procWrite(srvPid, JSON.stringify({ type: "reply", reqId: msg.reqId, data }) + "\n"); } catch {}
            }).catch((err) => {
              try { procWrite(srvPid, JSON.stringify({ type: "reply", reqId: msg.reqId, data: { ok: false, error: String(err?.message || err) } }) + "\n"); } catch {}
            });
          }
        } catch {}
      }
    });

    const offExit = procExit.on((ev) => {
      if (srvPid != null && ev?.id === srvPid) {
        srvPid = null; srvPort = 0; srvBuf = "";
        try { offOut?.(); } catch {}
        try { offExit?.(); } catch {}
      }
    });

    Promise.resolve(spawn("node", [scriptPath, boostsToken], {})).then((h) => {
      const pid = typeof h === "object" ? (h?.id ?? h?.pid) : h;
      if (srvPid == null) srvPid = pid;
    }).catch((e) => {
      if (!settled) { settled = true; clearTimeout(timer); srvStarting = null; reject(e); }
    });
  });
  return srvStarting;
}

async function ensureBoostsOverlay(showNow = false) {
  const port = await ensureBoostsServer();
  if (overlayPid != null) {
    if (showNow) try { procWrite(overlayPid, JSON.stringify({ cmd: "toggle" }) + "\n"); } catch {}
    return;
  }
  const exe = pluginDir() + "/native/ardia-overlay.exe";
  if (!(await fs.exists(exe))) return;
  const url = "http://127.0.0.1:" + port + "/?token=" + encodeURIComponent(boostsToken);
  const args = ["--url", url, "--title", "Site Boosts", "--mode", "boosts", "--hotkey", "none", "--width", "316", "--height", "556"];
  if (showNow) args.push("--visible");
  const offExit = procExit.on((ev) => {
    if (overlayPid != null && ev?.id === overlayPid) {
      overlayPid = null;
      try { offExit?.(); } catch {}
    }
  });
  const h = await Promise.resolve(spawn(exe, args, {}));
  overlayPid = typeof h === "object" ? (h?.id ?? h?.pid) : h;
}

async function toggleBoosts() {
  try {
    await ensureBoostsOverlay(true);
  } catch (e) {
    console.warn("Could not toggle Site Boosts", String(e));
  }
}

setTimeout(() => { ensureBoostsOverlay(false).catch(() => {}); }, 900);

try {
  chrome.command.on(ev => {
    const id = ev?.command || ev?.id || ev;
    if (id === "tweaks.boosts") void toggleBoosts();
  });
} catch (e) { console.warn("Boosts command hook skipped", String(e)); }

// ---------- GitHub Auto-Updater ----------
const api = "https://api.github.com/repos/cloudkreme/ardia-tweaks";
const day = 86400000;
let busy = false;
async function get(path, raw = false) {
  const response = await request(api + path, {
    timeoutMs: 15000,
    headers: {
      "User-Agent": "Tweaks-for-Ardia",
      Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json"
    }
  });
  if (response.status !== 200 || !response.body) throw Error("GitHub HTTP " + response.status);
  return raw ? response.body : JSON.parse(response.body);
}
function newer(next, old) {
  const a = next.split(".").map(Number), b = old.split(".").map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}
async function check() {
  if (busy) return;
  busy = true;
  try {
    const dir = fs.paths().pluginDir + "/";
    const stamp = "last-update-check.txt";
    const now = Date.now();
    if (await fs.exists(stamp)) {
      const elapsed = now - Number(await fs.readText(stamp));
      if (elapsed >= 0 && elapsed < day) return;
    }
    await fs.writeText(stamp, String(now), {});
    const release = await get("/releases/latest");
    const tag = release.tag_name;
    if (release.draft || release.prerelease || !/^v\d+\.\d+\.\d+$/.test(tag)) return;
    const local = JSON.parse(await fs.readText(dir + "plugin.json"));
    if (!local?.version || !newer(tag.slice(1), local.version)) return;
    const sha = (await get("/commits/" + tag)).sha;
    if (!/^[a-f0-9]{40}$/.test(sha)) throw Error("Invalid revision");
    const read = name => get("/contents/tweaks-for-ardia/" + name + "?ref=" + sha, true);
    const next = JSON.parse(await read("plugin.json"));
    if (next.version !== tag.slice(1)) return;
    for (const key of ["id", "manifest", "main", "capabilities", "contributes"]) {
      if (JSON.stringify(local[key]) !== JSON.stringify(next[key])) return;
    }
    const syncFiles = ["settings.js", "boosts-core.js", "boosts-page.js", "boosts-server.mjs", "boosts-ui.html", "updates.js", "plugin.json"];
    for (const fname of syncFiles) {
      try {
        const content = await read(fname);
        if (!content || content.length < 20) continue;
        const tmp = dir + fname + ".tmp";
        await fs.writeText(tmp, content, {});
        await fs.rename(tmp, dir + fname);
      } catch {}
    }
  } catch (e) { console.warn("Tweaks update skipped", String(e)); }
  finally { busy = false; }
}
check();
setInterval(check, day);
