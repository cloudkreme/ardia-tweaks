// Tweaks for Ardia - Floating Draggable Site Boosts Card (Shadow DOM, Trusted Types safe, zero innerHTML)
(() => {
  if (window.__ardiaBoostsV2) return;
  if (!/^https?:$/i.test(location.protocol)) return;
  if (document.querySelector('meta[name="ardia-ai-workspace"]')) return;
  window.__ardiaBoostsV2 = true;

  const STORAGE_KEY = "ardia_site_boost_v1:" + location.hostname.toLowerCase();
  const STYLE_ID = "ardia-site-boost-css";
  const DEFAULTS = {
    enabled: true, brightness: 100, contrast: 100, saturate: 100, hue: 0,
    tint: "", tintOpacity: 0, size: 100, textCase: "none", css: ""
  };
  const SWATCHES = ["", "#6C63FF", "#3B9BFF", "#2DD4BF", "#F59E0B", "#F43F5E", "#A855F7"];

  function loadBoost() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULTS };
      return { ...DEFAULTS, ...JSON.parse(raw) };
    } catch { return { ...DEFAULTS }; }
  }

  function saveBoost(b) {
    try {
      const isDefault = b.brightness === 100 && b.contrast === 100 && b.saturate === 100 &&
        b.hue === 0 && !b.tint && !b.tintOpacity && b.size === 100 &&
        b.textCase === "none" && !(b.css || "").trim();
      if (isDefault) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(b));
    } catch {}
  }

  function buildCss(b) {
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
    if ((b.css || "").trim()) rules.push(b.css.trim());
    return rules.join("\n");
  }

  let boost = loadBoost();
  function applyCss() {
    const css = buildCss(boost);
    let st = document.getElementById(STYLE_ID);
    if (!css) { if (st) st.remove(); return; }
    if (!st) {
      st = document.createElement("style");
      st.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(st);
    }
    st.textContent = css;
  }
  applyCss();

  // Floating Draggable Shadow DOM Card
  let hostEl = null;
  let open = false;
  let cardPos = { x: Math.max(16, window.innerWidth - 286), y: 20 };
  let lastToggleAt = 0;

  function el(tag, cls, txt) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = String(txt);
    return n;
  }

  function closeCard() {
    open = false;
    if (hostEl) { hostEl.remove(); hostEl = null; }
  }

  function openCard() {
    if (hostEl) hostEl.remove();
    open = true;
    boost = loadBoost();

    hostEl = document.createElement("div");
    hostEl.id = "ardia-boosts-card-host";
    Object.assign(hostEl.style, { position: "fixed", inset: "0", pointerEvents: "none", zIndex: "2147483646" });
    for (const ev of ["keydown", "keypress", "keyup"]) {
      hostEl.addEventListener(ev, (e) => { if (e.key !== "Escape") e.stopPropagation(); });
    }

    const sr = hostEl.attachShadow({ mode: "open" });
    const css = document.createElement("style");
    css.textContent = `
      :host { all: initial; font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; color: #ECEBF5; font-size: 12.5px; }
      *, *::before, *::after { box-sizing: border-box; font-family: inherit; }
      .card {
        position: fixed; width: 268px; max-height: calc(100vh - 32px); overflow-y: auto;
        background: #111118; border: 1px solid rgba(255,255,255,0.09); border-radius: 13px;
        box-shadow: 0 20px 52px rgba(0,0,0,0.68); pointer-events: auto; user-select: none;
        display: flex; flex-direction: column; overscroll-behavior: contain;
      }
      .head {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 10px 10px 10px 13px; background: #15151E;
        border-bottom: 1px solid rgba(255,255,255,0.06); cursor: grab;
      }
      .head:active { cursor: grabbing; }
      .head-info { min-width: 0; flex: 1; display: flex; flex-direction: column; }
      .host-name { font-size: 13px; font-weight: 600; color: #ECEBF5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .host-sub { font-size: 10.5px; color: #7C7C8E; }
      .head-acts { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
      .toggle {
        width: 32px; height: 18px; border-radius: 99px; border: none; padding: 2px;
        cursor: pointer; display: flex; align-items: center; background: #3A3A48; transition: background 120ms;
      }
      .toggle.on { background: #0A84FF; justify-content: flex-end; }
      .toggle-dot { width: 14px; height: 14px; border-radius: 50%; background: #FFF; }
      .x-btn {
        width: 24px; height: 24px; border: none; border-radius: 6px; background: transparent;
        color: #8E8EA0; cursor: pointer; font-size: 15px; line-height: 1;
      }
      .x-btn:hover { background: rgba(255,255,255,0.08); color: #ECEBF5; }
      .body { padding: 11px 12px 12px; display: flex; flex-direction: column; gap: 11px; }
      .sec { display: flex; flex-direction: column; gap: 7px; }
      .sec-title { font-size: 10.5px; font-weight: 600; color: #747486; text-transform: uppercase; letter-spacing: 0.04em; }
      .row { display: flex; align-items: center; gap: 8px; }
      .lbl { width: 64px; font-size: 12px; color: #B8B8C8; flex-shrink: 0; }
      .val { width: 38px; text-align: right; font-size: 11.5px; color: #8A8A9C; flex-shrink: 0; font-variant-numeric: tabular-nums; }
      input[type="range"] {
        flex: 1; min-width: 0; accent-color: #0A84FF; height: 4px; cursor: pointer;
      }
      .swatches { display: flex; align-items: center; gap: 6px; flex: 1; }
      .sw {
        width: 18px; height: 18px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,0.16);
        cursor: pointer; padding: 0; background: #1B1B26; flex-shrink: 0;
      }
      .sw.active { border-color: #FFF; transform: scale(1.12); }
      .sw-none { position: relative; }
      .sw-none::after { content: ''; position: absolute; left: 2px; right: 2px; top: 7px; height: 1.5px; background: #E87566; transform: rotate(-45deg); }
      .color-inp { width: 22px; height: 22px; border: none; background: transparent; padding: 0; cursor: pointer; }
      .seg { display: flex; gap: 4px; flex: 1; }
      .seg-btn {
        flex: 1; height: 25px; border: none; border-radius: 6px; background: #191924;
        color: #A6A6B8; font: inherit; font-size: 11.5px; cursor: pointer;
      }
      .seg-btn:hover { background: #232332; color: #ECEBF5; }
      .seg-btn.active { background: #0A84FF; color: #FFF; font-weight: 500; }
      textarea {
        width: 100%; min-height: 54px; resize: vertical; background: #161620;
        border: 1px solid rgba(255,255,255,0.07); border-radius: 7px; padding: 7px 8px;
        color: #ECEBF5; font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; outline: none;
      }
      textarea:focus { border-color: rgba(255,255,255,0.16); }
      .foot { display: flex; align-items: center; justify-content: flex-end; gap: 6px; padding-top: 2px; }
      .btn {
        border: none; border-radius: 6px; padding: 5px 10px; background: #1A1A26;
        color: #CFCFE0; font: inherit; font-size: 11.5px; cursor: pointer;
      }
      .btn:hover { background: #252536; color: #FFF; }
    `;
    sr.appendChild(css);

    const card = el("div", "card");
    card.style.left = Math.max(8, Math.min(cardPos.x, window.innerWidth - 276)) + "px";
    card.style.top = Math.max(8, Math.min(cardPos.y, window.innerHeight - 120)) + "px";
    card.addEventListener("wheel", (e) => e.stopPropagation(), { passive: true });

    const head = el("div", "head");
    const hInfo = el("div", "head-info");
    hInfo.append(el("span", "host-name", location.hostname), el("span", "host-sub", "Site Boost · works with Adaptive Dark Mode"));
    const hActs = el("div", "head-acts");
    const tog = el("button", "toggle" + (boost.enabled ? " on" : ""));
    tog.appendChild(el("span", "toggle-dot"));
    tog.onclick = () => {
      boost.enabled = !boost.enabled;
      tog.classList.toggle("on", boost.enabled);
      applyCss(); saveBoost(boost);
    };
    const xBtn = el("button", "x-btn", "×");
    xBtn.onclick = closeCard;
    hActs.append(tog, xBtn);
    head.append(hInfo, hActs);

    head.addEventListener("mousedown", (e) => {
      if (e.target.closest("button")) return;
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY, ox = cardPos.x, oy = cardPos.y;
      const onMove = (ev) => {
        cardPos.x = Math.max(8, Math.min(window.innerWidth - 276, ox + (ev.clientX - sx)));
        cardPos.y = Math.max(8, Math.min(window.innerHeight - 60, oy + (ev.clientY - sy)));
        card.style.left = cardPos.x + "px";
        card.style.top = cardPos.y + "px";
      };
      const onUp = () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });
    card.appendChild(head);

    const body = el("div", "body");
    const updateVal = (key, val) => { boost[key] = val; applyCss(); saveBoost(boost); };

    function makeSlider(label, key, min, max, unit) {
      const r = el("div", "row");
      const valEl = el("span", "val", boost[key] + unit);
      const inp = document.createElement("input");
      inp.type = "range"; inp.min = String(min); inp.max = String(max); inp.value = String(boost[key]);
      inp.oninput = () => {
        const n = Number(inp.value);
        valEl.textContent = n + unit;
        updateVal(key, n);
      };
      r.append(el("span", "lbl", label), inp, valEl);
      return { row: r, inp, valEl };
    }

    // Color & tone section
    const sColor = el("div", "sec");
    sColor.appendChild(el("div", "sec-title", "Color & tone"));
    const slBri = makeSlider("Brightness", "brightness", 60, 140, "%");
    const slCon = makeSlider("Contrast", "contrast", 60, 150, "%");
    const slSat = makeSlider("Saturation", "saturate", 0, 200, "%");
    const slHue = makeSlider("Hue", "hue", 0, 360, "°");
    const slTintLvl = makeSlider("Tint level", "tintOpacity", 0, 40, "%");

    const tintRow = el("div", "row");
    tintRow.appendChild(el("span", "lbl", "Tint"));
    const swWrap = el("div", "swatches");
    const swBtns = [];
    const pickTint = (hex) => {
      boost.tint = hex;
      if (hex && !boost.tintOpacity) {
        boost.tintOpacity = 15;
        slTintLvl.inp.value = "15";
        slTintLvl.valEl.textContent = "15%";
      }
      if (!hex) {
        boost.tintOpacity = 0;
        slTintLvl.inp.value = "0";
        slTintLvl.valEl.textContent = "0%";
      }
      swBtns.forEach(([h, b]) => b.classList.toggle("active", h.toLowerCase() === (boost.tint || "").toLowerCase()));
      applyCss(); saveBoost(boost);
    };
    for (const hex of SWATCHES) {
      const b = el("button", "sw" + (!hex ? " sw-none" : "") + (hex.toLowerCase() === (boost.tint || "").toLowerCase() ? " active" : ""));
      if (hex) b.style.background = hex;
      b.title = hex || "No tint";
      b.onclick = () => pickTint(hex);
      swBtns.push([hex, b]);
      swWrap.appendChild(b);
    }
    const cInp = document.createElement("input");
    cInp.type = "color"; cInp.className = "color-inp"; cInp.value = /^#[0-9a-f]{6}$/i.test(boost.tint) ? boost.tint : "#6C63FF";
    cInp.oninput = () => pickTint(cInp.value);
    swWrap.appendChild(cInp);
    tintRow.appendChild(swWrap);

    sColor.append(slBri.row, slCon.row, slSat.row, slHue.row, tintRow, slTintLvl.row);
    body.appendChild(sColor);

    // Text section
    const sText = el("div", "sec");
    sText.appendChild(el("div", "sec-title", "Text"));
    const slSize = makeSlider("Size", "size", 80, 150, "%");
    const caseRow = el("div", "row");
    caseRow.appendChild(el("span", "lbl", "Case"));
    const seg = el("div", "seg");
    const caseBtns = [];
    for (const [val, txt] of [["none", "Off"], ["lowercase", "abc"], ["uppercase", "ABC"], ["capitalize", "Abc"]]) {
      const b = el("button", "seg-btn" + (boost.textCase === val ? " active" : ""), txt);
      b.onclick = () => {
        caseBtns.forEach(([v, elB]) => elB.classList.toggle("active", v === val));
        updateVal("textCase", val);
      };
      caseBtns.push([val, b]);
      seg.appendChild(b);
    }
    caseRow.appendChild(seg);
    sText.append(slSize.row, caseRow);
    body.appendChild(sText);

    // Custom CSS section
    const sCss = el("div", "sec");
    sCss.appendChild(el("div", "sec-title", "Custom CSS"));
    const ta = document.createElement("textarea");
    ta.placeholder = "body { max-width: 900px; }";
    ta.value = boost.css || "";
    ta.oninput = () => updateVal("css", ta.value);
    sCss.appendChild(ta);
    body.appendChild(sCss);

    // Footer
    const foot = el("div", "foot");
    const resetBtn = el("button", "btn", "Reset site");
    resetBtn.onclick = () => {
      boost = { ...DEFAULTS };
      applyCss(); saveBoost(boost);
      openCard();
    };
    foot.appendChild(resetBtn);
    body.appendChild(foot);

    card.appendChild(body);
    sr.appendChild(card);
    document.documentElement.appendChild(hostEl);
  }

  function toggleCard() {
    const now = Date.now();
    if (now - lastToggleAt < 250) return;
    lastToggleAt = now;
    if (open) closeCard();
    else openCard();
  }

  // Alt+B shortcut inside webpage + Escape to close
  let lastKeyToggleAt = 0;
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && open) { closeCard(); return; }
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.key.toLowerCase() === "b") {
      e.preventDefault(); e.stopPropagation();
      lastKeyToggleAt = Date.now();
      toggleCard();
    }
  }, true);

  // Watch for CSS custom property signal updated by Tweaks updates.js when Site Controls Boosts icon is clicked
  let lastNonce = getComputedStyle(document.documentElement).getPropertyValue("--ardia-boosts-nonce").trim();
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    const cur = getComputedStyle(document.documentElement).getPropertyValue("--ardia-boosts-nonce").trim();
    if (cur && cur !== lastNonce) {
      lastNonce = cur;
      if (Date.now() - lastKeyToggleAt < 900) return;
      toggleCard();
    }
  }, 140);
})();
