/**
 * V5.14 「分享給朋友」: native share sheet first (Web Share API), then copy (Clipboard API → execCommand),
 * then a manual long-press copy box. Shared by index.html (古譜殘局) and duiyi.html (江湖對弈).
 */
const SITE = "https://rayimagestudio.com/gupu-yisha/";

function legacyCopy(text) {
  let ok = false;
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.setAttribute("readonly", "");
  // iOS Safari / IG / LINE in-app browsers only copy from an editable selection.
  area.contentEditable = "true";
  area.setAttribute("aria-hidden", "true");
  area.setAttribute("tabindex", "-1");
  // font-size 16px prevents iOS from zooming in when the textarea gets focus.
  area.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px;pointer-events:none;";
  document.body.appendChild(area);
  const sel = document.getSelection ? document.getSelection() : null;
  const prev = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
  try {
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length);
    ok = !!document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  if (prev && sel) {
    try { sel.removeAllRanges(); sel.addRange(prev); } catch { /* ignore */ }
  }
  return ok;
}

async function copyShare(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to execCommand */
  }
  return legacyCopy(text);
}

let toastTimer = 0;
function showToast(msg) {
  let t = document.getElementById("gp-share-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "gp-share-toast";
    t.className = "gp-share-toast";
    t.setAttribute("role", "status");
    t.setAttribute("aria-live", "polite");
    t.dataset.testid = "share-toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.hidden = false;
  t.classList.remove("out");
  // restart animation
  void t.offsetWidth;
  t.classList.add("in");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    t.classList.remove("in");
    t.classList.add("out");
    window.setTimeout(() => { if (t.classList.contains("out")) t.hidden = true; }, 350);
  }, 2400);
}

function manualBox() {
  let box = document.getElementById("gp-share-manual");
  if (box) return box;
  box = document.createElement("div");
  box.id = "gp-share-manual";
  box.className = "gp-share-manual";
  box.dataset.testid = "share-manual-box";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "手動複製分享連結");
  box.hidden = true;
  box.innerHTML =
    '<div class="gp-share-manual-card">' +
    '<p class="gp-share-manual-title">長按下方文字 → 全選 → 拷貝，就能貼給朋友</p>' +
    '<textarea class="gp-share-manual-text" data-testid="share-manual-text" readonly rows="4" aria-label="分享內容（長按全選後複製）"></textarea>' +
    '<button type="button" class="gp-share-manual-close" data-testid="share-manual-close">關閉</button>' +
    "</div>";
  document.body.appendChild(box);
  box.querySelector(".gp-share-manual-close").addEventListener("click", () => { box.hidden = true; });
  box.addEventListener("click", (e) => { if (e.target === box) box.hidden = true; });
  return box;
}

function showManual(text) {
  const box = manualBox();
  const ta = box.querySelector("textarea");
  ta.value = text;
  box.hidden = false;
  try { ta.focus({ preventScroll: true }); ta.select(); ta.setSelectionRange(0, text.length); } catch { /* ignore */ }
}

/**
 * Wire a 「分享給朋友」 button.
 * @param {HTMLElement} btn
 * @param {() => {title:string, text:string, url:string}} getPayload
 */
export function wireShare(btn, getPayload) {
  if (!btn) return;
  const label = btn.querySelector(".share-label");
  const orig = label ? label.textContent : "";
  let labelTimer = 0;
  const flash = (s) => {
    if (!label) return;
    label.textContent = s;
    window.clearTimeout(labelTimer);
    labelTimer = window.setTimeout(() => { label.textContent = orig; }, 2000);
  };
  let busy = false;
  btn.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    const p = getPayload();
    const copyStr = p.text + " " + p.url;
    try {
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ title: p.title, text: p.text, url: p.url });
          btn.dataset.shareResult = "shared";
          return;
        } catch (err) {
          if (err && err.name === "AbortError") { btn.dataset.shareResult = "cancelled"; return; }
          // WebView refused / not allowed → fall back to copying
        }
      }
      const ok = await copyShare(copyStr);
      if (ok) {
        btn.dataset.shareResult = "copied";
        showToast("已複製分享連結，直接貼給朋友吧！");
        flash("已複製 ✓");
      } else {
        btn.dataset.shareResult = "manual";
        showManual(copyStr);
      }
    } finally {
      busy = false;
    }
  });
}


