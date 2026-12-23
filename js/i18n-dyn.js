/**
 * V5.17b: dynamic (JS-rendered) UI strings for the four languages.
 * zh-TW keeps the original V5.16 wording exactly; zh-CN is the simplified form.
 * Engine-plaque highlight/detail lines are rebuilt from the structured numbers in
 * data/engine_stats.json (root.*), never by machine-translating the stored sentence.
 */
import { getLang } from "./i18n.js?v=v5.23";

const fmt = (n) => Number(n).toLocaleString("en-US");

export const DYN = {
  "zh-TW": {
    anon: "匿名棋客", jianghu: "江湖",
    localCount: (n) => "本機已挑戰 " + n + " 局",
    bannerSoon: "全球累計挑戰次數 & 全球排行榜即將接通",
    bannerOffline: "全球排行榜暫時連不上，先顯示本機戰績",
    bannerLive: (n) => "全球累計挑戰 " + n + " 人次",
    bannerRate: (p) => "・破局率 " + p + "%",
    bannerRate: (p) => "・破局率 " + p + "%",
    topLoading: "全球累計人次挑戰・載入中…",
    topOffline: "全球累計人次・暫時連不上",
    topLiveA: "全球累計 ", topLiveB: " 人次挑戰", topRate: "・破局率 ",
    scopeRemote: "各地棋客同榜較勁", scopeLocal: "暫時顯示本機戰績",
    lbEmpty: (t) => "《" + t + "》還沒有戰績，搶下第一名！",
    badgePure: "純血", badgeLost: "陣亡", badgeAssist: "輔助",
    rounds: (n) => n + " 回合",
    recentEmpty: "還沒有人留下戰績，搶下第一筆！",
    recentLoading: "載入中…",
    recentOffline: "暫時連不上，稍後再看最近戰況",
    recentPuzzle: (t) => "《" + t + "》", genericPuzzle: "古譜殘局",
    resSurvive: (n) => "撐了 " + n + " 回合", resClear: "破局",
    resMatePure: "將死破局・純血", resMate: "將死破局", resDrew: "下成和棋", resMated: "被黑方絕殺",
    resHoldPure: "守和破局・純血", resHold: "守和破局", resTrap: "踩坑陣亡",
    agoNow: "剛剛", agoMin: (n) => n + " 分鐘前", agoHour: (n) => n + " 小時前", agoDay: (n) => n + " 天前",
    epLabel: "引擎全盤演算", epPos: " 局面・", epMv: " 走法・逐一驗證",
    epErr0: "・0 錯誤", epErrN: (n) => "・" + n + " 處待修",
    purityPure: "純血挑戰中", purityAssisted: "已用輔助",
    sfxOn: "音效", sfxOff: "靜音",
    unlocked: (a, b) => "已解鎖 " + a + "/" + b,
    codexOn: "已解鎖", codexOff: "未解鎖",
    codexTitle: (t) => "《" + t + "》陷阱死法圖鑑",
    fallbackBadge: "古譜已盡 · 本地 AI 續弈",
    nickPreview: (s) => "榜上顯示：" + s,
    regions: null,
  },
  "zh-CN": {
    anon: "匿名棋客", jianghu: "江湖",
    localCount: (n) => "本机已挑战 " + n + " 局",
    bannerSoon: "全球累计挑战次数 & 全球排行榜即将接通",
    bannerOffline: "全球排行榜暂时连不上，先显示本机战绩",
    bannerLive: (n) => "全球累计挑战 " + n + " 人次",
    bannerRate: (p) => "・破局率 " + p + "%",
    topLoading: "全球累计人次挑战・加载中…",
    topOffline: "全球累计人次・暂时连不上",
    topLiveA: "全球累计 ", topLiveB: " 人次挑战", topRate: "・破局率 ",
    scopeRemote: "各地棋客同榜较劲", scopeLocal: "暂时显示本机战绩",
    lbEmpty: (t) => "《" + t + "》还没有战绩，抢下第一名！",
    badgePure: "纯血", badgeLost: "阵亡", badgeAssist: "辅助",
    rounds: (n) => n + " 回合",
    recentEmpty: "还没有人留下战绩，抢下第一笔！",
    recentLoading: "加载中…",
    recentOffline: "暂时连不上，稍后再看最近战况",
    recentPuzzle: (t) => "《" + t + "》", genericPuzzle: "古谱残局",
    resSurvive: (n) => "撑了 " + n + " 回合", resClear: "破局",
    resMatePure: "将死破局・纯血", resMate: "将死破局", resDrew: "下成和棋", resMated: "被黑方绝杀",
    resHoldPure: "守和破局・纯血", resHold: "守和破局", resTrap: "踩坑阵亡",
    agoNow: "刚刚", agoMin: (n) => n + " 分钟前", agoHour: (n) => n + " 小时前", agoDay: (n) => n + " 天前",
    epLabel: "引擎全盘演算", epPos: " 局面・", epMv: " 走法・逐一验证",
    epErr0: "・0 错误", epErrN: (n) => "・" + n + " 处待修",
    purityPure: "纯血挑战中", purityAssisted: "已用辅助",
    sfxOn: "音效", sfxOff: "静音",
    unlocked: (a, b) => "已解锁 " + a + "/" + b,
    codexOn: "已解锁", codexOff: "未解锁",
    codexTitle: (t) => "《" + t + "》陷阱死法图鉴",
    fallbackBadge: "古谱已尽 · 本地 AI 续弈",
    nickPreview: (s) => "榜上显示：" + s,
    regions: { "馬來西亞": "马来西亚" },
  },
  en: {
    anon: "Guest Player", jianghu: "Jianghu",
    localCount: (n) => "Played on this device: " + n + (n === 1 ? " game" : " games"),
    bannerSoon: "Global challenge count & global leaderboard coming soon",
    bannerOffline: "Global leaderboard is unreachable right now; showing local results",
    bannerLive: (n) => "Global challenges so far: " + n,
    bannerRate: (p) => " · Cleared by " + p + "%",
    topLoading: "Global challenges · loading…",
    topOffline: "Global challenges · offline for now",
    topLiveA: "Global challenges: ", topLiveB: "", topRate: " · Cleared by ",
    scopeRemote: "Players worldwide compete", scopeLocal: "Showing local results",
    lbEmpty: (t) => "No results yet for " + t + ". Claim first place!",
    badgePure: "Pure", badgeLost: "Lost", badgeAssist: "Assisted",
    rounds: (n) => n + (n === 1 ? " round" : " rounds"),
    recentEmpty: "No results yet. Be the first to post one!",
    recentLoading: "Loading…",
    recentOffline: "Offline for now. Check recent results later.",
    recentPuzzle: (t) => t, genericPuzzle: "Classic endgame",
    resSurvive: (n) => "Survived " + n + (n === 1 ? " round" : " rounds"), resClear: "Cleared",
    resMatePure: "Checkmate · Pure", resMate: "Checkmate clear", resDrew: "Drawn game", resMated: "Checkmated by Black",
    resHoldPure: "Held draw · Pure", resHold: "Held the draw", resTrap: "Fell into a trap",
    agoNow: "just now", agoMin: (n) => n + " min ago", agoHour: (n) => n + " h ago", agoDay: (n) => n + " d ago",
    epLabel: "Engine full-tree analysis", epPos: " positions · ", epMv: " moves · verified one by one",
    epErr0: " · 0 errors", epErrN: (n) => " · " + n + " to fix",
    purityPure: "Pure run", purityAssisted: "Assisted",
    sfxOn: "Sound", sfxOff: "Muted",
    unlocked: (a, b) => "Unlocked " + a + "/" + b,
    codexOn: "Unlocked", codexOff: "Locked",
    codexTitle: (t) => t + " · Trap Encyclopedia",
    fallbackBadge: "End of book lines · local AI plays on",
    nickPreview: (s) => "Shown on the board as: " + s,
    regions: { "台北": "Taipei", "新北": "New Taipei", "桃園": "Taoyuan", "台中": "Taichung", "台南": "Tainan", "高雄": "Kaohsiung", "花蓮": "Hualien", "新竹": "Hsinchu", "基隆": "Keelung", "宜蘭": "Yilan", "苗栗": "Miaoli", "彰化": "Changhua", "南投": "Nantou", "雲林": "Yunlin", "嘉義": "Chiayi", "屏東": "Pingtung", "台東": "Taitung", "澎湖": "Penghu", "香港": "Hong Kong", "澳門": "Macau", "新加坡": "Singapore", "馬來西亞": "Malaysia" },
  },
  vi: {
    anon: "Kỳ thủ ẩn danh", jianghu: "Giang hồ",
    localCount: (n) => "Đã chơi trên máy này: " + n + " ván",
    bannerSoon: "Lượt thách đấu toàn cầu & bảng xếp hạng toàn cầu sắp kết nối",
    bannerOffline: "Tạm thời chưa kết nối được bảng xếp hạng toàn cầu, đang hiện thành tích trên máy",
    bannerLive: (n) => "Tổng lượt thách đấu toàn cầu: " + n,
    bannerRate: (p) => " · Tỷ lệ phá giải " + p + "%",
    topLoading: "Lượt thách đấu toàn cầu · đang tải…",
    topOffline: "Lượt toàn cầu · tạm thời chưa kết nối",
    topLiveA: "Tổng lượt toàn cầu: ", topLiveB: "", topRate: " · Tỷ lệ phá giải ",
    scopeRemote: "Kỳ thủ khắp nơi tranh tài", scopeLocal: "Đang hiện thành tích trên máy",
    lbEmpty: (t) => t + " chưa có thành tích, hãy giành vị trí số 1!",
    badgePure: "Thuần", badgeLost: "Thua", badgeAssist: "Trợ giúp",
    rounds: (n) => n + " hiệp",
    recentEmpty: "Chưa ai để lại thành tích, hãy là người đầu tiên!",
    recentLoading: "Đang tải…",
    recentOffline: "Tạm thời chưa kết nối, xem lại ván gần đây sau nhé",
    recentPuzzle: (t) => t, genericPuzzle: "Cờ thế cổ phổ",
    resSurvive: (n) => "Trụ " + n + " hiệp", resClear: "Phá giải",
    resMatePure: "Chiếu bí · Thuần", resMate: "Chiếu bí phá giải", resDrew: "Ván hòa", resMated: "Bị Đen chiếu bí",
    resHoldPure: "Giữ hòa · Thuần", resHold: "Giữ được hòa", resTrap: "Sập bẫy",
    agoNow: "vừa xong", agoMin: (n) => n + " phút trước", agoHour: (n) => n + " giờ trước", agoDay: (n) => n + " ngày trước",
    epLabel: "Công cụ phân tích toàn cây biến", epPos: " thế cờ · ", epMv: " nước · kiểm chứng từng nước",
    epErr0: " · 0 lỗi", epErrN: (n) => " · " + n + " chỗ cần sửa",
    purityPure: "Thuần thực lực", purityAssisted: "Đã dùng trợ giúp",
    sfxOn: "Âm thanh", sfxOff: "Tắt tiếng",
    unlocked: (a, b) => "Đã mở " + a + "/" + b,
    codexOn: "Đã mở", codexOff: "Chưa mở",
    codexTitle: (t) => t + " · Bẫy sát cục",
    fallbackBadge: "Hết biến cổ phổ · AI trên máy đi tiếp",
    nickPreview: (s) => "Hiển thị trên bảng: " + s,
    regions: { "台北": "Đài Bắc", "新北": "Tân Bắc", "桃園": "Đào Viên", "台中": "Đài Trung", "台南": "Đài Nam", "高雄": "Cao Hùng", "花蓮": "Hoa Liên", "新竹": "Tân Trúc", "基隆": "Cơ Long", "宜蘭": "Nghi Lan", "苗栗": "Miêu Lật", "彰化": "彰化", "南投": "Nam Đầu", "雲林": "Vân Lâm", "嘉義": "Gia Nghĩa", "屏東": "Bình Đông", "台東": "Đài Đông", "澎湖": "Bành Hồ", "香港": "Hồng Kông", "澳門": "Ma Cao", "新加坡": "Singapore", "馬來西亞": "Malaysia" },
  },
};

