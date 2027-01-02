// Tweaks for Ardia - Page Element Zapper & Persistent Hidden Elements (v1.4.0, Trusted Types safe)
(() => {
  if (window.__ardiaBoostsZapV4) return;
  if (!/^https?:$/i.test(location.protocol)) return;
  if (document.querySelector('meta[name="ardia-ai-workspace"]')) return;
  window.__ardiaBoostsZapV4 = true;

  const ZAP_KEY = "ardia_site_boost_zapped_v1:" + location.hostname.toLowerCase();
  const ZAP_STYLE_ID = "ardia-site-boost-zap-css";

  function loadZapped() {
    try {
      const arr = JSON.parse(localStorage.getItem(ZAP_KEY) || "[]");
      return Array.isArray(arr) ? arr.filter(x => typeof x === "string" && x.trim()) : [];
    } catch { return []; }
  }
  function saveZapped(arr) {
    try {
      if (!arr.length) localStorage.removeItem(ZAP_KEY);
      else localStorage.setItem(ZAP_KEY, JSON.stringify(arr));
    } catch {}
  }
  function applyZapped(arr) {
    let st = document.getElementById(ZAP_STYLE_ID);
    if (!arr.length) { if (st) st.remove(); return; }
    if (!st) {
      st = document.createElement("style");
      st.id = ZAP_STYLE_ID;
      (document.head || document.documentElement).appendChild(st);
    }
    st.textContent = arr.map(sel => sel + " { display: none !important; }").join("\n");
  }

  let zapped = loadZapped();
  applyZapped(zapped);

  // Build a stable, specific CSS selector for a clicked element
  function buildSelector(el) {
    if (!el || el.nodeType !== 1 || el === document.body || el === document.documentElement) return "";
    if (el.id && /^[a-zA-Z][\w:-]*$/.test(el.id) && document.querySelectorAll("#" + CSS.escape(el.id)).length === 1) {
      return "#" + CSS.escape(el.id);
    }
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body && cur !== document.documentElement && parts.length < 5) {
      let part = cur.tagName.toLowerCase();
      if (cur.id && /^[a-zA-Z][\w:-]*$/.test(cur.id)) {
        part = "#" + CSS.escape(cur.id);
        parts.unshift(part);
        break;
      }
      const cls = Array.from(cur.classList || []).filter(c => /^[a-zA-Z_-][\w-]{1,40}$/.test(c) && !/hover|focus|active|open/i.test(c)).slice(0, 2);
      if (cls.length) part += "." + cls.map(c => CSS.escape(c)).join(".");
      const parent = cur.parentElement;
      if (parent) {
        const same = Array.from(parent.children).filter(ch => ch.tagName === cur.tagName);
        if (same.length > 1) part += ":nth-of-type(" + (same.indexOf(cur) + 1) + ")";
      }
      parts.unshift(part);
      const candidate = parts.join(" > ");
      try { if (document.querySelectorAll(candidate).length === 1) return candidate; } catch {}
      cur = parent;
    }
    return parts.join(" > ");
  }

  // Interactive Element Zapper overlay
  let picking = false;
  let hoveredEl = null;
  let overlayBox = null;
  let overlayBadge = null;

  function stopPicker() {
    if (!picking) return;
    picking = false;
    hoveredEl = null;
    if (overlayBox) { overlayBox.remove(); overlayBox = null; }
    if (overlayBadge) { overlayBadge.remove(); overlayBadge = null; }
    document.removeEventListener("mousemove", onMove, true);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKey, true);
    document.documentElement.style.cursor = "";
  }

  function onMove(e) {
    if (!picking) return;
    const t = e.target;
    if (!t || t === overlayBox || t === overlayBadge || t === document.body || t === document.documentElement) return;
    hoveredEl = t;
    const r = t.getBoundingClientRect();
    Object.assign(overlayBox.style, {
      display: "block",
      left: r.left + "px",
      top: r.top + "px",
      width: r.width + "px",
      height: r.height + "px"
    });
    const tag = t.tagName.toLowerCase() + (t.id ? "#" + t.id : (t.classList?.[0] ? "." + t.classList[0] : ""));
    overlayBadge.textContent = "Click to hide: " + tag.slice(0, 40) + " (Esc to cancel)";
    Object.assign(overlayBadge.style, {
      display: "block",
      left: Math.max(8, Math.min(r.left, window.innerWidth - 260)) + "px",
      top: (r.top > 30 ? (r.top - 26) : (r.bottom + 6)) + "px"
    });
  }

  function onClick(e) {
    if (!picking) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    const target = hoveredEl || e.target;
    const sel = buildSelector(target);
    if (sel) {
      zapped = loadZapped();
      if (!zapped.includes(sel)) zapped.push(sel);
      saveZapped(zapped);
      applyZapped(zapped);
    }
    stopPicker();
  }

  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      stopPicker();
    }
  }

  function startPicker() {
    if (picking) return;
    picking = true;
    overlayBox = document.createElement("div");
    Object.assign(overlayBox.style, {
      position: "fixed", pointerEvents: "none", zIndex: "2147483646", display: "none",
      border: "2px solid #0A84FF", background: "rgba(10,132,255,0.14)", borderRadius: "4px",
      boxSizing: "border-box", transition: "all 40ms ease"
    });
    overlayBadge = document.createElement("div");
    Object.assign(overlayBadge.style, {
      position: "fixed", pointerEvents: "none", zIndex: "2147483647", display: "none",
      background: "#111117", color: "#F0EFF9", border: "1px solid rgba(255,255,255,0.12)",
      borderRadius: "5px", padding: "3px 8px", fontFamily: "'Inter','Segoe UI',system-ui,sans-serif",
      fontSize: "11.5px", boxShadow: "0 6px 20px rgba(0,0,0,0.55)"
    });
    document.documentElement.append(overlayBox, overlayBadge);
    document.documentElement.style.cursor = "crosshair";
    document.addEventListener("mousemove", onMove, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey, true);
  }

  // Poll CSS signal variable --ardia-zap-cmd injected by Tweaks host (zero CSP/mixed-content issues)
  let lastCmd = "";
  setInterval(() => {
    try {
      const cmd = getComputedStyle(document.documentElement).getPropertyValue("--ardia-zap-cmd").trim();
      if (!cmd || cmd === lastCmd) return;
      lastCmd = cmd;
      if (cmd.startsWith("start-")) startPicker();
      else if (cmd.startsWith("stop-")) stopPicker();
      else if (cmd.startsWith("undo-")) {
        zapped = loadZapped();
        zapped.pop();
        saveZapped(zapped);
        applyZapped(zapped);
      } else if (cmd.startsWith("clear-")) {
        zapped = [];
        saveZapped(zapped);
        applyZapped(zapped);
      }
    } catch {}
  }, 140);
})();
