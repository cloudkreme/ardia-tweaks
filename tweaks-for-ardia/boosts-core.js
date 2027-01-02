// Tweaks for Ardia - Site Boosts Core (v1.4.0)
import * as fs from "ardia/fs";
import * as scripts from "ardia/scripts";

export const store = "site-boosts.json";
export const defaults = {
  enabled: true,
  brightness: 100,
  contrast: 100,
  saturate: 100,
  hue: 0,
  tint: "",
  tintOpacity: 0,
  size: 100,
  textCase: "none",
  hiddenSelectors: [],
  css: ""
};

export function hostFromUrl(url) {
  try {
    const u = new URL(url || "");
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return u.hostname.toLowerCase();
  } catch { return ""; }
}

export function buildBoostCss(b) {
  if (!b || !b.enabled) return "";
  const rules = [];
  const filters = [];
  if (b.brightness !== 100) filters.push("brightness(" + (b.brightness / 100) + ")");
  if (b.contrast !== 100) filters.push("contrast(" + (b.contrast / 100) + ")");
  if (b.saturate !== 100) filters.push("saturate(" + (b.saturate / 100) + ")");
  if (b.hue) filters.push("hue-rotate(" + b.hue + "deg)");
  if (filters.length) rules.push("html { filter: " + filters.join(" ") + " !important; }");
  if (b.size && b.size !== 100) rules.push("html { font-size: " + b.size + "% !important; }");
  if (b.textCase && b.textCase !== "none") rules.push("body, body * { text-transform: " + b.textCase + " !important; }");
  if (/^#[0-9a-f]{6}$/i.test(b.tint || "") && b.tintOpacity > 0) {
    const a = Math.min(0.45, Math.max(0, b.tintOpacity / 100)).toFixed(2);
    rules.push("html::after { content: ''; position: fixed; inset: 0; pointer-events: none; z-index: 2147483640; background: " + b.tint + "; opacity: " + a + "; }");
  }
  if (Array.isArray(b.hiddenSelectors) && b.hiddenSelectors.length) {
    for (const sel of b.hiddenSelectors) {
      if (typeof sel === "string" && sel.trim()) {
        rules.push(sel.trim() + " { display: none !important; }");
      }
    }
  }
  if ((b.css || "").trim()) rules.push(b.css.trim());
  return rules.join("\n");
}

export function isDefaultBoost(b) {
  if (!b) return true;
  return b.enabled !== false &&
    b.brightness === 100 &&
    b.contrast === 100 &&
    b.saturate === 100 &&
    b.hue === 0 &&
    !b.tint &&
    !b.tintOpacity &&
    b.size === 100 &&
    b.textCase === "none" &&
    (!Array.isArray(b.hiddenSelectors) || b.hiddenSelectors.length === 0) &&
    !(b.css || "").trim();
}

export function applyBoostStyle(host, b) {
  if (!host) return;
  const id = "tweaks-boost:" + host;
  const css = buildBoostCss(b);
  try { scripts.unregisterStyle(id); } catch {}
  if (css) {
    scripts.registerStyle({
      id,
      matches: ["http://" + host + "/*", "https://" + host + "/*"],
      css,
      allFrames: false
    });
  }
}

export async function loadAllBoosts() {
  if (!(await fs.exists(store))) return {};
  try { return JSON.parse(await fs.readText(store)) || {}; } catch { return {}; }
}

export async function saveAllBoosts(all) {
  await fs.writeText(store, JSON.stringify(all, null, 2), {});
}

export async function syncAllBoosts() {
  const all = await loadAllBoosts();
  for (const [host, b] of Object.entries(all)) applyBoostStyle(host, { ...defaults, ...b });
}
