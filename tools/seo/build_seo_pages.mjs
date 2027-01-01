
/**
 * V5.20 SEO：由 repo 內既有資料產生各局靜態內容頁、puzzles/seo.css、sitemap.xml 與 llms.txt。
 * 用法：node tools/seo/build_seo_pages.mjs
 * 來源：js/puzzles.js、js/diangu.js、data/engine_stats.json、data/<slug>_tree.json、data/*_review.json
 * 原則：出典典故原文照錄；常見陷阱取自起手局面逐手短評；核心思路只寫思路，不公開完整主變。
 */
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PUZZLES } from "../../js/puzzles.js";
import { DIANGU } from "../../js/diangu.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const outDir = join(root, "puzzles");
const SITE = "https://rayimagestudio.com/gupu-yisha/";
const DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const TOTAL = Object.keys(PUZZLES).length;

const GROUPS = [
  { key: "draw", label: "紅先和", note: "紅方先行，目標是守住和棋。", slugs: ["qixing", "qiuyin", "yema", "qianli", "paoda", "xiaozhengdong", "dazhengxi"] },
  { key: "win", label: "紅先勝", note: "紅方先行，只有將死黑方才算破局。", slugs: ["kaichuang", "cema", "beishui", "luohua", "mingxiu", "jianggong", "liqing", "xiliu", "zhanru", "jingzhong", "qianhou", "qunshu", "sanxian", "sanqing", "sanqi", "pingma", "qunhu", "jingxing", "jinmen", "weizhen", "menghu", "fengshan", "fangmi", "xueye", "zhizao", "tuixian", "yuanfei", "diyang", "chumu", "xingrong", "zaobi", "minmian", "pima", "yanche", "lushuai"] },
  { key: "survive", label: "紅先黑勝", note: "古譜與引擎都判紅方必輸，挑戰紅方能撐幾回合。", slugs: ["hongmen", "huoshao"] },
];
const SIMP = { qixing: "七星聚会", qiuyin: "蚯蚓降龙", yema: "野马操田", qianli: "千里独行", paoda: "炮打两狼关", xiaozhengdong: "小征东", dazhengxi: "大征西", kaichuang: "开窗邀月", cema: "策马入城", beishui: "背水战胜", luohua: "落花流水", mingxiu: "明修栈道", jianggong: "姜公钓渭", liqing: "立倾敌国", xiliu: "细柳屯兵", zhanru: "战如烈火", jingzhong: "精忠报国", qianhou: "前后绝伦", qunshu: "群鼠争穴", sanxian: "三献刖足", sanqing: "三请诸葛", sanqi: "三气周瑜", pingma: "凭马渡江", qunhu: "群虎争餐", jingxing: "径行自遂", jinmen: "金门待漏", weizhen: "威镇四海", menghu: "猛虎入山", fengshan: "逢山开路", fangmi: "放弥六合", xueye: "雪夜访戴", zhizao: "直造竹所", tuixian: "退闲式步", yuanfei: "鸢飞泪天", diyang: "羝羊触藩", chumu: "触目惊心", xingrong: "兴戎出好", zaobi: "凿壁偷光", minmian: "黾勉同心", pima: "匹马平胡", yanche: "盐车困骥", lushuai: "吕帅鹰扬", hongmen: "鸿门宴", huoshao: "火烧连营" };

const rd = async (p) => JSON.parse(await readFile(join(root, p), "utf8"));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const stats = (await rd("data/engine_stats.json")).puzzles;

const RED = { K: "帥", R: "車", N: "馬", C: "炮", B: "相", A: "仕", P: "兵" };
const BLACK = { k: "將", r: "車", n: "馬", c: "炮", b: "象", a: "士", p: "卒" };
function pieceSummary(fen) {
  const board = fen.split(" ")[0];
  const cnt = (map) => { const c = {}; for (const ch of board) if (map[ch]) c[map[ch]] = (c[map[ch]] || 0) + 1; return Object.entries(c).map(([k, v]) => (v > 1 ? "零一二三四五六七八九"[v] + k : k)).join("、"); };
  return { red: cnt(RED), black: cnt(BLACK) };
}

