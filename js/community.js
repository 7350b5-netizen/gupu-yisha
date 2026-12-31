/**
 * V5.17: Compact 4-language switcher + Lightweight Q&A Modal + Guest Feedback & Official Replies Board.
 * Shared across index.html and duiyi.html. 100% XSS-safe DOM rendering (textContent only, never raw innerHTML).
 */
import { API_BASE } from "./api.js?v=v5.19";
import {
  SUPPORTED_LANGS,
  LANG_SHORT,
  LANG_NAMES,
  getLang,
  setLang,
  onLangChange,
  dict,
  puzzleText,
  applyPageI18n,
} from "./i18n.js?v=v5.37.1";

const LOCAL_FB_KEY = "gupu-yisha:local-feedback";
const PUZZLE_SLUGS = [
  "qixing", "qiuyin", "qianli", "yema",
  "kaichuang", "cema", "beishui", "luohua", "paoda", "xiaozhengdong", "dazhengxi",
  "hongmen", "huoshao",
];
const CATEGORY_KEYS = ["move_discussion", "suggestion", "bug_report", "puzzle_request"];

function resolveFeedbackApiBase() {
  try {
    const q = new URLSearchParams(location.search || "").get("apiBase");
    if (q && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(q.trim())) {
      return q.trim().replace(/\/$/, "");
    }
  } catch { /* ignore */ }
  return API_BASE || "";
}