export function dyn(lang = getLang()) {
  return DYN[lang] || DYN["zh-TW"];
}

const DEFAULT_NICKS = new Set(["", "匿名棋客", "匿名棋友"]);

/** 「地區・暱稱」 with the default region/nickname shown in the active language. Custom names stay as typed. */
export function playerLabel(region, nickname) {
  const d = dyn();
  const lang = getLang();
  let r = typeof region === "string" ? region.trim() : "";
  let n = nickname == null ? "" : String(nickname).trim();
  if (r === "江湖") r = d.jianghu;
  else if (d.regions && d.regions[r]) r = d.regions[r];
  if (DEFAULT_NICKS.has(n)) n = lang === "zh-TW" || lang === "zh-CN" ? (n || d.anon) : d.anon;
  if (n === "匿名棋客" && (lang === "zh-TW" || lang === "zh-CN")) n = d.anon;
  // en/vi: the untouched default badge reads just "Guest Player" / "Kỳ thủ ẩn danh" so it fits the chip.
  if ((lang === "en" || lang === "vi") && r === d.jianghu && n === d.anon) return n;
  return r ? r + "・" + n : n;
}

/** Banner text produced by api.js (Traditional) → active language. */
export function localizeBanner(text, globalChallenges) {
  const d = dyn();
  const s = String(text || "").replace(/全服/g, "全球").replace(/公開積分榜/g, "全球排行榜")
    .replace(/(全球累計挑戰\s*[\d,]+\s*)局/g, "$1人次");
  if (getLang() === "zh-TW") return s;
  if (/即將接通/.test(s)) return d.bannerSoon;
  if (/暫時連不上/.test(s)) return d.bannerOffline;
  const m = s.match(/全球累計挑戰\s*([\d,]+)\s*人次/);
  const rate = s.match(/破局率\s*([\d.]+)\s*%/);
  const tail = rate ? d.bannerRate(rate[1]) : "";
  if (m) return d.bannerLive(m[1]) + tail;
  if (Number.isFinite(globalChallenges)) return d.bannerLive(fmt(globalChallenges)) + tail;
  return s;
}