// V5.20.1: spoiler sanitization for SEO pages only (js/diangu.js and data/engine_stats.json stay untouched).
// - beishui 典故原文點名了起手勝著，這裡改成只講手數；
// - 紅先黑勝兩局的 highlight 點名了「最能撐的一手」，這裡刪掉該子句，只留走法統計。
const STORY_FIX = { beishui: [["開局 49 種走法只有「車六平五」唯一能勝", "開局 49 種走法，只有 1 手能勝"]] };
function storyOf(slug) { let t = DIANGU[slug].story; for (const [a, b] of STORY_FIX[slug] || []) { if (!t.includes(a)) throw new Error("story fix source not found: " + slug); t = t.replace(a, b); } return t; }
function highlightOf(slug) { return stats[slug].highlight.replace(/，最能撐的是「[^」]+」/, ""); }

const data = {};
for (const slug of Object.keys(PUZZLES)) {
  const meta = PUZZLES[slug];
  const tree = await rd("data/" + slug + "_tree.json");
  const start = tree.puzzle.startFen.split(" ")[0] + " w";
  const node = tree.nodes[start] || tree.nodes[Object.keys(tree.nodes)[0]];
  let review = null;
  if (meta.review) review = await rd(meta.review.replace(/^\.\//, ""));
  const group = GROUPS.find((g) => g.slugs.includes(slug));
  data[slug] = { slug, meta, tree, node, review, group, st: stats[slug], dg: DIANGU[slug], title: meta.title };
}

function mateNum(score) { const m = /^mate (-?\d+)$/.exec(score || ""); return m ? Math.abs(+m[1]) : null; }

/** 3–5 representative traps from the root position's per-move comments (never the holding/best move). */
function trapsOf(d) {
  const moves = d.node.moves;
  const key = new Set([...(d.st.root.holdingCn || []), d.st.root.longestCn].filter(Boolean));
  const bad = moves.filter((m) => !key.has(m.cn) && m.cls !== "best" && m.comment);
  const delayed = bad.filter((m) => !/一步殺棋/.test(m.comment)).sort((a, b) => (mateNum(b.score) || 0) - (mateNum(a.score) || 0));
  const one = bad.filter((m) => /一步殺棋/.test(m.comment));
  const pick = [];
  const add = (m) => { if (m && !pick.includes(m) && pick.length < 5) pick.push(m); };
  for (const m of delayed.filter((m) => /看似合理/.test(m.comment))) add(m);
  for (const m of delayed) add(m);
  if (one.length) {
    add(one[0]);
    const alt = one.find((m) => m.replyCn !== one[0].replyCn);
    if (pick.length < 4) add(alt);
    for (const m of one) { if (pick.length >= 3) break; add(m); }
  }
  return pick.slice(0, 5).map((m) => m.comment.replace(/？/, "，"));
}

function coreOf(d) {
  const r = d.st.root; const g = d.group.key; const out = [];
  if (g === "survive") {
    out.push("這一局紅方起手 " + r.legal + " 種走法，引擎算過全部注定輸" + (r.mate1 ? "，其中 " + r.mate1 + " 種下一手就被殺" : "") + "。所以挑戰的重點不是求和，而是每一步都挑最能拖延的防守，盡量把回合數拉長。");
  } else if (g === "win") {
    out.push("紅方起手 " + r.legal + " 種走法裡，只有 1 手能贏" + (r.mate1 ? "，另有 " + r.mate1 + " 種下一手就被黑方反殺" : "") + "。第一步就要先找到那一手唯一勝著，之後多數回合仍要步步精準，一步走偏就可能從勝勢轉成敗勢。");
  } else {
    out.push("紅方起手 " + r.legal + " 種走法裡，只有 " + r.holding + " 手能守和" + (r.mate1 ? "，其中 " + r.mate1 + " 種下一手就被殺" : "") + "。這類和局的難處在於：看起來最兇、最積極的著法，往往正是陷阱，真正的活路常常出人意料。");
  }
  if (d.slug === "luohua") {
    // V5.21 落花流水：只講起手窄門與棄子主題，不寫出任何正解著法。
    out.length = 0;
    out.push("這一局的看點是「59 選 1」：紅方起手 59 種合法走法，其中 56 種走完下一步就被黑方絕殺，只有唯一解法能贏。");
    out.push("唯一解法靠的是連環棄子：前三手連續棄掉雙車與一兵，把黑將一步步引出，再由馬炮連將成殺。棄子的次序與落點，正是這局最耐人尋味的地方。");
  }
  if (d.review) {
    const traps = d.review.lines.filter((l) => l.kind === "trap").map((l) => l.intro).filter(Boolean);
    for (const t of traps.slice(0, 2)) out.push(t.replace("除了唯一勝著車六平五，", "除了唯一的勝著，"));
  }
  out.push((g === "survive" ? "哪一手最能撐、後面怎麼應，留給你" : "正解是哪一手、後面怎麼應，留給你") + "在線上挑戰裡一步一步親手找出來；每走一步，畫面都會給出這一手的短評。");
  return out;
}

const CSS = [
":root { --ink: #f4ead8; --ink-dim: #cbbba3; --gold: #e6b15a; --champagne: #e2b868; --card: #1d120b; }",
"* { box-sizing: border-box; }",
"html, body { margin: 0; padding: 0; }",
"body { min-height: 100vh; background: radial-gradient(900px 420px at 50% -8%, #32261f 0%, transparent 60%), #14110f; color: var(--ink); font-family: 'Songti TC', 'PMingLiU', 'Songti SC', 'Noto Serif CJK TC', 'Source Han Serif TC', 'PingFang TC', serif; font-size: 16px; line-height: 1.75; }",
"a { color: var(--champagne); }",
".wrap { width: min(960px, 100%); margin: 0 auto; padding: 18px 14px 30px; }",
".site-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding-bottom: 10px; border-bottom: 1px solid rgba(214, 170, 100, 0.22); }",
".site-head .brand { display: flex; align-items: center; gap: 10px; color: var(--champagne); text-decoration: none; font-size: 20px; font-weight: 700; letter-spacing: 0.2em; }",
".site-head .brand img { width: 40px; height: 40px; border-radius: 50%; }",
".site-head nav a { margin-left: 14px; text-decoration: none; font-size: 14px; }",
".crumbs { margin: 14px 0 6px; font-size: 13px; color: var(--ink-dim); }",
".crumbs a { color: var(--ink-dim); }",
"h1 { margin: 6px 0 4px; font-size: 28px; line-height: 1.35; letter-spacing: 0.06em; color: #f6dfa6; }",
".lead { margin: 0 0 10px; color: var(--ink-dim); }",
".series { display: inline-block; padding: 2px 12px; border: 1px solid rgba(214, 160, 84, 0.55); border-radius: 999px; color: var(--champagne); font-size: 13px; letter-spacing: 0.08em; }",
".card { margin: 16px 0; padding: 16px 16px 14px; border-radius: 14px; background: var(--card); border: 1px solid rgba(185, 138, 69, 0.32); box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35); }",
".card h2 { margin: 0 0 8px; font-size: 19px; letter-spacing: 0.1em; color: var(--champagne); }",
".card p { margin: 0 0 8px; }",
".card ul { margin: 0; padding-left: 1.3em; }",
".card li { margin: 4px 0; }",
".board-fig { margin: 16px auto; text-align: center; }",
".board-fig img { width: min(420px, 100%); height: auto; border-radius: 12px; box-shadow: 0 10px 26px rgba(0, 0, 0, 0.5); }",
".board-fig figcaption { margin-top: 6px; font-size: 13px; color: var(--ink-dim); }",
".stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }",
".stats li { padding: 10px 12px; border-radius: 10px; background: #26170d; border: 1px solid rgba(185, 138, 69, 0.25); }",
".stats b { display: block; font-size: 22px; color: #f6dfa6; }",
".stats span { font-size: 13px; color: var(--ink-dim); }",
".cta { display: block; margin: 22px auto; max-width: 420px; padding: 16px 20px; text-align: center; text-decoration: none; font-size: 21px; font-weight: 700; letter-spacing: 0.12em; color: #2a1808; border-radius: 14px; background: linear-gradient(180deg, #f6dc9c 0%, #e2b25c 55%, #c08a36 100%); border: 1px solid #f3d48c; box-shadow: 0 6px 0 #6e4517, 0 12px 24px rgba(0, 0, 0, 0.45); }",
".cta small { display: block; font-size: 13px; font-weight: 400; letter-spacing: 0.04em; }",
".links { display: flex; flex-wrap: wrap; gap: 8px 10px; margin: 0; padding: 0; list-style: none; }",
".links a { display: inline-block; padding: 5px 12px; border-radius: 999px; border: 1px solid rgba(214, 160, 84, 0.45); text-decoration: none; font-size: 14px; }",
".grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }",
".pcard { display: flex; flex-direction: column; padding: 12px; border-radius: 14px; background: var(--card); border: 1px solid rgba(185, 138, 69, 0.32); }",
".pcard img { width: 100%; height: auto; border-radius: 10px; }",
".pcard h3 { margin: 10px 0 2px; font-size: 20px; color: #f6dfa6; letter-spacing: 0.08em; }",
".pcard .src { margin: 0 0 4px; font-size: 13px; color: var(--ink-dim); }",
".pcard .hl { margin: 0 0 10px; font-size: 14px; }",
".pcard .btns { margin-top: auto; display: flex; gap: 8px; flex-wrap: wrap; }",
".pcard .btns a { flex: 1 1 auto; text-align: center; padding: 7px 10px; border-radius: 10px; text-decoration: none; font-size: 14px; border: 1px solid rgba(214, 160, 84, 0.5); }",
".pcard .btns a.play { color: #2a1808; font-weight: 700; background: linear-gradient(180deg, #f6dc9c, #c98f3a); border-color: #f3d48c; }",
".group-title { margin: 26px 0 4px; font-size: 22px; color: var(--champagne); letter-spacing: 0.1em; }",
".simp-note { margin: 22px 0 0; font-size: 13px; color: var(--ink-dim); }",
".site-foot { margin-top: 22px; padding-top: 14px; border-top: 1px solid rgba(214, 170, 100, 0.22); text-align: center; font-size: 14px; color: var(--ink-dim); }",
".site-foot a { margin: 0 8px; }",
"@media (max-width: 480px) { h1 { font-size: 23px; } .cta { font-size: 19px; } }",
].join("\n") + "\n";

function head(o) {
  return '<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n' +
  '  <meta charset="utf-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1" />\n  <meta name="theme-color" content="#1a120c" />\n' +
  '  <meta name="description" content="' + esc(o.desc) + '" />\n  <title>' + esc(o.title) + '</title>\n  <link rel="canonical" href="' + o.canonical + '" />\n' +
  '  <meta property="og:type" content="' + o.ogType + '" />\n  <meta property="og:site_name" content="古譜一殺" />\n  <meta property="og:locale" content="zh_TW" />\n' +
  '  <meta property="og:title" content="' + esc(o.title) + '" />\n  <meta property="og:description" content="' + esc(o.desc) + '" />\n  <meta property="og:url" content="' + o.canonical + '" />\n  <meta property="og:image" content="' + o.ogImage + '" />\n' +
  '  <meta name="twitter:card" content="summary_large_image" />\n  <meta name="twitter:title" content="' + esc(o.title) + '" />\n  <meta name="twitter:description" content="' + esc(o.desc) + '" />\n  <meta name="twitter:image" content="' + o.ogImage + '" />\n' +
  '  <link rel="icon" href="../assets/logo.svg" type="image/svg+xml" />\n  <link rel="stylesheet" href="./seo.css" />\n  <script type="application/ld+json">\n' +
  JSON.stringify(o.jsonld, null, 2).replace(/^/gm, "  ") + '\n  <\/script>\n</head>\n<body>\n  <div class="wrap">\n' +
  '    <header class="site-head">\n      <a class="brand" href="../"><img src="../assets/logo.svg" width="40" height="40" alt="" />古譜一殺</a>\n      <nav aria-label="網站導覽"><a href="../">線上挑戰</a><a href="./">古譜圖鑑</a><a href="../duiyi.html">江湖對弈</a></nav>\n    </header>\n';
}
const foot = (extra) => (extra || "") + '    <footer class="site-foot">\n      <a href="../">回古譜一殺首頁</a>｜<a href="./">古譜圖鑑</a>｜<a href="../duiyi.html">江湖對弈</a>\n    </footer>\n  </div>\n</body>\n</html>\n';

function statItems(d) {
  const r = d.st.root; const g = d.group.key; const items = [];
  items.push([r.legal, "起手合法走法"]);
  if (r.mate1) items.push([r.mate1, "下一手就被殺"]);
  if (g === "survive") items.push(["0", "能守和的走法"]);
  else items.push([r.holding, g === "win" ? "能贏的走法" : "能守和的走法"]);
  items.push([d.st.positions, "引擎驗證局面數"]);
  return items;
}

function puzzlePage(slug) {
  const d = data[slug]; const t = d.title;
  const url = SITE + "puzzles/" + slug + ".html";
  const img = SITE + "puzzles/img/" + slug + ".webp";
  const src = d.dg.source.replace(/^出處：/, "");
  const title = "《" + t + "》象棋古譜殘局解析｜古譜一殺";
  const desc = "《" + t + "》（" + src + "）：" + highlightOf(slug) + "。古譜一殺免費線上挑戰，附出典典故、開局數字與常見陷阱。";
  const ps = pieceSummary(d.tree.puzzle.startFen);
  const alt = "《" + t + "》起始局面：紅方" + ps.red + "，黑方" + ps.black + "，紅先";
  const jsonld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", "@id": url + "#article", headline: title, description: desc, image: img, inLanguage: "zh-Hant", dateModified: DATE, mainEntityOfPage: url, about: { "@type": "Thing", name: "《" + t + "》", description: src }, isPartOf: { "@type": ["VideoGame", "WebApplication"], "@id": SITE + "#game", name: "古譜一殺", url: SITE }, publisher: { "@type": "Organization", name: "古譜一殺" } },
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "古譜一殺", item: SITE },
      { "@type": "ListItem", position: 2, name: "古譜圖鑑", item: SITE + "puzzles/" },
      { "@type": "ListItem", position: 3, name: t, item: url } ] } ] };
  const traps = trapsOf(d);
  const core = coreOf(d);
  const peers = d.group.slugs.filter((s) => s !== slug);
  const yt = d.meta.youtubeUrl;
  const cta = '    <a class="cta" href="../?puzzle=' + slug + '">立即線上挑戰這局<small>免費・免安裝，手機瀏覽器直接玩</small></a>\n';
  let h = head({ title, desc, canonical: url, ogImage: img, ogType: "article", jsonld });
  h += '    <nav class="crumbs" aria-label="麵包屑"><a href="../">古譜一殺</a> › <a href="./">古譜圖鑑</a> › <span>' + esc(t) + '</span></nav>\n    <main>\n' +
    '    <h1>《' + esc(t) + '》象棋古譜殘局解析｜古譜一殺</h1>\n    <p class="lead"><span class="series">' + esc(d.tree.puzzle.subtitle) + '</span></p>\n' +
    '    <figure class="board-fig">\n      <img src="./img/' + slug + '.webp" width="720" height="826" alt="' + esc(alt) + '" />\n      <figcaption>' + esc(alt) + '</figcaption>\n    </figure>\n' + cta +
    '    <section class="card" aria-labelledby="src-h"><h2 id="src-h">出典與典故</h2>\n      <p><strong>' + esc(d.dg.source) + '</strong></p>\n      <p>' + esc(storyOf(slug)) + '</p>\n    </section>\n' +
    '    <section class="card" aria-labelledby="num-h"><h2 id="num-h">開局數字</h2>\n      <ul class="stats">\n' +
    statItems(d).map((x) => "        <li><b>" + esc(x[0]) + "</b><span>" + esc(x[1]) + "</span></li>").join("\n") + '\n      </ul>\n' +
    '      <p style="margin-top:10px">' + esc(highlightOf(slug)) + '。</p>\n' +
    d.st.detail.slice(0, 2).map((x) => "      <p>" + esc(x) + "</p>").join("\n") + '\n' +
    '      <p>以上數字來自引擎對起手局面搜索 ' + d.st.root.depth + ' 層的逐手驗證。</p>\n    </section>\n' +
    '    <section class="card" aria-labelledby="trap-h"><h2 id="trap-h">常見陷阱</h2>\n      <ul>\n' + traps.map((x) => "        <li>" + esc(x) + "</li>").join("\n") + '\n      </ul>\n    </section>\n' +
    '    <section class="card" aria-labelledby="core-h"><h2 id="core-h">核心思路</h2>\n' + core.map((x) => "      <p>" + esc(x) + "</p>").join("\n") + '\n    </section>\n' + cta +
    '    <section class="card" aria-labelledby="more-h"><h2 id="more-h">更多古譜殘局</h2>\n      <ul class="links">\n        <li><a href="./">古譜圖鑑：' + TOTAL + ' 局出典與解析</a></li>\n' +
    peers.map((s) => '        <li><a href="./' + s + '.html">《' + esc(data[s].title) + '》（' + d.group.label + '）</a></li>').join("\n") + '\n        <li><a href="../duiyi.html">江湖對弈：從開局下一整盤</a></li>\n' +
    (yt ? '        <li><a href="' + esc(yt) + '" rel="noopener" target="_blank">《' + esc(t) + '》解說影片（YouTube）</a></li>\n' : "") + '      </ul>\n    </section>\n    </main>\n';
  const simp = '    <p class="simp-note" lang="zh-Hans">《' + esc(t) + '》简体作「' + esc(SIMP[slug]) + '」；本站「古譜一殺」简体写作「古谱一杀」，免费、免安装，手机浏览器即可挑战。</p>\n';
  return h + foot(simp);
}

