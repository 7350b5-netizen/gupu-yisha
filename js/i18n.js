/**
 * Four-language i18n module for 《古譜一殺》 (index.html + duiyi.html).
 * Languages: zh-TW (default fallback), zh-CN, en, vi (Tiếng Việt — Cờ tướng / Cờ thế).
 * Auto-detects on first visit from navigator.languages / navigator.language,
 * persisted in localStorage once the player selects manually.
 */
export const SUPPORTED_LANGS = ["zh-TW", "zh-CN", "en", "vi"];
export const DEFAULT_LANG = "zh-TW";
const STORAGE_KEY = "gupu-yisha:lang";
let memLang = null;

export const HTML_LANG = {
  "zh-TW": "zh-Hant",
  "zh-CN": "zh-Hans",
  en: "en",
  vi: "vi",
};

export const LANG_SHORT = {
  "zh-TW": "繁",
  "zh-CN": "简",
  en: "EN",
  vi: "VI",
};

export const LANG_NAMES = {
  "zh-TW": "繁體中文",
  "zh-CN": "简体中文",
  en: "English",
  vi: "Tiếng Việt",
};

export function normalizeLang(raw) {
  if (!raw || typeof raw !== "string") return null;
  const s = raw.trim().toLowerCase().replace(/_/g, "-");
  if (!s) return null;
  if (s === "zh-cn" || s === "zh-sg" || s.startsWith("zh-hans")) return "zh-CN";
  if (s === "zh" || s.startsWith("zh-")) return "zh-TW";
  if (s === "vi" || s.startsWith("vi-")) return "vi";
  if (s === "en" || s.startsWith("en-")) return "en";
  return null;
}