/* ---------- engine plaque ---------- */
const EP = {
  "zh-TW": {
    moves: (n) => n + " 種走法",
    mate1: (n) => n + " 種一步就被殺",
    onlyLive: (n) => "只有 " + n + " 手能活",
    onlyWin: (n) => "只有 " + n + " 手能贏",
    allLose: "全部注定輸",
    longest: (cn) => "最能撐的是「" + cn + "」",
    dStart: (L, H) => "起手 " + L + " 種走法：" + H + " 種不輸，" + (L - H) + " 種注定輸。",
    dStartWin: (L, W, M) => "起手 " + L + " 種走法：" + W + " 種能贏（最快 " + M + " 步殺），" + (L - W) + " 種注定輸。",
    dStartSurvive: (L, M1) => "起手 " + L + " 種走法全部注定輸：" + M1 + " 種下一手就被殺。",
    dLose: (a, b) => "輸的走法最快 " + a + " 步被殺，最慢 " + b + " 步。",
    dDepth: (D) => "引擎對起手局面搜索 " + D + " 層；樹裡每個局面的全部合法走法都算過，每一手都配好黑方的最佳應手。",
    dVerify: (E) => "逐一驗證：走法合法、中文記譜、將軍／吃子標記、黑方應手合法、結局判定、全部局面都走得到，錯誤 " + E + " 處。",
    dLeaves: (N) => "其中 " + N + " 條走法走到樹的盡頭，之後交給本地 AI 接手。",
  },
  "zh-CN": {
    moves: (n) => n + " 种走法",
    mate1: (n) => n + " 种一步就被杀",
    onlyLive: (n) => "只有 " + n + " 手能活",
    onlyWin: (n) => "只有 " + n + " 手能赢",
    allLose: "全部注定输",
    longest: (cn) => "最能撑的是「" + cn + "」",
    dStart: (L, H) => "起手 " + L + " 种走法：" + H + " 种不输，" + (L - H) + " 种注定输。",
    dStartWin: (L, W, M) => "起手 " + L + " 种走法：" + W + " 种能赢（最快 " + M + " 步杀），" + (L - W) + " 种注定输。",
    dStartSurvive: (L, M1) => "起手 " + L + " 种走法全部注定输：" + M1 + " 种下一手就被杀。",
    dLose: (a, b) => "输的走法最快 " + a + " 步被杀，最慢 " + b + " 步。",
    dDepth: (D) => "引擎对起手局面搜索 " + D + " 层；树里每个局面的全部合法走法都算过，每一手都配好黑方的最佳应手。",
    dVerify: (E) => "逐一验证：走法合法、中文记谱、将军／吃子标记、黑方应手合法、结局判定、全部局面都走得到，错误 " + E + " 处。",
    dLeaves: (N) => "其中 " + N + " 条走法走到树的尽头，之后交给本地 AI 接手。",
  },
  en: {
    moves: (n) => n + " opening moves",
    mate1: (n) => n + " lose to mate on the next move",
    onlyLive: (n) => "only " + n + (n === 1 ? " move holds" : " moves hold"),
    onlyWin: (n) => "only " + n + (n === 1 ? " move wins" : " moves win"),
    allLose: "every move loses",
    longest: (cn) => "the longest resistance starts with " + cn,
    dStart: (L, H) => "Opening moves: " + L + ". " + H + (H === 1 ? " does" : " do") + " not lose; " + (L - H) + " are lost.",
    dStartWin: (L, W, M) => "Opening moves: " + L + ". " + W + (W === 1 ? " wins" : " win") + " (mate in " + M + " at fastest); " + (L - W) + " are lost.",
    dStartSurvive: (L, M1) => "All " + L + " opening moves are lost: " + M1 + " lose to mate on the next move.",
    dLose: (a, b) => "Losing moves get mated in " + a + (a === 1 ? " move" : " moves") + " at fastest and " + b + " at slowest.",
    dDepth: (D) => "The engine searched the opening position to depth " + D + "; every legal move in every position of the tree was calculated, each with Black's best reply.",
    dVerify: (E) => "Verified one by one: move legality, Chinese notation, check/capture marks, legality of Black's replies, outcome ruling, and that every position is reachable. Errors: " + E + ".",
    dLeaves: (N) => N + " lines reach the end of the tree; after that the local AI takes over.",
  },
  vi: {
    moves: (n) => n + " nước mở đầu",
    mate1: (n) => n + " nước bị sát ngay nước sau",
    onlyLive: (n) => "chỉ " + n + " nước giữ được",
    onlyWin: (n) => "chỉ " + n + " nước thắng",
    allLose: "tất cả đều tất bại",
    longest: (cn) => "nước cầm cự lâu nhất là " + cn,
    dStart: (L, H) => "Có " + L + " nước mở đầu: " + H + " nước không thua, " + (L - H) + " nước tất bại.",
    dStartWin: (L, W, M) => "Có " + L + " nước mở đầu: " + W + " nước thắng (nhanh nhất sát trong " + M + " nước), " + (L - W) + " nước tất bại.",
    dStartSurvive: (L, M1) => "Cả " + L + " nước mở đầu đều tất bại: " + M1 + " nước bị sát ngay nước sau.",
    dLose: (a, b) => "Các nước thua bị sát nhanh nhất sau " + a + " nước, chậm nhất sau " + b + " nước.",
    dDepth: (D) => "Công cụ đã tìm kiếm thế mở đầu đến độ sâu " + D + "; mọi nước hợp lệ ở từng thế trong cây biến đều được tính, mỗi nước đều kèm nước đáp tốt nhất của Đen.",
    dVerify: (E) => "Kiểm chứng từng nước: nước đi hợp lệ, ký hiệu tiếng Trung, dấu chiếu／ăn quân, nước đáp của Đen hợp lệ, phán định kết quả, mọi thế cờ đều đi tới được. Lỗi: " + E + ".",
    dLeaves: (N) => "Có " + N + " biến đi đến cuối cây biến; sau đó AI trên máy sẽ đi tiếp.",
  },
};