function readLocalPosts() {
  try {
    const raw = localStorage.getItem(LOCAL_FB_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeLocalPosts(arr) {
  try {
    localStorage.setItem(LOCAL_FB_KEY, JSON.stringify(arr.slice(0, 50)));
  } catch { /* ignore */ }
}

function formatUtcTimestamp(ts) {
  if (!ts) return "";
  try {
    const iso = String(ts).includes("T") ? String(ts) : String(ts).replace(" ", "T") + "Z";
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return String(ts);
    return dt.toLocaleString(undefined, { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  } catch {
    return String(ts);
  }
}

let activeTab = "qa"; // "qa" | "feedback"
let modalEl = null;
let loadedItems = [];

function currentPuzzleSlug() {
  if (document.body && document.body.classList.contains("duiyi-page")) return "duiyi";
  const active = document.querySelector(".card.active[data-puzzle]");
  return (active && active.dataset.puzzle) || "general";
}

function buildUtilBar() {
  const main = document.querySelector("main.main");
  if (!main || document.getElementById("util-bar")) return;

  const bar = document.createElement("div");
  bar.id = "util-bar";
  bar.className = "util-bar";
  bar.setAttribute("data-testid", "util-bar");

  const langGroup = document.createElement("div");
  langGroup.className = "lang-switch";
  langGroup.setAttribute("role", "group");
  langGroup.setAttribute("data-testid", "lang-switch");

  for (const code of SUPPORTED_LANGS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-btn";
    btn.dataset.lang = code;
    btn.setAttribute("data-testid", "lang-" + code);
    btn.setAttribute("aria-label", LANG_NAMES[code]);
    btn.textContent = LANG_SHORT[code];
    btn.addEventListener("click", () => {
      setLang(code, { persist: true });
    });
    langGroup.appendChild(btn);
  }

  const actions = document.createElement("div");
  actions.className = "util-actions";

  const qaBtn = document.createElement("button");
  qaBtn.type = "button";
  qaBtn.id = "qa-open-btn";
  qaBtn.className = "util-btn";
  qaBtn.setAttribute("data-testid", "qa-open-btn");
  qaBtn.addEventListener("click", () => openCommunityModal("qa"));

  const fbBtn = document.createElement("button");
  fbBtn.type = "button";
  fbBtn.id = "fb-open-btn";
  fbBtn.className = "util-btn util-btn-fb";
  fbBtn.setAttribute("data-testid", "fb-open-btn");
  fbBtn.addEventListener("click", () => openCommunityModal("feedback"));

  actions.append(qaBtn, fbBtn);
  bar.append(langGroup, actions);
  main.insertBefore(bar, main.firstChild);
}

function buildModal() {
  if (document.getElementById("community-modal")) {
    modalEl = document.getElementById("community-modal");
    return;
  }

  const overlay = document.createElement("div");
  overlay.id = "community-modal";
  overlay.className = "comm-overlay";
  overlay.setAttribute("data-testid", "community-modal");
  overlay.hidden = true;

  const sheet = document.createElement("div");
  sheet.className = "comm-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-labelledby", "comm-modal-title");

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.id = "comm-close";
  closeBtn.className = "comm-close";
  closeBtn.setAttribute("data-testid", "comm-close");
  closeBtn.textContent = "×";
  closeBtn.addEventListener("click", closeCommunityModal);

  const tabs = document.createElement("div");
  tabs.className = "comm-tabs";
  tabs.setAttribute("role", "tablist");

  const tabQa = document.createElement("button");
  tabQa.type = "button";
  tabQa.id = "comm-tab-qa";
  tabQa.className = "comm-tab";
  tabQa.setAttribute("role", "tab");
  tabQa.setAttribute("data-testid", "comm-tab-qa");
  tabQa.addEventListener("click", () => switchTab("qa"));

  const tabFb = document.createElement("button");
  tabFb.type = "button";
  tabFb.id = "comm-tab-fb";
  tabFb.className = "comm-tab";
  tabFb.setAttribute("role", "tab");
  tabFb.setAttribute("data-testid", "comm-tab-fb");
  tabFb.addEventListener("click", () => switchTab("feedback"));

  tabs.append(tabQa, tabFb);

  const titleEl = document.createElement("h2");
  titleEl.id = "comm-modal-title";
  titleEl.className = "comm-title";

  const subEl = document.createElement("p");
  subEl.id = "comm-modal-sub";
  subEl.className = "comm-sub";

  // Q&A panel
  const qaPanel = document.createElement("div");
  qaPanel.id = "comm-panel-qa";
  qaPanel.setAttribute("data-testid", "qa-panel");

  const qaList = document.createElement("div");
  qaList.id = "comm-qa-list";
  qaList.className = "qa-list";

  const qaToFb = document.createElement("button");
  qaToFb.type = "button";
  qaToFb.id = "comm-qa-to-fb";
  qaToFb.className = "qa-cta-btn";
  qaToFb.addEventListener("click", () => switchTab("feedback"));

  qaPanel.append(qaList, qaToFb);

  // Feedback panel
  const fbPanel = document.createElement("div");
  fbPanel.id = "comm-panel-fb";
  fbPanel.setAttribute("data-testid", "feedback-panel");
  fbPanel.hidden = true;

  const form = document.createElement("form");
  form.id = "fb-form";
  form.className = "fb-form";
  form.setAttribute("data-testid", "fb-form");

  const row2 = document.createElement("div");
  row2.className = "fb-row-2";

  const nickWrap = document.createElement("div");
  nickWrap.className = "fb-field";
  const nickLabel = document.createElement("label");
  nickLabel.id = "fb-nick-label";
  nickLabel.htmlFor = "fb-nick";
  const nickInput = document.createElement("input");
  nickInput.id = "fb-nick";
  nickInput.name = "nickname";
  nickInput.maxLength = 20;
  nickInput.autocomplete = "nickname";
  nickInput.setAttribute("data-testid", "fb-nick");
  nickWrap.append(nickLabel, nickInput);

  const catWrap = document.createElement("div");
  catWrap.className = "fb-field";
  const catLabel = document.createElement("label");
  catLabel.id = "fb-cat-label";
  catLabel.htmlFor = "fb-category";
  const catSelect = document.createElement("select");
  catSelect.id = "fb-category";
  catSelect.name = "category";
  catSelect.setAttribute("data-testid", "fb-category");
  catWrap.append(catLabel, catSelect);

  row2.append(nickWrap, catWrap);

  const puzWrap = document.createElement("div");
  puzWrap.className = "fb-field";
  const puzLabel = document.createElement("label");
  puzLabel.id = "fb-puzzle-label";
  puzLabel.htmlFor = "fb-puzzle";
  const puzSelect = document.createElement("select");
  puzSelect.id = "fb-puzzle";
  puzSelect.name = "puzzle";
  puzSelect.setAttribute("data-testid", "fb-puzzle");
  puzWrap.append(puzLabel, puzSelect);

  const msgWrap = document.createElement("div");
  msgWrap.className = "fb-field";
  const msgLabel = document.createElement("label");
  msgLabel.id = "fb-msg-label";
  msgLabel.htmlFor = "fb-message";
  const msgArea = document.createElement("textarea");
  msgArea.id = "fb-message";
  msgArea.name = "message";
  msgArea.maxLength = 500;
  msgArea.required = true;
  msgArea.setAttribute("data-testid", "fb-message");
  msgWrap.append(msgLabel, msgArea);

  const metaRow = document.createElement("div");
  metaRow.className = "fb-meta-row";
  const countSpan = document.createElement("span");
  countSpan.id = "fb-count";
  countSpan.className = "fb-count";
  countSpan.textContent = "0 / 500";
  const submitBtn = document.createElement("button");
  submitBtn.type = "submit";
  submitBtn.id = "fb-submit";
  submitBtn.className = "fb-submit";
  submitBtn.setAttribute("data-testid", "fb-submit");
  metaRow.append(countSpan, submitBtn);

  const statusP = document.createElement("p");
  statusP.id = "fb-status";
  statusP.className = "fb-status";
  statusP.setAttribute("data-testid", "fb-status");
  statusP.setAttribute("aria-live", "polite");
  statusP.hidden = true;

  msgArea.addEventListener("input", () => {
    countSpan.textContent = Array.from(msgArea.value).length + " / 500";
  });

  form.addEventListener("submit", handleFeedbackSubmit);
  form.append(row2, puzWrap, msgWrap, metaRow, statusP);

  const listHead = document.createElement("h3");
  listHead.id = "fb-list-head";
  listHead.className = "fb-list-head";

  const listUl = document.createElement("ul");
  listUl.id = "fb-list";
  listUl.className = "fb-list";
  listUl.setAttribute("data-testid", "fb-list");

  fbPanel.append(form, listHead, listUl);
  sheet.append(closeBtn, tabs, titleEl, subEl, qaPanel, fbPanel);
  overlay.appendChild(sheet);

  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeCommunityModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && !modalEl.hidden) closeCommunityModal();
  });

  document.body.appendChild(overlay);
  modalEl = overlay;
}

function syncCommunityTexts() {
  const d = dict();
  const lang = getLang();

  // Util bar
  const langSwitch = document.querySelector(".lang-switch");
  if (langSwitch) langSwitch.setAttribute("aria-label", d.utilLangLabel);
  for (const btn of document.querySelectorAll(".lang-btn[data-lang]")) {
    btn.setAttribute("aria-pressed", btn.dataset.lang === lang ? "true" : "false");
  }
  const qaBtn = document.getElementById("qa-open-btn");
  if (qaBtn) qaBtn.textContent = d.utilQa;
  const fbBtn = document.getElementById("fb-open-btn");
  if (fbBtn) fbBtn.textContent = d.utilFeedback;

  if (!modalEl) return;

  const closeBtn = document.getElementById("comm-close");
  if (closeBtn) closeBtn.setAttribute("aria-label", d.close);

  const tabQa = document.getElementById("comm-tab-qa");
  const tabFb = document.getElementById("comm-tab-fb");
  if (tabQa) tabQa.textContent = d.fbTabQa;
  if (tabFb) tabFb.textContent = d.fbTabBoard;

  syncModalHeader();

  // Q&A items
  const qaList = document.getElementById("comm-qa-list");
  if (qaList) {
    qaList.textContent = "";
    d.faq.forEach((item, idx) => {
      const det = document.createElement("details");
      det.className = "qa-item";
      if (idx === 0) det.open = true;
      const sum = document.createElement("summary");
      sum.textContent = item.q;
      const ans = document.createElement("p");
      ans.className = "qa-answer";
      ans.textContent = item.a;
      det.append(sum, ans);
      qaList.appendChild(det);
    });
  }
  const qaToFb = document.getElementById("comm-qa-to-fb");
  if (qaToFb) qaToFb.textContent = d.qaToFeedback;

  // Feedback form labels & selects
  const setT = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  setT("fb-nick-label", d.fbNickLabel);
  setT("fb-cat-label", d.fbCatLabel);
  setT("fb-puzzle-label", d.fbPuzzleLabel);
  setT("fb-msg-label", d.fbMsgLabel);
  setT("fb-list-head", d.fbListTitle);

  const nickInput = document.getElementById("fb-nick");
  if (nickInput) nickInput.placeholder = d.fbNickPh;
  const msgArea = document.getElementById("fb-message");
  if (msgArea) msgArea.placeholder = d.fbMsgPh;
  const submitBtn = document.getElementById("fb-submit");
  if (submitBtn && !submitBtn.disabled) submitBtn.textContent = d.fbSubmit;

  const catSel = document.getElementById("fb-category");
  if (catSel) {
    const prev = catSel.value || "move_discussion";
    catSel.textContent = "";
    for (const k of CATEGORY_KEYS) {
      const opt = document.createElement("option");
      opt.value = k;
      opt.textContent = (d.fbCategories && d.fbCategories[k]) || k;
      catSel.appendChild(opt);
    }
    catSel.value = CATEGORY_KEYS.includes(prev) ? prev : "move_discussion";
  }

  const puzSel = document.getElementById("fb-puzzle");
  if (puzSel) {
    const prev = puzSel.value || currentPuzzleSlug();
    puzSel.textContent = "";
    const addOpt = (val, label) => {
      const opt = document.createElement("option");
      opt.value = val;
      opt.textContent = label;
      puzSel.appendChild(opt);
    };
    addOpt("general", d.fbScopeGeneral);
    addOpt("duiyi", d.fbScopeDuiyi);
    for (const slug of PUZZLE_SLUGS) {
      const pt = puzzleText(slug, lang);
      addOpt(slug, pt ? pt.title : slug);
    }
    puzSel.value = Array.from(puzSel.options).some((o) => o.value === prev) ? prev : "general";
  }

  renderFeedbackList(loadedItems);
}

function syncModalHeader() {
  const d = dict();
  const titleEl = document.getElementById("comm-modal-title");
  const subEl = document.getElementById("comm-modal-sub");
  const tabQa = document.getElementById("comm-tab-qa");
  const tabFb = document.getElementById("comm-tab-fb");
  const qaPanel = document.getElementById("comm-panel-qa");
  const fbPanel = document.getElementById("comm-panel-fb");

  const isQa = activeTab === "qa";
  if (titleEl) titleEl.textContent = isQa ? d.qaModalTitle : d.fbModalTitle;
  if (subEl) subEl.textContent = isQa ? d.qaModalSub : d.fbModalSub;
  if (tabQa) tabQa.setAttribute("aria-selected", isQa ? "true" : "false");
  if (tabFb) tabFb.setAttribute("aria-selected", isQa ? "false" : "true");
  if (qaPanel) qaPanel.hidden = !isQa;
  if (fbPanel) fbPanel.hidden = isQa;
}

export function openCommunityModal(tab = "qa") {
  buildModal();
  activeTab = tab === "feedback" ? "feedback" : "qa";
  syncCommunityTexts();
  const puzSel = document.getElementById("fb-puzzle");
  if (puzSel) puzSel.value = currentPuzzleSlug();
  modalEl.hidden = false;
  if (activeTab === "feedback") fetchFeedbackList();
}

export function closeCommunityModal() {
  if (modalEl) modalEl.hidden = true;
}

function switchTab(tab) {
  activeTab = tab === "feedback" ? "feedback" : "qa";
  syncModalHeader();
  if (activeTab === "feedback") fetchFeedbackList();
}

function puzzleLabel(slug) {
  const d = dict();
  if (!slug || slug === "general") return d.fbScopeGeneral;
  if (slug === "duiyi") return d.fbScopeDuiyi;
  const pt = puzzleText(slug);
  return pt ? pt.title : slug;
}

function renderFeedbackList(items, { loading = false } = {}) {
  const listUl = document.getElementById("fb-list");
  if (!listUl) return;
  const d = dict();
  listUl.textContent = "";

  if (loading) {
    const li = document.createElement("li");
    li.className = "fb-empty";
    li.textContent = d.fbLoading;
    listUl.appendChild(li);
    return;
  }

  if (!items || !items.length) {
    const li = document.createElement("li");
    li.className = "fb-empty";
    li.textContent = d.fbEmpty;
    listUl.appendChild(li);
    return;
  }

  for (const item of items) {
    const li = document.createElement("li");
    li.className = "fb-post";
    li.setAttribute("data-testid", "fb-post");
    if (item.id != null) li.dataset.postId = String(item.id);

    const top = document.createElement("div");
    top.className = "fb-post-top";

    const nickEl = document.createElement("span");
    nickEl.className = "fb-post-nick";
    nickEl.textContent = item.nickname || d.fbNickPh;

    const catEl = document.createElement("span");
    catEl.className = "fb-post-badge";
    catEl.textContent = (d.fbCategories && d.fbCategories[item.category]) || item.category || "";

    const puzEl = document.createElement("span");
    puzEl.className = "fb-post-badge";
    puzEl.textContent = puzzleLabel(item.puzzle);

    const timeEl = document.createElement("span");
    timeEl.className = "fb-post-time";
    timeEl.textContent = formatUtcTimestamp(item.created_at);

    top.append(nickEl, catEl, puzEl, timeEl);

    const msgEl = document.createElement("p");
    msgEl.className = "fb-post-msg";
    msgEl.textContent = item.message || "";

    li.append(top, msgEl);

    if (item.reply_text) {
      const rep = document.createElement("div");
      rep.className = "fb-reply";
      rep.setAttribute("data-testid", "fb-reply");

      const repHead = document.createElement("div");
      repHead.className = "fb-reply-head";
      const repLabel = document.createElement("span");
      repLabel.textContent = d.fbOfficialReply;
      const repTime = document.createElement("span");
      repTime.className = "fb-reply-time";
      repTime.textContent = formatUtcTimestamp(item.replied_at);
      repHead.append(repLabel, repTime);

      const repBody = document.createElement("p");
      repBody.className = "fb-reply-body";
      repBody.textContent = item.reply_text;

      rep.append(repHead, repBody);
      li.appendChild(rep);
    }

    listUl.appendChild(li);
  }
}

async function fetchFeedbackList() {
  const base = resolveFeedbackApiBase();
  renderFeedbackList([], { loading: true });
  if (!base) {
    loadedItems = readLocalPosts();
    renderFeedbackList(loadedItems);
    return;
  }
  try {
    const res = await fetch(base + "/api/feedback?limit=30", { cache: "no-store" });
    if (!res.ok) throw new Error("http_" + res.status);
    const data = await res.json();
    loadedItems = Array.isArray(data.items) ? data.items : [];
    renderFeedbackList(loadedItems);
  } catch {
    loadedItems = readLocalPosts();
    renderFeedbackList(loadedItems);
  }
}

function showFormStatus(kind, msg) {
  const el = document.getElementById("fb-status");
  if (!el) return;
  el.dataset.kind = kind;
  el.textContent = msg;
  el.hidden = false;
}

async function handleFeedbackSubmit(e) {
  e.preventDefault();
  const d = dict();
  const nickInput = document.getElementById("fb-nick");
  const catSel = document.getElementById("fb-category");
  const puzSel = document.getElementById("fb-puzzle");
  const msgArea = document.getElementById("fb-message");
  const submitBtn = document.getElementById("fb-submit");
  const countSpan = document.getElementById("fb-count");

  const message = (msgArea ? msgArea.value : "").trim();
  if (Array.from(message).length < 5) {
    showFormStatus("err", d.fbErrShort);
    return;
  }

  const payload = {
    nickname: (nickInput ? nickInput.value : "").trim(),
    category: catSel ? catSel.value : "move_discussion",
    puzzle: puzSel ? puzSel.value : "general",
    lang: getLang(),
    message,
  };

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = d.fbSubmitting;
  }

  const base = resolveFeedbackApiBase();
  if (!base) {
    const localItem = {
      id: Date.now(),
      nickname: payload.nickname || d.fbNickPh,
      category: payload.category,
      puzzle: payload.puzzle,
      lang: payload.lang,
      message: payload.message,
      reply_text: null,
      replied_at: null,
      created_at: new Date().toISOString(),
    };
    const next = [localItem, ...readLocalPosts()];
    writeLocalPosts(next);
    loadedItems = next;
    renderFeedbackList(loadedItems);
    if (msgArea) msgArea.value = "";
    if (countSpan) countSpan.textContent = "0 / 500";
    showFormStatus("ok", d.fbSuccessLocal);
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = d.fbSubmit;
    }
    return;
  }

  try {
    const res = await fetch(base + "/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) {
      showFormStatus("err", d.fbErrRate);
    } else if (!res.ok || !data.ok) {
      showFormStatus("err", data.error === "invalid_message_length" ? d.fbErrShort : d.fbErrNet);
    } else {
      if (msgArea) msgArea.value = "";
      if (countSpan) countSpan.textContent = "0 / 500";
      showFormStatus("ok", d.fbSuccess);
      await fetchFeedbackList();
    }
  } catch {
    showFormStatus("err", d.fbErrNet);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = d.fbSubmit;
    }
  }
}

export function initCommunity() {
  buildUtilBar();
  buildModal();
  applyPageI18n();
  syncCommunityTexts();

  onLangChange(() => {
    applyPageI18n();
    syncCommunityTexts();
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCommunity, { once: true });
  } else {
    initCommunity();
  }
}