/* ===================== V5.17.2 「複製網址」 ===================== */
const COPY_LINK_TEXT = {
  "zh-Hant": { label: "複製網址", done: "已複製！", fail: "請長按下方網址 → 全選 → 拷貝" },
  "zh-Hans": { label: "复制网址", done: "已复制！", fail: "请长按下方网址 → 全选 → 拷贝" },
  en: { label: "Copy Link", done: "Copied!", fail: "Long-press the link below → Select All → Copy" },
  vi: { label: "Sao chép link", done: "Đã sao chép!", fail: "Nhấn giữ liên kết bên dưới → Chọn tất cả → Sao chép" },
};
function copyLinkText() {
  const l = (document.documentElement.getAttribute("lang") || "zh-Hant").toLowerCase();
  if (l.startsWith("zh-hans") || l === "zh-cn" || l === "zh-sg") return COPY_LINK_TEXT["zh-Hans"];
  if (l.startsWith("en")) return COPY_LINK_TEXT.en;
  if (l.startsWith("vi")) return COPY_LINK_TEXT.vi;
  return COPY_LINK_TEXT["zh-Hant"];
}

/**
 * Copy a clean URL. Runs the synchronous execCommand copy FIRST, inside the tap gesture
 * (iOS Safari / IG / LINE in-app browsers), then confirms with the async Clipboard API.
 * Resolves true when either path reports success.
 */
function copyCleanUrl(url, legacyAlreadyOk) {
  let clip = null;
  try {
    if (window.isSecureContext !== false && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      clip = navigator.clipboard.writeText(url).then(() => true, () => false);
    }
  } catch {
    clip = null;
  }
  if (!clip) return Promise.resolve(legacyAlreadyOk);
  return clip.then((ok) => {
    if (ok) return true;
    if (legacyAlreadyOk) return true;
    return legacyCopy(url); // last synchronous retry
  });
}

function showCopyManual(url) {
  const box = manualBox();
  const t = copyLinkText();
  box.querySelector(".gp-share-manual-title").textContent = t.fail;
  const ta = box.querySelector("textarea");
  ta.value = url;
  box.hidden = false;
  try { ta.focus({ preventScroll: true }); ta.select(); ta.setSelectionRange(0, url.length); } catch { /* ignore */ }
}

/**
 * Wire a 「複製網址」 button: copies ONLY the clean URL returned by getUrl().
 * @param {HTMLElement} btn
 * @param {() => string} getUrl
 */
export function wireCopyLink(btn, getUrl) {
  if (!btn) return;
  const label = btn.querySelector(".share-label");
  let labelTimer = 0;
  let flashing = false;
  const paint = () => {
    const t = copyLinkText();
    btn.setAttribute("aria-label", t.label);
    if (label && !flashing) label.textContent = t.label;
    if (label && flashing) label.textContent = t.done;
  };
  paint();
  try {
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  } catch { /* ignore */ }

  btn.addEventListener("click", () => {
    const url = String(getUrl() || "").trim();
    if (!url) return;
    // Synchronous copy while the user gesture is still active.
    const legacyOk = legacyCopy(url);
    copyCleanUrl(url, legacyOk).then((ok) => {
      if (ok) {
        btn.dataset.copyResult = "copied";
        flashing = true;
        paint();
        window.clearTimeout(labelTimer);
        labelTimer = window.setTimeout(() => { flashing = false; paint(); }, 2000);
        showToast(copyLinkText().done);
      } else {
        btn.dataset.copyResult = "manual";
        showCopyManual(url);
      }
    });
  });
}

export { SITE as SHARE_SITE };