export function engineHighlightText(st) {
  const lang = getLang();
  if (lang === "zh-TW" || !st || !st.root) return st ? st.highlight : "";
  const e = EP[lang] || EP["zh-TW"];
  const r = st.root;
  const parts = [e.moves(r.legal)];
  if (st.goalType === "survive") {
    if (r.mate1 > 0) parts.push(e.mate1(r.mate1));
    parts.push(e.allLose);
    if (r.longestCn) parts.push(e.longest(r.longestCn));
  } else {
    if (r.mate1 > 0) parts.push(e.mate1(r.mate1));
    const live = st.goalType === "win" ? r.winning : r.holding;
    parts.push(st.goalType === "win" ? e.onlyWin(live) : e.onlyLive(live));
  }
  return parts.join(lang === "en" || lang === "vi" ? ", " : "，");
}

/** Rebuild the detail list from structured numbers; falls back to stored text if anything doesn't line up. */
export function engineDetailTexts(st) {
  const lang = getLang();
  const stored = Array.isArray(st && st.detail) ? st.detail : [];
  if (lang === "zh-TW" || !st || !st.root) return stored;
  const e = EP[lang] || EP["zh-TW"];
  const r = st.root;
  const out = [];
  let i = 0;
  if (st.goalType === "survive") out.push(e.dStartSurvive(r.legal, r.mate1 || 0));
  else if (st.goalType === "win") out.push(e.dStartWin(r.legal, r.winning, r.mateIn));
  else out.push(e.dStart(r.legal, r.holding));
  i = 1;
  if (st.goalType !== "survive") { out.push(e.dLose(r.minMate, r.maxMate)); i = 2; }
  out.push(e.dDepth(r.depth));
  out.push(e.dVerify(st.errors));
  out.push(e.dLeaves(fmt(st.endings && st.endings.ongoing != null ? st.endings.ongoing : 0)));
  return out.length === stored.length ? out : stored;
}