function indexPage() {
  const url = SITE + "puzzles/";
  const title = "古譜圖鑑｜古譜一殺 " + TOTAL + " 局象棋古譜殘局";
  const desc = "古譜圖鑑整理古譜一殺 " + TOTAL + " 局象棋古譜殘局：" + GROUPS.map((g) => g.label + " " + g.slugs.length + " 局").join("、") + "。每局列出出典、起手統計與解析頁，免費免安裝即可線上挑戰。";
  const all = GROUPS.flatMap((g) => g.slugs);
  const jsonld = { "@context": "https://schema.org", "@graph": [
    { "@type": "CollectionPage", "@id": url + "#collection", url, name: title, description: desc, inLanguage: "zh-Hant", dateModified: DATE, isPartOf: { "@type": ["VideoGame", "WebApplication"], "@id": SITE + "#game", name: "古譜一殺", url: SITE },
      mainEntity: { "@type": "ItemList", numberOfItems: all.length, itemListElement: all.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: "《" + data[s].title + "》", url: SITE + "puzzles/" + s + ".html" })) } },
    { "@type": "BreadcrumbList", itemListElement: [ { "@type": "ListItem", position: 1, name: "古譜一殺", item: SITE }, { "@type": "ListItem", position: 2, name: "古譜圖鑑", item: url } ] } ] };
  let h = head({ title, desc, canonical: url, ogImage: SITE + "assets/og-cover.jpg", ogType: "website", jsonld });
  h += '    <nav class="crumbs" aria-label="麵包屑"><a href="../">古譜一殺</a> › <span>古譜圖鑑</span></nav>\n    <main>\n    <h1>古譜圖鑑｜古譜一殺 ' + TOTAL + ' 局象棋古譜殘局</h1>\n    <p class="lead">古譜一殺目前收錄 ' + TOTAL + ' 局象棋古譜殘局，依目標分成紅先和、紅先勝、紅先黑勝三組。每局都附出典與典故，著法經引擎逐手驗證；點「看這局解析」閱讀出典與常見陷阱，或直接線上挑戰。</p>\n';
  for (const g of GROUPS) {
    h += '    <h2 class="group-title">' + g.label + '（' + g.slugs.length + ' 局）</h2>\n    <p class="lead">' + g.note + '</p>\n    <div class="grid">\n';
    for (const s of g.slugs) {
      const d = data[s];
      h += '      <article class="pcard">\n        <a href="./' + s + '.html"><img src="./img/' + s + '.webp" width="720" height="826" loading="lazy" alt="《' + esc(d.title) + '》起始局面" /></a>\n        <h3>《' + esc(d.title) + '》</h3>\n        <p class="src">' + esc(d.dg.source) + '</p>\n        <p class="hl">' + esc(highlightOf(s)) + '</p>\n        <div class="btns"><a href="./' + s + '.html">看這局解析</a><a class="play" href="../?puzzle=' + s + '">立即挑戰</a></div>\n      </article>\n';
    }
    h += '    </div>\n';
  }
  h += '    </main>\n';
  return h + foot('    <p class="simp-note" lang="zh-Hans">本站「古譜一殺」简体写作「古谱一杀」，免费、免安装的在线象棋古谱残局，手机浏览器即可挑战。</p>\n');
}

