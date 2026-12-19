/**
 * V5.15 江湖對弈：手機往下滑提示「往下滑，看戰績與江湖榜 ↓」。
 * Same look and behaviour as the 古譜殘局 page hint (js/app.js wireScrollHint, V5.5.1–V5.9.3):
 * fixed bottom-centre dark gold-edged pill (CSS .scroll-hint in app.css), phones only (<= 600px), shown on every
 * load while something below is still out of view, hidden for this page view once the player scrolls past 24px
 * or taps it (tap = smooth scroll down to 我的戰績). If the bottom spot would cover the 4 control buttons, the pill
 * moves up onto the board's bottom frame edge; if it still sits on a piece, taps fall through to the board.
 */
const MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const scrollHintMobile = () => window.matchMedia("(max-width: 600px)").matches;
let scrollHintDone = false;

function hideScrollHint() {
  scrollHintDone = true;
  const el = document.getElementById("scroll-hint");
  if (el) el.hidden = true;
}
const BOUNCE_PX = 7;
function placeScrollHint(el) {
  const vv = window.visualViewport;
  let lift = 0;
  if (vv) lift = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
  el.style.top = "";
  el.style.bottom = "calc(" + Math.round(lift + 14) + "px + env(safe-area-inset-bottom))";
  const pill = el.firstElementChild || el;
  const anim = pill.style.animation;
  pill.style.animation = "none";
  const r = el.getBoundingClientRect();
  // V5.15: on tall phones the bottom spot lands on 「我的戰績」; treat the panels below the controls like the controls.
  const hit = [".controls", "#dy-record", "#dy-mine", "#dy-lb"].some((sel) => {
    const t = document.querySelector(sel);
    if (!t || t.hidden) return false;
    const q = t.getBoundingClientRect();
    return q.height > 0 && r.bottom > q.top - 4 && r.top < q.bottom + 4 && r.right > q.left && r.left < q.right;
  });
  const board = document.querySelector(".board-wrap");
  if (hit && board) {
    const bb = board.getBoundingClientRect().bottom;
    const top = Math.round(bb - r.height + 15);
    if (top > 0 && top + r.height < window.innerHeight) { el.style.top = top + "px"; el.style.bottom = "auto"; }
  }
  pill.style.animation = anim;
  const r2 = el.getBoundingClientRect();
  // V5.15: judge by the round clickable disc (hit circle), not the piece image box, whose transparent lower shadow
  // reaches ~10px below the disc. On 360px-wide phones the box shadow alone made the pill ignore taps.
  const restTop = r2.top;
  const onPiece = [...document.querySelectorAll("#board [data-piece-sq]")].some((p) => {
    const q = p.getBoundingClientRect();
    const disc = document.querySelector(`#board .hit[data-sq="${p.getAttribute("data-piece-sq")}"]`) || p;
    const d = disc.getBoundingClientRect();
    const cx = d.left + d.width / 2, cy = d.top + d.height / 2, rad = Math.max(d.width, d.height) / 2 || (q.bottom - q.top) / 2;
    if (!(q.right > r2.left && q.left < r2.right)) return false;
    // vertical: disc bottom vs pill top at the highest point of its bob (7px)
    return cy + rad > restTop - BOUNCE_PX && d.top < r2.bottom;
  });
  // V5.17.1: the pill is a button ("往下滑…"); it must always take the tap, even when it overlaps a piece.
  // (Previously it fell through to the board here, so on many phones the visible pill did nothing when tapped.)
  pill.style.pointerEvents = "auto";
  el.dataset.onPiece = onPiece ? "1" : "0";
}
function updateScrollHint() {
  const el = document.getElementById("scroll-hint");
  if (!el) return;
  if (scrollHintDone) { el.hidden = true; return; }
  if (window.scrollY > 24) { hideScrollHint(); return; }
  const overlayOpen = ["dy-result"].some((id) => { const o = document.getElementById(id); return o && !o.hidden; });
  const vv = window.visualViewport;
  const viewBottom = window.scrollY + (vv ? Math.min(window.innerHeight, vv.height + vv.offsetTop) : window.innerHeight);
  const moreBelow = document.documentElement.scrollHeight > viewBottom + 8;
  const show = scrollHintMobile() && moreBelow && !overlayOpen;
  el.hidden = !show;
  if (show) placeScrollHint(el);
}
function wireScrollHint() {
  const el = document.getElementById("scroll-hint");
  if (!el) return;
  el.style.pointerEvents = "none";
  const pill = el.querySelector(".scroll-hint-pill");
  if (pill) {
    pill.style.pointerEvents = "auto";
    pill.style.cursor = "pointer";
    pill.setAttribute("role", "button");
    pill.setAttribute("aria-label", "往下滑，看戰績與江湖榜");
    pill.addEventListener("click", () => {
      hideScrollHint();
      const target = document.getElementById("dy-mine");
      if (target) target.scrollIntoView({ behavior: MOTION ? "auto" : "smooth", block: "start" });
      else window.scrollTo({ top: window.innerHeight * 0.8, behavior: MOTION ? "auto" : "smooth" });
    });
  }
  window.addEventListener("scroll", () => {
    if (!scrollHintDone && window.scrollY > 24) hideScrollHint();
    else updateScrollHint();
  }, { passive: true });
  window.addEventListener("resize", updateScrollHint, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", updateScrollHint, { passive: true });
    window.visualViewport.addEventListener("scroll", updateScrollHint, { passive: true });
  }
  window.addEventListener("pageshow", (e) => { if (e.persisted) { scrollHintDone = false; updateScrollHint(); } });
  const mo = new MutationObserver(() => updateScrollHint());
  const res = document.getElementById("dy-result");
  if (res) mo.observe(res, { attributes: true, attributeFilter: ["hidden"] });
  setTimeout(updateScrollHint, 400);
  setTimeout(updateScrollHint, 1500);
}
wireScrollHint();