/* ---------- 江湖對弈 ---------- */
export const DYD = {
  "zh-TW": {
    winS: "勝", lossS: "敗", drawS: "和",
    pureWin: "純實力勝利・0 提示 0 悔棋",
    streakLine: (n, k) => "「" + n + "」" + k + " 連勝中！",
    fastestLine: (n) => "這是你在「" + n + "」最快的一勝！",
    claimWait: "連線江湖榜中…", claimOff: "江湖榜暫時連不上，這盤已記在「我的戰績」",
    claimReady: "想讓大家看到你嗎？留個暱稱（選填，最多 16 字）", claimNeedNick: "先輸入一個暱稱吧",
    claimOffLater: "江湖榜暫時連不上，稍後再試", claimSending: "送出中…",
    claimRank: (r) => "已上榜！目前排第 " + r + " 名", claimDone: "已留名！（這盤暫時沒進前 20）",
    claimFail: "暫時送不出去，稍後再試一次", claimBtn: "留名江湖榜", claimUpdate: "更新暱稱",
    copyBtn: "複製戰績", copied: "已複製！", copyManual: "請長按文字複製",
    nickPh: "你的暱稱（選填）", nickAria: "暱稱（選填，最多 16 字）",
    record: (lv, w, d, l) => "本機戰績・" + lv + "：勝 " + w + "・和 " + d + "・負 " + l,
    check: "將軍！", yourTurn: "輪到你走（紅方）",
    mineNote: "只存在這台裝置・免登入", lbNote: "純實力優先・手數少優先",
    win: "勝", loss: "敗", draw: "和",
    games: "總盤數", fastest: "最快勝", streak: "連勝", best: "最佳連勝",
    movesN: (n) => n + " 手", timesN: (n) => n + " 次",
    lbOff: "江湖榜暫時連不上，稍後再來看看（不影響下棋）", lbLoading: "江湖榜讀取中…",
    lbSum: (f, rate, w, l, d) => "全服完賽 " + f + " 盤・紅方勝率 " + rate + "%（勝 " + w + "・敗 " + l + "・和 " + d + "）",
    lbNone: (n) => "「" + n + "」還沒有人下完一盤，等你開張！",
    lbEmpty: (n) => "還沒有人留名，成為第一位打贏「" + n + "」的高手！",
    pure: "純實力", hintsN: (n) => "提示 " + n, undosN: (n) => "悔棋 " + n,
    rMoves: "紅方手數", rTime: "用時", rHints: "提示", rUndos: "悔棋",
    rulesTitle: "對弈規則",
    rulesBody: "你執紅先走，黑方由引擎應對。不能走違規的棋（蹩馬腿、塞象眼、帥將照面、送將都不行）。將死或困斃對方就贏。同一局面出現第三次：一方一將再將不變著，判長將作負；否則判和。六十回合沒有吃子、或雙方都沒有能過河攻擊的子，也判和。悔棋一次退回一個回合。",
    privacy: "每盤下完（或走了三手以上中途重開），會匿名記下難度、結果、手數、用時和提示／悔棋次數，用來統計全服勝率，不含任何個人資料。打贏後可以自願留暱稱上江湖榜；「我的戰績」只存在這台裝置。",
    more: "回古譜書庫挑戰殘局 →",
    titleWin: "勝利！", titleDraw: "和棋", titleLoss: "這盤輸了",
    reasons: {
      checkmate: { red: "你將死了黑方！", black: "被黑方將死了" },
      stalemate: { red: "黑方困斃，無子可走！", black: "紅方困斃，無子可走" },
      perpetual: { red: "黑方一將再將，長將作負！", black: "一將再將不變著，長將作負" },
      repetition: { draw: "雙方重複局面，判和" },
      nocapture: { draw: "六十回合沒有吃子，判和" },
      material: { draw: "雙方都沒有能過河攻擊的子，判和" },
    },
    perpWarn: "一將再將：再重複一次就判長將作負",
    noLegalCheck: "被將軍了：這顆子解不了將", noLegal: "這顆子現在沒有合法走法", illegal: "這步不合規則",
    switched: (n) => "已換成「" + n + "」，重新開局", restarted: "重新開局",
    hintFail: "暫時算不出建議走法，請稍後再試", hintPrefix: "建議走法：",
    muteOn: "音效：開", muteOff: "音效：關",
  },
  "zh-CN": {
    winS: "胜", lossS: "败", drawS: "和",
    pureWin: "纯实力胜利・0 提示 0 悔棋",
    streakLine: (n, k) => "「" + n + "」" + k + " 连胜中！",
    fastestLine: (n) => "这是你在「" + n + "」最快的一胜！",
    claimWait: "连接江湖榜中…", claimOff: "江湖榜暂时连不上，这盘已记在“我的战绩”",
    claimReady: "想让大家看到你吗？留个昵称（选填，最多 16 字）", claimNeedNick: "先输入一个昵称吧",
    claimOffLater: "江湖榜暂时连不上，稍后再试", claimSending: "提交中…",
    claimRank: (r) => "已上榜！目前排第 " + r + " 名", claimDone: "已留名！（这盘暂时没进前 20）",
    claimFail: "暂时提交不了，稍后再试一次", claimBtn: "留名江湖榜", claimUpdate: "更新昵称",
    copyBtn: "复制战绩", copied: "已复制！", copyManual: "请长按文字复制",
    nickPh: "你的昵称（选填）", nickAria: "昵称（选填，最多 16 字）",
    record: (lv, w, d, l) => "本机战绩・" + lv + "：胜 " + w + "・和 " + d + "・负 " + l,
    check: "将军！", yourTurn: "轮到你走（红方）",
    mineNote: "只存在这台设备・免登录", lbNote: "纯实力优先・手数少优先",
    win: "胜", loss: "败", draw: "和",
    games: "总盘数", fastest: "最快胜", streak: "连胜", best: "最佳连胜",
    movesN: (n) => n + " 手", timesN: (n) => n + " 次",
    lbOff: "江湖榜暂时连不上，稍后再来看看（不影响下棋）", lbLoading: "江湖榜读取中…",
    lbSum: (f, rate, w, l, d) => "全服完赛 " + f + " 盘・红方胜率 " + rate + "%（胜 " + w + "・败 " + l + "・和 " + d + "）",
    lbNone: (n) => "「" + n + "」还没有人下完一盘，等你开张！",
    lbEmpty: (n) => "还没有人留名，成为第一位打赢“" + n + "”的高手！",
    pure: "纯实力", hintsN: (n) => "提示 " + n, undosN: (n) => "悔棋 " + n,
    rMoves: "红方手数", rTime: "用时", rHints: "提示", rUndos: "悔棋",
    rulesTitle: "对弈规则",
    rulesBody: "你执红先走，黑方由引擎应对。不能走违规的棋（蹩马腿、塞象眼、帅将照面、送将都不行）。将死或困毙对方就赢。同一局面出现第三次：一方一将再将不变着，判长将作负；否则判和。六十回合没有吃子、或双方都没有能过河攻击的子，也判和。悔棋一次退回一个回合。",
    privacy: "每盘下完（或走了三手以上中途重开），会匿名记下难度、结果、手数、用时和提示／悔棋次数，用来统计全服胜率，不含任何个人资料。打赢后可以自愿留昵称上江湖榜；“我的战绩”只存在这台设备。",
    more: "回古谱书库挑战残局 →",
    titleWin: "胜利！", titleDraw: "和棋", titleLoss: "这盘输了",
    reasons: {
      checkmate: { red: "你将死了黑方！", black: "被黑方将死了" },
      stalemate: { red: "黑方困毙，无子可走！", black: "红方困毙，无子可走" },
      perpetual: { red: "黑方一将再将，长将作负！", black: "一将再将不变着，长将作负" },
      repetition: { draw: "双方重复局面，判和" },
      nocapture: { draw: "六十回合没有吃子，判和" },
      material: { draw: "双方都没有能过河攻击的子，判和" },
    },
    perpWarn: "一将再将：再重复一次就判长将作负",
    noLegalCheck: "被将军了：这颗子解不了将", noLegal: "这颗子现在没有合法走法", illegal: "这步不合规则",
    switched: (n) => "已换成“" + n + "”，重新开局", restarted: "重新开局",
    hintFail: "暂时算不出建议走法，请稍后再试", hintPrefix: "建议走法：",
    muteOn: "音效：开", muteOff: "音效：关",
  },
  en: {
    winS: "W", lossS: "L", drawS: "D",
    pureWin: "Pure win · 0 hints 0 undos",
    streakLine: (n, k) => k + " wins in a row at " + n + "!",
    fastestLine: (n) => "Your fastest win at " + n + "!",
    claimWait: "Connecting to the leaderboard…", claimOff: "Leaderboard unreachable; this game is saved in My Stats",
    claimReady: "Want others to see you? Leave a nickname (optional, up to 16 chars)", claimNeedNick: "Please enter a nickname first",
    claimOffLater: "Leaderboard unreachable right now. Try again later.", claimSending: "Sending…",
    claimRank: (r) => "You're on the board! Rank #" + r, claimDone: "Nickname saved! (This game didn't make the top 20 yet)",
    claimFail: "Could not send right now. Please try again later.", claimBtn: "Post to Board", claimUpdate: "Update nickname",
    copyBtn: "Copy Result", copied: "Copied!", copyManual: "Long-press the text to copy",
    nickPh: "Your nickname (optional)", nickAria: "Nickname (optional, up to 16 chars)",
    record: (lv, w, d, l) => "Local record · " + lv + ": " + w + "W · " + d + "D · " + l + "L",
    check: "Check!", yourTurn: "Your move (Red)",
    mineNote: "Stored on this device only · no login", lbNote: "Pure wins first · fewer moves first",
    win: "W", loss: "L", draw: "D",
    games: "Games", fastest: "Fastest win", streak: "Streak", best: "Best streak",
    movesN: (n) => n + (n === 1 ? " move" : " moves"), timesN: (n) => n + "×",
    lbOff: "Match leaderboard is unreachable right now. Check back later (play is unaffected).", lbLoading: "Loading leaderboard…",
    lbSum: (f, rate, w, l, d) => "Finished games: " + f + " · Red win rate " + rate + "% (" + w + "W · " + l + "L · " + d + "D)",
    lbNone: (n) => "No one has finished a " + n + " game yet. Be the first!",
    lbEmpty: (n) => "No one on the board yet. Be the first to beat " + n + "!",
    pure: "Pure", hintsN: (n) => "Hints " + n, undosN: (n) => "Undos " + n,
    rMoves: "Red moves", rTime: "Time", rHints: "Hints", rUndos: "Undos",
    rulesTitle: "Match Rules",
    rulesBody: "You play Red and move first; Black is played by the engine. Illegal moves are not allowed (a blocked Horse leg, a blocked Elephant eye, the two Generals facing each other, or leaving your own General in check). Checkmate or stalemate your opponent to win. When the same position appears a third time: if one side keeps checking without changing, that side loses for perpetual check; otherwise it is a draw. Sixty rounds without a capture, or neither side having a piece that can attack across the river, is also a draw. Each undo takes back one full round.",
    privacy: "When a game finishes (or is restarted midway after three or more moves), the level, result, move count, time, and hint/undo counts are recorded anonymously to compute the global win rate, with no personal data. After a win you may optionally leave a nickname on the leaderboard; My Stats stays on this device only.",
    more: "Back to the puzzle library →",
    titleWin: "Victory!", titleDraw: "Draw", titleLoss: "You lost this one",
    reasons: {
      checkmate: { red: "You checkmated Black!", black: "Black checkmated you" },
      stalemate: { red: "Black is stalemated with no legal move!", black: "Red is stalemated with no legal move" },
      perpetual: { red: "Black kept checking and loses for perpetual check!", black: "Repeated checks without changing: perpetual check loses" },
      repetition: { draw: "Position repeated: draw" },
      nocapture: { draw: "Sixty rounds without a capture: draw" },
      material: { draw: "Neither side has a piece that can attack across the river: draw" },
    },
    perpWarn: "Repeated check: one more repetition and it is a perpetual-check loss",
    noLegalCheck: "You are in check: this piece cannot answer it", noLegal: "This piece has no legal move now", illegal: "That move is not legal",
    switched: (n) => "Switched to " + n + ". New game started.", restarted: "New game",
    hintFail: "Could not work out a suggested move. Please try again later.", hintPrefix: "Suggested move: ",
    muteOn: "Sound: on", muteOff: "Sound: off",
  },
  vi: {
    winS: "T", lossS: "Th", drawS: "H",
    pureWin: "Thắng thuần thực lực · 0 gợi ý 0 đi lại",
    streakLine: (n, k) => "Đang thắng " + k + " ván liên tiếp ở mức " + n + "!",
    fastestLine: (n) => "Đây là chiến thắng nhanh nhất của bạn ở mức " + n + "!",
    claimWait: "Đang kết nối bảng xếp hạng…", claimOff: "Chưa kết nối được bảng xếp hạng, ván này đã lưu vào Thành tích của tôi",
    claimReady: "Muốn mọi người thấy bạn? Để lại biệt danh (tùy chọn, tối đa 16 ký tự)", claimNeedNick: "Hãy nhập biệt danh trước nhé",
    claimOffLater: "Tạm thời chưa kết nối được bảng xếp hạng, thử lại sau", claimSending: "Đang gửi…",
    claimRank: (r) => "Đã lên bảng! Hiện xếp hạng " + r, claimDone: "Đã ghi danh! (Ván này tạm thời chưa vào top 20)",
    claimFail: "Tạm thời chưa gửi được, vui lòng thử lại sau", claimBtn: "Ghi danh bảng vàng", claimUpdate: "Cập nhật biệt danh",
    copyBtn: "Sao chép chiến tích", copied: "Đã sao chép!", copyManual: "Nhấn giữ văn bản để sao chép",
    nickPh: "Biệt danh của bạn (tùy chọn)", nickAria: "Biệt danh (tùy chọn, tối đa 16 ký tự)",
    record: (lv, w, d, l) => "Thành tích máy · " + lv + ": Thắng " + w + " · Hòa " + d + " · Thua " + l,
    check: "Chiếu tướng!", yourTurn: "Đến lượt bạn (Đỏ)",
    mineNote: "Chỉ lưu trên máy này · không cần đăng nhập", lbNote: "Thuần thực lực trước · ít nước hơn trước",
    win: "Thắng", loss: "Thua", draw: "Hòa",
    games: "Tổng ván", fastest: "Thắng nhanh nhất", streak: "Chuỗi thắng", best: "Chuỗi tốt nhất",
    movesN: (n) => n + " nước", timesN: (n) => n + " lần",
    lbOff: "Tạm thời chưa kết nối được bảng xếp hạng, quay lại sau nhé (không ảnh hưởng ván đấu)", lbLoading: "Đang tải bảng xếp hạng…",
    lbSum: (f, rate, w, l, d) => "Ván đã kết thúc: " + f + " · Tỷ lệ Đỏ thắng " + rate + "% (Thắng " + w + " · Thua " + l + " · Hòa " + d + ")",
    lbNone: (n) => "Chưa ai chơi xong một ván ở mức " + n + ", hãy là người đầu tiên!",
    lbEmpty: (n) => "Chưa ai ghi danh, hãy là cao thủ đầu tiên thắng mức " + n + "!",
    pure: "Thuần thực lực", hintsN: (n) => "Gợi ý " + n, undosN: (n) => "Đi lại " + n,
    rMoves: "Số nước Đỏ", rTime: "Thời gian", rHints: "Gợi ý", rUndos: "Đi lại",
    rulesTitle: "Luật đấu",
    rulesBody: "Bạn cầm Đỏ đi trước; Đen do công cụ tính cờ đối đáp. Không được đi nước phạm luật (Mã bị cản chân, Tượng bị chặn mắt, hai Tướng đối mặt, hoặc tự để Tướng bị chiếu). Chiếu bí hoặc làm đối phương hết nước đi là thắng. Khi cùng một thế cờ xuất hiện lần thứ ba: nếu một bên cứ chiếu liên tục mà không đổi nước, bên đó bị xử thua vì trường chiếu; nếu không thì tính hòa. Sáu mươi hiệp không ăn quân, hoặc cả hai bên đều không còn quân có thể qua sông tấn công, cũng tính hòa. Mỗi lần đi lại sẽ lùi một hiệp.",
    privacy: "Khi một ván kết thúc (hoặc chơi lại giữa chừng sau từ ba nước trở lên), cấp độ, kết quả, số nước, thời gian và số lần gợi ý／đi lại được ghi ẩn danh để thống kê tỷ lệ thắng toàn cầu, không chứa dữ liệu cá nhân. Sau khi thắng, bạn có thể tự nguyện để lại biệt danh trên bảng xếp hạng; Thành tích của tôi chỉ lưu trên máy này.",
    more: "Về kho cờ thế cổ phổ →",
    titleWin: "Chiến thắng!", titleDraw: "Hòa cờ", titleLoss: "Ván này bạn thua",
    reasons: {
      checkmate: { red: "Bạn đã chiếu bí Đen!", black: "Bạn bị Đen chiếu bí" },
      stalemate: { red: "Đen bị khốn bí, hết nước đi!", black: "Đỏ bị khốn bí, hết nước đi" },
      perpetual: { red: "Đen chiếu liên tục, thua vì trường chiếu!", black: "Chiếu liên tục không đổi nước, thua vì trường chiếu" },
      repetition: { draw: "Thế cờ lặp lại, xử hòa" },
      nocapture: { draw: "Sáu mươi hiệp không ăn quân, xử hòa" },
      material: { draw: "Cả hai bên đều không còn quân qua sông tấn công, xử hòa" },
    },
    perpWarn: "Chiếu liên tục: lặp lại lần nữa sẽ bị xử thua vì trường chiếu",
    noLegalCheck: "Bạn đang bị chiếu: quân này không giải được", noLegal: "Quân này hiện không có nước đi hợp lệ", illegal: "Nước này không hợp lệ",
    switched: (n) => "Đã chuyển sang " + n + ", bắt đầu ván mới", restarted: "Chơi lại từ đầu",
    hintFail: "Tạm thời chưa tính được nước gợi ý, vui lòng thử lại sau", hintPrefix: "Nước gợi ý: ",
    muteOn: "Âm thanh: bật", muteOff: "Âm thanh: tắt",
  },
};

export function dyd(lang = getLang()) {
  return DYD[lang] || DYD["zh-TW"];
}