await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, "seo.css"), "/* V5.20 SEO 靜態內容頁：沿用首頁木紋金邊配色 */\n" + CSS);

const exists = async (p) => { try { return await readFile(p, "utf8"); } catch (e) { if (e.code === "ENOENT") return null; throw e; } };
const dateRe = /"dateModified":\s*"([^"]+)"/;
const pageDates = {};
// 只有內容真的改變才更新該頁的修改日期，重複產生不會改動 lastmod。
async function writePage(name, html) {
  const p = join(outDir, name);
  const old = await exists(p);
  let out = html;
  const oldDate = old && (old.match(dateRe) || [])[1];
  if (oldDate) {
    const strip = (s) => s.replace(/"dateModified":\s*"[^"]+"/, '"dateModified": ""');
    if (strip(old) === strip(html)) out = html.replace(/"dateModified":\s*"[^"]+"/, '"dateModified": "' + oldDate + '"');
  }
  await writeFile(p, out);
  pageDates[name] = (out.match(dateRe) || [])[1] || DATE;
}
await writePage("index.html", indexPage());
for (const slug of Object.keys(PUZZLES)) {
  await writePage(slug + ".html", puzzlePage(slug));
  console.log(slug, "traps:", trapsOf(data[slug]).length);
}

const oldSitemap = (await exists(join(root, "sitemap.xml"))) || "";
const oldDates = Object.fromEntries([...oldSitemap.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
const entries = [
  [SITE, oldDates[SITE] || DATE],
  [SITE + "duiyi.html", oldDates[SITE + "duiyi.html"] || DATE],
  [SITE + "puzzles/", pageDates["index.html"]],
  ...GROUPS.flatMap((g) => g.slugs).map((s) => [SITE + "puzzles/" + s + ".html", pageDates[s + ".html"]]),
];
await writeFile(join(root, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  entries.map(([u, d]) => "  <url>\n    <loc>" + esc(u) + "</loc>\n    <lastmod>" + d + "</lastmod>\n  </url>").join("\n") + "</urlset>\n");

const llms = [
  "# 古譜一殺",
  "",
  "> 古譜一殺（简体：古谱一杀）是免費、免安裝的線上象棋古譜殘局遊戲。目前收錄 " + TOTAL + " 局明清與江湖名局，每局附出典典故，著法經引擎逐手驗證；手機與電腦打開瀏覽器就能玩。",
  "",
  "玩家執紅先行。棋局分為" + GROUPS.map((g) => g.label + "（" + g.slugs.length + " 局）").join("、") + "三類。解析頁介紹出典、典故與常見陷阱，不公開正解著法。網站提供繁體中文、簡體中文、英文與越南文介面。",
  "",
  "## 網站入口",
  "",
  "- [古譜一殺首頁](" + SITE + "): 線上象棋古譜殘局挑戰。",
  "- [古譜圖鑑](" + SITE + "puzzles/): " + TOTAL + " 局的出典與解析總覽。",
  "- [江湖對弈](" + SITE + "duiyi.html): 從開局下一整盤，玩家執紅先走，有三種難度。",
  "",
];
for (const g of GROUPS) {
  llms.push("## " + g.label + "（" + g.slugs.length + " 局）", "", g.note, "");
  for (const s of g.slugs) {
    const d = data[s];
    llms.push("- [《" + d.title + "》](" + SITE + "puzzles/" + s + ".html): " + d.dg.source.replace(/^出處：/, "") + "。" + highlightOf(s) + "。[線上挑戰](" + SITE + "?puzzle=" + s + ")");
  }
  llms.push("");
}
await writeFile(join(root, "llms.txt"), llms.join("\n"));
console.log("built", Object.keys(PUZZLES).length + 1, "pages");