export function detectBrowserLang() {
  try {
    const list = (typeof navigator !== "undefined" && Array.isArray(navigator.languages) && navigator.languages.length)
      ? navigator.languages
      : (typeof navigator !== "undefined" && navigator.language ? [navigator.language] : []);
    for (const item of list) {
      const n = normalizeLang(item);
      if (n) return n;
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_LANG;
}

function readStoredLang() {
  try {
    if (typeof localStorage !== "undefined") {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v && SUPPORTED_LANGS.includes(v)) return v;
    }
  } catch {
    /* restricted in-app browser */
  }
  return memLang;
}

function writeStoredLang(lang) {
  memLang = lang;
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
}

function queryLang() {
  try {
    if (typeof location === "undefined") return null;
    const raw = new URLSearchParams(location.search || "").get("lang");
    return normalizeLang(raw);
  } catch {
    return null;
  }
}

let currentLang = queryLang() || readStoredLang() || detectBrowserLang();
const listeners = new Set();

export function getLang() {
  return currentLang;
}

export function setLang(lang, { persist = true } = {}) {
  const next = SUPPORTED_LANGS.includes(lang) ? lang : (normalizeLang(lang) || DEFAULT_LANG);
  if (persist) writeStoredLang(next);
  const changed = next !== currentLang;
  currentLang = next;
  applyHtmlLang();
  if (changed) {
    for (const fn of listeners) {
      try { fn(currentLang); } catch { /* ignore */ }
    }
    try {
      window.dispatchEvent(new CustomEvent("gupu:langchange", { detail: { lang: currentLang } }));
    } catch { /* ignore */ }
  }
  return currentLang;
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function applyHtmlLang() {
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.lang = HTML_LANG[currentLang] || "zh-Hant";
  }
}

export const PUZZLE_I18N = {
  qixing: {
    "zh-TW": {
      title: "七星聚會",
      sub: "江湖四大名局・紅先和",
      goal: "紅先，不將軍幾乎一步被殺。你能走出唯一和棋活路嗎？",
      source: "出處：清・《百局象棋譜》（1801）",
      story: "「七星聚會」是江湖四大名局之首，俗稱「鬥七星」。紅黑雙方各有七子，所以叫「七星」，寓意多認為指北斗七星。它收在清代《百局象棋譜》《竹香齋象戲譜》等名譜裡。相傳江湖藝人常在街頭擺這局，看似紅方有勝機，其實陷阱四伏。古譜結論是紅先和。",
    },
    "zh-CN": {
      title: "七星聚会",
      sub: "江湖四大名局・红先和",
      goal: "红先，不将军几乎一步被杀。你能走出唯一和棋活路吗？",
      source: "出处：清・《百局象棋谱》（1801）",
      story: "“七星聚会”是江湖四大名局之首，俗称“斗七星”。红黑双方各有七子，所以叫“七星”，寓意多认为指北斗七星。它收在清代《百局象棋谱》《竹香斋象戏谱》等名谱里。相传江湖艺人常在街头摆这局，看似红方有胜机，其实陷阱四伏。古谱结论是红先和。",
    },
    en: {
      title: "Seven Stars Gathering (七星聚會)",
      sub: "Four Great Endgames · Red to Draw",
      goal: "Red to move: Black threatens mate in one. Can you find the precise drawing line?",
      source: "Source: Baiju Xiangqi Pu (1801, Qing Dynasty)",
      story: "First of the Four Great Jianghu Endgames, Seven Stars Gathering features seven pieces on each side—alluding to the Big Dipper. Recorded in Qing classics such as Baiju Xiangqi Pu and Zhuxiangzhai, street hustlers loved setting it up because Red appears to have winning chances while traps lurk everywhere. Classical verdict: Red to draw.",
    },
    vi: {
      title: "Thất Tinh Tụ Hội (七星聚會)",
      sub: "Tứ đại cờ thế giang hồ · Đỏ đi trước hòa",
      goal: "Đỏ đi trước, không chiếu gần như bị sát ngay nước sau. Bạn có tìm được đường hòa sống sót?",
      source: "Điển tích: Bách Cục Tượng Kỳ Phổ (1801, đời Thanh)",
      story: "Đứng đầu Tứ đại cờ thế giang hồ, mỗi bên Đỏ và Đen đều có 7 quân tượng trưng cho chòm sao Bắc Đẩu. Thế cờ xuất hiện trong các cổ phổ đời Thanh như Bách Cục Tượng Kỳ Phổ và Trúc Hương Trai. Trông Đỏ tưởng có cơ thắng nhưng cạm bẫy giăng khắp nơi. Kết luận cổ phổ: Đỏ đi trước hòa.",
    },
  },
  qiuyin: {
    "zh-TW": {
      title: "蚯蚓降龍",
      sub: "江湖四大名局・紅先和",
      goal: "紅方雙車看似強如蛟龍，卻被黑方小卒步步牽制。你能守住和局嗎？",
      source: "出處：清・《百局象棋譜》（1801）；《竹香齋象戲譜》作「尺蚓降龍」",
      story: "「蚯蚓降龍」，又名「尺蚓降龍」，是江湖四大名局之一，見於清代《百局象棋譜》《竹香齋象戲譜》。紅方兩台車看似強如蛟龍，黑方卻只有幾個小卒，偏偏雙車始終被小卒牽制，最後只能成和，就像蚯蚓降住了龍。這是弱子逼和強子的經典名局。古譜結論是紅先和。",
    },
    "zh-CN": {
      title: "蚯蚓降龙",
      sub: "江湖四大名局・红先和",
      goal: "红方双车看似强如蛟龙，却被黑方小卒步步牵制。你能守住和局吗？",
      source: "出处：清・《百局象棋谱》（1801）；《竹香斋象戏谱》作“尺蚓降龙”",
      story: "“蚯蚓降龙”，又名“尺蚓降龙”，是江湖四大名局之一，见于清代《百局象棋谱》《竹香斋象戏谱》。红方两台车看似强如蛟龙，黑方却只有几个小卒，偏偏双车始终被小卒牵制，最后只能成和，就像蚯蚓降住了龙。这是弱子逼和强子的经典名局。古谱结论是红先和。",
    },
    en: {
      title: "Earthworm Tames the Dragon (蚯蚓降龍)",
      sub: "Four Great Endgames · Red to Draw",
      goal: "Red's twin Chariots look mighty, yet Black's lowly Soldiers pin them down. Hold the draw!",
      source: "Source: Baiju Xiangqi Pu (1801, Qing Dynasty)",
      story: "One of the Four Great Jianghu Endgames, recorded in Baiju Xiangqi Pu and Zhuxiangzhai. Red's two Chariots resemble dragons while Black relies on humble Soldiers—yet those Soldiers relentlessly tie down both Chariots, forcing a draw like an earthworm taming a dragon. Classical verdict: Red to draw.",
    },
    vi: {
      title: "Khâu Dẫn Hàng Long (蚯蚓降龍)",
      sub: "Tứ đại cờ thế giang hồ · Đỏ đi trước hòa",
      goal: "Đỏ có song Xe như rồng nhưng bị mấy quân Tốt đen kiềm tỏa sát nút. Bạn có giữ hòa nổi không?",
      source: "Điển tích: Bách Cục Tượng Kỳ Phổ (1801, đời Thanh)",
      story: "Một trong Tứ đại cờ thế giang hồ. Đỏ sở hữu song Xe hùng mạnh nhưng Đen chỉ dùng vài quân Tốt nhỏ lại khóa chặt cả hai Xe, buộc Đỏ chỉ có thể cầu hòa—ví như giun đất khuất phục rồng lớn. Kết luận cổ phổ: Đỏ đi trước hòa.",
    },
  },
  qianli: {
    "zh-TW": {
      title: "千里獨行",
      sub: "江湖四大名局・紅先和",
      goal: "紅方一車兩兵孤軍奮戰，面對黑方馬卒圍攻。你能走出守和妙手嗎？",
      source: "出處：清・《百局象棋譜》",
      story: "「千里獨行」是江湖四大名局之一。同一局棋在不同古譜裡名字不同：《心武殘編》叫「獨行千里」，又名「單槍趙雲」；《竹香齋象戲譜》叫「策杖獨行」。紅方只有一車兩兵，要在黑方的馬和幾個卒之間孤軍奮戰，就像單槍匹馬闖千里。古譜結論是紅先和。",
    },
    "zh-CN": {
      title: "千里独行",
      sub: "江湖四大名局・红先和",
      goal: "红方一车两兵孤军奋战，面对黑方马卒围攻。你能走出守和妙手吗？",
      source: "出处：清・《百局象棋谱》",
      story: "“千里独行”是江湖四大名局之一。同一局棋在不同古谱里名字不同：《心武残编》叫“独行千里”，又名“单枪赵云”；《竹香斋象戏谱》叫“策杖独行”。红方只有一车两兵，要在黑方的马和几个卒之间孤军奋战，就像单枪匹马闯千里。古谱结论是红先和。",
    },
    en: {
      title: "Solitary Journey of a Thousand Miles (千里獨行)",
      sub: "Four Great Endgames · Red to Draw",
      goal: "Red's lone Chariot and two Soldiers face Black's Horse and Soldiers. Find the drawing resource!",
      source: "Source: Baiju Xiangqi Pu (Qing Dynasty)",
      story: "One of the Four Great Jianghu Endgames, also known as Lone Rider Zhao Yun in Xinwu Canbian. With only one Chariot and two Soldiers, Red must fight solo through Black's Horse and advancing Soldiers to hold the draw. Classical verdict: Red to draw.",
    },
    vi: {
      title: "Thiên Lý Độc Hành (千里獨行)",
      sub: "Tứ đại cờ thế giang hồ · Đỏ đi trước hòa",
      goal: "Đỏ chỉ có đơn Xe và hai Tốt đơn độc chống Mã và Tốt đen vây ép. Hãy tìm nước đỡ hòa!",
      source: "Điển tích: Bách Cục Tượng Kỳ Phổ (đời Thanh)",
      story: "Một trong Tứ đại cờ thế giang hồ, còn có tên Đơn Thương Triệu Vân. Đỏ chỉ còn một Xe hai Tốt phải đơn thương độc mã xoay xở giữa vòng vây Mã và Tốt đen. Kết luận cổ phổ: Đỏ đi trước hòa.",
    },
  },
  yema: {
    "zh-TW": {
      title: "野馬操田",
      sub: "江湖四大名局・紅先和",
      goal: "開局雙車一馬看似能連將取勝，其實暗藏殺機。你能穩住守和嗎？",
      source: "出處：清・《竹香齋象戲譜》三集第27局（1817）",
      story: "「野馬操田」，又名「野馬噪田」，是江湖四大名局之一。開局紅方雙車一馬看似能連將取勝，其實暗藏殺機，之後轉成車馬對車卒的纏鬥。這一局在不同古譜裡擺法不同：《百局象棋譜》邊上多一兵一卒，《竹香齋》刪去黑卒，到1879年《蕉窗逸品》才定型為現在的擺法。古譜結論是紅先和。",
    },
    "zh-CN": {
      title: "野马操田",
      sub: "江湖四大名局・红先和",
      goal: "开局双车一马看似能连将取胜，其实暗藏杀机。你能稳住守和吗？",
      source: "出处：清・《竹香斋象戏谱》三集第27局（1817）",
      story: "“野马操田”，又名“野马噪田”，是江湖四大名局之一。开局红方双车一马看似能连将取胜，其实暗藏杀机，之后转成车马对车卒的缠斗。这一局在不同古谱里摆法不同：《百局象棋谱》边上多一兵一卒，《竹香斋》删去黑卒，到1879年《蕉窗逸品》才定型为现在的摆法。古谱结论是红先和。",
    },
    en: {
      title: "Wild Horse Ploughs the Field (野馬操田)",
      sub: "Four Great Endgames · Red to Draw",
      goal: "Red's Chariots and Horse seem ready to deliver mate, yet hidden traps await. Steer to a draw!",
      source: "Source: Zhuxiangzhai Xiangxi Pu, Vol. 3 No. 27 (1817)",
      story: "One of the Four Great Jianghu Endgames. Red's two Chariots and Horse appear able to force checkmate, before transforming into an intricate Chariot-and-Horse vs. Chariot-and-Soldiers battle. Its modern setup was finalized in Jiaochuang Yipin (1879). Classical verdict: Red to draw.",
    },
    vi: {
      title: "Dã Mã Thao Điền (野馬操田)",
      sub: "Tứ đại cờ thế giang hồ · Đỏ đi trước hòa",
      goal: "Song Xe một Mã của Đỏ tưởng chiếu liên hoàn là thắng, nhưng ẩn chứa sát chiêu phản đòn. Hãy giữ hòa!",
      source: "Điển tích: Trúc Hương Trai Tượng Hí Phổ (1817, đời Thanh)",
      story: "Một trong Tứ đại cờ thế giang hồ. Ban đầu Đỏ có song Xe một Mã tưởng dứt điểm nhanh, sau chuyển thành cuộc giằng co Xe Mã đấu Xe Tốt đầy biến hóa. Định hình hoàn chỉnh từ Tiêu Song Dật Phẩm (1879). Kết luận cổ phổ: Đỏ đi trước hòa.",
    },
  },
  kaichuang: {
    "zh-TW": {
      title: "開窗邀月",
      sub: "適情雅趣・紅先勝",
      goal: "紅先勝：看似被圍困，實藏棄車連殺妙手。把黑方將死才算破局！",
      source: "出處：明・《適情雅趣》卷一第 53 局（1570）",
      story: "「開窗邀月」出自明代古譜《適情雅趣》，這部譜在隆慶四年（1570）刊行，由金陵徐芝編、陳學禮校正，是流傳下來內容最豐富的古代象棋譜之一，收錄了五百多局。本局是其中的紅先勝殺局：紅方看似被圍得死死的，其實藏著棄車連殺的妙手。",
    },
    "zh-CN": {
      title: "开窗邀月",
      sub: "适情雅趣・红先胜",
      goal: "红先胜：看似被围困，实藏弃车连杀妙手。把黑方将死才算破局！",
      source: "出处：明・《适情雅趣》卷一第 53 局（1570）",
      story: "“开窗邀月”出自明代古谱《适情雅趣》，这部谱在隆庆四年（1570）刊行，由金陵徐芝编、陈学礼校正，是流传下来内容最丰富的古代象棋谱之一，收录了五百多局。本局是其中的红先胜杀局：红方看似被围得死死的，其实藏着弃车连杀的妙手。",
    },
    en: {
      title: "Open Window Inviting the Moon (開窗邀月)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "Red to win: seemingly surrounded, Red hides a Chariot sacrifice mating attack. Deliver checkmate!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 53 (1570, Ming Dynasty)",
      story: "From the Ming Dynasty classic Shiqing Yaqu (1570), compiled by Xu Zhi and edited by Chen Xueli, containing over 500 endgames. Though Red looks boxed in, a brilliant Chariot sacrifice unlocks a forced checkmate.",
    },
    vi: {
      title: "Khai Song Yêu Nguyệt (開窗邀月)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "Đỏ đi trước thắng: tưởng bị vây kín nhưng ẩn giấu đòn thí Xe chiếu sát liên hoàn. Phải chiếu bí Đen!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 53 (1570, đời Minh)",
      story: "Trích từ bộ cổ phổ nổi tiếng đời Minh Thích Tình Nhã Thú (1570) với hơn 500 thế cờ. Dù Đỏ trông như bị phong tỏa chặt, nước thí Xe mở đường tạo nên chuỗi chiếu sát đẹp mắt.",
    },
  },
  cema: {
    "zh-TW": {
      title: "策馬入城",
      sub: "適情雅趣・紅先勝",
      goal: "紅先勝：棄兵開路，一馬雙炮步步連將困死黑將！",
      source: "出處：明・《適情雅趣》卷四第 343 局（1570）",
      story: "「策馬入城」出自明代古譜《適情雅趣》卷四，這部譜在隆慶四年（1570）刊行，由金陵徐芝編、陳學禮校正。本局是紅先勝的殺局：紅方只剩一馬雙炮和一個兵，帥門前還壓著黑卒，卻能從棄兵開始，步步連將，把黑將困死。",
    },
    "zh-CN": {
      title: "策马入城",
      sub: "适情雅趣・红先胜",
      goal: "红先胜：弃兵开路，一马双炮步步连将困死黑将！",
      source: "出处：明・《适情雅趣》卷四第 343 局（1570）",
      story: "“策马入城”出自明代古谱《适情雅趣》卷四，这部谱在隆庆四年（1570）刊行，由金陵徐芝编、陈学礼校正。本局是红先胜的杀局：红方只剩一马双炮和一个兵，帅门前还压着黑卒，却能从弃兵开始，步步连将，把黑将困死。",
    },
    en: {
      title: "Spur the Horse Into the Citadel (策馬入城)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "Red to win: sacrifice the Soldier and unleash Horse + twin Cannons in a nonstop mating sequence!",
      source: "Source: Shiqing Yaqu, Vol. 4 No. 333 (1570, Ming Dynasty)",
      story: "From Vol. 4 of the Ming Dynasty classic Shiqing Yaqu (1570). With only a Horse, two Cannons, and a Soldier—and a Black Soldier pressing the palace—Red opens with a Soldier sacrifice and forces checkmate.",
    },
    vi: {
      title: "Sách Mã Nhập Thành (策馬入城)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "Đỏ đi trước thắng: thí Tốt mở lối, phối hợp một Mã hai Pháo chiếu liên hoàn khóa chết Tướng đen!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 4 Cục 333 (1570, đời Minh)",
      story: "Trích từ Quyển 4 Thích Tình Nhã Thú (1570). Đỏ chỉ còn một Mã, song Pháo và một Tốt trong khi Tốt đen áp sát cung Tướng, nhưng bắt đầu bằng nước thí Tốt đã tạo chuỗi chiếu sát không ngừng.",
    },
  },
  beishui: {
    "zh-TW": {
      title: "背水戰勝",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 49 種走法，47 種下一手就被殺。只有 1 手能贏：11 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷一第 55 局",
      story: "「背水戰勝」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷一第 55 局，古譜著法提要為「紅棄車，馬炮勝」。本局為紅先勝殺局：紅方底線面臨黑方多路一步殺，開局 49 種走法只有「車六平五」唯一能勝，隨後棄車開路、馬炮連將成殺。",
    },
    "zh-CN": {
      title: "背水战胜",
      sub: "适情雅趣・红先胜",
      goal: "红先 49 种走法，47 种下一手就被杀。只有 1 手能赢：11 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷一第 55 局",
      story: "“背水战胜”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷一第 55 局，古谱着法提要为“红弃车，马炮胜”。本局为红先胜杀局：红方底线面临黑方多路一步杀，开局 49 种走法只有“车六平五”唯一能胜，随后弃车开路、马炮连将成杀。",
    },
    en: {
      title: "Victory with Back to the Water (背水戰勝)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "49 legal first moves—47 lose in 1 move. Only 1 move wins: force checkmate within 11 moves!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 55 (1570, Ming Dynasty)",
      story: "Recorded in the Ming Dynasty classic Shiqing Yaqu (1570), Vol. 1 No. 55, compiled by Xu Zhi and edited by Chen Xueli (original summary: Red sacrifices the Chariot; Horse and Cannons win). Facing five immediate mate threats, Red has only one winning move out of 49 before sacrificing the Chariot for a forced mating attack.",
    },
    vi: {
      title: "Bối Thủy Chiến Thắng (背水戰勝)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "49 nước đi đầu—47 nước thua ngay sau 1 nước. Chỉ 1 nước thắng: chiếu bí Đen trong 11 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 55 (1570, đời Minh)",
      story: "Trích từ bộ cổ phổ đời Minh Thích Tình Nhã Thú (1570), Quyển 1 Cục 55 (tóm tắt cổ phổ: Đỏ thí Xe, Mã Pháo thắng). Trước 5 đòn chiếu bí ngay của Đen, Đỏ chỉ có duy nhất 1 nước thắng trong 49 nước rồi thí Xe mở đường liên chiếu sát cục.",
    },
  },
  luohua: {
    "zh-TW": {
      title: "落花流水",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 59 種走法，56 種下一手就被殺。只有 1 手能贏：7 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷三第 200 局",
      story: "「落花流水」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷三第 200 局，古譜著法提要為「棄雙車，馬炮勝」。本局為紅先勝殺局：若換黑方先走，黑方一步就能絕殺紅方；紅方起手 59 種走法只有 1 手能勝，56 種走完下一步就被殺，正解前三手連續棄掉雙車與一兵，再以馬炮連將成殺。",
    },
    "zh-CN": {
      title: "落花流水",
      sub: "适情雅趣・红先胜",
      goal: "红先 59 种走法，56 种下一手就被杀。只有 1 手能赢：7 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷三第 200 局",
      story: "“落花流水”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷三第 200 局，古谱著法提要为“弃双车，马炮胜”。本局为红先胜杀局：若换黑方先走，黑方一步就能绝杀红方；红方起手 59 种走法只有 1 手能胜，56 种走完下一步就被杀，正解前三手连续弃掉双车与一兵，再以马炮连将成杀。",
    },
    en: {
      title: "Falling Flowers and Flowing Water (落花流水)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "59 legal first moves—56 lose on the next move. Only 1 move wins: force checkmate within 7 moves!",
      source: "Source: Shiqing Yaqu, Vol. 3 No. 200 (1570, Ming Dynasty)",
      story: "Recorded in the Ming Dynasty classic Shiqing Yaqu (1570), Vol. 3 No. 200, compiled by Xu Zhi and edited by Chen Xueli (original summary: sacrifice both Chariots; Horse and Cannon win). If Black moved first, Black could mate Red in one move. Only 1 of Red's 59 first moves wins, and 56 lose on the very next move; the winning line gives away both Chariots and a Pawn in the first three moves, then Horse and Cannon mate with continuous checks.",
    },
    vi: {
      title: "Lạc Hoa Lưu Thủy (落花流水)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "59 nước đi đầu—56 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 7 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 3 Cục 200 (1570, đời Minh)",
      story: "Trích từ bộ cổ phổ đời Minh Thích Tình Nhã Thú (1570), Quyển 3 Cục 200 (tóm tắt cổ phổ: thí cả hai Xe, Mã Pháo thắng). Nếu Đen đi trước, Đen có thể chiếu bí Đỏ ngay. Trong 59 nước đi đầu của Đỏ chỉ 1 nước thắng, 56 nước thua ngay ở nước kế tiếp; nước thắng liên tiếp thí cả hai Xe và một Tốt trong ba nước đầu, rồi Mã Pháo chiếu liên hoàn để chiếu bí.",
    },
  },
mingxiu: {
    "zh-TW": {
      title: "明修棧道",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 40 種走法，37 種下一手就被殺。只有 1 手能贏：6 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷三第 242 局",
      story: "「明修棧道」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷三第 242 局。局名典出楚漢相爭時韓信「明修棧道、暗渡陳倉」之計。本局為紅先勝殺局：紅方起手 40 種合法走法裡，有 37 種走完下一步就被殺，只有 1 手能勝，靠連續棄兵棄雙車把黑將引出，最後沉炮成殺。",
    },
    "zh-CN": {
      title: "明修栈道",
      sub: "适情雅趣・红先胜",
      goal: "红先 40 种走法，37 种下一手就被杀。只有 1 手能赢：6 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷三第 242 局",
      story: "“明修栈道”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷三第 242 局。局名典出楚汉相争时韩信“明修栈道、暗渡陈仓”之计。本局为红先胜杀局：红方起手 40 种合法走法里，有 37 种走完下一步就被杀，只有 1 手能胜，靠连续弃兵弃双车把黑将引出，最后沉炮成杀。",
    },
    en: {
      title: "Repairing the Gallery Road (明修棧道)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "40 legal first moves—37 lose on the next move. Only 1 move wins: force checkmate within 6 moves!",
      source: "Source: Shiqing Yaqu, Vol. 3 No. 242 (1570, Ming Dynasty)",
      story: "From the Ming Dynasty classic Shiqing Yaqu (1570), Vol. 3 No. 242. Named after Han Xin's famed stratagem, Red has 40 legal opening moves of which 37 lose immediately on the next move; only 1 move wins, sacrificing a Pawn and both Chariots in sequence to draw the Black General out for a Cannon checkmate in 6 moves.",
    },
    vi: {
      title: "Minh Tu Sạn Đạo (明修棧道)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "40 nước đi đầu—37 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 6 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 3 Cục 242 (1570, đời Minh)",
      story: "Trích từ bộ cổ phổ đời Minh Thích Tình Nhã Thú (1570), Quyển 3 Cục 242, mượn điển tích kế sách của Hàn Tín. Trong 40 nước đi đầu của Đỏ có tới 37 nước bị Đen chiếu bí ngay lập tức; chỉ 1 nước duy nhất thắng bằng chuỗi thí Tốt và song Xe kéo Tướng Đen ra rồi dùng Pháo sát cục trong 6 nước.",
    },
  },
  jianggong: {
    "zh-TW": {
      title: "姜公釣渭",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 32 種走法，30 種下一手就被殺。只有 1 手能贏：7 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 98 局",
      story: "「姜公釣渭」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 98 局，古譜著法提要為「紅車不破士勝」。局名典出姜太公渭水垂釣。本局為紅先勝殺局：紅方起手 32 種走法裡有 30 種會一步被殺，只有 1 手能勝；不貪破士而先搶底線，再以車炮與繞馬連將成殺。",
    },
    "zh-CN": {
      title: "姜公钓渭",
      sub: "适情雅趣・红先胜",
      goal: "红先 32 种走法，30 种下一手就被杀。只有 1 手能赢：7 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷二第 98 局",
      story: "“姜公钓渭”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 98 局，古谱著法提要为“红车不破士胜”。局名典出姜太公渭水垂钓。本局为红先胜杀局：红方起手 32 种走法里有 30 种会一步被杀，只有 1 手能胜；不贪破士而先抢底线，再以车炮与绕马连将成杀。",
    },
    en: {
      title: "Jiang Ziya Fishing at Wei River (姜公釣渭)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "32 legal first moves—30 lose on the next move. Only 1 move wins: force checkmate within 7 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 98 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 98 (original summary: Red Chariot wins without capturing the Advisor). Out of 32 opening moves, 30 lose on the next move; only 1 move wins by seizing the back rank, anchoring the Cannon, and weaving the Horse through continuous checks to mate in 7 moves.",
    },
    vi: {
      title: "Khương Công Điếu Vị (姜公釣渭)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "32 nước đi đầu—30 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 7 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 98 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 98 (tóm tắt cổ phổ: Xe Đỏ không phá Sĩ thắng). Trong 32 nước đi đầu có 30 nước bị chiếu bí ngay; chỉ 1 nước duy nhất thắng bằng cách chiếm đáy, cắm Pháo rồi điều Mã liên chiếu sát cục trong 7 nước.",
    },
  },
  liqing: {
    "zh-TW": {
      title: "立傾敵國",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 58 種走法，54 種下一手就被殺。只有 1 手能贏：6 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 166 局",
      story: "「立傾敵國」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 166 局，古譜著法提要為「棄雙車，馬炮勝」。本局為紅先勝殺局：紅方起手 58 種走法裡有 54 種會一步被殺，只有 1 手能勝；連棄雙車調動黑將與黑士後，再由馬炮配合 6 步成殺。",
    },
    "zh-CN": {
      title: "立倾敌国",
      sub: "适情雅趣・红先胜",
      goal: "红先 58 种走法，54 种下一手就被杀。只有 1 手能赢：6 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷二第 166 局",
      story: "“立倾敌国”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 166 局，古谱著法提要为“弃双车，马炮胜”。本局为红先胜杀局：红方起手 58 种走法里有 54 种会一步被杀，只有 1 手能胜；连弃双车调动黑将与黑士后，再由马炮配合 6 步成杀。",
    },
    en: {
      title: "Toppling the Enemy Realm (立傾敵國)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "58 legal first moves—54 lose on the next move. Only 1 move wins: force checkmate within 6 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 166 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 166 (original summary: sacrifice both Chariots; Horse and Cannon win). Out of 58 legal opening moves, 54 lose immediately on the next move; only 1 move wins by giving away both Chariots to deflect Black's defenders before Horse and Cannon deliver checkmate in 6 moves.",
    },
    vi: {
      title: "Lập Khuynh Địch Quốc (立傾敵國)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "58 nước đi đầu—54 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 6 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 166 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 166 (tóm tắt cổ phổ: thí song Xe, Mã Pháo thắng). Trong 58 nước đi đầu có 54 nước bị chiếu bí ngay; chỉ 1 nước duy nhất thắng bằng cách thí liên tiếp hai Xe điều động Tướng Sĩ Đen rồi Mã Pháo phối hợp sát cục trong 6 nước.",
    },
  },
  xiliu: {
    "zh-TW": {
      title: "細柳屯兵",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 50 種走法，48 種下一手就被殺。只有 1 手能贏：7 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 141 局",
      story: "「細柳屯兵」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 141 局，古譜著法提要為「紅棄雙車，雙炮勝」。局名典出西漢名將周亞夫屯兵細柳營的典故。本局為紅先勝殺局：紅方起手 50 種走法裡有 48 種會一步被殺，只有 1 手能勝；連棄雙車打通中路，讓雙炮會師重炮絕殺。",
    },
    "zh-CN": {
      title: "细柳屯兵",
      sub: "适情雅趣・红先胜",
      goal: "红先 50 种走法，48 种下一手就被杀。只有 1 手能赢：7 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷二第 141 局",
      story: "“细柳屯兵”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 141 局，古谱著法提要为“红弃双车，双炮胜”。局名典出西汉名将周亚夫屯兵细柳营的典故。本局为红先胜杀局：红方起手 50 种走法里有 48 种会一步被杀，只有 1 手能胜；连弃双车打通中路，让双炮会师重炮绝杀。",
    },
    en: {
      title: "Garrison at Xiliu Camp (細柳屯兵)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "50 legal first moves—48 lose on the next move. Only 1 move wins: force checkmate within 7 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 141 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 141 (original summary: Red sacrifices both Chariots; double Cannons win), named after Han general Zhou Yafu's disciplined Xiliu Camp. Out of 50 opening moves, 48 lose on the next move; only 1 move wins by sacrificing both Chariots to clear the central file for a double-Cannon mate in 7 moves.",
    },
    vi: {
      title: "Tế Liễu Đồn Binh (細柳屯兵)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "50 nước đi đầu—48 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 7 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 141 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 141 (tóm tắt cổ phổ: Đỏ thí song Xe, song Pháo thắng), mượn điển tích danh tướng Chu Á Phu đóng quân ở trại Tế Liễu. Trong 50 nước đi đầu có 48 nước bị chiếu bí ngay; chỉ 1 nước duy nhất thắng bằng cách thí song Xe mở trung lộ cho song Pháo trùng pháo sát cục trong 7 nước.",
    },
  },
  zhanru: {
    "zh-TW": {
      title: "戰如烈火",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 45 種走法，44 種下一手就被殺。只有 1 手能贏：6 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 105 局",
      story: "「戰如烈火」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 105 局，古譜著法提要為「棄紅車，雙炮勝」。本局為紅先勝殺局：紅方起手 45 種走法裡高達 44 種走完下一步就被殺，容錯率極低，只有唯一 1 手能勝；棄車開道後雙炮壓頂、退車成殺。",
    },
    "zh-CN": {
      title: "战如烈火",
      sub: "适情雅趣・红先胜",
      goal: "红先 45 种走法，44 种下一手就被杀。只有 1 手能赢：6 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷二第 105 局",
      story: "“战如烈火”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 105 局，古谱著法提要为“弃红车，双炮胜”。本局为红先胜杀局：红方起手 45 种走法里高达 44 种走完下一步就被杀，容错率极低，只有唯一 1 手能胜；弃车开道后双炮压顶、退车成杀。",
    },
    en: {
      title: "Fierce as Raging Fire (戰如烈火)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "45 legal first moves—44 lose on the next move. Only 1 move wins: force checkmate within 6 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 105 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 105 (original summary: sacrifice Red Chariot; double Cannons win). Out of 45 opening moves, 44 lose immediately on the next move—zero margin for error. Only 1 move wins, sacrificing a Chariot to pull the Black General out, followed by twin Cannons and a retreating Chariot mate in 6 moves.",
    },
    vi: {
      title: "Chiến Như Liệt Hỏa (戰如烈火)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "45 nước đi đầu—44 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 6 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 105 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 105 (tóm tắt cổ phổ: thí Xe Đỏ, song Pháo thắng). Trong 45 nước đi đầu có tới 44 nước bị chiếu bí ngay lập tức; chỉ 1 nước duy nhất thắng bằng cách thí Xe mở đường rồi song Pháo áp sát, thoái Xe sát cục trong 6 nước.",
    },
  },
jingzhong: {
    "zh-TW": {
      title: "精忠報國",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 40 種走法，37 種下一手就被殺。只有 1 手能贏：5 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷一第 43 局",
      story: "「精忠報國」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷一第 43 局，古譜著法提要為「紅棄雙車，炮勝」。局名典出南宋名將岳飛。本局為紅先勝殺局：紅方起手 40 種走法裡有 37 種會一步被殺，只有 1 手能勝；連環棄子騰出炮路，短短 5 步即可將死黑方。",
    },
    "zh-CN": {
      title: "精忠报国",
      sub: "适情雅趣・红先胜",
      goal: "红先 40 种走法，37 种下一手就被杀。只有 1 手能赢：5 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷一第 43 局",
      story: "“精忠报国”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷一第 43 局，古谱著法提要为“红弃双车，炮胜”。局名典出南宋名将岳飞。本局为红先胜杀局：红方起手 40 种走法里有 37 种会一步被杀，只有 1 手能胜；连环弃子腾出炮路，短短 5 步即可将死黑方。",
    },
    en: {
      title: "Utmost Loyalty to the Country (精忠報國)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "40 legal first moves—37 lose on the next move. Only 1 move wins: force checkmate within 5 moves!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 43 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 1 No. 43 (original summary: Red sacrifices both Chariots; Cannon wins), honoring Song general Yue Fei. Out of 40 opening moves, 37 lose immediately; only 1 move wins with a crisp 5-move sacrificial sequence leading to a Cannon mate.",
    },
    vi: {
      title: "Tinh Trung Báo Quốc (精忠報國)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "40 nước đi đầu—37 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 5 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 43 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 1 Cục 43 (tóm tắt cổ phổ: Đỏ thí song Xe, Pháo thắng), nhắc đến danh tướng Nhạc Phi. Trong 40 nước đi đầu có 37 nước bị chiếu bí ngay; chỉ 1 nước thắng bằng chuỗi thí quân mở lộ Pháo sát cục trong 5 nước.",
    },
  },
  qianhou: {
    "zh-TW": {
      title: "前後絕倫",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 36 種走法，35 種下一手就被殺。只有 1 手能贏：6 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 159 局",
      story: "「前後絕倫」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 159 局，古譜著法提要為「棄車，馬炮勝」。本局為紅先勝殺局：紅方起手 36 種走法裡有 35 種會一步被殺，幾乎毫無退路，只有 1 手能勝；棄車引將後馬炮前後呼應，6 步成殺。",
    },
    "zh-CN": {
      title: "前后绝伦",
      sub: "适情雅趣・红先胜",
      goal: "红先 36 种走法，35 种下一手就被杀。只有 1 手能赢：6 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷二第 159 局",
      story: "“前后绝伦”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 159 局，古谱著法提要为“弃车，马炮胜”。本局为红先胜杀局：红方起手 36 种走法里有 35 种会一步被杀，几乎毫无退路，只有 1 手能胜；弃车引将后马炮前后呼应，6 步成杀。",
    },
    en: {
      title: "Peerless Front and Rear (前後絕倫)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "36 legal first moves—35 lose on the next move. Only 1 move wins: force checkmate within 6 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 159 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 159 (original summary: sacrifice Chariot; Horse and Cannon win). Out of 36 opening moves, 35 lose immediately on the next move; only 1 move wins, sacrificing a Chariot to lure the General before Horse and twin Cannons coordinate a 6-move checkmate.",
    },
    vi: {
      title: "Tiền Hậu Tuyệt Luân (前後絕倫)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "36 nước đi đầu—35 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 6 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 159 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 159 (tóm tắt cổ phổ: thí Xe, Mã Pháo thắng). Trong 36 nước đi đầu có 35 nước bị chiếu bí ngay; chỉ 1 nước duy nhất thắng bằng cách thí Xe dụ Tướng rồi Mã và song Pháo phối hợp sát cục trong 6 nước.",
    },
  },
  qunshu: {
    "zh-TW": {
      title: "群鼠爭穴",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 51 種走法，46 種下一手就被殺。只有 1 手能贏：7 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷一第 11 局",
      story: "「群鼠爭穴」（古譜原題「羣鼠爭穴」）收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷一第 11 局，古譜著法提要為「紅棄雙車，雙炮勝」。本局為紅先勝殺局：紅方起手 51 種走法裡有 46 種會一步被殺，只有 1 手能勝；連棄雙車牽制黑方防線後，雙炮鎖路、紅馬連跳 7 步成殺。",
    },
    "zh-CN": {
      title: "群鼠争穴",
      sub: "适情雅趣・红先胜",
      goal: "红先 51 种走法，46 种下一手就被杀。只有 1 手能赢：7 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷一第 11 局",
      story: "“群鼠争穴”（古谱原题“羣鼠争穴”）收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷一第 11 局，古谱著法提要为“红弃双车，双炮胜”。本局为红先胜杀局：红方起手 51 种走法里有 46 种会一步被杀，只有 1 手能胜；连弃双车牵制黑方防线后，双炮锁路、红马连跳 7 步成杀。",
    },
    en: {
      title: "Mice Vying for the Burrow (群鼠爭穴)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "51 legal first moves—46 lose on the next move. Only 1 move wins: force checkmate within 7 moves!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 11 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 1 No. 11 (original summary: Red sacrifices both Chariots; double Cannons win). Out of 51 opening moves, 46 lose immediately on the next move; only 1 move wins by sacrificing both Chariots to tie down Black's pieces before twin Cannons and a leaping Horse checkmate in 7 moves.",
    },
    vi: {
      title: "Quần Thử Tranh Huyệt (群鼠爭穴)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "51 nước đi đầu—46 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 7 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 11 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 1 Cục 11 (tóm tắt cổ phổ: Đỏ thí song Xe, song Pháo thắng). Trong 51 nước đi đầu có 46 nước bị chiếu bí ngay; chỉ 1 nước thắng bằng cách thí song Xe kiềm chế phòng tuyến Đen rồi song Pháo khóa đường, Mã nhảy liên tiếp sát cục trong 7 nước.",
    },
  },
  sanxian: {
    "zh-TW": {
      title: "三獻刖足",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 39 種走法，35 種下一手就被殺。只有 1 手能贏：7 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 156 局",
      story: "「三獻刖足」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 156 局，古譜著法提要為「紅棄車炮，馬兵勝」。局名典出春秋卞和獻玉的典故（「刖」讀 yuè）。本局為紅先勝殺局：紅方起手 39 種走法裡有 35 種會一步被殺，只有 1 手能勝；接連棄掉車炮開道，最後由馬兵配合 7 步絕殺。",
    },
    "zh-CN": {
      title: "三献刖足",
      sub: "适情雅趣・红先胜",
      goal: "红先 39 种走法，35 种下一手就被杀。只有 1 手能赢：7 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷二第 156 局",
      story: "“三献刖足”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 156 局，古谱著法提要为“红弃车炮，马兵胜”。局名典出春秋卞和献玉的典故（“刖”读 yuè）。本局为红先胜杀局：红方起手 39 种走法里有 35 种会一步被杀，只有 1 手能胜；接连弃掉车炮开道，最后由马兵配合 7 步绝杀。",
    },
    en: {
      title: "Bian He's Three Offerings (三獻刖足)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "39 legal first moves—35 lose on the next move. Only 1 move wins: force checkmate within 7 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 156 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 156 (original summary: Red sacrifices Chariot and Cannon; Horse and Pawn win), alluding to Bian He's jade offering. Out of 39 opening moves, 35 lose immediately; only 1 move wins by sacrificing Chariots and Cannon so Horse and Pawn deliver a 7-move mate.",
    },
    vi: {
      title: "Tam Hiến Nguyệt Túc (三獻刖足)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "39 nước đi đầu—35 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 7 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 156 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 156 (tóm tắt cổ phổ: Đỏ thí Xe Pháo, Mã Tốt thắng), mượn điển tích Biện Hòa dâng ngọc. Trong 39 nước đi đầu có 35 nước bị chiếu bí ngay; chỉ 1 nước thắng bằng chuỗi thí Xe Pháo mở đường cho Mã Tốt sát cục trong 7 nước.",
    },
  },
  sanqing: {
    "zh-TW": {
      title: "三請諸葛",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 39 種走法，37 種下一手就被殺。只有 1 手能贏：9 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷三第 201 局",
      story: "「三請諸葛」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷三第 201 局，古譜著法提要為「棄車，重炮勝」。局名典出三國劉備三顧茅廬請諸葛亮出山。本局為紅先勝殺局：紅方起手 39 種走法裡有 37 種會一步被殺，只有 1 手能勝；棄兵引將、雙車反覆調度後再棄車騰挪，9 步重炮成殺。",
    },
    "zh-CN": {
      title: "三请诸葛",
      sub: "适情雅趣・红先胜",
      goal: "红先 39 种走法，37 种下一手就被杀。只有 1 手能赢：9 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷三第 201 局",
      story: "“三请诸葛”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷三第 201 局，古谱著法提要为“弃车，重炮胜”。局名典出三国刘备三顾茅庐请诸葛亮出山。本局为红先胜杀局：红方起手 39 种走法里有 37 种会一步被杀，只有 1 手能胜；弃兵引将、双车反复调度后再弃车腾挪，9 步重炮成杀。",
    },
    en: {
      title: "Three Visits to Zhuge Liang (三請諸葛)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "39 legal first moves—37 lose on the next move. Only 1 move wins: force checkmate within 9 moves!",
      source: "Source: Shiqing Yaqu, Vol. 3 No. 201 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 3 No. 201 (original summary: sacrifice Chariot; double Cannons win), named after Liu Bei's Three Visits to the Thatched Cottage. Out of 39 opening moves, 37 lose immediately; only 1 move wins with a 9-move double-Chariot maneuver culminating in a double-Cannon checkmate.",
    },
    vi: {
      title: "Tam Thỉnh Gia Cát (三請諸葛)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "39 nước đi đầu—37 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 9 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 3 Cục 201 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 3 Cục 201 (tóm tắt cổ phổ: thí Xe, trùng Pháo thắng), mượn điển tích Lưu Bị tam cố thảo lư. Trong 39 nước đi đầu có 37 nước bị chiếu bí ngay; chỉ 1 nước thắng bằng chuỗi điều động song Xe rồi thí Xe mở đường cho trùng Pháo sát cục trong 9 nước.",
    },
  },
  sanqi: {
    "zh-TW": {
      title: "三氣周瑜",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 49 種走法，37 種下一手就被殺。只有 1 手能贏：5 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 174 局",
      story: "「三氣周瑜」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 174 局，古譜著法提要為「棄車兵，炮勝」。局名出自《三國演義》中諸葛亮三氣周瑜的故事。本局為紅先勝殺局：紅方起手 49 種走法裡有 37 種會一步被殺，只有 1 手能勝；紅方先棄兵、再棄車，最後由紅炮成殺，5 步成殺。",
    },
    "zh-CN": {
      title: "三气周瑜",
      sub: "适情雅趣・红先胜",
      goal: "红先 49 种走法，37 种下一手就被杀。只有 1 手能赢：5 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷二第 174 局",
      story: "“三气周瑜”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 174 局，古谱著法提要为“弃车兵，炮胜”。局名出自《三国演义》中诸葛亮三气周瑜的故事。本局为红先胜杀局：红方起手 49 种走法里有 37 种会一步被杀，只有 1 手能胜；红方先弃兵、再弃车，最后由红炮成杀，5 步成杀。",
    },
    en: {
      title: "Three Provocations of Zhou Yu (三氣周瑜)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "49 legal first moves—37 lose on the next move. Only 1 move wins: force checkmate within 5 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 174 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 174 (original summary: sacrifice a Chariot and a Soldier; Cannon wins). The title refers to the tale of Zhuge Liang provoking Zhou Yu three times in Romance of the Three Kingdoms. Out of 49 opening moves, 37 lose immediately; only 1 move wins. Red gives up a Soldier and then a Chariot before the Cannon delivers mate within 5 moves.",
    },
    vi: {
      title: "Tam Khí Chu Du (三氣周瑜)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "49 nước đi đầu—37 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 5 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 174 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 174 (tóm tắt cổ phổ: thí Xe và Tốt, Pháo thắng). Tên thế cờ lấy từ điển tích Gia Cát Lượng ba lần chọc tức Chu Du trong Tam Quốc Diễn Nghĩa. Trong 49 nước đi đầu có 37 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 5 nước. Đỏ thí Tốt rồi thí Xe, cuối cùng dùng Pháo chiếu bí.",
    },
  },
  pingma: {
    "zh-TW": {
      title: "憑馬渡江",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 46 種走法，44 種下一手就被殺。只有 1 手能贏：5 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷三第 240 局",
      story: "「憑馬渡江」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷三第 240 局，古譜著法提要為「棄車，重炮勝」。本局為紅先勝殺局：紅方起手 46 種走法裡有 44 種會一步被殺，只有 1 手能勝；紅方先棄車，再靠紅馬把黑將逼退，最後兩門紅炮重疊成殺，5 步成殺。",
    },
    "zh-CN": {
      title: "凭马渡江",
      sub: "适情雅趣・红先胜",
      goal: "红先 46 种走法，44 种下一手就被杀。只有 1 手能赢：5 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷三第 240 局",
      story: "“凭马渡江”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷三第 240 局，古谱著法提要为“弃车，重炮胜”。本局为红先胜杀局：红方起手 46 种走法里有 44 种会一步被杀，只有 1 手能胜；红方先弃车，再靠红马把黑将逼退，最后两门红炮重叠成杀，5 步成杀。",
    },
    en: {
      title: "Crossing the River on Horseback (憑馬渡江)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "46 legal first moves—44 lose on the next move. Only 1 move wins: force checkmate within 5 moves!",
      source: "Source: Shiqing Yaqu, Vol. 3 No. 240 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 3 No. 240 (original summary: sacrifice a Chariot; double Cannons win). Out of 46 opening moves, 44 lose immediately; only 1 move wins. Red sacrifices a Chariot, drives the Black general back with the Horse, and finishes with stacked Cannons within 5 moves.",
    },
    vi: {
      title: "Bằng Mã Độ Giang (憑馬渡江)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "46 nước đi đầu—44 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 5 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 3 Cục 240 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 3 Cục 240 (tóm tắt cổ phổ: thí Xe, song Pháo thắng). Trong 46 nước đi đầu có 44 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 5 nước. Đỏ thí Xe, dùng Mã ép Tướng Đen lùi, cuối cùng hai Pháo chồng lên nhau chiếu bí.",
    },
  },
  qunhu: {
    "zh-TW": {
      title: "群虎爭餐",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 39 種走法，37 種下一手就被殺。只有 1 手能贏：5 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷一第 61 局",
      story: "「群虎爭餐」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷一第 61 局，古譜著法提要為「棄紅車，馬炮勝」。古譜原題寫作「羣虎爭餐」。本局為紅先勝殺局：紅方起手 39 種走法裡有 37 種會一步被殺，只有 1 手能勝；紅方先把紅車送給黑將吃，再棄馬，最後由紅炮成殺，5 步成殺。",
    },
    "zh-CN": {
      title: "群虎争餐",
      sub: "适情雅趣・红先胜",
      goal: "红先 39 种走法，37 种下一手就被杀。只有 1 手能赢：5 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷一第 61 局",
      story: "“群虎争餐”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷一第 61 局，古谱著法提要为“弃红车，马炮胜”。古谱原题写作“羣虎争餐”。本局为红先胜杀局：红方起手 39 种走法里有 37 种会一步被杀，只有 1 手能胜；红方先把红车送给黑将吃，再弃马，最后由红炮成杀，5 步成杀。",
    },
    en: {
      title: "Tigers Vying for Prey (群虎爭餐)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "39 legal first moves—37 lose on the next move. Only 1 move wins: force checkmate within 5 moves!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 61 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 1 No. 61 (original summary: sacrifice the Red Chariot; Horse and Cannon win). The old book writes the title as 「羣虎爭餐」. Out of 39 opening moves, 37 lose immediately; only 1 move wins. Red offers a Chariot to the Black general, then a Horse, and the Cannon finishes within 5 moves.",
    },
    vi: {
      title: "Quần Hổ Tranh Xan (群虎爭餐)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "39 nước đi đầu—37 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 5 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 61 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 1 Cục 61 (tóm tắt cổ phổ: thí Xe Đỏ, Mã Pháo thắng). Sách cổ ghi tên là 「羣虎爭餐」. Trong 39 nước đi đầu có 37 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 5 nước. Đỏ dâng Xe cho Tướng Đen ăn, rồi thí Mã, cuối cùng Pháo chiếu bí.",
    },
  },
  jingxing: {
    "zh-TW": {
      title: "徑行自遂",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 47 種走法，44 種下一手就被殺。只有 1 手能贏：8 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 104 局",
      story: "「徑行自遂」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 104 局，古譜著法提要為「棄車，馬炮勝」。本局為紅先勝殺局：紅方起手 47 種走法裡有 44 種會一步被殺，只有 1 手能勝；紅方棄掉一隻紅車後，紅馬一路追著黑將叫將，最後由另一隻紅車成殺，8 步成殺。",
    },
    "zh-CN": {
      title: "径行自遂",
      sub: "适情雅趣・红先胜",
      goal: "红先 47 种走法，44 种下一手就被杀。只有 1 手能赢：8 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷二第 104 局",
      story: "“径行自遂”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 104 局，古谱著法提要为“弃车，马炮胜”。本局为红先胜杀局：红方起手 47 种走法里有 44 种会一步被杀，只有 1 手能胜；红方弃掉一只红车后，红马一路追著黑将叫将，最后由另一只红车成杀，8 步成杀。",
    },
    en: {
      title: "Acting on One's Own Course (徑行自遂)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "47 legal first moves—44 lose on the next move. Only 1 move wins: force checkmate within 8 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 104 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 104 (original summary: sacrifice a Chariot; Horse and Cannon win). Out of 47 opening moves, 44 lose immediately; only 1 move wins. After Red gives up one Chariot, the Horse keeps checking the Black general, and the other Chariot finishes within 8 moves.",
    },
    vi: {
      title: "Kính Hành Tự Toại (徑行自遂)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "47 nước đi đầu—44 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 8 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 104 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 104 (tóm tắt cổ phổ: thí Xe, Mã Pháo thắng). Trong 47 nước đi đầu có 44 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 8 nước. Sau khi Đỏ thí một Xe, Mã liên tục chiếu Tướng Đen, cuối cùng Xe còn lại chiếu bí.",
    },
  },
  jinmen: {
    "zh-TW": {
      title: "金門待漏",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 38 種走法，35 種下一手就被殺。只有 1 手能贏：6 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 102 局",
      story: "「金門待漏」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 102 局，古譜著法提要為「紅棄右車，炮兵勝」。「待漏」指古代百官在宮門外等候朝見。本局為紅先勝殺局：紅方起手 38 種走法裡有 35 種會一步被殺，只有 1 手能勝；紅方棄掉右邊的紅車後，最後由左邊的紅車成殺，6 步成殺。",
    },
    "zh-CN": {
      title: "金门待漏",
      sub: "适情雅趣・红先胜",
      goal: "红先 38 种走法，35 种下一手就被杀。只有 1 手能赢：6 步之内将死黑方！",
      source: "出处：明・隆庆四年（1570）《适情雅趣》卷二第 102 局",
      story: "“金门待漏”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 102 局，古谱著法提要为“红弃右车，炮兵胜”。“待漏”指古代百官在宫门外等候朝见。本局为红先胜杀局：红方起手 38 种走法里有 35 种会一步被杀，只有 1 手能胜；红方弃掉右边的红车后，最后由左边的红车成杀，6 步成杀。",
    },
    en: {
      title: "Waiting at the Golden Gate (金門待漏)",
      sub: "Shiqing Yaqu (1570) · Red to Win",
      goal: "38 legal first moves—35 lose on the next move. Only 1 move wins: force checkmate within 6 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 102 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 102 (original summary: Red sacrifices the right Chariot; Cannon and Soldier win). \"Waiting for the clepsydra\" refers to officials waiting outside the palace gate for an audience. Out of 38 opening moves, 35 lose immediately; only 1 move wins. After Red gives up the right-hand Chariot, the left-hand Chariot finishes within 6 moves.",
    },
    vi: {
      title: "Kim Môn Đãi Lậu (金門待漏)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "38 nước đi đầu—35 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 6 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 102 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 102 (tóm tắt cổ phổ: Đỏ thí Xe bên phải, Pháo Tốt thắng). 「Đãi lậu」 chỉ việc quan lại thời xưa chờ ngoài cửa cung để vào chầu. Trong 38 nước đi đầu có 35 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 6 nước. Sau khi Đỏ thí Xe bên phải, Xe bên trái chiếu bí.",
    },
  },
  weizhen: {
    "zh-TW": {
      title: "威鎮四海",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 39 種走法，36 種下一手就被殺。只有 1 手能贏：8 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 113 局",
      story: "「威鎮四海」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 113 局，古譜著法提要為「兵平將炮馬勝」。「威鎮四海」形容威名遠播、震懾天下。本局為紅先勝殺局：紅方起手 39 種走法裡有 36 種會一步被殺，只有 1 手能勝；連環棄子打通中路後，由炮馬收尾成殺，8 步成殺。",
    },
    "zh-CN": {
      title: "威镇四海",
      sub: "适情雅趣·红先胜",
      goal: "红先 39 种走法，36 种下一手就被杀。只有 1 手能赢：8 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷二第 113 局",
      story: "“威镇四海”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 113 局，古谱著法提要为“兵平将炮马胜”。“威镇四海”形容威名远播、震慑天下。本局为红先胜杀局：红方起手 39 种走法里有 36 种会一步被杀，只有 1 手能胜；连环弃子打通中路后，由炮马收尾成杀，8 步成杀。",
    },
    en: {
      title: "Awe Across the Four Seas (威鎮四海)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "39 legal first moves—36 lose on the next move. Only 1 move wins: force checkmate within 8 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 113 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 113 (original summary: Soldier checks sideways; Cannon and Horse win). \"Awe Across the Four Seas\" describes renown that commands respect everywhere. Out of 39 opening moves, 36 lose immediately; only 1 move wins. After chained sacrifices open the centre, Cannon and Horse finish the mate within 8 moves.",
    },
    vi: {
      title: "Uy Trấn Tứ Hải (威鎮四海)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "39 nước đi đầu—36 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 8 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 113 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 113 (tóm tắt cổ phổ: Tốt bình chiếu, Pháo Mã thắng). 「Uy trấn tứ hải」 chỉ uy danh vang dội khắp bốn biển. Trong 39 nước đi đầu có 36 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 8 nước. Sau loạt nước thí quân mở trung lộ, Pháo Mã phối hợp chiếu bí.",
    },
  },
  menghu: {
    "zh-TW": {
      title: "猛虎入山",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 54 種走法，50 種下一手就被殺。只有 1 手能贏：6 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷三第 229 局",
      story: "「猛虎入山」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷三第 229 局，古譜著法提要為「棄車，馬炮勝」。「猛虎入山」比喻勢不可擋、深入敵陣。本局為紅先勝殺局：紅方起手 54 種走法裡有 50 種會一步被殺，只有 1 手能勝；先後棄去雙車引將出宮後，馬炮聯手成殺，6 步成殺。",
    },
    "zh-CN": {
      title: "猛虎入山",
      sub: "适情雅趣·红先胜",
      goal: "红先 54 种走法，50 种下一手就被杀。只有 1 手能赢：6 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷三第 229 局",
      story: "“猛虎入山”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷三第 229 局，古谱著法提要为“弃车，马炮胜”。“猛虎入山”比喻势不可挡、深入敌阵。本局为红先胜杀局：红方起手 54 种走法里有 50 种会一步被杀，只有 1 手能胜；先后弃去双车引将出宫后，马炮联手成杀，6 步成杀。",
    },
    en: {
      title: "Fierce Tiger Enters the Mountain (猛虎入山)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "54 legal first moves—50 lose on the next move. Only 1 move wins: force checkmate within 6 moves!",
      source: "Source: Shiqing Yaqu, Vol. 3 No. 229 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 3 No. 229 (original summary: Sacrifice Chariot; Horse and Cannon win). \"Fierce Tiger Enters the Mountain\" evokes an unstoppable drive deep into enemy lines. Out of 54 opening moves, 50 lose immediately; only 1 move wins. After sacrificing both Chariots to draw the General out, Horse and Cannon finish within 6 moves.",
    },
    vi: {
      title: "Mãnh Hổ Nhập Sơn (猛虎入山)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "54 nước đi đầu—50 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 6 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 3 Cục 229 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 3 Cục 229 (tóm tắt cổ phổ: Thí Xe, Mã Pháo thắng). 「Mãnh hổ nhập sơn」 ví thế tiến công mạnh mẽ khó cản. Trong 54 nước đi đầu có 50 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 6 nước. Sau khi thí cả hai Xe dụ Tướng ra ngoài, Mã Pháo hợp lực chiếu bí.",
    },
  },
  fengshan: {
    "zh-TW": {
      title: "逢山開路",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 40 種走法，37 種下一手就被殺。只有 1 手能贏：8 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 123 局",
      story: "「逢山開路」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 123 局，古譜著法提要為「先棄前車勝」。「逢山開路」語出成語「逢山開路，遇水搭橋」，形容不畏險阻、開闢通路。本局為紅先勝殺局：紅方起手 40 種走法裡有 37 種會一步被殺，只有 1 手能勝；連續棄車掃清阻礙後，馬炮協力成殺，8 步成殺。",
    },
    "zh-CN": {
      title: "逢山开路",
      sub: "适情雅趣·红先胜",
      goal: "红先 40 种走法，37 种下一手就被杀。只有 1 手能赢：8 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷二第 123 局",
      story: "“逢山开路”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 123 局，古谱著法提要为“先弃前车胜”。“逢山开路”语出成语“逢山开路，遇水搭桥”，形容不畏险阻、开辟通路。本局为红先胜杀局：红方起手 40 种走法里有 37 种会一步被杀，只有 1 手能胜；连续弃车扫清阻碍后，马炮协力成杀，8 步成杀。",
    },
    en: {
      title: "Carve a Path Through Every Mountain (逢山開路)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "40 legal first moves—37 lose on the next move. Only 1 move wins: force checkmate within 8 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 123 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 123 (original summary: Sacrifice the front Chariot first to win). \"Carve a Path Through Every Mountain\" comes from the idiom for clearing every obstacle in the way. Out of 40 opening moves, 37 lose immediately; only 1 move wins. After Chariot sacrifices clear the way, Horse and Cannon close in for mate within 8 moves.",
    },
    vi: {
      title: "Phùng Sơn Khai Lộ (逢山開路)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "40 nước đi đầu—37 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 8 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 123 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 123 (tóm tắt cổ phổ: Thí Xe trước để thắng). 「Phùng sơn khai lộ」 xuất từ thành ngữ vượt mọi hiểm trở mở đường tiến. Trong 40 nước đi đầu có 37 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 8 nước. Sau khi thí Xe mở đường, Mã Pháo phối hợp chiếu bí.",
    },
  },
  fangmi: {
    "zh-TW": {
      title: "放彌六合",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 37 種走法，34 種下一手就被殺。只有 1 手能贏：5 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷一第 57 局",
      story: "「放彌六合」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷一第 57 局，古譜著法提要為「紅棄雙車，馬炮勝」。「放彌六合」出自《中庸》章句引程子語「放之則彌六合」，形容氣勢充盈天地四方。本局為紅先勝殺局：紅方起手 37 種走法裡有 34 種會一步被殺，只有 1 手能勝；連續棄掉雙車與一兵後，馬炮聯手成殺，5 步成殺。",
    },
    "zh-CN": {
      title: "放弥六合",
      sub: "适情雅趣·红先胜",
      goal: "红先 37 种走法，34 种下一手就被杀。只有 1 手能赢：5 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷一第 57 局",
      story: "“放弥六合”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷一第 57 局，古谱著法提要为“红弃双车，马炮胜”。“放弥六合”出自《中庸》章句引程子语“放之则弥六合”，形容气势充盈天地四方。本局为红先胜杀局：红方起手 37 种走法里有 34 种会一步被杀，只有 1 手能胜；连续弃掉双车与一兵后，马炮联手成杀，5 步成杀。",
    },
    en: {
      title: "Filling the Six Directions (放彌六合)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "37 legal first moves—34 lose on the next move. Only 1 move wins: force checkmate within 5 moves!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 57 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 1 No. 57 (original summary: Red sacrifices both Chariots; Horse and Cannon win). \"Filling the Six Directions\" comes from Cheng Yi's commentary on the Doctrine of the Mean, describing force reaching all corners of heaven and earth. Out of 37 opening moves, 34 lose immediately; only 1 move wins. After giving up both Chariots and a Soldier, Horse and Cannon finish within 5 moves.",
    },
    vi: {
      title: "Phóng Di Lục Hợp (放彌六合)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "37 nước đi đầu—34 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 5 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 57 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 1 Cục 57 (tóm tắt cổ phổ: Đỏ thí hai Xe, Mã Pháo thắng). 「Phóng di lục hợp」 xuất từ chú giải Trung Dung, chỉ khí thế lan tỏa khắp trời đất. Trong 37 nước đi đầu có 34 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 5 nước. Sau khi thí liền hai Xe và một Tốt, Mã Pháo liên thủ chiếu bí.",
    },
  },
  xueye: {
    "zh-TW": {
      title: "雪夜訪戴",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 43 種走法，39 種下一手就被殺。只有 1 手能贏：8 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 127 局",
      story: "「雪夜訪戴」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 127 局，古譜著法提要為「紅棄車兵，馬勝」。「雪夜訪戴」出自《世說新語・任誕》，記東晉王子猷雪夜乘舟往訪戴逵的雅事。本局為紅先勝殺局：紅方起手 43 種走法裡有 39 種會一步被殺，只有 1 手能勝；先棄車與兵把黑將逼離底線，再由車馬炮協同成殺，8 步成殺。",
    },
    "zh-CN": {
      title: "雪夜访戴",
      sub: "适情雅趣·红先胜",
      goal: "红先 43 种走法，39 种下一手就被杀。只有 1 手能赢：8 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷二第 127 局",
      story: "“雪夜访戴”收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 127 局，古谱著法提要为“红弃车兵，马胜”。“雪夜访戴”出自《世说新语・任诞》，记东晋王子猷雪夜乘舟往访戴逵的雅事。本局为红先胜杀局：红方起手 43 种走法里有 39 种会一步被杀，只有 1 手能胜；先弃车与兵把黑将逼离底线，再由车马炮协同成杀，8 步成杀。",
    },
    en: {
      title: "Visiting Dai on a Snowy Night (雪夜訪戴)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "43 legal first moves—39 lose on the next move. Only 1 move wins: force checkmate within 8 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 127 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 127 (original summary: Red sacrifices Chariot and Soldier; Horse wins). \"Visiting Dai on a Snowy Night\" comes from Shishuo Xinyu, telling of Wang Huizhi boating through snow to visit Dai Kui. Out of 43 opening moves, 39 lose immediately; only 1 move wins. After Chariot and Soldier sacrifices force the General off the back rank, Chariot, Horse, and Cannon finish within 8 moves.",
    },
    vi: {
      title: "Tuyết Dạ Phóng Đái (雪夜訪戴)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "43 nước đi đầu—39 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 8 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 127 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 127 (tóm tắt cổ phổ: Đỏ thí Xe Tốt, Mã thắng). 「Tuyết dạ phóng Đái」 xuất từ Thế Thuyết Tân Ngữ, kể chuyện Vương Huy Chi đi thuyền đêm tuyết thăm Đái Quỳ. Trong 43 nước đi đầu có 39 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 8 nước. Sau khi thí Xe và Tốt ép Tướng rời đáy, Xe Mã Pháo phối hợp chiếu bí.",
    },
  },
  zhizao: {
    "zh-TW": {
      title: "直造竹所",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 40 種走法，37 種下一手就被殺。只有 1 手能贏：5 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷三第 259 局",
      story: "「直造竹所」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷三第 259 局，古譜著法提要為「棄車，炮勝」。「直造竹所」出自《世說新語・簡傲》，寫王子猷徑造竹林的灑脫雅興。本局為紅先勝殺局：紅方起手 40 種走法裡有 37 種會一步被殺，只有 1 手能勝；棄車引將後，再以車炮左右夾擊成殺，5 步成殺。",
    },
    "zh-CN": {
      title: "直造竹所",
      sub: "适情雅趣·红先胜",
      goal: "红先 40 种走法，37 种下一手就被杀。只有 1 手能赢：5 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷三第 259 局",
      story: "「直造竹所」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷三第 259 局，古谱著法提要为「弃车，炮胜」。「直造竹所」出自《世说新语・简傲》，写王子猷径造竹林的洒脱雅兴。本局为红先胜杀局：红方起手 40 种走法里有 37 种会一步被杀，只有 1 手能胜；弃车引将后，再以车炮左右夹击成杀，5 步成杀。",
    },
    en: {
      title: "Straight to the Bamboo Grove (直造竹所)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "40 legal first moves—37 lose on the next move. Only 1 move wins: force checkmate within 5 moves!",
      source: "Source: Shiqing Yaqu, Vol. 3 No. 259 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 3 No. 259 (original summary: Sacrifice Chariot; Cannon wins). \"Straight to the Bamboo Grove\" comes from Shishuo Xinyu, telling of Wang Huizhi heading straight into a bamboo grove. Out of 40 opening moves, 37 lose immediately; only 1 move wins. After a Chariot sacrifice draws the General out, Chariot and Cannon close the net within 5 moves.",
    },
    vi: {
      title: "Trực Tạo Trúc Sở (直造竹所)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "40 nước đi đầu—37 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 5 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 3 Cục 259 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 3 Cục 259 (tóm tắt cổ phổ: Thí Xe, Pháo thắng). 「Trực tạo trúc sở」 xuất từ Thế Thuyết Tân Ngữ, kể chuyện Vương Tử Du đi thẳng vào rừng trúc. Trong 40 nước đi đầu có 37 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 5 nước. Sau khi thí Xe dụ Tướng, Xe Pháo phối hợp hai cánh chiếu bí.",
    },
  },
  tuixian: {
    "zh-TW": {
      title: "退閒式步",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 37 種走法，33 種下一手就被殺。只有 1 手能贏：5 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷一第 17 局",
      story: "「退閒式步」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷一第 17 局，古譜著法提要為「紅棄兵，雙炮勝」。「退閒式步」形容退一步定下節奏、從容反制的棋勢。本局為紅先勝殺局：紅方起手 37 種走法裡有 33 種會一步被殺，只有 1 手能勝；棄兵引士後車退底線叫將，雙炮聯手收殺，5 步成殺。",
    },
    "zh-CN": {
      title: "退闲式步",
      sub: "适情雅趣·红先胜",
      goal: "红先 37 种走法，33 种下一手就被杀。只有 1 手能赢：5 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷一第 17 局",
      story: "「退闲式步」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷一第 17 局，古谱著法提要为「红弃兵，双炮胜」。「退闲式步」形容退一步定下节奏、从容反制的棋势。本局为红先胜杀局：红方起手 37 种走法里有 33 种会一步被杀，只有 1 手能胜；弃兵引士后车退底线叫将，双炮联手收杀，5 步成杀。",
    },
    en: {
      title: "Step Back to Set the Pace (退閒式步)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "37 legal first moves—33 lose on the next move. Only 1 move wins: force checkmate within 5 moves!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 17 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 1 No. 17 (original summary: Red sacrifices Soldier; twin Cannons win). \"Step Back to Set the Pace\" evokes retreating one step to gain tempo and control. Out of 37 opening moves, 33 lose immediately; only 1 move wins. After sacrificing the Soldier to deflect an Advisor, the Chariot retreats with check and twin Cannons finish within 5 moves.",
    },
    vi: {
      title: "Thoái Nhàn Thức Bộ (退閒式步)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "37 nước đi đầu—33 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 5 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 17 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 1 Cục 17 (tóm tắt cổ phổ: Đỏ thí Tốt, song Pháo thắng). 「Thoái nhàn thức bộ」 chỉ thế lùi một bước để định nhịp, thong dong chế thắng. Trong 37 nước đi đầu có 33 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 5 nước. Sau khi thí Tốt dụ Sĩ, Xe thoái đáy chiếu rồi song Pháo khóa sát.",
    },
  },
  yuanfei: {
    "zh-TW": {
      title: "鳶飛淚天",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 33 種走法，30 種下一手就被殺。只有 1 手能贏：6 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷一第 70 局",
      story: "「鳶飛淚天」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷一第 70 局，古譜著法提要為「棄車，雙馬勝」。「鳶飛淚天」化自《詩經・大雅》「鳶飛戾天」，形容高飛直上、氣勢銳不可當。本局為紅先勝殺局：紅方起手 33 種走法裡有 30 種會一步被殺，只有 1 手能勝；棄車引將離宮後，雙馬連環跳躍成殺，6 步成殺。",
    },
    "zh-CN": {
      title: "鸢飞泪天",
      sub: "适情雅趣·红先胜",
      goal: "红先 33 种走法，30 种下一手就被杀。只有 1 手能赢：6 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷一第 70 局",
      story: "「鸢飞泪天」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷一第 70 局，古谱著法提要为「弃车，双马胜」。「鸢飞泪天」化自《诗经・大雅》「鸢飞戾天」，形容高飞直上、气势锐不可当。本局为红先胜杀局：红方起手 33 种走法里有 30 种会一步被杀，只有 1 手能胜；弃车引将离宫后，双马连环跳跃成杀，6 步成杀。",
    },
    en: {
      title: "Kite Soars Into the Sky (鳶飛淚天)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "33 legal first moves—30 lose on the next move. Only 1 move wins: force checkmate within 6 moves!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 70 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 1 No. 70 (original summary: Sacrifice Chariot; twin Horses win). \"Kite Soars Into the Sky\" echoes the Classic of Poetry line of a kite rising high into the heavens. Out of 33 opening moves, 30 lose immediately; only 1 move wins. After sacrificing the Chariot to pull the General out, twin Horses leap in tandem to mate within 6 moves.",
    },
    vi: {
      title: "Diên Phi Lệ Thiên (鳶飛淚天)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "33 nước đi đầu—30 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 6 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 70 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 1 Cục 70 (tóm tắt cổ phổ: Thí Xe, song Mã thắng). 「Diên phi lệ thiên」 hóa từ câu thơ Kinh Thi, chỉ khí thế bay vút lên trời khó cản. Trong 33 nước đi đầu có 30 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 6 nước. Sau khi thí Xe dụ Tướng ra ngoài, song Mã liên hoàn nhảy chiếu bí.",
    },
  },
  diyang: {
    "zh-TW": {
      title: "羝羊觸藩",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 44 種走法，39 種下一手就被殺。只有 1 手能贏：9 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷一第 3 局",
      story: "「羝羊觸藩」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷一第 3 局，古譜著法提要為「紅棄車兵，馬炮勝」。「羝羊觸藩」出自《易經・大壯》，比喻猛衝受困、進退維谷之勢。本局為紅先勝殺局：紅方起手 44 種走法裡有 39 種會一步被殺，只有 1 手能勝；連棄車兵鎖死黑將後，由馬炮協力收尾成殺，9 步成殺。",
    },
    "zh-CN": {
      title: "羝羊触藩",
      sub: "适情雅趣·红先胜",
      goal: "红先 44 种走法，39 种下一手就被杀。只有 1 手能赢：9 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷一第 3 局",
      story: "「羝羊触藩」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷一第 3 局，古谱著法提要为「红弃车兵，马炮胜」。「羝羊触藩」出自《易经・大壮》，比喻猛冲受困、进退维谷之势。本局为红先胜杀局：红方起手 44 种走法里有 39 种会一步被杀，只有 1 手能胜；连弃车兵锁死黑将后，由马炮协力收尾成杀，9 步成杀。",
    },
    en: {
      title: "Ram Caught in the Hedge (羝羊觸藩)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "44 legal first moves—39 lose on the next move. Only 1 move wins: force checkmate within 9 moves!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 3 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 1 No. 3 (original summary: Red sacrifices Chariot and Soldiers; Horse and Cannon win). \"Ram Caught in the Hedge\" comes from the I Ching, describing a fierce charge trapped between advance and retreat. Out of 44 opening moves, 39 lose immediately; only 1 move wins. After sacrificing Chariots and Soldiers to box in the General, Horse and Cannon finish the mate within 9 moves.",
    },
    vi: {
      title: "Đê Dương Xúc Phiên (羝羊觸藩)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "44 nước đi đầu—39 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 9 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 3 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 1 Cục 3 (tóm tắt cổ phổ: Đỏ thí Xe Tốt, Mã Pháo thắng). 「Đê dương xúc phiên」 xuất từ Kinh Dịch, ví thế tiến thoái lưỡng nan khi bị vây hãm. Trong 44 nước đi đầu có 39 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 9 nước. Sau khi liên tiếp thí Xe và Tốt khóa chặt Tướng Đen, Mã Pháo hợp lực chiếu bí.",
    },
  },
  chumu: {
    "zh-TW": {
      title: "觸目驚心",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 39 種走法，36 種下一手就被殺。只有 1 手能贏：9 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷一第 71 局",
      story: "「觸目驚心」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷一第 71 局，古譜著法提要為「棄一車炮，車馬勝」。「觸目驚心」形容局面險峻驚人、步步驚險不容稍緩。本局為紅先勝殺局：紅方起手 39 種走法裡有 36 種會一步被殺，只有 1 手能勝；先棄一車再引黑車退守，由車馬步步緊逼成殺，9 步成殺。",
    },
    "zh-CN": {
      title: "触目惊心",
      sub: "适情雅趣·红先胜",
      goal: "红先 39 种走法，36 种下一手就被杀。只有 1 手能赢：9 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷一第 71 局",
      story: "「触目惊心」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷一第 71 局，古谱著法提要为「弃一车炮，车马胜」。「触目惊心」形容局面险峻惊人、步步惊险不容稍缓。本局为红先胜杀局：红方起手 39 种走法里有 36 种会一步被杀，只有 1 手能胜；先弃一车再引黑车退守，由车马步步紧逼成杀，9 步成杀。",
    },
    en: {
      title: "Startling at First Sight (觸目驚心)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "39 legal first moves—36 lose on the next move. Only 1 move wins: force checkmate within 9 moves!",
      source: "Source: Shiqing Yaqu, Vol. 1 No. 71 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 1 No. 71 (original summary: Sacrifice Chariot and Cannon; Chariot and Horse win). \"Startling at First Sight\" describes a razor-sharp position where every single move carries mortal danger. Out of 39 opening moves, 36 lose immediately; only 1 move wins. After sacrificing one Chariot to strip the defence, Chariot and Horse relentlessly drive the General to mate within 9 moves.",
    },
    vi: {
      title: "Xúc Mục Kinh Tâm (觸目驚心)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "39 nước đi đầu—36 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 9 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 1 Cục 71 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 1 Cục 71 (tóm tắt cổ phổ: Thí Xe Pháo, Xe Mã thắng). 「Xúc mục kinh tâm」 diễn tả thế cờ hiểm hóc đến giật mình, sai một ly là bại. Trong 39 nước đi đầu có 36 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 9 nước. Sau khi thí một Xe phá tuyến phòng thủ, Xe Mã từng bước ép sát chiếu bí.",
    },
  },
  xingrong: {
    "zh-TW": {
      title: "興戎出好",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 52 種走法，40 種下一手就被殺。只有 1 手能贏：5 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 111 局",
      story: "「興戎出好」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 111 局，古譜著法提要為「紅棄雙車，馬炮勝」。「興戎出好」局名出自《尚書・大禹謨》「惟口出好興戎」（僅說明局名文字出處，不代表古譜作者對局名的解釋）。本局為紅先勝殺局：紅方起手 52 種走法裡有 40 種會一步被殺，只有 1 手能勝；紅方連棄雙車牽制黑將，再由馬炮配合 5 步成殺。",
    },
    "zh-CN": {
      title: "兴戎出好",
      sub: "适情雅趣·红先胜",
      goal: "红先 52 种走法，40 种下一手就被杀。只有 1 手能赢：5 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷二第 111 局",
      story: "「兴戎出好」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 111 局，古谱著法提要为「红弃双车，马炮胜」。「兴戎出好」局名出自《尚书・大禹谟》「惟口出好兴戎」（仅说明局名文字出处，不代表古谱作者对局名的解释）。本局为红先胜杀局：红方起手 52 种走法里有 40 种会一步被杀，只有 1 手能胜；红方连弃双车牵制黑将，再由马炮配合 5 步成杀。",
    },
    en: {
      title: "War and Peace from the Mouth (興戎出好)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "52 legal first moves—40 lose on the next move. Only 1 move wins: force checkmate within 5 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 111 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 111 (original summary: Red sacrifices both Chariots; Horse and Cannon win). The title \"Xingrong Chuhao\" echoes the Book of Documents line \"Words can bring harmony or spark war\" (noting the literary origin of the phrase only). Out of 52 opening moves, 40 lose immediately; only 1 move wins within 5 moves. Red sacrifices both Chariots in succession before Horse and Cannon deliver checkmate.",
    },
    vi: {
      title: "Hưng Nhung Xuất Hảo (興戎出好)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "52 nước đi đầu—40 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 5 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 111 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 111 (tóm tắt cổ phổ: Đỏ thí song Xe, Mã Pháo thắng). Tên cục 「Hưng nhung xuất hảo」 xuất từ Kinh Thư — Đại Vũ Mô (chỉ nêu xuất xứ văn tự của tên cục). Trong 52 nước đi đầu có 40 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 5 nước. Đỏ liên tiếp thí song Xe rồi dùng Mã Pháo phối hợp chiếu bí.",
    },
  },
  zaobi: {
    "zh-TW": {
      title: "鑿壁偷光",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 46 種走法，41 種下一手就被殺。只有 1 手能贏：6 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 164 局",
      story: "「鑿壁偷光」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 164 局，古譜著法提要為「兌馬，重炮勝」。「鑿壁偷光」出自《西京雜記》西漢匡衡穿壁引光讀書的勤學典故（本局為卷二第 164 局，與同書卷二第 129 局同名異局）。本局為紅先勝殺局：紅方起手 46 種走法裡有 41 種會一步被殺，只有 1 手能勝；先兌馬再連棄雙車清空肋道，最終重炮絕殺。",
    },
    "zh-CN": {
      title: "凿壁偷光",
      sub: "适情雅趣·红先胜",
      goal: "红先 46 种走法，41 种下一手就被杀。只有 1 手能赢：6 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷二第 164 局",
      story: "「凿壁偷光」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 164 局，古谱著法提要为「兑马，重炮胜」。「凿壁偷光」出自《西京杂记》西汉匡衡穿壁引光读书的勤学典故（本局为卷二第 164 局，与同书卷二第 129 局同名异局）。本局为红先胜杀局：红方起手 46 种走法里有 41 种会一步被杀，只有 1 手能胜；先兑马再连弃双车清空肋道，最终重炮绝杀。",
    },
    en: {
      title: "Boring a Wall for Light (鑿壁偷光)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "46 legal first moves—41 lose on the next move. Only 1 move wins: force checkmate within 6 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 164 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 164 (original summary: Trade Horses; double-Cannon checkmate). The title recalls the Western Han scholar Kuang Heng boring through a wall to read by a neighbour's candlelight in Xijing Zaji (this is Vol. 2 No. 164, distinct from Vol. 2 No. 129 of the same name). Out of 46 opening moves, 41 lose immediately; only 1 move wins within 6 moves. After trading Horses and sacrificing both Chariots to clear the file, double Cannons deliver checkmate.",
    },
    vi: {
      title: "Tạc Bích Thâu Quang (鑿壁偷光)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "46 nước đi đầu—41 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 6 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 164 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 164 (tóm tắt cổ phổ: Đổi Mã, trùng Pháo thắng). Tên cục lấy điển tích Khuông Hành đục tường mượn ánh sáng đọc sách trong Tây Kinh Tạp Ký (đây là Quyển 2 Cục 164, khác với Cục 129 cùng tên). Trong 46 nước đi đầu có 41 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 6 nước. Sau khi đổi Mã và thí song Xe mở đường, trùng Pháo chiếu bí.",
    },
  },
  minmian: {
    "zh-TW": {
      title: "黽勉同心",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 44 種走法，39 種下一手就被殺。只有 1 手能贏：5 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 178 局",
      story: "「黽勉同心」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 178 局，古譜著法提要為「紅棄車，兵炮勝」。「黽勉同心」出自《詩經・邶風・谷風》「黽勉同心，不宜有怒」。本局為紅先勝殺局：紅方起手 44 種走法裡有 39 種會一步被殺，只有 1 手能勝；紅方先後失去雙車，最終由高兵與底炮協力破局（黑方第 1 應將五平四與士六進五同速）。",
    },
    "zh-CN": {
      title: "黾勉同心",
      sub: "适情雅趣·红先胜",
      goal: "红先 44 种走法，39 种下一手就被杀。只有 1 手能赢：5 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷二第 178 局",
      story: "「黾勉同心」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 178 局，古谱著法提要为「红弃车，兵炮胜」。「黾勉同心」出自《诗经・邶风・谷风》「黾勉同心，不宜有怒」。本局为红先胜杀局：红方起手 44 种走法里有 39 种会一步被杀，只有 1 手能胜；红方先后失去双车，最终由高兵与底炮协力破局（黑方第 1 应将五平四与士六进五同速）。",
    },
    en: {
      title: "Striving with One Heart (黽勉同心)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "44 legal first moves—39 lose on the next move. Only 1 move wins: force checkmate within 5 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 178 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 178 (original summary: Red sacrifices Chariot; Soldier and Cannon win). The title comes from the Classic of Poetry (Odes of Bei, \"Valley Wind\"): \"Striving together with one heart, let there be no anger.\" Out of 44 opening moves, 39 lose immediately; only 1 move wins within 5 moves. Red gives up both Chariots in sequence before Soldier and Cannon finish the mate (Black's first replies King 5=4 and Advisor 6+5 resist for the same length).",
    },
    vi: {
      title: "Mẫn Miễn Đồng Tâm (黽勉同心)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "44 nước đi đầu—39 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 5 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 178 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 178 (tóm tắt cổ phổ: Đỏ thí Xe, Tốt Pháo thắng). Tên cục xuất từ Kinh Thi — Bội Phong — Cốc Phong: 「Mẫn miễn đồng tâm, bất nghi hữu nộ」. Trong 44 nước đi đầu có 39 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 5 nước. Đỏ lần lượt thí song Xe để Tốt và Pháo phối hợp chiếu bí (nước đáp 1 của Đen Tướng 5 bình 4 và Sĩ 6 tiến 5 cùng số nước).",
    },
  },
  pima: {
    "zh-TW": {
      title: "匹馬平胡",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 34 種走法，26 種下一手就被殺。只有 1 手能贏：6 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 137 局",
      story: "「匹馬平胡」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 137 局。局名以孤身匹馬、平定邊患為意象。本局為紅先勝殺局：紅方起手 34 種走法裡有 26 種會一步被殺，只有 1 手能勝，考驗紅方辨別險著與判斷進攻時機的能力。",
    },
    "zh-CN": {
      title: "匹马平胡",
      sub: "适情雅趣·红先胜",
      goal: "红先 34 种走法，26 种下一手就被杀。只有 1 手能赢：6 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷二第 137 局",
      story: "「匹马平胡」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 137 局。局名以孤身匹马、平定边患为意象。本局为红先胜杀局：红方起手 34 种走法里有 26 种会一步被杀，只有 1 手能胜，考验红方辨别险着与判断进攻时机的能力。",
    },
    en: {
      title: "Lone Horse Pacifies the Frontier (匹馬平胡)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "34 legal first moves—26 lose on the next move. Only 1 move wins: force checkmate within 6 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 137 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 137. The title evokes a lone horse pacifying the frontier. Out of 34 opening moves, 26 lose immediately; only 1 move wins within 6 moves. The challenge is to distinguish dangerous moves from the right opportunity to attack.",
    },
    vi: {
      title: "Thất Mã Bình Hồ (匹馬平胡)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "34 nước đi đầu—26 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 6 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 137 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 137. Tên cục gợi lên hình ảnh một con ngựa đơn độc bình định biên cương. Trong 34 nước đi đầu có 26 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 6 nước. Thử thách là nhận ra những nước đi nguy hiểm và chọn đúng thời điểm tấn công.",
    },
  },
  yanche: {
    "zh-TW": {
      title: "鹽車困驥",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 39 種走法，32 種下一手就被殺。只有 1 手能贏：4 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷三第 195 局",
      story: "「鹽車困驥」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷三第 195 局，古譜著法提要為「馬炮勝」。「鹽車困驥」出自《戰國策・楚策四》千里馬拉鹽車登太行山遇伯樂而長鳴的典故。本局為紅先勝殺局：紅方起手 39 種走法裡有 32 種會一步被殺，只有 1 手能勝；全程不棄子，雙炮與馬連續叫將，4 步俐落成殺。",
    },
    "zh-CN": {
      title: "盐车困骥",
      sub: "适情雅趣·红先胜",
      goal: "红先 39 种走法，32 种下一手就被杀。只有 1 手能赢：4 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷三第 195 局",
      story: "「盐车困骥」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷三第 195 局，古谱著法提要为「马炮胜」。「盐车困骥」出自《战国策・楚策四》千里马拉盐车登太行山遇伯乐而长鸣的典故。本局为红先胜杀局：红方起手 39 种走法里有 32 种会一步被杀，只有 1 手能胜；全程不弃子，双炮与马连续叫将，4 步俐落成杀。",
    },
    en: {
      title: "Fine Steed Harnessed to a Salt Cart (鹽車困驥)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "39 legal first moves—32 lose on the next move. Only 1 move wins: force checkmate within 4 moves!",
      source: "Source: Shiqing Yaqu, Vol. 3 No. 195 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 3 No. 195 (original summary: Horse and Cannon win). The title comes from Strategies of the Warring States (Chu IV), telling of a thoroughbred harnessed to a salt cart on Mount Taihang until recognized by Bo Le. Out of 39 opening moves, 32 lose immediately; only 1 move wins within 4 moves. Without sacrificing a single piece, twin Cannons and Horse deliver consecutive checks to mate.",
    },
    vi: {
      title: "Diêm Xa Khốn Ký (鹽車困驥)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "39 nước đi đầu—32 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 4 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 3 Cục 195 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 3 Cục 195 (tóm tắt cổ phổ: Mã Pháo thắng). Tên cục xuất từ Chiến Quốc Sách — Sở Sách IV, điển tích tuấn mã kéo xe muối lên núi Thái Hàng gặp Bá Nhạc. Trong 39 nước đi đầu có 32 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 4 nước. Không thí quân nào, song Pháo và Mã liên hoàn chiếu bí gọn gàng.",
    },
  },
  lushuai: {
    "zh-TW": {
      title: "呂帥鷹揚",
      sub: "適情雅趣・紅先勝",
      goal: "紅先 67 種走法，62 種下一手就被殺。只有 1 手能贏：9 步之內將死黑方！",
      source: "出處：明・隆慶四年（1570）《適情雅趣》卷二第 150 局",
      story: "「呂帥鷹揚」收錄於明代隆慶四年（1570）金陵徐芝編、會稽陳學禮校正的《適情雅趣》卷二第 150 局，古譜著法提要為「棄車，邊炮兵馬勝」。局名中的「鷹揚」出自《詩經・大雅・大明》「維師尚父，時維鷹揚」，師尚父即呂尚（姜太公）；此處只說明局名的文字出處，不代表古譜作者對局名的解釋。本局為紅先勝殺局：紅方起手 67 種走法裡有 62 種會一步被殺，只有 1 手能勝；紅方連棄一車二兵，最後由小兵成殺；第 8 手另有同速的另一種勝法。",
    },
    "zh-CN": {
      title: "吕帅鹰扬",
      sub: "适情雅趣·红先胜",
      goal: "红先 67 种走法，62 种下一手就被杀。只有 1 手能赢：9 步之内将死黑方！",
      source: "出处：明·隆庆四年（1570）《适情雅趣》卷二第 150 局",
      story: "「吕帅鹰扬」收录于明代隆庆四年（1570）金陵徐芝编、会稽陈学礼校正的《适情雅趣》卷二第 150 局，古谱著法提要为「弃车，边炮兵马胜」。局名中的「鹰扬」出自《诗经・大雅・大明》「维师尚父，时维鹰扬」，师尚父即吕尚（姜太公）；此处只说明局名的文字出处，不代表古谱作者对局名的解释。本局为红先胜杀局：红方起手 67 种走法里有 62 种会一步被杀，只有 1 手能胜；红方连弃一车二兵，最后由小兵成杀；第 8 手另有同速的另一种胜法。",
    },
    en: {
      title: "Lü Shang Soars Like an Eagle (呂帥鷹揚)",
      sub: "Shiqing Yaqu · Red to Win",
      goal: "67 legal first moves—62 lose on the next move. Only 1 move wins: force checkmate within 9 moves!",
      source: "Source: Shiqing Yaqu, Vol. 2 No. 150 (1570, Ming Dynasty)",
      story: "From Shiqing Yaqu (1570), Vol. 2 No. 150 (original summary: Sacrifice Chariot; side Cannon, Soldier and Horse win). The phrase \"yingyang\" (soaring like an eagle) in the title comes from the Classic of Poetry (Da Ya, Da Ming), describing Lü Shang, the Grand Tutor; this notes the literary origin of the phrase only. Out of 67 opening moves, 62 lose immediately; only 1 move wins within 9 moves. Red gives up one Chariot and two Soldiers before a Soldier delivers the mate; move 8 has a second winning method of the same length.",
    },
    vi: {
      title: "Lã Soái Ưng Dương (呂帥鷹揚)",
      sub: "Thích Tình Nhã Thú · Đỏ đi trước thắng",
      goal: "67 nước đi đầu—62 nước thua ngay ở nước kế tiếp. Chỉ 1 nước thắng: chiếu bí Đen trong 9 nước!",
      source: "Điển tích: Thích Tình Nhã Thú, Quyển 2 Cục 150 (1570, đời Minh)",
      story: "Trích từ Thích Tình Nhã Thú (1570), Quyển 2 Cục 150 (tóm tắt cổ phổ: Thí Xe, Pháo biên, Tốt, Mã thắng). Chữ 「Ưng dương」 trong tên cục xuất từ Kinh Thi — Đại Nhã — Đại Minh, nói về Lã Thượng (Khương Thái Công); chỉ nêu xuất xứ văn tự của tên cục. Trong 67 nước đi đầu có 62 nước bị chiếu bí ngay; chỉ 1 nước thắng trong 9 nước. Đỏ thí một Xe hai Tốt rồi dùng Tốt chiếu bí; nước 8 còn một cách thắng khác cùng tốc độ.",
    },
  },
  paoda: {
    "zh-TW": {
      title: "炮打兩狼關",
      sub: "江湖八大排局・紅先和",
      goal: "黑方雙車如兩狼守關，紅炮先打哪一頭大有講究。你能守和嗎？",
      source: "出處：清・《蕉竹齋象棋譜》（手抄本）",
      story: "「炮打兩狼關」，又名「炮炸兩狼關」，是江湖八大排局之一，常見於舊時的馬路棋攤。它原載清代流傳下來的手抄本《蕉竹齋象棋譜》。黑方兩台車就像守關的兩頭狼，紅炮先打哪一頭，大有講究。相傳局名出自《說岳全傳》裡的兩狼關。古譜結論是紅先和。",
    },
    "zh-CN": {
      title: "炮打两狼关",
      sub: "江湖八大排局・红先和",
      goal: "黑方双车如两狼守关，红炮先打哪一头大有讲究。你能守和吗？",
      source: "出处：清・《蕉竹斋象棋谱》（手抄本）",
      story: "“炮打两狼关”，又名“炮炸两狼关”，是江湖八大排局之一，常见于旧时的马路棋摊。它原载清代流传下来的手抄本《蕉竹斋象棋谱》。黑方两台车就像守关的两头狼，红炮先打哪一头，大有讲究。相传局名出自《说岳全传》里的两狼关。古谱结论是红先和。",
    },
    en: {
      title: "Cannon Storms Twin Wolf Pass (炮打兩狼關)",
      sub: "Eight Great Jianghu Puzzles · Red to Draw",
      goal: "Black's twin Chariots guard the pass like wolves. Choose the right Cannon strike to hold a draw!",
      source: "Source: Jiaozhuzhai Xiangqi Pu (Qing manuscript)",
      story: "One of the Eight Great Jianghu Puzzles, popular at street stalls and preserved in the Qing manuscript Jiaozhuzhai. Black's two Chariots guard the pass like two wolves, and which one Red's Cannon strikes first makes all the difference. Classical verdict: Red to draw.",
    },
    vi: {
      title: "Pháo Đả Lưỡng Lang Quan (炮打兩狼關)",
      sub: "Bát đại bài cục giang hồ · Đỏ đi trước hòa",
      goal: "Song Xe đen như hai con sói giữ ải, Pháo đỏ đánh con nào trước đều tối quan trọng. Hãy tìm đường hòa!",
      source: "Điển tích: Tiêu Trúc Trai Tượng Kỳ Phổ (bản chép tay đời Thanh)",
      story: "Một trong Bát đại bài cục giang hồ, thường thấy ở các chiếu cờ đường phố xưa. Song Xe đen trấn ải như đôi sói dữ, nước Pháo đỏ mở đầu quyết định toàn cục. Kết luận cổ phổ: Đỏ đi trước hòa.",
    },
  },
  xiaozhengdong: {
    "zh-TW": {
      title: "小征東",
      sub: "江湖八大排局・紅先和",
      goal: "黑方多了一隻邊象，讓紅方求和步步驚心。你能走出和棋正著嗎？",
      source: "出處：清・手抄本《蕉竹齋象棋譜》；原名「跨海征東」，見1879《蕉窗逸品》",
      story: "「小征東」原名「跨海征東」，約在1870年前後成局，刊於1879年的《蕉窗逸品》。後來民間藝人加上黑方的邊象，讓紅方更難求和，晚清手抄本《蕉竹齋象棋譜》收錄時改名「小征東」。它是江湖八大排局之一，相傳局名和唐代東征的故事有關。古譜結論是紅先和。",
    },
    "zh-CN": {
      title: "小征东",
      sub: "江湖八大排局・红先和",
      goal: "黑方多了一只边象，让红方求和步步惊心。你能走出和棋正着吗？",
      source: "出处：清・手抄本《蕉竹斋象棋谱》；原名“跨海征东”，见1879《蕉窗逸品》",
      story: "“小征东”原名“跨海征东”，约在1870年前后成局，刊于1879年的《蕉窗逸品》。后来民间艺人加上黑方的边象，让红方更难求和，晚清手抄本《蕉竹斋象棋谱》收录时改名“小征东”。它是江湖八大排局之一，相传局名和唐代东征的故事有关。古谱结论是红先和。",
    },
    en: {
      title: "Lesser Eastern Campaign (小征東)",
      sub: "Eight Great Jianghu Puzzles · Red to Draw",
      goal: "An added Black edge Elephant sharpens the defense. Navigate the tactics to hold a draw!",
      source: "Source: Jiaozhuzhai manuscript / Jiaochuang Yipin (1879)",
      story: "Originally titled Crossing the Sea to the East in Jiaochuang Yipin (1879), street masters later added a Black edge Elephant to make drawing even harder, renaming it Lesser Eastern Campaign. Classical verdict: Red to draw.",
    },
    vi: {
      title: "Tiểu Chinh Đông (小征東)",
      sub: "Bát đại bài cục giang hồ · Đỏ đi trước hòa",
      goal: "Đen được thêm một Tượng biên khiến Đỏ cầu hòa muôn phần hiểm hóc. Bạn có tìm ra chính chiêu?",
      source: "Điển tích: Tiêu Trúc Trai / Tiêu Song Dật Phẩm (1879)",
      story: "Vốn mang tên Khóa Hải Chinh Đông (1879), về sau nghệ nhân dân gian thêm quân Tượng biên cho Đen làm thế cờ thêm khó, đổi tên thành Tiểu Chinh Đông. Kết luận cổ phổ: Đỏ đi trước hòa.",
    },
  },
  dazhengxi: {
    "zh-TW": {
      title: "大征西",
      sub: "江湖八大排局・紅先和",
      goal: "紅方開局就得連送大子，才能化險為夷守住和局。準備好迎戰了嗎？",
      source: "出處：江湖排局「征西」（1953 年前後流行於上海棋攤）",
      story: "「大征西」就是江湖排局「征西」，是江湖八大排局之一，號稱排局「王中王」，連「七星聚會」的難度都比不上它。它是在「西狩獲麟」一局上，加上黑方一路邊卒而成，1953 年前後開始流行於上海的棋攤。紅方一開局就得連送大子，才能守住和局。古譜結論是紅先和。",
    },
    "zh-CN": {
      title: "大征西",
      sub: "江湖八大排局・红先和",
      goal: "红方开局就得连送大子，才能化险为夷守住和局。准备好迎战了吗？",
      source: "出处：江湖排局“征西”（1953 年前后流行于上海棋摊）",
      story: "“大征西”就是江湖排局“征西”，是江湖八大排局之一，难度极高。它是在“西狩获麟”一局上，加上黑方一路边卒而成，1953 年前后开始流行于上海的棋摊。红方一开局就得连送大子，才能守住和局。古谱结论是红先和。",
    },
    en: {
      title: "Grand Western Campaign (大征西)",
      sub: "Eight Great Jianghu Puzzles · Red to Draw",
      goal: "Red must sacrifice major pieces right from move one to survive. Can you hold the draw?",
      source: "Source: Jianghu puzzle 'Zhengxi' (popular in 1950s Shanghai)",
      story: "One of the famously intricate Eight Great Jianghu Puzzles, popularized at Shanghai street stalls around 1953 by adding a Black edge Soldier to an older classic. Red must boldly sacrifice heavy pieces at the outset to secure a draw.",
    },
    vi: {
      title: "Đại Chinh Tây (大征西)",
      sub: "Bát đại bài cục giang hồ · Đỏ đi trước hòa",
      goal: "Đỏ phải liên tiếp thí đại quân ngay từ nước đầu mới thoát hiểm cầu hòa. Bạn sẵn sàng chưa?",
      source: "Điển tích: Bài cục giang hồ 'Chinh Tây' (phổ biến tại Thượng Hải thập niên 1950)",
      story: "Một trong Bát đại bài cục giang hồ nổi tiếng hiểm hóc, thịnh hành tại các chiếu cờ Thượng Hải khoảng năm 1953. Đỏ buộc phải thí liên tiếp quân lớn ngay khai cuộc mới giữ được thế hòa.",
    },
  },
  hongmen: {
    "zh-TW": {
      title: "鴻門宴",
      sub: "百局象棋譜・紅先黑勝",
      goal: "紅先黑勝：古譜後人改判紅必負，挑戰你在絕境中能撐幾回合！",
      source: "出處：清・《百局象棋譜》第 100 局「鴻門夜宴」（1801）",
      story: "「鴻門宴」在《百局象棋譜》裡叫「鴻門夜宴」，在《心武殘編》裡叫「寒江獨釣」。《竹香齋象戲譜》在角落加了一個紅兵，改名「洪門新霽」，以為能成和，其實還是紅方輸。局名讓人想到西元前 206 年項羽宴請劉邦的鴻門宴。古譜原判和，後人研究改判紅先黑勝。",
    },
    "zh-CN": {
      title: "鸿门宴",
      sub: "百局象棋谱・红先黑胜",
      goal: "红先黑胜：古谱后人改判红必负，挑战你在绝境中能撑几回合！",
      source: "出处：清・《百局象棋谱》第 100 局“鸿门夜宴”（1801）",
      story: "“鸿门宴”在《百局象棋谱》里叫“鸿门夜宴”，在《心武残编》里叫“寒江独钓”。《竹香斋象戏谱》在角落加了一个红兵，改名“洪门新霁”，以为能成和，其实还是红方输。局名让人想到公元前 206 年项羽宴请刘邦的鸿门宴。古谱原判和，后人研究改判红先黑胜。",
    },
    en: {
      title: "Feast at Hong Gate (鴻門宴)",
      sub: "Baiju Xiangqi Pu · Red to Survive",
      goal: "Black wins with best play: test how many rounds you can survive under relentless pressure!",
      source: "Source: Baiju Xiangqi Pu No. 100 (1801, Qing Dynasty)",
      story: "Recorded in Baiju Xiangqi Pu (1801) and named after the famous 206 BCE banquet between Xiang Yu and Liu Bang. Though originally judged a draw, modern analysis proved Black wins against all defenses—so the challenge is surviving as many rounds as possible.",
    },
    vi: {
      title: "Hồng Môn Yến (鴻門宴)",
      sub: "Bách Cục Tượng Kỳ Phổ · Đỏ đi trước đen thắng",
      goal: "Thế cờ Đen tất thắng: hãy thử xem bạn trụ được bao nhiêu hiệp giữa vòng vây hiểm ác!",
      source: "Điển tích: Bách Cục Tượng Kỳ Phổ, Cục 100 (1801, đời Thanh)",
      story: "Ghi trong Bách Cục Tượng Kỳ Phổ (1801), lấy cảm hứng từ điển tích tiệc Hồng Môn năm 206 TCN. Cổ phổ xưa từng phán hòa, nhưng nghiên cứu đời sau chứng minh Đen thắng—thử thách người chơi cầm cự lâu nhất có thể.",
    },
  },
  huoshao: {
    "zh-TW": {
      title: "火燒連營",
      sub: "江湖排局・紅先黑勝",
      goal: "紅先黑勝：兩車兩炮看似佔優實則處處陷阱，挑戰你能撐幾回合！",
      source: "出處：1959・《民間象棋排局選》第 13 局（瞿問秋、楊明忠合編）",
      story: "「火燒連營」，又名「單兵連營」，是民間流傳很廣的江湖排局，也是江湖八大排局之一。局名借用了三國時陸遜火燒劉備連營的故事。它最早刊於 1959 年瞿問秋、楊明忠合編的《民間象棋排局選》。紅方兩車兩炮看似勝券在握，其實處處是陷阱。原譜判和，後人深入研究，改判紅先黑勝。",
    },
    "zh-CN": {
      title: "火烧连营",
      sub: "江湖排局・红先黑胜",
      goal: "红先黑胜：两车两炮看似占优实则处处陷阱，挑战你能撑几回合！",
      source: "出处：1959・《民间象棋排局选》第 13 局（瞿问秋、杨明忠合编）",
      story: "“火烧连营”，又名“单兵连营”，是民间流传很广的江湖排局，也是江湖八大排局之一。局名借用了三国时陆逊火烧刘备连营的故事。它最早刊于 1959 年瞿问秋、杨明忠合编的《民间象棋排局选》。红方两车两炮看似胜券在握，其实处处是陷阱。原谱判和，后人深入研究，改判红先黑胜。",
    },
    en: {
      title: "Burning the Connected Camps (火燒連營)",
      sub: "Jianghu Puzzle · Red to Survive",
      goal: "Black wins with best play: Red's two Chariots and two Cannons face hidden traps. Survive as long as you can!",
      source: "Source: Folk Xiangqi Endgame Selections No. 13 (1959)",
      story: "One of the Eight Great Jianghu Puzzles, inspired by the Three Kingdoms Battle of Xiaoting. Published in 1959, Red's two Chariots and two Cannons appear dominant yet hide lethal traps. Later analysis overturned the original draw verdict to a Black win.",
    },
    vi: {
      title: "Hỏa Thiêu Liên Doanh (火燒連營)",
      sub: "Bài cục giang hồ · Đỏ đi trước đen thắng",
      goal: "Thế cờ Đen tất thắng: song Xe song Pháo tưởng áp đảo nhưng đầy bẫy ngầm. Hãy trụ thật nhiều hiệp!",
      source: "Điển tích: Dân Gian Tượng Kỳ Bài Cục Tuyển, Cục 13 (1959)",
      story: "Một trong Bát đại bài cục giang hồ, lấy tích Lục Tốn hỏa thiêu liên doanh Lưu Bị thời Tam Quốc. Song Xe song Pháo của Đỏ trông tưởng nắm chắc phần thắng nhưng đầy cạm bẫy; nghiên cứu sau này xác nhận Đen tất thắng.",
    },
  },
};

export const UI_STRINGS = {
  "zh-TW": {
    siteName: "古譜一殺",
    homeTitle: "古譜一殺｜免費線上象棋古譜殘局・江湖四大名局互動挑戰",
    duiyiTitle: "江湖對弈・古譜一殺",
    utilQa: "常見問題",
    utilFeedback: "棋友回饋",
    utilLangLabel: "切換語言",
    dianguBtn: "典故",
    shareFriend: "分享給朋友",
    watchPuzzleVideo: "看這局古譜解說",
    watchChannel: "看古譜一殺頻道",
    watchListVideo: "看解說影片",
    followIg: "追蹤 IG",
    btnUndo: "悔棋",
    btnReset: "重開",
    btnHint: "提示",
    btnHintBusy: "算棋中…",
    btnSfx: "音效",
    reviewOpen: "覆盤／看解說",
    reviewEyebrow: "覆盤・看解說",
    reviewExit: "返回對局",
    rvFirst: "開局",
    rvPrev: "上一步",
    rvPlay: "播放",
    rvNext: "下一步",
    rvFlip: "翻轉",
    rulesOpen: "規則說明",
    purityPure: "純血挑戰中",
    codexOpen: "陷阱圖鑑",
    localRecordTitle: "本機戰績",
    globalBoardTitle: "全球排行榜",
    globalBoardScope: "各地棋客同榜較勁",
    recentTitle: "最近挑戰",
    recentScope: "各局最新戰況",
    librarySummary: "古譜書庫・點棋局切換",
    statsFoldLabel: "本機戰績・全球排行榜・最近挑戰（點開查看）",
    statsFoldOpen: "點開",
    statsFoldClose: "收合",
    cardPlaying: "挑戰中",
    cardPlay: "點我挑戰",
    cardComingTitle: "街頭騙局系列",
    cardComingSub: "入門殺著",
    cardComingTag: "即將開放",
    duiyiKicker: "另一種玩法",
    duiyiEntryTitle: "江湖對弈・從開局下一整盤",
    duiyiEntrySub: "你執紅先走，三種難度：初入江湖・小有名氣・古譜高手",
    duiyiEntryCta: "開始對弈 →",
    followTitle: "關注古譜一殺",
    followNote: "每週新古譜殘局解析・短影音搶先看",
    scrollHintIndex: "往下滑，挑戰更多古譜殘局",
    scrollHintDuiyi: "往下滑，看戰績與江湖榜",
    creditsLine: "監製：閎叡　｜　製作：Koko",
    // Rules modal
    rulesTitle: "規則說明",
    close: "關閉",
    rulesItems: [
      ["怎樣算贏", "把黑方將死，或黑方無子可走（困斃），你就贏。你被將死或困斃，就輸。"],
      ["長將作負", "依亞洲象棋規則，禁止長將。一方連續將軍、造成局面重複又不變著，該方判負。第二次重複先提醒，第三次判負；雙方都在連續將軍則算和。"],
      ["一般重複", "沒有長將的重複局面算和。古譜內走進守和的循環，第二次回到同一局面就和；離開古譜後，要第三次才和。"],
      ["長局", "離開古譜後，紅方走滿 80 步還沒分勝負，算和。"],
      ["守和也算破局", "標「紅先和」的局（江湖四大名局、八大排局），照古譜守住和局，就算破局成功。"],
      ["紅先勝要將死", "標「紅先勝」的局（開窗邀月、策馬入城、背水戰勝、落花流水），一定要把黑方將死才算破局，和棋不算。"],
      ["紅先黑勝要撐久", "標「紅先黑勝」的局（鴻門宴、火燒連營），引擎算過紅方怎麼走都會輸，挑戰的是你能撐幾回合；排行榜上撐越多回合排越前。"],
    ],
    // Nickname modal
    nickTitle: "怎麼稱呼這位棋客？",
    nickNote: "不填就以「匿名棋客」入場，地區不選就是「江湖」。稱呼與地區會顯示在排行榜上。",
    regionLabel: "來自哪裡",
    regionPh: "或自填地區（最多 6 字，預設江湖）",
    nickLabel: "暱稱",
    nickPh: "匿名棋客",
    nickStart: "進入棋局",
    nickSkip: "先匿名試試",
    // Codex & Result
    codexTitle: "陷阱死法圖鑑",
    resultEyebrow: "古譜一殺 · 戰報",
    resultNext: "挑戰下一局 →",
    copyTaunt: "一鍵複製戰績",
    rematch: "不服，再戰一次",
    resultCodex: "查看陷阱圖鑑",
    // About SEO section
    aboutTitle: "關於古譜一殺",
    aboutP1: "《古譜一殺》是免費、免安裝的線上象棋古譜殘局遊戲，用手機或電腦的瀏覽器打開就能直接挑戰。目前收錄 44 局名局，包括江湖四大名局《七星聚會》《蚯蚓降龍》《野馬操田》《千里獨行》，每局都附出典與典故；各局著法經引擎逐手驗證。你執紅先行，在看似處處是陷阱的古譜局面裡，找出那一步活路。",
    aboutP2Prefix: "想從開局下一整盤，可以到 ",
    aboutP2Link: "江湖對弈",
    aboutP2Suffix: "。",
    aboutFaqHeading: "常見問題",
    // Duiyi page
    duiyiH1: "江湖對弈",
    duiyiSub: "全盤實戰・你執紅先走",
    duiyiBack: "← 古譜殘局",
    duiyiLevels: {
      easy: { name: "初入江湖", blurb: "黑方常看漏、會送子，適合剛學會走棋" },
      mid: { name: "小有名氣", blurb: "會抓明顯的漏洞，偶爾走軟" },
      hard: { name: "古譜高手", blurb: "引擎全力思考，每手約一秒" },
    },
    duiyiStatusStart: "紅先：點一顆紅子開始",
    duiyiStatusThink: "黑方思考中…",
    duiyiMyStatsTitle: "我的戰績",
    duiyiBoardTitle: "江湖戰績榜",
    duiyiAgain: "再戰一局",
    duiyiCopy: "複製戰績",
    duiyiNextLevel: "挑戰下一級",
    duiyiViewBoard: "看棋盤",
    duiyiHome: "回古譜殘局",
    duiyiClaimBtn: "留名江湖榜",
    // Community / Q&A + Feedback Modal
    qaModalTitle: "常見問題 Q&A",
    qaModalSub: "關於《古譜一殺》的玩法、收錄與特色說明",
    qaToFeedback: "有其他問題或想聊棋步？前往棋友回饋區 →",
    fbModalTitle: "棋友回饋與回覆區",
    fbModalSub: "免註冊即可留言討論棋步、回報問題或許願新古譜，我們會定期在站內回覆。",
    fbTabQa: "常見問題 Q&A",
    fbTabBoard: "棋友回饋與回覆",
    fbNickLabel: "稱呼（選填）",
    fbNickPh: "匿名棋友",
    fbCatLabel: "分類",
    fbPuzzleLabel: "相關棋局（選填）",
    fbMsgLabel: "留言內容（5～500 字）",
    fbMsgPh: "歡迎分享你卡關的棋步、發現的問題、建議，或想玩的下一盤古譜…",
    fbSubmit: "送出留言",
    fbSubmitting: "送出中…",
    fbListTitle: "最新棋友留言與回覆",
    fbEmpty: "目前還沒有留言，歡迎搶頭香分享你的想法！",
    fbLoading: "載入留言中…",
    fbOfficialReply: "古譜一殺回覆",
    fbSuccess: "留言已送出！感謝回饋，我們巡檢時會盡快在這裡回覆。",
    fbSuccessLocal: "留言已暫存於本機預覽模式（正式上線後將同步至全服資料庫）。",
    fbErrShort: "請輸入至少 5 個字的留言內容。",
    fbErrRate: "送出太頻繁了，請過幾分鐘再試。",
    fbErrNet: "暫時連不上伺服器，請稍後再試。",
    fbCategories: {
      move_discussion: "棋步討論",
      suggestion: "遊戲建議",
      bug_report: "問題回報",
      puzzle_request: "想加的古譜",
    },
    fbScopeGeneral: "整體網站",
    fbScopeDuiyi: "江湖對弈",
    faq: [
      {
        q: "古譜一殺需要付費、下載或註冊嗎？",
        a: "完全免費、免下載安裝、免註冊帳號。手機與電腦打開瀏覽器就能直接開局。",
      },
      {
        q: "目前收錄哪些經典古譜棋局？",
        a: "目前收錄 44 局明清與江湖名局：江湖四大名局《七星聚會》《蚯蚓降龍》《野馬操田》《千里獨行》、江湖八大排局《炮打兩狼關》《小征東》《大征西》、明代《適情雅趣》的《開窗邀月》《策馬入城》《背水戰勝》《落花流水》《明修棧道》《姜公釣渭》《立傾敵國》《細柳屯兵》《戰如烈火》《精忠報國》《前後絕倫》《群鼠爭穴》《三獻刖足》《三請諸葛》《三氣周瑜》《憑馬渡江》《群虎爭餐》《徑行自遂》《金門待漏》《威鎮四海》《猛虎入山》《逢山開路》《放彌六合》《雪夜訪戴》《直造竹所》《退閒式步》《鳶飛淚天》《羝羊觸藩》《觸目驚心》《興戎出好》《鑿壁偷光》《黽勉同心》《匹馬平胡》《鹽車困驥》《呂帥鷹揚》，以及《鴻門宴》《火燒連營》，每局皆附出典與典故。",
      },
      {
        q: "棋局的著法有經過驗證嗎？",
        a: "有。每局古譜樹著法均經引擎逐手驗證並配好對應變化；若走出古譜樹外，內建瀏覽器引擎也會即時接手續弈。",
      },
      {
        q: "有哪些實用的對局與學習功能？",
        a: "支援一步「提示」、隨時「悔棋」、收錄各種踩坑結局的「陷阱圖鑑」、逐手講解的「覆盤／看解說」，以及可分棋局較勁的「全球排行榜」。",
      },
      {
        q: "每一局的過關目標都一樣嗎？",
        a: "不同。標示「紅先和」的局守住和棋即破局；「紅先勝」必須將死黑方；「紅先黑勝」則挑戰在絕境中能撐幾回合，撐越久排名越前。",
      },
      {
        q: "除了殘局，可以從開局下一整盤嗎？",
        a: "可以！進入「江湖對弈」模式即可執紅先走、從開局下完整盤，提供「初入江湖」「小有名氣」「古譜高手」三種難度。",
      },
    ],
  },
  "zh-CN": {
    siteName: "古谱一杀",
    homeTitle: "古谱一杀｜免费在线象棋古谱残局・江湖四大名局互动挑战",
    duiyiTitle: "江湖对弈・古谱一杀",
    utilQa: "常见问题",
    utilFeedback: "棋友反馈",
    utilLangLabel: "切换语言",
    dianguBtn: "典故",
    shareFriend: "分享给朋友",
    watchPuzzleVideo: "看这局古谱解说",
    watchChannel: "看古谱一杀频道",
    watchListVideo: "看解说视频",
    followIg: "关注 IG",
    btnUndo: "悔棋",
    btnReset: "重开",
    btnHint: "提示",
    btnHintBusy: "算棋中…",
    btnSfx: "音效",
    reviewOpen: "复盘／看解说",
    reviewEyebrow: "复盘・看解说",
    reviewExit: "返回对局",
    rvFirst: "开局",
    rvPrev: "上一步",
    rvPlay: "播放",
    rvNext: "下一步",
    rvFlip: "翻转",
    rulesOpen: "规则说明",
    purityPure: "纯血挑战中",
    codexOpen: "陷阱图鉴",
    localRecordTitle: "本机战绩",
    globalBoardTitle: "全球排行榜",
    globalBoardScope: "各地棋客同榜较劲",
    recentTitle: "最近挑战",
    recentScope: "各局最新战况",
    librarySummary: "古谱书库・点棋局切换",
    statsFoldLabel: "本机战绩・全球排行榜・最近挑战（点开查看）",
    statsFoldOpen: "点开",
    statsFoldClose: "收起",
    cardPlaying: "挑战中",
    cardPlay: "点我挑战",
    cardComingTitle: "街头骗局系列",
    cardComingSub: "入门杀着",
    cardComingTag: "即将开放",
    duiyiKicker: "另一种玩法",
    duiyiEntryTitle: "江湖对弈・从开局下一整盘",
    duiyiEntrySub: "你执红先走，三种难度：初入江湖・小有名气・古谱高手",
    duiyiEntryCta: "开始对弈 →",
    followTitle: "关注古谱一杀",
    followNote: "每周新古谱残局解析・短视频抢先看",
    scrollHintIndex: "往下滑，挑战更多古谱残局",
    scrollHintDuiyi: "往下滑，看战绩与江湖榜",
    creditsLine: "监制：闳叡　｜　制作：Koko",
    rulesTitle: "规则说明",
    close: "关闭",
    rulesItems: [
      ["怎样算赢", "把黑方将死，或黑方无子可走（困毙），你就赢。你被将死或困毙，就输。"],
      ["长将作负", "依亚洲象棋规则，禁止长将。一方连续将军、造成局面重复又不变着，该方判负。第二次重复先提醒，第三次判负；双方都在连续将军则算和。"],
      ["一般重复", "没有长将的重复局面算和。古谱内走进守和的循环，第二次回到同一局面就和；离开古谱后，要第三次才和。"],
      ["长局", "离开古谱后，红方走满 80 步还没分胜负，算和。"],
      ["守和也算破局", "标“红先和”的局（江湖四大名局、八大排局），照古谱守住和局，就算破局成功。"],
      ["红先胜要将死", "标“红先胜”的局（开窗邀月、策马入城、背水战胜、落花流水），一定要把黑方将死才算破局，和棋不算。"],
      ["红先黑胜要撑久", "标“红先黑胜”的局（鸿门宴、火烧连营），引擎算过红方怎么走都会输，挑战的是你能撑几回合；排行榜上撑越多回合排越前。"],
    ],
    nickTitle: "怎么称呼这位棋客？",
    nickNote: "不填就以“匿名棋客”入场，地区不选就是“江湖”。称呼与地区会显示在排行榜上。",
    regionLabel: "来自哪里",
    regionPh: "或自填地区（最多 6 字，默认江湖）",
    nickLabel: "昵称",
    nickPh: "匿名棋客",
    nickStart: "进入棋局",
    nickSkip: "先匿名试试",
    codexTitle: "陷阱死法图鉴",
    resultEyebrow: "古谱一杀 · 战报",
    resultNext: "挑战下一局 →",
    copyTaunt: "一键复制战绩",
    rematch: "不服，再战一次",
    resultCodex: "查看陷阱图鉴",
    aboutTitle: "关于古谱一杀",
    aboutP1: "《古谱一杀》是免费、免安装的在线象棋古谱残局游戏，用手机或电脑的浏览器打开就能直接挑战。目前收录 44 局名局，包括江湖四大名局《七星聚会》《蚯蚓降龙》《野马操田》《千里独行》，每局都附出典与典故；各局着法经引擎逐手验证。你执红先行，在看似处处是陷阱的古谱局面里，找出那一步活路。",
    aboutP2Prefix: "想从开局下一整盘，可以到 ",
    aboutP2Link: "江湖对弈",
    aboutP2Suffix: "。",
    aboutFaqHeading: "常见问题",
    duiyiH1: "江湖对弈",
    duiyiSub: "全盘实战・你执红先走",
    duiyiBack: "← 古谱残局",
    duiyiLevels: {
      easy: { name: "初入江湖", blurb: "黑方常看漏、会送子，适合刚学会走棋" },
      mid: { name: "小有名气", blurb: "会抓明显的漏洞，偶尔走软" },
      hard: { name: "古谱高手", blurb: "引擎全力思考，每手约一秒" },
    },
    duiyiStatusStart: "红先：点一颗红子开始",
    duiyiStatusThink: "黑方思考中…",
    duiyiMyStatsTitle: "我的战绩",
    duiyiBoardTitle: "江湖战绩榜",
    duiyiAgain: "再战一局",
    duiyiCopy: "复制战绩",
    duiyiNextLevel: "挑战下一级",
    duiyiViewBoard: "看棋盘",
    duiyiHome: "回古谱残局",
    duiyiClaimBtn: "留名江湖榜",
    qaModalTitle: "常见问题 Q&A",
    qaModalSub: "关于《古谱一杀》的玩法、收录与特色说明",
    qaToFeedback: "有其他问题或想聊棋步？前往棋友反馈区 →",
    fbModalTitle: "棋友反馈与回复区",
    fbModalSub: "免注册即可留言讨论棋步、回报问题或许愿新古谱，我们会定期在站内回复。",
    fbTabQa: "常见问题 Q&A",
    fbTabBoard: "棋友反馈与回复",
    fbNickLabel: "称呼（选填）",
    fbNickPh: "匿名棋友",
    fbCatLabel: "分类",
    fbPuzzleLabel: "相关棋局（选填）",
    fbMsgLabel: "留言内容（5～500 字）",
    fbMsgPh: "欢迎分享你卡关的棋步、发现的问题、建议，或想玩的下一盘古谱…",
    fbSubmit: "提交留言",
    fbSubmitting: "提交中…",
    fbListTitle: "最新棋友留言与回复",
    fbEmpty: "目前还没有留言，欢迎抢沙发分享你的想法！",
    fbLoading: "加载留言中…",
    fbOfficialReply: "古谱一杀回复",
    fbSuccess: "留言已提交！感谢反馈，我们巡检时会尽快在这里回复。",
    fbSuccessLocal: "留言已暂存于本机预览模式（正式上线后将同步至全服数据库）。",
    fbErrShort: "请输入至少 5 个字的留言内容。",
    fbErrRate: "提交太频繁了，请过几分钟再试。",
    fbErrNet: "暂时连不上服务器，请稍后再试。",
    fbCategories: {
      move_discussion: "棋步讨论",
      suggestion: "游戏建议",
      bug_report: "问题回报",
      puzzle_request: "想加的古谱",
    },
    fbScopeGeneral: "整体网站",
    fbScopeDuiyi: "江湖对弈",
    faq: [
      {
        q: "古谱一杀需要付费、下载或注册吗？",
        a: "完全免费、免下载安装、免注册账号。手机与电脑打开浏览器就能直接开局。",
      },
      {
        q: "目前收录哪些经典古谱棋局？",
        a: "目前收录 44 局明清与江湖名局：江湖四大名局《七星聚会》《蚯蚓降龙》《野马操田》《千里独行》、江湖八大排局《炮打两狼关》《小征东》《大征西》、明代《适情雅趣》的《开窗邀月》《策马入城》《背水战胜》《落花流水》《明修栈道》《姜公钓渭》《立倾敌国》《细柳屯兵》《战如烈火》《精忠报国》《前后绝伦》《群鼠争穴》《三献刖足》《三请诸葛》《三气周瑜》《凭马渡江》《群虎争餐》《径行自遂》《金门待漏》《威镇四海》《猛虎入山》《逢山开路》《放弥六合》《雪夜访戴》《直造竹所》《退闲式步》《鸢飞泪天》《羝羊触藩》《触目惊心》《兴戎出好》《凿壁偷光》《黾勉同心》《匹马平胡》《盐车困骥》《吕帅鹰扬》，以及《鸿门宴》《火烧连营》，每局皆附出典与典故。",
      },
      {
        q: "棋局的着法有经过验证吗？",
        a: "有。每局古谱树着法均经引擎逐手验证并配好对应变化；若走出古谱树外，内置浏览器引擎也会即时接手续弈。",
      },
      {
        q: "有哪些实用的对局与学习功能？",
        a: "支持一步“提示”、随时“悔棋”、收录各种踩坑结局的“陷阱图鉴”、逐手讲解的“复盘／看解说”，以及可分棋局较劲的“全球排行榜”。",
      },
      {
        q: "每一局的过关目标都一样吗？",
        a: "不同。标示“红先和”的局守住和棋即破局；“红先胜”必须将死黑方；“红先黑胜”则挑战在绝境中能撑几回合，撑越久排名越前。",
      },
      {
        q: "除了残局，可以从开局下一整盘吗？",
        a: "可以！进入“江湖对弈”模式即可执红先走、从开局下完整盘，提供“初入江湖”“小有名气”“古谱高手”三种难度。",
      },
    ],
  },
  en: {
    siteName: "Gupu Yisha",
    homeTitle: "Gupu Yisha | Free Online Xiangqi Classic Endgames & Jianghu Puzzles",
    duiyiTitle: "Free-Play Match · Gupu Yisha",
    utilQa: "FAQ",
    utilFeedback: "Feedback",
    utilLangLabel: "Switch language",
    dianguBtn: "Lore",
    shareFriend: "Share",
    watchPuzzleVideo: "Watch Video Guide",
    watchChannel: "YouTube Channel",
    watchListVideo: "Video Guide",
    followIg: "Instagram",
    btnUndo: "Undo",
    btnReset: "Restart",
    btnHint: "Hint",
    btnHintBusy: "Thinking…",
    btnSfx: "Sound",
    reviewOpen: "Review & Analysis",
    reviewEyebrow: "Review · Move Notes",
    reviewExit: "Back to Game",
    rvFirst: "Start",
    rvPrev: "Prev",
    rvPlay: "Play",
    rvNext: "Next",
    rvFlip: "Flip",
    rulesOpen: "Rules",
    purityPure: "Pure Run",
    codexOpen: "Trap Codex",
    localRecordTitle: "Local Stats",
    globalBoardTitle: "Global Leaderboard",
    globalBoardScope: "Players worldwide",
    recentTitle: "Recent Runs",
    recentScope: "Latest results",
    librarySummary: "Puzzle Library · Switch Endgame",
    statsFoldLabel: "Local Stats · Global Leaderboard · Recent Challenges (Tap to view)",
    statsFoldOpen: "Open",
    statsFoldClose: "Close",
    cardPlaying: "Playing",
    cardPlay: "Play",
    cardComingTitle: "Street Traps Series",
    cardComingSub: "Beginner Mates",
    cardComingTag: "Coming Soon",
    duiyiKicker: "Full-Game Mode",
    duiyiEntryTitle: "Free-Play Match · Full Opening to Mate",
    duiyiEntrySub: "Play Red first across 3 levels: Novice · Rising · Master",
    duiyiEntryCta: "Play Full Game →",
    followTitle: "Follow Gupu Yisha",
    followNote: "Weekly classic Xiangqi endgame breakdowns & shorts",
    scrollHintIndex: "Scroll down for more classic puzzles",
    scrollHintDuiyi: "Scroll down for stats & leaderboard",
    creditsLine: "Produced by Ray　|　Built by Koko",
    rulesTitle: "Xiangqi Puzzle Rules",
    close: "Close",
    rulesItems: [
      ["Winning", "Checkmate Black's General or leave Black with no legal move (stalemate counts as a win in Xiangqi)."],
      ["Perpetual Check", "Under Asian Xiangqi rules, perpetual check is forbidden. Repeating a position with continuous checks loses on the 3rd repetition (warning on the 2nd)."],
      ["Ordinary Repetition", "Non-checking repetitions are a draw (2nd time inside a drawing loop; 3rd time off-tree)."],
      ["Long Game", "Off-tree games reaching 80 Red moves without a decisive result are adjudicated a draw."],
      ["Red to Draw", "Puzzles marked 'Red to Draw' (Four Great Endgames, Eight Great Puzzles) are cleared by holding the draw."],
      ["Red to Win", "Puzzles marked 'Red to Win' (Open Window, Spur the Horse, Victory with Back to the Water, Falling Flowers and Flowing Water) require checkmate—a draw does not clear."],
      ["Red to Survive", "In 'Red to Survive' puzzles (Feast at Hong Gate, Burning Camps), engine verification shows Black wins best play; survive as many rounds as you can."],
    ],
    nickTitle: "Set Your Player Name",
    nickNote: "Optional. Leave blank to play as Guest. Name and region appear on the leaderboard.",
    regionLabel: "Region",
    regionPh: "Region (up to 6 chars, optional)",
    nickLabel: "Nickname",
    nickPh: "Guest",
    nickStart: "Enter Board",
    nickSkip: "Play as Guest",
    codexTitle: "Trap Encyclopedia",
    resultEyebrow: "Gupu Yisha · Result",
    resultNext: "Next Puzzle →",
    copyTaunt: "Share Result",
    rematch: "Play Again",
    resultCodex: "View Trap Codex",
    aboutTitle: "About Gupu Yisha",
    aboutP1: "Gupu Yisha is a free, no-install browser game for classic Chinese chess (Xiangqi) endgames. It features 44 Ming-Qing and Jianghu puzzles—including Seven Stars Gathering, Earthworm Tames the Dragon, Wild Horse Ploughs the Field, and Solitary Journey—each with historical lore and engine-verified move trees.",
    aboutP2Prefix: "Want to play a full game from the opening? Try ",
    aboutP2Link: "Free-Play Match",
    aboutP2Suffix: ".",
    aboutFaqHeading: "Frequently Asked Questions",
    duiyiH1: "Free-Play Match",
    duiyiSub: "Full Xiangqi Game · You Play Red",
    duiyiBack: "← Classic Puzzles",
    duiyiLevels: {
      easy: { name: "Novice", blurb: "Black often misses tactics—great for learning the pieces (Chariot, Cannon, Horse, Advisor, Elephant, General, Soldier)." },
      mid: { name: "Rising", blurb: "Spots obvious blunders, with occasional inaccuracies." },
      hard: { name: "Master", blurb: "Full-strength engine thinking ~1 second per move." },
    },
    duiyiStatusStart: "Red to move: tap any Red piece to start",
    duiyiStatusThink: "Black is thinking…",
    duiyiMyStatsTitle: "My Stats",
    duiyiBoardTitle: "Match Leaderboard",
    duiyiAgain: "Play Again",
    duiyiCopy: "Copy Result",
    duiyiNextLevel: "Try Next Level",
    duiyiViewBoard: "View Board",
    duiyiHome: "Classic Puzzles",
    duiyiClaimBtn: "Post to Board",
    qaModalTitle: "Frequently Asked Questions",
    qaModalSub: "Everything about Gupu Yisha puzzles, rules, and features",
    qaToFeedback: "Have a move question or suggestion? Open Feedback →",
    fbModalTitle: "Player Feedback & Replies",
    fbModalSub: "No signup needed. Share move questions, suggestions, bug reports, or puzzle requests—we reply right here.",
    fbTabQa: "FAQ",
    fbTabBoard: "Feedback & Replies",
    fbNickLabel: "Nickname (optional)",
    fbNickPh: "Guest",
    fbCatLabel: "Category",
    fbPuzzleLabel: "Related Puzzle (optional)",
    fbMsgLabel: "Message (5–500 chars)",
    fbMsgPh: "Share a tricky position, suggestion, bug report, or a classic puzzle you want added…",
    fbSubmit: "Post Message",
    fbSubmitting: "Posting…",
    fbListTitle: "Recent Messages & Official Replies",
    fbEmpty: "No messages yet. Be the first to leave a note!",
    fbLoading: "Loading messages…",
    fbOfficialReply: "Official Reply",
    fbSuccess: "Posted! Thanks for your note—we check regularly and will reply here.",
    fbSuccessLocal: "Saved in local preview mode (will sync to the live database once released).",
    fbErrShort: "Please enter at least 5 characters.",
    fbErrRate: "Too many posts in a short time. Please try again in a few minutes.",
    fbErrNet: "Could not reach the server. Please try again later.",
    fbCategories: {
      move_discussion: "Move Discussion",
      suggestion: "Suggestion",
      bug_report: "Bug Report",
      puzzle_request: "Puzzle Request",
    },
    fbScopeGeneral: "General Site",
    fbScopeDuiyi: "Free-Play Match",
    faq: [
      {
        q: "Is Gupu Yisha free? Do I need to download or sign up?",
        a: "Completely free, no download or installation, and no registration required. Open it directly in any mobile or desktop browser.",
      },
      {
        q: "Which classic Xiangqi puzzles are included?",
        a: "44 classic Ming-Qing and Jianghu endgames: the Four Great Endgames (Seven Stars Gathering, Earthworm Tames the Dragon, Wild Horse Ploughs the Field, Solitary Journey), Three of the Eight Great Puzzles (Twin Wolf Pass, Lesser Eastern Campaign, Grand Western Campaign), 19 Ming mates from Shiqing Yaqu (Open Window Inviting the Moon, Spur the Horse Into the Citadel, Victory with Back to the Water, Falling Flowers and Flowing Water, Repairing the Gallery Road, Jiang Ziya Fishing at Wei River, Toppling the Enemy Realm, Garrison at Xiliu Camp, Fierce as Raging Fire, Utmost Loyalty to the Country, Peerless Front and Rear, Mice Vying for the Burrow, Bian He's Three Offerings, Three Visits to Zhuge Liang, Three Provocations of Zhou Yu, Crossing the River on Horseback, Tigers Vying for Prey, Acting on One's Own Course, Waiting at the Golden Gate), plus Feast at Hong Gate and Burning the Connected Camps—each with historical lore.",
      },
      {
        q: "Are the move lines verified?",
        a: "Yes. Every precomputed move tree is verified move-by-move by a chess engine, and if you leave the book lines an in-browser engine takes over seamlessly.",
      },
      {
        q: "What study and gameplay tools are built in?",
        a: "One-tap Hints, Undo, a Trap Encyclopedia tracking classic pitfalls you trigger, step-by-step Post-Game Review, and per-puzzle Global Leaderboards.",
      },
      {
        q: "Do all puzzles share the same goal?",
        a: "No. 'Red to Draw' puzzles clear when you hold a draw; 'Red to Win' puzzles require checkmate; 'Red to Survive' puzzles rank how many rounds you last against a forced loss.",
      },
      {
        q: "Can I play a full game of Xiangqi from the opening?",
        a: "Yes! Open Free-Play Match to play Red from the starting position across 3 difficulty levels: Novice, Rising, and Master.",
      },
    ],
  },
  vi: {
    siteName: "Cổ Phổ Nhất Sát",
    homeTitle: "Cổ Phổ Nhất Sát | Chơi Cờ Tướng & Cờ Thế Cổ Phổ Trực Tuyến Miễn Phí",
    duiyiTitle: "Đấu Tự Do · Cổ Phổ Nhất Sát",
    utilQa: "Hỏi đáp",
    utilFeedback: "Góp ý",
    utilLangLabel: "Đổi ngôn ngữ",
    dianguBtn: "Điển tích",
    shareFriend: "Chia sẻ",
    watchPuzzleVideo: "Xem video giải thế",
    watchChannel: "Kênh YouTube",
    watchListVideo: "Xem giải thế",
    followIg: "Instagram",
    btnUndo: "Đi lại",
    btnReset: "Chơi lại",
    btnHint: "Gợi ý",
    btnHintBusy: "Đang tính…",
    btnSfx: "Âm thanh",
    reviewOpen: "Xem lại ván cờ",
    reviewEyebrow: "Xem lại · Phân tích nước đi",
    reviewExit: "Quay lại bàn cờ",
    rvFirst: "Đầu ván",
    rvPrev: "Lùi",
    rvPlay: "Phát",
    rvNext: "Tiếp",
    rvFlip: "Xoay bàn",
    rulesOpen: "Luật chơi",
    purityPure: "Thuần thực lực",
    codexOpen: "Bẫy sát cục",
    localRecordTitle: "Thành tích máy",
    globalBoardTitle: "Bảng xếp hạng",
    globalBoardScope: "Kỳ thủ khắp nơi tranh tài",
    recentTitle: "Ván đấu gần đây",
    recentScope: "Cập nhật mới nhất",
    librarySummary: "Kho cờ thế cổ phổ · Chọn thế cờ",
    statsFoldLabel: "Thành tích máy · Bảng xếp hạng toàn cầu · Ván gần đây (Chạm để xem)",
    statsFoldOpen: "Mở",
    statsFoldClose: "Thu gọn",
    cardPlaying: "Đang chơi",
    cardPlay: "Thử sức",
    cardComingTitle: "Loạt thế bẫy đường phố",
    cardComingSub: "Sát chiêu nhập môn",
    cardComingTag: "Sắp mở",
    duiyiKicker: "Chế độ đấu đủ ván",
    duiyiEntryTitle: "Đấu tự do · Chơi trọn ván cờ tướng",
    duiyiEntrySub: "Bạn cầm Đỏ đi trước, 3 cấp độ: Nhập Môn · Thành Danh · Cao Thủ Cổ Phổ",
    duiyiEntryCta: "Vào đấu ngay →",
    followTitle: "Theo dõi Cổ Phổ Nhất Sát",
    followNote: "Giải thế cờ tàn cổ phổ & video ngắn hằng tuần",
    scrollHintIndex: "Kéo xuống để chọn thêm cờ thế cổ phổ",
    scrollHintDuiyi: "Kéo xuống xem thành tích & bảng xếp hạng",
    creditsLine: "Giám chế: Ray　|　Thực hiện: Koko",
    rulesTitle: "Luật chơi Cờ thế",
    close: "Đóng",
    rulesItems: [
      ["Điều kiện thắng", "Chiếu bí Tướng đen hoặc làm Đen hết nước đi hợp lệ (bị khốn bí trong cờ tướng tính thua)."],
      ["Cấm trường chiếu", "Theo luật cờ tướng châu Á, bên nào chiếu liên tục gây lặp hình cờ mà không đổi nước sẽ bị xử thua ở lần lặp thứ 3 (nhắc ở lần 2)."],
      ["Lặp hình cờ thường", "Lặp hình không kèm trường chiếu tính hòa (lần 2 trong vòng hòa cổ phổ; lần 3 ngoài cây biến)."],
      ["Ván dài", "Ngoài cây biến cổ phổ, đi đủ 80 nước Đỏ chưa phân thắng bại sẽ xử hòa."],
      ["Đỏ đi trước hòa", "Các thế cờ hòa (Tứ đại cờ thế, Bát đại bài cục) chỉ cần đỡ hòa đúng chuẩn là phá giải thành công."],
      ["Đỏ đi trước thắng", "Các thế sát cục (Khai Song Yêu Nguyệt, Sách Mã Nhập Thành, Bối Thủy Chiến Thắng, Lạc Hoa Lưu Thủy) bắt buộc chiếu bí Đen, hòa không tính qua màn."],
      ["Đỏ đi trước đen thắng", "Các thế tuyệt cảnh (Hồng Môn Yến, Hỏa Thiêu Liên Doanh) thử thách xem bạn trụ được bao nhiêu hiệp; trụ càng lâu xếp hạng càng cao."],
    ],
    nickTitle: "Đặt danh xưng kỳ thủ",
    nickNote: "Không bắt buộc. Để trống sẽ vào bàn với tên Kỳ thủ ẩn danh. Tên và khu vực hiển thị trên bảng xếp hạng.",
    regionLabel: "Khu vực",
    regionPh: "Nhập khu vực (tối đa 6 ký tự)",
    nickLabel: "Biệt danh",
    nickPh: "Kỳ thủ ẩn danh",
    nickStart: "Vào bàn cờ",
    nickSkip: "Chơi ẩn danh",
    codexTitle: "Từ điển Bẫy sát cục",
    resultEyebrow: "Cổ Phổ Nhất Sát · Kết quả",
    resultNext: "Thế tiếp theo →",
    copyTaunt: "Chia sẻ",
    rematch: "Chơi lại",
    resultCodex: "Xem Bẫy sát cục",
    aboutTitle: "Giới thiệu Cổ Phổ Nhất Sát",
    aboutP1: "Cổ Phổ Nhất Sát là trò chơi cờ tướng & cờ thế cổ phổ trực tuyến miễn phí, không cần tải hay cài đặt. Quy tụ 44 thế cờ kinh điển đời Minh–Thanh và giang hồ như Thất Tinh Tụ Hội, Khâu Dẫn Hàng Long, Dã Mã Thao Điền, Thiên Lý Độc Hành, kèm điển tích lịch sử và biến hóa được kiểm chứng từng nước bằng công cụ tính cờ.",
    aboutP2Prefix: "Muốn chơi trọn một ván từ khai cuộc? Hãy thử chế độ ",
    aboutP2Link: "Đấu tự do",
    aboutP2Suffix: ".",
    aboutFaqHeading: "Câu hỏi thường gặp",
    duiyiH1: "Đấu tự do",
    duiyiSub: "Cờ tướng trọn ván · Bạn cầm Đỏ đi trước",
    duiyiBack: "← Cờ thế cổ phổ",
    duiyiLevels: {
      easy: { name: "Nhập Môn", blurb: "Đen hay bỏ sót nước và dễ mất quân (Xe, Pháo, Mã, Sĩ, Tượng, Tướng, Tốt), hợp người mới tập chơi." },
      mid: { name: "Thành Danh", blurb: "Biết bắt lỗi rõ rệt, thỉnh thoảng đi nước mềm." },
      hard: { name: "Cao Thủ Cổ Phổ", blurb: "Công cụ tính hết sức, khoảng 1 giây mỗi nước." },
    },
    duiyiStatusStart: "Đỏ đi trước: chạm vào một quân Đỏ để bắt đầu",
    duiyiStatusThink: "Đen đang suy nghĩ…",
    duiyiMyStatsTitle: "Thành tích của tôi",
    duiyiBoardTitle: "Bảng xếp hạng Đấu tự do",
    duiyiAgain: "Chơi ván mới",
    duiyiCopy: "Sao chép chiến tích",
    duiyiNextLevel: "Thử cấp cao hơn",
    duiyiViewBoard: "Xem bàn cờ",
    duiyiHome: "Về Cờ thế cổ phổ",
    duiyiClaimBtn: "Ghi danh bảng vàng",
    qaModalTitle: "Câu hỏi thường gặp (Q&A)",
    qaModalSub: "Thông tin về luật chơi, kho cờ thế và tính năng của Cổ Phổ Nhất Sát",
    qaToFeedback: "Có thắc mắc về nước đi hoặc góp ý? Vào mục Góp ý kỳ thủ →",
    fbModalTitle: "Góp ý & Phản hồi kỳ thủ",
    fbModalSub: "Không cần đăng ký. Hãy gửi thảo luận nước cờ, góp ý, báo lỗi hoặc đề xuất thế cờ mới—chúng tôi sẽ phản hồi trực tiếp tại đây.",
    fbTabQa: "Hỏi đáp Q&A",
    fbTabBoard: "Góp ý & Phản hồi",
    fbNickLabel: "Tên hiển thị (tùy chọn)",
    fbNickPh: "Kỳ thủ ẩn danh",
    fbCatLabel: "Chủ đề",
    fbPuzzleLabel: "Thế cờ liên quan (tùy chọn)",
    fbMsgLabel: "Nội dung (5–500 ký tự)",
    fbMsgPh: "Chia sẻ nước cờ bạn đang băn khoăn, góp ý tính năng, báo lỗi hoặc thế cờ bạn muốn thêm…",
    fbSubmit: "Gửi góp ý",
    fbSubmitting: "Đang gửi…",
    fbListTitle: "Góp ý gần đây & Phản hồi chính thức",
    fbEmpty: "Chưa có góp ý nào. Hãy là kỳ thủ đầu tiên chia sẻ nhé!",
    fbLoading: "Đang tải góp ý…",
    fbOfficialReply: "Phản hồi chính thức",
    fbSuccess: "Đã gửi góp ý! Cảm ơn bạn—chúng tôi sẽ kiểm tra và phản hồi sớm tại đây.",
    fbSuccessLocal: "Đã lưu ở chế độ xem trước cục bộ (sẽ đồng bộ cơ sở dữ liệu khi phát hành).",
    fbErrShort: "Vui lòng nhập ít nhất 5 ký tự.",
    fbErrRate: "Bạn gửi quá nhanh, vui lòng thử lại sau vài phút.",
    fbErrNet: "Tạm thời không kết nối được máy chủ, vui lòng thử lại sau.",
    fbCategories: {
      move_discussion: "Thảo luận nước cờ",
      suggestion: "Góp ý trò chơi",
      bug_report: "Báo lỗi",
      puzzle_request: "Đề xuất cờ thế",
    },
    fbScopeGeneral: "Toàn bộ trang web",
    fbScopeDuiyi: "Đấu tự do",
    faq: [
      {
        q: "Cổ Phổ Nhất Sát có miễn phí, cần tải hay đăng ký không?",
        a: "Hoàn toàn miễn phí, không cần tải ứng dụng và không cần đăng ký tài khoản. Mở trực tiếp trên trình duyệt điện thoại hoặc máy tính là chơi ngay.",
      },
      {
        q: "Trang hiện có những thế cờ cổ phổ nào?",
        a: "Hiện có 44 thế cờ kinh điển đời Minh–Thanh và giang hồ: Tứ đại cờ thế (Thất Tinh Tụ Hội, Khâu Dẫn Hàng Long, Dã Mã Thao Điền, Thiên Lý Độc Hành), 3 thế trong Bát đại bài cục (Pháo Đả Lưỡng Lang Quan, Tiểu Chinh Đông, Đại Chinh Tây), 19 thế sát cục Thích Tình Nhã Thú (Khai Song Yêu Nguyệt, Sách Mã Nhập Thành, Bối Thủy Chiến Thắng, Lạc Hoa Lưu Thủy, Minh Tu Sạn Đạo, Khương Công Điếu Vị, Lập Khuynh Địch Quốc, Tế Liễu Đồn Binh, Chiến Như Liệt Hỏa, Tinh Trung Báo Quốc, Tiền Hậu Tuyệt Luân, Quần Thử Tranh Huyệt, Tam Hiến Nguyệt Túc, Tam Thỉnh Gia Cát, Tam Khí Chu Du, Bằng Mã Độ Giang, Quần Hổ Tranh Xan, Kính Hành Tự Toại, Kim Môn Đãi Lậu), cùng Hồng Môn Yến và Hỏa Thiêu Liên Doanh—mỗi thế đều có điển tích rõ ràng.",
      },
      {
        q: "Các nước đi trong cờ thế có được kiểm chứng không?",
        a: "Có. Toàn bộ cây biến của từng thế cờ đều được kiểm chứng từng nước bằng công cụ tính cờ; nếu đi ra ngoài biến cổ phổ, công cụ tích hợp trên trình duyệt sẽ tiếp tục đối đáp.",
      },
      {
        q: "Có những tính năng hỗ trợ luyện cờ nào?",
        a: "Có nút Gợi ý nước hay, Đi lại bất cứ lúc nào, Từ điển Bẫy sát cục, chế độ Xem lại ván cờ kèm phân tích và Bảng xếp hạng riêng cho từng thế cờ.",
      },
      {
        q: "Mục tiêu của mỗi thế cờ có giống nhau không?",
        a: "Không. Thế 'Đỏ đi trước hòa' cần đỡ hòa chuẩn; 'Đỏ đi trước thắng' bắt buộc chiếu bí Đen; 'Đỏ đi trước đen thắng' thử thách bạn cầm cự càng nhiều hiệp càng tốt.",
      },
      {
        q: "Ngoài cờ thế, có thể chơi trọn ván cờ tướng không?",
        a: "Có! Chuyển sang chế độ Đấu tự do để cầm Đỏ đi trước từ khai cuộc với 3 cấp độ: Nhập Môn, Thành Danh và Cao Thủ Cổ Phổ.",
      },
    ],
  },
};

export function dict(lang = currentLang) {
  return UI_STRINGS[lang] || UI_STRINGS[DEFAULT_LANG];
}

export function puzzleText(slug, lang = currentLang) {
  const entry = PUZZLE_I18N[slug];
  if (!entry) return null;
  return entry[lang] || entry[DEFAULT_LANG];
}

function setText(id, val) {
  const el = typeof document !== "undefined" ? document.getElementById(id) : null;
  if (el && val != null) el.textContent = val;
}

function setSelectorText(sel, val) {
  const el = typeof document !== "undefined" ? document.querySelector(sel) : null;
  if (el && val != null) el.textContent = val;
}

/**
 * Apply current language to static + known DOM nodes on index.html or duiyi.html.
 * Dynamic game-state nodes (current puzzle title/diangu/cards, duiyi level blurb) are also refreshed here.
 */
export function applyPageI18n(ctx = {}) {
  if (typeof document === "undefined") return;
  applyHtmlLang();
  const d = dict();
  const isDuiyi = document.body && document.body.classList.contains("duiyi-page");

  // Brand tag & credits
  for (const el of document.querySelectorAll(".brand-tag")) el.textContent = d.siteName;
  setSelectorText(".site-credits .credits-line", d.creditsLine);
  setSelectorText("#share-friend .share-label", d.shareFriend);
  const sf = document.getElementById("share-friend");
  if (sf) sf.setAttribute("aria-label", d.shareFriend);

  if (isDuiyi) {
    document.title = d.duiyiTitle;
    setText("title", d.duiyiH1);
    setSelectorText(".dy-top .sub", d.duiyiSub);
    setSelectorText(".dy-back", d.duiyiBack);
    setSelectorText(".dy-back-spacer", d.duiyiBack);
    setSelectorText("#dy-undo .btn-label", d.btnUndo);
    setSelectorText("#dy-reset .btn-label", d.btnReset);
    setSelectorText("#dy-restart .btn-label", d.btnReset);
    const hl = document.getElementById("dy-hint-label");
    if (hl && hl.textContent !== d.btnHintBusy) hl.textContent = d.btnHint;
    setSelectorText("#dy-sfx .btn-label", d.btnSfx);
    setSelectorText("#dy-mute .btn-label", d.btnSfx);
    setSelectorText("#dy-mine .dy-panel-head h2", d.duiyiMyStatsTitle);
    setSelectorText("#dy-lb .dy-panel-head h2", d.duiyiBoardTitle);
    for (const lvl of ["easy", "mid", "hard"]) {
      const tab = document.querySelector('[data-lb="' + lvl + '"]');
      if (tab && d.duiyiLevels[lvl]) tab.textContent = d.duiyiLevels[lvl].name;
    }
    for (const lvl of ["easy", "mid", "hard"]) {
      const btn = document.querySelector(`[data-level="${lvl}"]`);
      if (btn && d.duiyiLevels[lvl]) btn.textContent = d.duiyiLevels[lvl].name;
    }
    const activeLvlBtn = document.querySelector('.dy-levels [aria-pressed="true"]');
    const activeLvl = ctx.duiyiLevel || (activeLvlBtn && activeLvlBtn.dataset.level) || "easy";
    if (d.duiyiLevels[activeLvl]) setText("dy-level-blurb", d.duiyiLevels[activeLvl].blurb);
    setSelectorText(".dy-my-head h2, #dy-my-title", d.duiyiMyStatsTitle);
    setSelectorText(".dy-board-head h2, #dy-board-title", d.duiyiBoardTitle);
    setText("dy-r-again", d.duiyiAgain);
    setText("dy-copy-btn", d.duiyiCopy);
    setText("dy-r-next", d.duiyiNextLevel);
    setText("dy-r-review", d.duiyiViewBoard);
    setSelectorText('[data-testid="dy-r-home"]', d.duiyiHome);
    setText("dy-claim-btn", d.duiyiClaimBtn);
    setSelectorText("#scroll-hint .scroll-hint-text", d.scrollHintDuiyi);
    return;
  }

  // index.html
  const activeCard = document.querySelector(".card.active[data-puzzle]");
  const slug = ctx.slug || (activeCard && activeCard.dataset.puzzle) || "qixing";
  const pt = puzzleText(slug);
  let bareSite = true;
  try { bareSite = !new URLSearchParams(location.search).has("puzzle"); } catch { /* ignore */ }
  document.title = bareSite ? d.homeTitle : (d.siteName + "｜" + (pt ? pt.title : ""));

  if (pt) {
    setText("title", pt.title);
    setText("subtitle", pt.sub);
    setText("goal", pt.goal);
    setText("diangu-source", pt.source);
    setText("diangu-story", pt.story);
    const board = document.getElementById("board");
    if (board) board.setAttribute("aria-label", pt.title);
  }

  // Diangu toggle button (preserve icons)
  const dt = document.getElementById("diangu-toggle");
  if (dt) {
    dt.textContent = "";
    const s1 = document.createElement("span");
    s1.setAttribute("aria-hidden", "true");
    s1.textContent = "❖";
    const s2 = document.createElement("span");
    s2.className = "diangu-caret";
    s2.setAttribute("aria-hidden", "true");
    s2.textContent = "▾";
    dt.append(s1, document.createTextNode(d.dianguBtn), s2);
  }

  // Video bar
  const mainYt = document.getElementById("main-yt");
  if (mainYt) mainYt.textContent = mainYt.dataset.exact === "1" ? d.watchPuzzleVideo : d.watchChannel;
  const mainIg = document.getElementById("main-ig");
  if (mainIg) {
    mainIg.textContent = "";
    const ic = document.createElement("span");
    ic.setAttribute("aria-hidden", "true");
    ic.textContent = "◎";
    mainIg.append(ic, document.createTextNode(d.followIg));
  }

  // Controls
  setSelectorText("#undo .btn-label", d.btnUndo);
  setSelectorText("#reset .btn-label", d.btnReset);
  setSelectorText("#hint .btn-label", d.btnHint);
  setSelectorText("#sfx .btn-label", d.btnSfx);

  // Review bar
  setText("review-open", d.reviewOpen);
  setSelectorText("#review .rv-eyebrow", d.reviewEyebrow);
  setText("rv-exit", d.reviewExit);
  setSelectorText("#rv-first .rv-label", d.rvFirst);
  setSelectorText("#rv-prev .rv-label", d.rvPrev);
  setSelectorText("#rv-play .rv-label", d.rvPlay);
  setSelectorText("#rv-next .rv-label", d.rvNext);
  setSelectorText("#rv-flip .rv-label", d.rvFlip);

  // Rules, status, side panels
  setText("rules-open", d.rulesOpen);
  const codexBtn = document.getElementById("codex-open");
  if (codexBtn && codexBtn.firstChild && codexBtn.firstChild.nodeType === 3) {
    codexBtn.firstChild.textContent = d.codexOpen + " ";
  }
  setSelectorText(".side .panel > h2:first-of-type", d.localRecordTitle);
  const gbt = document.getElementById("global-board-title");
  if (gbt && gbt.firstChild && gbt.firstChild.nodeType === 3) gbt.firstChild.textContent = d.globalBoardTitle;
  setText("global-board-scope", d.globalBoardScope);
  const rt = document.getElementById("recent-title");
  if (rt) {
    if (rt.firstChild && rt.firstChild.nodeType === 3) rt.firstChild.textContent = d.recentTitle;
    const rs = rt.querySelector(".global-scope");
    if (rs) rs.textContent = d.recentScope;
  }

  // Library cards
  // V5.18: the summary also holds the progress; only replace the title text.
  // V5.22: 戰績收合開關
  setSelectorText(".stats-fold-label", d.statsFoldLabel);
  setSelectorText(".stats-fold-open-hint", d.statsFoldOpen);
  setSelectorText(".stats-fold-close-hint", d.statsFoldClose);
  if (document.querySelector(".library > summary > .library-title")) setSelectorText(".library > summary > .library-title", d.librarySummary);
  else setSelectorText(".library > summary", d.librarySummary);
  for (const card of document.querySelectorAll(".card[data-puzzle]")) {
    const pSlug = card.dataset.puzzle;
    const info = puzzleText(pSlug);
    if (!info) continue;
    const h3 = card.querySelector("h3");
    if (h3) h3.textContent = info.title;
    const ps = card.querySelectorAll("p");
    if (ps[0]) ps[0].textContent = info.sub;
    const src = card.querySelector(".card-source");
    if (src) src.textContent = info.source;
    const sp = card.querySelector("span");
    if (sp) sp.textContent = card.classList.contains("active") ? d.cardPlaying : d.cardPlay;
  }
  for (const a of document.querySelectorAll("a.card-video[data-video-puzzle]")) {
    a.textContent = a.dataset.exact === "1" ? d.watchListVideo : d.watchChannel;
  }
  const lockedCard = document.querySelector(".card.locked");
  if (lockedCard) {
    const h3 = lockedCard.querySelector("h3");
    const p = lockedCard.querySelector("p");
    const sp = lockedCard.querySelector("span");
    if (h3) h3.textContent = d.cardComingTitle;
    if (p) p.textContent = d.cardComingSub;
    if (sp) sp.textContent = d.cardComingTag;
  }

  // Duiyi entry card
  setSelectorText(".mode-entry-kicker", d.duiyiKicker);
  setSelectorText(".mode-entry-title", d.duiyiEntryTitle);
  setSelectorText(".mode-entry-sub", d.duiyiEntrySub);
  setSelectorText(".mode-entry-cta", d.duiyiEntryCta);

  // Follow & scroll hint
  setText("follow-title", d.followTitle);
  setSelectorText(".follow-note", d.followNote);
  setSelectorText("#scroll-hint .scroll-hint-text", d.scrollHintIndex);

  // Nickname modal
  setSelectorText("#nick-modal .eyebrow", d.siteName);
  setSelectorText("#nick-modal h2", d.nickTitle);
  setSelectorText("#nick-modal .sheet-note", d.nickNote);
  setText("region-label", d.regionLabel);
  const regInput = document.getElementById("region-input");
  if (regInput) regInput.placeholder = d.regionPh;
  setText("nick-label", d.nickLabel);
  const nickInput = document.getElementById("nick-input");
  if (nickInput) nickInput.placeholder = d.nickPh;
  setText("nick-start", d.nickStart);
  setText("nick-skip", d.nickSkip);

  // Codex modal
  setSelectorText("#codex-modal .eyebrow", d.siteName);
  setText("codex-title", d.codexTitle);
  setText("codex-close", d.close);

  // Rules modal
  setSelectorText("#rules-modal .eyebrow", d.siteName);
  setText("rules-title", d.rulesTitle);
  setText("rules-close", d.close);
  const rulesList = document.querySelector("#rules-modal .rules-list");
  if (rulesList && Array.isArray(d.rulesItems)) {
    rulesList.textContent = "";
    for (const [lead, body] of d.rulesItems) {
      const li = document.createElement("li");
      const b = document.createElement("b");
      b.textContent = lead;
      li.append(b, document.createTextNode(": " + body));
      rulesList.appendChild(li);
    }
  }

  // Result modal
  setSelectorText("#result .eyebrow", d.resultEyebrow);
  setText("result-next", d.resultNext);
  setText("copy-taunt", d.copyTaunt);
  setText("rematch", d.rematch);
  setText("result-codex", d.resultCodex);

  // Page-bottom About & FAQ section
  const about = document.getElementById("about");
  if (about) {
    setText("about-title", d.aboutTitle);
    const ps = about.querySelectorAll(".about-card > p");
    if (ps[0]) ps[0].textContent = d.aboutP1;
    if (ps[1]) {
      ps[1].textContent = "";
      const a = document.createElement("a");
      a.href = "./duiyi.html";
      a.textContent = d.aboutP2Link;
      ps[1].append(document.createTextNode(d.aboutP2Prefix), a, document.createTextNode(d.aboutP2Suffix));
    }
    const h3 = about.querySelector("h3");
    if (h3) h3.textContent = d.aboutFaqHeading;
    const dl = about.querySelector("dl");
    if (dl && Array.isArray(d.faq)) {
      dl.textContent = "";
      for (const item of d.faq) {
        const dtEl = document.createElement("dt");
        dtEl.textContent = item.q;
        const ddEl = document.createElement("dd");
        ddEl.textContent = item.a;
        dl.append(dtEl, ddEl);
      }
    }
  }
}
