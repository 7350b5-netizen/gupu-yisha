/**
 * V5.24: 雙人即時開房約戰（大盤＋古譜殘局・房主風格同步・免登入匿名重連・旁觀觀戰・公開擂台與隨機配對）
 */
import { getTheme, setTheme, preloadThemeAssets, getPieceHref, hasPieceSet, THEMES } from "./themes.js?v=v5.25";
import { getLang, onLangChange } from "./i18n.js?v=v5.38";
import { GLYPH, Position, parseSq, pieceColor, sqName } from "./xiangqi.js";
import { playCapture, playCheck, playClick, playLoss, playWin } from "./sfx.js?v=v5.4";

const DEFAULT_PVP_ORIGIN = "https://gupu-yisha-pvp.7350b5.workers.dev";
const TOKEN_KEY = "gupu_pvp_token";
const NICK_KEY = "gupu_pvp_nick";

const PUZZLE_CATALOG = [
  { slug: "qixing",        "zh-TW": "七星聚會",   "zh-CN": "七星聚会",   en: "Seven Stars Gathering", vi: "Thất Tinh Tụ Hội" },
  { slug: "qiuyin",        "zh-TW": "蚯蚓降龍",   "zh-CN": "蚯蚓降龙",   en: "Earthworm Subdues Dragon", vi: "Khâu Dẫn Hàng Long" },
  { slug: "qianli",        "zh-TW": "千里獨行",   "zh-CN": "千里独行",   en: "Thousand-Li Solo", vi: "Thiên Lý Độc Hành" },
  { slug: "yema",          "zh-TW": "野馬操田",   "zh-CN": "野马操田",   en: "Wild Horse Ploughs Field", vi: "Dã Mã Thao Điền" },
  { slug: "kaichuang",     "zh-TW": "開窗邀月",   "zh-CN": "开窗邀月",   en: "Window Invites Moon", vi: "Khai Song Yêu Nguyệt" },
  { slug: "cema",          "zh-TW": "策馬入城",   "zh-CN": "策马入城",   en: "Spur Horse into City", vi: "Sách Mã Nhập Thành" },
  { slug: "beishui",       "zh-TW": "背水戰勝",   "zh-CN": "背水战胜",   en: "Victory Back to River", vi: "Bối Thủy Chiến Thắng" },
  { slug: "luohua",        "zh-TW": "落花流水",   "zh-CN": "落花流水",   en: "Falling Petals & Water", vi: "Lạc Hoa Lưu Thủy" },
  { slug: "mingxiu",       "zh-TW": "明修棧道",   "zh-CN": "明修栈道",   en: "Repairing Gallery Road", vi: "Minh Tu Sạn Đạo" },
  { slug: "jianggong",     "zh-TW": "姜公釣渭",   "zh-CN": "姜公钓渭",   en: "Jiang Ziya at Wei River", vi: "Khương Công Điếu Vị" },
  { slug: "liqing",        "zh-TW": "立傾敵國",   "zh-CN": "立倾敌国",   en: "Toppling Enemy Realm",   vi: "Lập Khuynh Địch Quốc" },
  { slug: "xiliu",         "zh-TW": "細柳屯兵",   "zh-CN": "细柳屯兵",   en: "Xiliu Camp Garrison",    vi: "Tế Liễu Đồn Binh" },
  { slug: "zhanru",        "zh-TW": "戰如烈火",   "zh-CN": "战如烈火",   en: "Fierce as Raging Fire",  vi: "Chiến Như Liệt Hỏa" },
  { slug: "jingzhong",     "zh-TW": "精忠報國",   "zh-CN": "精忠报国",   en: "Utmost Loyalty",         vi: "Tinh Trung Báo Quốc" },
  { slug: "qianhou",       "zh-TW": "前後絕倫",   "zh-CN": "前后绝伦",   en: "Peerless Front & Rear",  vi: "Tiền Hậu Tuyệt Luân" },
  { slug: "qunshu",        "zh-TW": "群鼠爭穴",   "zh-CN": "群鼠争穴",   en: "Mice Vying for Burrow",  vi: "Quần Thử Tranh Huyệt" },
  { slug: "sanxian",       "zh-TW": "三獻刖足",   "zh-CN": "三献刖足",   en: "Bian He's 3 Offerings",  vi: "Tam Hiến Nguyệt Túc" },
  { slug: "sanqing",       "zh-TW": "三請諸葛",   "zh-CN": "三请诸葛",   en: "Three Visits to Zhuge",  vi: "Tam Thỉnh Gia Cát" },
  { slug: "sanqi",          "zh-TW": "三氣周瑜",   "zh-CN": "三气周瑜",   en: "Three Provocations of Zhou Yu",  vi: "Tam Khí Chu Du" },
  { slug: "pingma",         "zh-TW": "憑馬渡江",   "zh-CN": "凭马渡江",   en: "Crossing the River on Horseback",  vi: "Bằng Mã Độ Giang" },
  { slug: "qunhu",          "zh-TW": "群虎爭餐",   "zh-CN": "群虎争餐",   en: "Tigers Vying for Prey",  vi: "Quần Hổ Tranh Xan" },
  { slug: "jingxing",       "zh-TW": "徑行自遂",   "zh-CN": "径行自遂",   en: "Acting on One's Own Course",  vi: "Kính Hành Tự Toại" },
  { slug: "jinmen",         "zh-TW": "金門待漏",   "zh-CN": "金门待漏",   en: "Waiting at the Golden Gate",  vi: "Kim Môn Đãi Lậu" },
  { slug: "weizhen",        "zh-TW": "威鎮四海",   "zh-CN": "威镇四海",   en: "Awe Across the Four Seas",  vi: "Uy Trấn Tứ Hải" },
  { slug: "menghu",         "zh-TW": "猛虎入山",   "zh-CN": "猛虎入山",   en: "Fierce Tiger Enters the Mountain",  vi: "Mãnh Hổ Nhập Sơn" },
  { slug: "fengshan",       "zh-TW": "逢山開路",   "zh-CN": "逢山开路",   en: "Carve a Path Through Every Mountain",  vi: "Phùng Sơn Khai Lộ" },
  { slug: "fangmi",         "zh-TW": "放彌六合",   "zh-CN": "放弥六合",   en: "Filling the Six Directions",  vi: "Phóng Di Lục Hợp" },
  { slug: "xueye",          "zh-TW": "雪夜訪戴",   "zh-CN": "雪夜访戴",   en: "Visiting Dai on a Snowy Night",  vi: "Tuyết Dạ Phóng Đái" },
  { slug: "zhizao",         "zh-TW": "直造竹所",   "zh-CN": "直造竹所",   en: "Straight to the Bamboo Grove",  vi: "Trực Tạo Trúc Sở" },
  { slug: "tuixian",        "zh-TW": "退閒式步",   "zh-CN": "退闲式步",   en: "Step Back to Set the Pace",  vi: "Thoái Nhàn Thức Bộ" },
  { slug: "yuanfei",        "zh-TW": "鳶飛淚天",   "zh-CN": "鸢飞泪天",   en: "Kite Soars Into the Sky",  vi: "Diên Phi Lệ Thiên" },
  { slug: "diyang",         "zh-TW": "羝羊觸藩",   "zh-CN": "羝羊触藩",   en: "Ram Caught in the Hedge",  vi: "Đê Dương Xúc Phiên" },
  { slug: "chumu",          "zh-TW": "觸目驚心",   "zh-CN": "触目惊心",   en: "Startling at First Sight",  vi: "Xúc Mục Kinh Tâm" },
  { slug: "xingrong",       "zh-TW": "興戎出好",   "zh-CN": "兴戎出好",   en: "War and Peace from the Mouth",  vi: "Hưng Nhung Xuất Hảo" },
  { slug: "zaobi",          "zh-TW": "鑿壁偷光",   "zh-CN": "凿壁偷光",   en: "Boring a Wall for Light",  vi: "Tạc Bích Thâu Quang" },
  { slug: "minmian",        "zh-TW": "黽勉同心",   "zh-CN": "黾勉同心",   en: "Striving with One Heart",  vi: "Mẫn Miễn Đồng Tâm" },
  { slug: "pima",           "zh-TW": "匹馬平胡",   "zh-CN": "匹马平胡",   en: "Lone Horse Pacifies the Frontier",  vi: "Thất Mã Bình Hồ" },
  { slug: "yanche",         "zh-TW": "鹽車困驥",   "zh-CN": "盐车困骥",   en: "Fine Steed Harnessed to a Salt Cart",  vi: "Diêm Xa Khốn Ký" },
  { slug: "lushuai",        "zh-TW": "呂帥鷹揚",   "zh-CN": "吕帅鹰扬",   en: "Lü Shang Soars Like an Eagle",  vi: "Lã Soái Ưng Dương" },
  { slug: "paoda",         "zh-TW": "炮打兩狼關", "zh-CN": "炮打两狼关", en: "Cannon at Twin-Wolf Pass", vi: "Pháo Đả Lưỡng Lang Quan" },
  { slug: "xiaozhengdong", "zh-TW": "小征東",     "zh-CN": "小征东",     en: "Little Eastern Campaign", vi: "Tiểu Chinh Đông" },
  { slug: "dazhengxi",     "zh-TW": "大征西",     "zh-CN": "大征西",     en: "Great Western Campaign", vi: "Đại Chinh Tây" },
  { slug: "hongmen",       "zh-TW": "鴻門宴",     "zh-CN": "鸿门宴",     en: "Feast at Hong Gate", vi: "Hồng Môn Yến" },
  { slug: "huoshao",       "zh-TW": "火燒連營",   "zh-CN": "火烧连营",   en: "Fire Across Linked Camps", vi: "Hỏa Thiêu Liên Doanh" },
];

const I18N = {
  "zh-TW": {
    title: "雙人即時開房約戰",
    sub: "免註冊登入・一鍵開房丟連結・房主決定棋盤風格",
    back: "返回",
    nickLabel: "江湖暱稱",
    nickPh: "輸入你的暱稱（例如：花蓮棋客）",
    defaultNick: "江湖棋客",
    createTitle: "開設新房間",
    modeLabel: "對戰模式",
    modeFull: "江湖全盤（大盤）",
    modePuzzle: "古譜殘局（44 局）",
    puzzleLabel: "選擇古譜殘局",
    timeLabel: "每步限時",
    sec: "秒",
    themeNote: "目前風格：",
    themeSyncNote: "對手與旁觀者進房自動同步",
    publicOpt: "公開至擂台大廳（讓陌生棋友可應戰／配對）",
    createBtn: "立即開房",
    creating: "開房中…",
    joinTitle: "輸入房號加入／隨機找對手",
    codePh: "輸入 4 碼房號（如 K7M9）",
    joinBtn: "加入",
    quickMatchBtn: "🎲 隨機找對手",
    qmSearching: (s) => `正在尋找在線空房… 剩餘 ${s} 秒`,
    qmCancel: "取消配對",
    qmTimeout: "目前 15 秒內沒有等到公開空房，可直接開房丟連結約戰，或先打 AI 練手：",
    qmCreateLink: "開房丟連結",
    qmPlayAi: "改打 AI",
    lobbyTitle: "公開擂台大廳",
    refresh: "重新整理",
    lobbyEmpty: "目前沒有等待中的公開房間，歡迎第一個擺擂台！",
    acceptBtn: "應戰",
    roomTag: "房號",
    modeFullShort: "大盤",
    modePuzzleShort: "殘局",
    styleTag: "風格",
    spectators: (n) => `👁 旁觀 ${n}`,
    copyInvite: "複製約戰連結",
    leave: "離開房間",
    waitingTitle: "等待對手加入中…",
    waitingSub: "把房號或約戰連結貼到 IG 留言區／論壇，第一位點進來的棋友直接入座黑方開戰！",
    copyInviteFull: "複製約戰邀請文案",
    copied: "已複製！",
    specBanner: "👁 你正在旁觀本局即時對戰",
    flipView: "翻轉視角",
    redSide: "紅",
    blackSide: "黑",
    waitingSeat: "等待對手入座…",
    youTag: "（你）",
    checkBadge: "將軍！",
    drawBtn: "提和",
    resignBtn: "認輸",
    resignConfirm: "確定認輸？再點一次確認",
    drawOfferedByYou: "已向對手提和，等待回應…",
    drawOfferedToYou: "對手向你提和，是否同意和棋？",
    acceptDraw: "同意和棋",
    declineDraw: "拒絕",
    rematchBtn: "再來一局（互換先後手）",
    rematchWaiting: "已送出再戰邀請，等待對手同意…",
    rematchInvited: "對手邀請再來一局（將互換紅黑）！",
    backLobby: "返回約戰大廳",
    movesEmpty: "尚未行棋（紅先黑後）",
    resRedWin: "紅方勝！",
    resBlackWin: "黑方勝！",
    resDraw: "雙方和棋！",
    reasons: {
      checkmate: "絕殺將死",
      stalemate: "困斃判勝",
      resign: "對手認輸",
      timeout: "對手超時判負",
      disconnect_timeout: "對手斷線逾時判負",
      draw_agreed: "雙方協議和棋",
    },
    errRoomNotFound: "找不到這個房號，請確認是否輸入正確。",
    errConn: "連線中斷，正在嘗試自動重連…",
    reconnected: "已重新連回對局！",
    inviteTemplate: (code, modeText, url) =>
      `⚔️《古譜一殺》線上象棋開房約戰（${modeText}）！\n房號：${code}\n點連結直接入座開下（免下載免登入）：\n${url}`,
  },
  "zh-CN": {
    title: "双人即时开房约战",
    sub: "免注册登录・一键开房丢链接・房主决定棋盘风格",
    back: "返回",
    nickLabel: "江湖昵称",
    nickPh: "输入你的昵称",
    defaultNick: "江湖棋客",
    createTitle: "开设新房间",
    modeLabel: "对战模式",
    modeFull: "江湖全盘（大盘）",
    modePuzzle: "古谱残局（44 局）",
    puzzleLabel: "选择古谱残局",
    timeLabel: "每步限时",
    sec: "秒",
    themeNote: "当前风格：",
    themeSyncNote: "对手与旁观者进房自动同步",
    publicOpt: "公开至擂台大厅（让陌生棋友可应战／匹配）",
    createBtn: "立即开房",
    creating: "开房中…",
    joinTitle: "输入房号加入／随机找对手",
    codePh: "输入 4 位房号（如 K7M9）",
    joinBtn: "加入",
    quickMatchBtn: "🎲 随机找对手",
    qmSearching: (s) => `正在寻找在线空房… 剩余 ${s} 秒`,
    qmCancel: "取消匹配",
    qmTimeout: "15 秒内未等到公开空房，可直接开房发链接约战，或先打 AI 练手：",
    qmCreateLink: "开房发链接",
    qmPlayAi: "改打 AI",
    lobbyTitle: "公开擂台大厅",
    refresh: "刷新",
    lobbyEmpty: "目前没有等待中的公开房间，欢迎第一个摆擂台！",
    acceptBtn: "应战",
    roomTag: "房号",
    modeFullShort: "大盘",
    modePuzzleShort: "残局",
    styleTag: "风格",
    spectators: (n) => `👁 旁观 ${n}`,
    copyInvite: "复制约战链接",
    leave: "离开房间",
    waitingTitle: "等待对手加入中…",
    waitingSub: "把房号或链接贴到评论区／群聊，第一位点进来的棋友直接入座黑方开战！",
    copyInviteFull: "复制约战邀请文案",
    copied: "已复制！",
    specBanner: "👁 你正在旁观本局即时对战",
    flipView: "翻转视角",
    redSide: "红",
    blackSide: "黑",
    waitingSeat: "等待对手入座…",
    youTag: "（你）",
    checkBadge: "将军！",
    drawBtn: "提和",
    resignBtn: "认输",
    resignConfirm: "确定认输？再点一次确认",
    drawOfferedByYou: "已向对手提和，等待回应…",
    drawOfferedToYou: "对手向你提和，是否同意和棋？",
    acceptDraw: "同意和棋",
    declineDraw: "拒绝",
    rematchBtn: "再来一局（互换先后手）",
    rematchWaiting: "已发出再战邀请，等待对手同意…",
    rematchInvited: "对手邀请再来一局（将互换红黑）！",
    backLobby: "返回约战大厅",
    movesEmpty: "尚未行棋（红先黑后）",
    resRedWin: "红方胜！",
    resBlackWin: "黑方胜！",
    resDraw: "双方和棋！",
    reasons: {
      checkmate: "绝杀将死",
      stalemate: "困毙判胜",
      resign: "对手认输",
      timeout: "对手超时判负",
      disconnect_timeout: "对手断线超时判负",
      draw_agreed: "双方协议和棋",
    },
    errRoomNotFound: "找不到该房号，请确认输入是否正确。",
    errConn: "连接中断，正在尝试自动重连…",
    reconnected: "已重新连回对局！",
    inviteTemplate: (code, modeText, url) =>
      `⚔️《古谱一杀》在线象棋开房约战（${modeText}）！\n房号：${code}\n点链接直接入座开下（免下载免登录）：\n${url}`,
  },
  en: {
    title: "Live 2-Player PvP Room",
    sub: "No sign-up · Share a room link · Host picks board style",
    back: "Back",
    nickLabel: "Nickname",
    nickPh: "Enter your nickname",
    defaultNick: "Guest Player",
    createTitle: "Create a Room",
    modeLabel: "Battle Mode",
    modeFull: "Full Board",
    modePuzzle: "Classic Endgame (44)",
    puzzleLabel: "Choose Endgame",
    timeLabel: "Time per Move",
    sec: "s",
    themeNote: "Host style: ",
    themeSyncNote: "Auto-synced for opponent & spectators",
    publicOpt: "List in Public Lobby (open for challengers / Quick Match)",
    createBtn: "Create Room",
    creating: "Creating…",
    joinTitle: "Join by Code / Quick Match",
    codePh: "4-char code (e.g. K7M9)",
    joinBtn: "Join",
    quickMatchBtn: "🎲 Quick Match",
    qmSearching: (s) => `Searching for an open room… ${s}s left`,
    qmCancel: "Cancel",
    qmTimeout: "No open human room found within 15s. Create a room link or play AI:",
    qmCreateLink: "Create & Share Link",
    qmPlayAi: "Play AI Instead",
    lobbyTitle: "Public Lobby",
    refresh: "Refresh",
    lobbyEmpty: "No open public rooms right now. Start one!",
    acceptBtn: "Challenge",
    roomTag: "Room",
    modeFullShort: "Full",
    modePuzzleShort: "Endgame",
    styleTag: "Style",
    spectators: (n) => `👁 Watching ${n}`,
    copyInvite: "Copy Link",
    leave: "Leave",
    waitingTitle: "Waiting for opponent…",
    waitingSub: "Share this room code or link. The first visitor takes Black and starts immediately!",
    copyInviteFull: "Copy Invite Message",
    copied: "Copied!",
    specBanner: "👁 You are spectating this live match",
    flipView: "Flip Board",
    redSide: "Red",
    blackSide: "Blk",
    waitingSeat: "Waiting for opponent…",
    youTag: " (You)",
    checkBadge: "CHECK!",
    drawBtn: "Offer Draw",
    resignBtn: "Resign",
    resignConfirm: "Tap again to resign",
    drawOfferedByYou: "Draw offered — waiting for response…",
    drawOfferedToYou: "Opponent offers a draw. Accept?",
    acceptDraw: "Accept Draw",
    declineDraw: "Decline",
    rematchBtn: "Rematch (Swap Sides)",
    rematchWaiting: "Rematch requested — waiting for opponent…",
    rematchInvited: "Opponent wants a rematch (sides swap)!",
    backLobby: "Back to Lobby",
    movesEmpty: "No moves yet (Red moves first)",
    resRedWin: "Red Wins!",
    resBlackWin: "Black Wins!",
    resDraw: "Draw!",
    reasons: {
      checkmate: "Checkmate",
      stalemate: "Stalemate",
      resign: "Resignation",
      timeout: "Time forfeit",
      disconnect_timeout: "Disconnect forfeit",
      draw_agreed: "Draw agreed",
    },
    errRoomNotFound: "Room not found. Please check the code.",
    errConn: "Connection lost — reconnecting…",
    reconnected: "Reconnected!",
    inviteTemplate: (code, modeText, url) =>
      `⚔️ Live Xiangqi PvP Match (${modeText})!\nRoom: ${code}\nTap to play instantly (no login):\n${url}`,
  },
  vi: {
    title: "Tạo Phòng Đấu 2 Người",
    sub: "Không cần đăng nhập · Gửi link vào đánh ngay · Chủ phòng chọn giao diện",
    back: "Quay lại",
    nickLabel: "Biệt danh",
    nickPh: "Nhập biệt danh của bạn",
    defaultNick: "Kỳ thủ ẩn danh",
    createTitle: "Tạo phòng mới",
    modeLabel: "Chế độ đấu",
    modeFull: "Toàn bàn",
    modePuzzle: "Cờ thế cổ (44 ván)",
    puzzleLabel: "Chọn cờ thế",
    timeLabel: "Giới hạn mỗi nước",
    sec: "giây",
    themeNote: "Giao diện: ",
    themeSyncNote: "Tự đồng bộ cho đối thủ & khán giả",
    publicOpt: "Công khai ở sảnh đấu (cho phép ghép nhanh)",
    createBtn: "Tạo phòng ngay",
    creating: "Đang tạo…",
    joinTitle: "Nhập mã phòng / Ghép ngẫu nhiên",
    codePh: "Mã 4 ký tự (VD: K7M9)",
    joinBtn: "Vào",
    quickMatchBtn: "🎲 Tìm đối thủ ngẫu nhiên",
    qmSearching: (s) => `Đang tìm phòng trống… còn ${s}s`,
    qmCancel: "Hủy",
    qmTimeout: "Không thấy phòng công khai trong 15 giây. Tạo phòng gửi link hoặc đấu AI:",
    qmCreateLink: "Tạo phòng gửi link",
    qmPlayAi: "Đấu với AI",
    lobbyTitle: "Sảnh đấu công khai",
    refresh: "Làm mới",
    lobbyEmpty: "Chưa có phòng công khai nào. Hãy tạo phòng đầu tiên!",
    acceptBtn: "Khiêu chiến",
    roomTag: "Phòng",
    modeFullShort: "Toàn bàn",
    modePuzzleShort: "Cờ thế",
    styleTag: "Giao diện",
    spectators: (n) => `👁 Xem ${n}`,
    copyInvite: "Chép link",
    leave: "Rời phòng",
    waitingTitle: "Đang chờ đối thủ…",
    waitingSub: "Gửi mã phòng hoặc link cho bạn bè. Người đầu tiên vào sẽ cầm quân Đen đấu ngay!",
    copyInviteFull: "Chép lời mời",
    copied: "Đã chép!",
    specBanner: "👁 Bạn đang xem trực tiếp ván đấu",
    flipView: "Xoay bàn cờ",
    redSide: "Đỏ",
    blackSide: "Đen",
    waitingSeat: "Đang chờ đối thủ…",
    youTag: " (Bạn)",
    checkBadge: "CHIẾU!",
    drawBtn: "Cầu hòa",
    resignBtn: "Xin thua",
    resignConfirm: "Nhấn lại để xác nhận thua",
    drawOfferedByYou: "Đã gửi lời cầu hòa…",
    drawOfferedToYou: "Đối thủ muốn cầu hòa. Đồng ý?",
    acceptDraw: "Đồng ý hòa",
    declineDraw: "Từ chối",
    rematchBtn: "Đấu lại (Đổi bên)",
    rematchWaiting: "Đã gửi lời mời đấu lại…",
    rematchInvited: "Đối thủ mời đấu lại (đổi Đỏ/Đen)!",
    backLobby: "Về sảnh đấu",
    movesEmpty: "Chưa có nước đi (Đỏ đi trước)",
    resRedWin: "Đỏ thắng!",
    resBlackWin: "Đen thắng!",
    resDraw: "Hòa cờ!",
    reasons: {
      checkmate: "Chiếu bí",
      stalemate: "Hết nước đi",
      resign: "Đối thủ xin thua",
      timeout: "Hết giờ",
      disconnect_timeout: "Mất kết nối quá hạn",
      draw_agreed: "Thỏa thuận hòa",
    },
    errRoomNotFound: "Không tìm thấy phòng này.",
    errConn: "Mất kết nối — đang kết nối lại…",
    reconnected: "Đã kết nối lại!",
    inviteTemplate: (code, modeText, url) =>
      `⚔️ Đấu Cờ Tướng trực tuyến (${modeText})!\nMã phòng: ${code}\nNhấn link vào đánh ngay:\n${url}`,
  },
};

function t() {
  return I18N[getLang()] || I18N["zh-TW"];
}

function getApiBase() {
  try {
    const q = new URLSearchParams(location.search || "").get("pvp_api");
    if (q && /^https?:\/\//.test(q)) return q.replace(/\/$/, "");
  } catch {}
  return DEFAULT_PVP_ORIGIN;
}

function getWsBase() {
  return getApiBase().replace(/^http/, "ws");
}

function getOrCreateToken() {
  try {
    let tok = localStorage.getItem(TOKEN_KEY);
    if (tok && tok.length >= 6) return tok;
    tok = "p_" + (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Math.random().toString(36).slice(2) + Date.now().toString(36));
    localStorage.setItem(TOKEN_KEY, tok);
    return tok;
  } catch {
    return "p_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

function getSavedNick() {
  try {
    return localStorage.getItem(NICK_KEY) || "";
  } catch {
    return "";
  }
}

function saveNick(v) {
  try {
    localStorage.setItem(NICK_KEY, String(v || "").trim().slice(0, 18));
  } catch {}
}

function themeDisplayName(id) {
  const th = THEMES.find((x) => x.id === id);
  if (!th) return id;
  const lang = getLang();
  return (th.name && (th.name[lang] || th.name["zh-TW"])) || id;
}

function puzzleDisplayName(slug) {
  const p = PUZZLE_CATALOG.find((x) => x.slug === slug);
  if (!p) return slug || "";
  return p[getLang()] || p["zh-TW"];
}

function currentPagePuzzleSlug() {
  try {
    const raw = new URLSearchParams(location.search || "").get("puzzle") || "";
    const found = PUZZLE_CATALOG.find((p) => p.slug === raw || raw.startsWith(p.slug));
    if (found) return found.slug;
  } catch {}
  return document.body.classList.contains("duiyi-page") ? null : "qixing";
}

function shareUrlForRoom(code) {
  const base = location.origin + location.pathname;
  return base + "?room=" + encodeURIComponent(code);
}

// ============================================================================
// Board SVG Renderer (matches duiyi.js / app.js geometry & all 9 themes!)
// ============================================================================
const CELL = 48;
const LEFT = 41;
const TOP = 41;
const BOTTOM = 60;
const RAD = 23;
const FRAME = 20;
const PIECE_PX = 47 / 616;
const PIECE_W = 772 * PIECE_PX;
const PIECE_H = 784 * PIECE_PX;
const PIECE_OX = -360 * PIECE_PX;
const PIECE_OY = -362 * PIECE_PX;
const BODY_DY = (370 - 362) * PIECE_PX;
const W = LEFT * 2 + 8 * CELL;
const H = TOP + 9 * CELL + BOTTOM;
const SVGNS = "http://www.w3.org/2000/svg";

function svgEl(name, attrs = {}) {
  const node = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === "text") node.textContent = String(v);
    else node.setAttribute(k, String(v));
  }
  return node;
}

// ============================================================================
// Module State
// ============================================================================
let stageEl = null;
let toastEl = null;
let toastTimer = null;

let createMode = document.body.classList.contains("duiyi-page") ? "full" : "puzzle";
let createPuzzleSlug = currentPagePuzzleSlug() || "qixing";
let createTurnSec = 60;
let createPublic = true;

let activeRoomCode = null;
let roomState = null;
let ws = null;
let wsReconnectTimer = null;
let wsReconnectAttempt = 0;
let wsPingTimer = null;
let serverClockOffset = 0;
let timerInterval = null;

let selectedSq = null;
let legalTargets = [];
let specFlip = false;
let resignArmed = false;
let resignArmTimer = null;

let savedUserTheme = null;
let roomThemeSynced = false;

let qmInterval = null;
let qmSecondsLeft = 0;

function showToast(msg) {
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.className = "pvp-toast";
    toastEl.setAttribute("role", "status");
    toastEl.hidden = true;
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (toastEl) toastEl.hidden = true;
  }, 2600);
}

async function copyTextSafe(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// Theme Sync (Host decides board theme; restores user's own theme on leave)
// ============================================================================
async function syncHostTheme(hostTheme) {
  if (!hostTheme) return;
  if (!roomThemeSynced) {
    savedUserTheme = getTheme();
    roomThemeSynced = true;
  }
  if (getTheme() !== hostTheme) {
    try {
      await preloadThemeAssets(hostTheme);
    } catch {}
    // Only apply if we are still in a room requesting this theme
    if (activeRoomCode && roomState && roomState.theme === hostTheme) {
      setTheme(hostTheme, { persist: false });
    }
  }
}

function restoreUserTheme() {
  if (roomThemeSynced) {
    const target = savedUserTheme || "classic";
    roomThemeSynced = false;
    savedUserTheme = null;
    if (getTheme() !== target) {
      setTheme(target, { persist: false });
    }
  }
}

// ============================================================================
// DOM Construction
// ============================================================================
function ensureStage() {
  if (stageEl) return stageEl;
  stageEl = document.createElement("div");
  stageEl.id = "pvp-stage";
  stageEl.className = "pvp-stage";
  stageEl.setAttribute("data-testid", "pvp-stage");
  stageEl.hidden = true;
  stageEl.innerHTML = `
    <div class="pvp-shell">
      <div id="pvp-lobby-view" data-testid="pvp-lobby-view"></div>
      <div id="pvp-room-view" data-testid="pvp-room-view" hidden></div>
    </div>
  `;
  document.body.appendChild(stageEl);
  return stageEl;
}

function updateNavActive(isPvpOpen) {
  const pvpBtn = document.querySelector('.mode-tab[data-mode="pvp"]');
  if (pvpBtn) {
    if (isPvpOpen) pvpBtn.setAttribute("aria-current", "page");
    else pvpBtn.removeAttribute("aria-current");
  }
}

export function openPvpLobby() {
  ensureStage();
  // Refresh default puzzle slug from current page URL
  const pageSlug = currentPagePuzzleSlug();
  if (pageSlug) {
    createMode = "puzzle";
    createPuzzleSlug = pageSlug;
  } else {
    createMode = "full";
  }
  stageEl.hidden = false;
  document.body.style.overflow = "hidden";
  updateNavActive(true);

  if (activeRoomCode && roomState) {
    showRoomView();
  } else {
    showLobbyView();
    fetchLobbyList();
  }
}

function closePvpStage() {
  stopQuickMatch();
  if (activeRoomCode) {
    leaveRoom(true);
  }
  if (stageEl) stageEl.hidden = true;
  document.body.style.overflow = "";
  updateNavActive(false);
}

// ============================================================================
// Lobby View
// ============================================================================
function showLobbyView() {
  ensureStage();
  const lobbyEl = stageEl.querySelector("#pvp-lobby-view");
  const roomEl = stageEl.querySelector("#pvp-room-view");
  roomEl.hidden = true;
  lobbyEl.hidden = false;
  renderLobbyView();
}

function renderLobbyView() {
  if (!stageEl) return;
  const L = t();
  const lobbyEl = stageEl.querySelector("#pvp-lobby-view");
  const nick = getSavedNick();
  const activeTh = getTheme();

  const puzzleOptions = PUZZLE_CATALOG.map(
    (p) => `<option value="${p.slug}" ${p.slug === createPuzzleSlug ? "selected" : ""}>${puzzleDisplayName(p.slug)}</option>`
  ).join("");

  lobbyEl.innerHTML = `
    <div class="pvp-head">
      <div class="pvp-head-titles">
        <h2 class="pvp-title">⚔️ ${L.title}</h2>
        <p class="pvp-sub">${L.sub}</p>
      </div>
      <button type="button" class="pvp-btn pvp-btn-sm" id="pvp-close-btn" data-testid="pvp-close-btn">✕ ${L.back}</button>
    </div>

    <div class="pvp-card">
      <div class="pvp-field">
        <label class="pvp-label" for="pvp-nick-input">${L.nickLabel}</label>
        <input id="pvp-nick-input" data-testid="pvp-nick-input" class="pvp-input" maxlength="18" value="${escapeAttr(nick)}" placeholder="${escapeAttr(L.nickPh)}" />
      </div>
    </div>

    <div class="pvp-card">
      <h3 class="pvp-card-title"><span>${L.createTitle}</span></h3>

      <div class="pvp-field">
        <span class="pvp-label">${L.modeLabel}</span>
        <div class="pvp-seg">
          <button type="button" class="pvp-pill" data-create-mode="full" data-testid="pvp-mode-full" aria-pressed="${createMode === "full"}">${L.modeFull}</button>
          <button type="button" class="pvp-pill" data-create-mode="puzzle" data-testid="pvp-mode-puzzle" aria-pressed="${createMode === "puzzle"}">${L.modePuzzle}</button>
        </div>
      </div>

      <div class="pvp-field" id="pvp-puzzle-row" ${createMode === "puzzle" ? "" : "hidden"}>
        <label class="pvp-label" for="pvp-puzzle-select">${L.puzzleLabel}</label>
        <select id="pvp-puzzle-select" data-testid="pvp-puzzle-select" class="pvp-select">${puzzleOptions}</select>
      </div>

      <div class="pvp-field">
        <span class="pvp-label">${L.timeLabel}</span>
        <div class="pvp-seg pvp-seg-3">
          ${[30, 60, 120].map((s) => `<button type="button" class="pvp-pill" data-turn-sec="${s}" aria-pressed="${createTurnSec === s}">${s} ${L.sec}</button>`).join("")}
        </div>
      </div>

      <div class="pvp-field">
        <div class="pvp-theme-note">
          <span>🎨 ${L.themeNote}<strong>${escapeHtml(themeDisplayName(activeTh))}</strong></span>
          <span>${L.themeSyncNote}</span>
        </div>
      </div>

      <div class="pvp-field">
        <label class="pvp-check-row">
          <input type="checkbox" id="pvp-public-check" data-testid="pvp-public-check" ${createPublic ? "checked" : ""} />
          <span>${L.publicOpt}</span>
        </label>
      </div>

      <button type="button" class="pvp-btn pvp-btn-cta pvp-btn-block" id="pvp-create-btn" data-testid="pvp-create-btn">⚔️ ${L.createBtn}</button>
    </div>

    <div class="pvp-card">
      <h3 class="pvp-card-title"><span>${L.joinTitle}</span></h3>
      <div class="pvp-row">
        <input id="pvp-join-input" data-testid="pvp-join-input" class="pvp-input" maxlength="6" placeholder="${escapeAttr(L.codePh)}" style="text-transform:uppercase;letter-spacing:0.12em" />
        <button type="button" class="pvp-btn pvp-btn-cta" id="pvp-join-btn" data-testid="pvp-join-btn">${L.joinBtn}</button>
      </div>
      <div style="margin-top:10px">
        <button type="button" class="pvp-btn pvp-btn-block" id="pvp-quickmatch-btn" data-testid="pvp-quickmatch-btn">${L.quickMatchBtn}</button>
      </div>
      <div id="pvp-qm-box" class="pvp-qm-box" data-testid="pvp-qm-box" hidden></div>
    </div>

    <div class="pvp-card">
      <h3 class="pvp-card-title">
        <span>${L.lobbyTitle}</span>
        <button type="button" class="pvp-btn pvp-btn-sm" id="pvp-refresh-lobby" data-testid="pvp-refresh-lobby">↻ ${L.refresh}</button>
      </h3>
      <div id="pvp-lobby-list" class="pvp-lobby-list" data-testid="pvp-lobby-list">
        <p class="pvp-empty">…</p>
      </div>
    </div>
  `;

  lobbyEl.querySelector("#pvp-close-btn").addEventListener("click", closePvpStage);
  lobbyEl.querySelector("#pvp-nick-input").addEventListener("input", (e) => saveNick(e.target.value));

  lobbyEl.querySelectorAll("[data-create-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      createMode = btn.dataset.createMode;
      renderLobbyView();
      fetchLobbyList();
    });
  });
  const pzSel = lobbyEl.querySelector("#pvp-puzzle-select");
  if (pzSel) pzSel.addEventListener("change", (e) => { createPuzzleSlug = e.target.value; });

  lobbyEl.querySelectorAll("[data-turn-sec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      createTurnSec = Number(btn.dataset.turnSec) || 60;
      lobbyEl.querySelectorAll("[data-turn-sec]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.turnSec) === createTurnSec)));
    });
  });

  lobbyEl.querySelector("#pvp-public-check").addEventListener("change", (e) => { createPublic = e.target.checked; });
  lobbyEl.querySelector("#pvp-create-btn").addEventListener("click", handleCreateRoom);
  lobbyEl.querySelector("#pvp-join-btn").addEventListener("click", () => {
    const code = (lobbyEl.querySelector("#pvp-join-input").value || "").trim().toUpperCase();
    if (code.length >= 4) joinRoomByCode(code);
  });
  lobbyEl.querySelector("#pvp-join-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const code = (e.target.value || "").trim().toUpperCase();
      if (code.length >= 4) joinRoomByCode(code);
    }
  });
  lobbyEl.querySelector("#pvp-quickmatch-btn").addEventListener("click", startQuickMatch);
  lobbyEl.querySelector("#pvp-refresh-lobby").addEventListener("click", fetchLobbyList);
}

async function fetchLobbyList() {
  if (!stageEl) return;
  const listEl = stageEl.querySelector("#pvp-lobby-list");
  if (!listEl) return;
  const L = t();
  try {
    const res = await fetch(getApiBase() + "/api/lobby");
    const data = await res.json();
    const rooms = (data && data.rooms) || [];
    if (!rooms.length) {
      listEl.innerHTML = `<p class="pvp-empty">${L.lobbyEmpty}</p>`;
      return;
    }
    listEl.innerHTML = rooms.map((r) => {
      const modeLabel = r.mode === "puzzle" ? `${L.modePuzzleShort}・${puzzleDisplayName(r.puzzle_slug)}` : L.modeFullShort;
      return `
        <div class="pvp-lobby-item" data-room-code="${escapeAttr(r.code)}">
          <div class="pvp-lobby-meta">
            <div class="pvp-lobby-top">
              <span class="pvp-badge">${escapeHtml(r.code)}</span>
              <span>${escapeHtml(r.host_nick)}</span>
            </div>
            <div class="pvp-lobby-sub">${escapeHtml(modeLabel)} · 🎨 ${escapeHtml(themeDisplayName(r.theme))} · ⏱ ${r.turn_seconds}${L.sec}</div>
          </div>
          <button type="button" class="pvp-btn pvp-btn-cta pvp-btn-sm" data-join-code="${escapeAttr(r.code)}">${L.acceptBtn}</button>
        </div>
      `;
    }).join("");
    listEl.querySelectorAll("[data-join-code]").forEach((btn) => {
      btn.addEventListener("click", () => joinRoomByCode(btn.dataset.joinCode));
    });
  } catch {
    listEl.innerHTML = `<p class="pvp-empty">${L.lobbyEmpty}</p>`;
  }
}

async function handleCreateRoom() {
  const L = t();
  const btn = stageEl && stageEl.querySelector("#pvp-create-btn");
  if (btn) { btn.disabled = true; btn.textContent = L.creating; }
  stopQuickMatch();
  const nick = getSavedNick() || L.defaultNick;
  const token = getOrCreateToken();
  const hostTheme = getTheme();

  try {
    const res = await fetch(getApiBase() + "/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: createMode,
        puzzleSlug: createMode === "puzzle" ? createPuzzleSlug : null,
        theme: hostTheme,
        turnSeconds: createTurnSec,
        isPublic: createPublic,
        nickname: nick,
        playerToken: token,
      }),
    });
    const data = await res.json();
    if (!data.ok || !data.roomCode) throw new Error(data.error || "create_failed");
    enterRoom(data.roomCode, data.state);
  } catch {
    showToast(L.errConn);
    if (btn) { btn.disabled = false; btn.textContent = "⚔️ " + L.createBtn; }
  }
}

async function joinRoomByCode(rawCode) {
  const L = t();
  const code = String(rawCode || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length < 4) return;
  stopQuickMatch();
  try {
    const res = await fetch(getApiBase() + "/api/rooms/" + encodeURIComponent(code));
    if (!res.ok) {
      showToast(L.errRoomNotFound);
      return;
    }
    const data = await res.json();
    if (!data.ok) {
      showToast(L.errRoomNotFound);
      return;
    }
    enterRoom(code, data.state);
  } catch {
    showToast(L.errConn);
  }
}

// ============================================================================
// Quick Match (15-second search with clean fallback to Create Room / Play AI)
// ============================================================================
function stopQuickMatch() {
  if (qmInterval) {
    clearInterval(qmInterval);
    qmInterval = null;
  }
  qmSecondsLeft = 0;
  const box = stageEl && stageEl.querySelector("#pvp-qm-box");
  if (box) box.hidden = true;
}

async function startQuickMatch() {
  stopQuickMatch();
  const box = stageEl && stageEl.querySelector("#pvp-qm-box");
  if (!box) return;
  qmSecondsLeft = 15;
  box.hidden = false;

  const tryMatch = async () => {
    try {
      const res = await fetch(getApiBase() + "/api/lobby/quickmatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "any",
          nickname: getSavedNick() || t().defaultNick,
          playerToken: getOrCreateToken(),
        }),
      });
      const data = await res.json();
      if (data && data.ok && data.matched && data.roomCode) {
        stopQuickMatch();
        enterRoom(data.roomCode, null);
        return true;
      }
    } catch {}
    return false;
  };

  const renderQm = () => {
    const L = t();
    if (qmSecondsLeft > 0) {
      box.innerHTML = `
        <div>⏳ ${L.qmSearching(qmSecondsLeft)}</div>
        <div class="pvp-qm-actions">
          <button type="button" class="pvp-btn pvp-btn-sm" id="pvp-qm-cancel">${L.qmCancel}</button>
        </div>
      `;
      box.querySelector("#pvp-qm-cancel").addEventListener("click", stopQuickMatch);
    } else {
      box.innerHTML = `
        <div>${L.qmTimeout}</div>
        <div class="pvp-qm-actions">
          <button type="button" class="pvp-btn pvp-btn-cta pvp-btn-sm" id="pvp-qm-create">${L.qmCreateLink}</button>
          <a class="pvp-btn pvp-btn-sm" href="./duiyi.html">${L.qmPlayAi}</a>
        </div>
      `;
      box.querySelector("#pvp-qm-create").addEventListener("click", () => {
        stopQuickMatch();
        handleCreateRoom();
      });
    }
  };

  renderQm();
  if (await tryMatch()) return;

  qmInterval = setInterval(async () => {
    qmSecondsLeft -= 1;
    if (qmSecondsLeft <= 0) {
      clearInterval(qmInterval);
      qmInterval = null;
      renderQm();
      return;
    }
    renderQm();
    if (qmSecondsLeft % 2 === 1) {
      await tryMatch();
    }
  }, 1000);
}

// ============================================================================
// Room Lifecycle & WebSocket Connection
// ============================================================================
function setRoomQueryParam(code) {
  try {
    const u = new URL(location.href);
    if (code) u.searchParams.set("room", code);
    else u.searchParams.delete("room");
    history.replaceState(null, "", u.pathname + u.search + u.hash);
  } catch {}
}

function enterRoom(code, initialState) {
  ensureStage();
  stageEl.hidden = false;
  document.body.style.overflow = "hidden";
  updateNavActive(true);

  activeRoomCode = code;
  roomState = initialState || null;
  selectedSq = null;
  legalTargets = [];
  specFlip = false;
  resignArmed = false;
  wsReconnectAttempt = 0;

  setRoomQueryParam(code);
  showRoomView();

  if (roomState && roomState.theme) {
    syncHostTheme(roomState.theme);
  }
  connectRoomWs();
}

function leaveRoom(silentClose) {
  clearTimeout(wsReconnectTimer);
  clearInterval(wsPingTimer);
  clearInterval(timerInterval);
  clearTimeout(resignArmTimer);
  wsReconnectTimer = null;
  wsPingTimer = null;
  timerInterval = null;
  resignArmed = false;

  if (ws) {
    try { ws.onclose = null; ws.close(); } catch {}
    ws = null;
  }
  activeRoomCode = null;
  roomState = null;
  selectedSq = null;
  legalTargets = [];

  setRoomQueryParam(null);
  restoreUserTheme();

  if (!silentClose && stageEl && !stageEl.hidden) {
    showLobbyView();
    fetchLobbyList();
  }
}

function connectRoomWs() {
  if (!activeRoomCode) return;
  if (ws) {
    try { ws.onclose = null; ws.close(); } catch {}
    ws = null;
  }
  const token = getOrCreateToken();
  const nick = getSavedNick() || t().defaultNick;
  const url = `${getWsBase()}/ws/room/${encodeURIComponent(activeRoomCode)}?token=${encodeURIComponent(token)}&nick=${encodeURIComponent(nick)}`;

  const sock = new WebSocket(url);
  ws = sock;

  sock.addEventListener("open", () => {
    const wasReconnect = wsReconnectAttempt > 0;
    wsReconnectAttempt = 0;
    if (wasReconnect) showToast(t().reconnected);
    clearInterval(wsPingTimer);
    wsPingTimer = setInterval(() => {
      if (ws && ws.readyState === 1) {
        try { ws.send(JSON.stringify({ type: "ping" })); } catch {}
      }
    }, 20000);
  });

  sock.addEventListener("message", (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }

    if (msg.type === "pong" && msg.serverTime) {
      serverClockOffset = msg.serverTime - Date.now();
      return;
    }
    if (msg.type === "error") {
      showToast(msg.message || msg.code || "Error");
      return;
    }
    if (msg.state) {
      const prevMovesLen = roomState ? (roomState.moves || []).length : 0;
      const prevStatus = roomState ? roomState.status : null;
      if (msg.state.serverTime) {
        serverClockOffset = msg.state.serverTime - Date.now();
      }
      roomState = msg.state;
      if (roomState.theme) {
        syncHostTheme(roomState.theme);
      }
      // Clear selection if position changed
      if ((roomState.moves || []).length !== prevMovesLen) {
        selectedSq = null;
        legalTargets = [];
        try {
          if (roomState.status === "finished") {
            if (roomState.winner === roomState.you) playWin();
            else if (roomState.winner !== "draw" && (roomState.you === "w" || roomState.you === "b")) playLoss();
            else playClick();
          } else if (roomState.inCheck) {
            playCheck();
          } else {
            playClick();
          }
        } catch {}
      } else if (prevStatus !== "finished" && roomState.status === "finished") {
        try {
          if (roomState.winner === roomState.you) playWin();
          else if (roomState.winner !== "draw" && (roomState.you === "w" || roomState.you === "b")) playLoss();
        } catch {}
      }
      renderRoomView();
    }
  });

  sock.addEventListener("close", () => {
    clearInterval(wsPingTimer);
    if (!activeRoomCode) return;
    wsReconnectAttempt += 1;
    if (wsReconnectAttempt === 1) showToast(t().errConn);
    const delay = Math.min(8000, 1000 * Math.pow(1.6, wsReconnectAttempt - 1));
    wsReconnectTimer = setTimeout(connectRoomWs, delay);
  });
}

function sendWs(payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

// ============================================================================
// Room View Rendering
// ============================================================================
function showRoomView() {
  ensureStage();
  const lobbyEl = stageEl.querySelector("#pvp-lobby-view");
  const roomEl = stageEl.querySelector("#pvp-room-view");
  lobbyEl.hidden = true;
  roomEl.hidden = false;
  renderRoomView();
  clearInterval(timerInterval);
  timerInterval = setInterval(updateClockDom, 250);
}

function isBoardFlipped() {
  if (!roomState) return false;
  if (roomState.you === "b") return true;
  if (roomState.you === "spectator") return specFlip;
  return false;
}

function formatClock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return String(m).padStart(2, "0") + ":" + String(rem).padStart(2, "0");
}

function updateClockDom() {
  if (!stageEl || !roomState) return;
  const s = roomState;
  const now = Date.now() + serverClockOffset;
  const remMs = s.status === "playing" && s.turnDeadline ? Math.max(0, s.turnDeadline - now) : s.turnSeconds * 1000;
  const txt = formatClock(remMs);
  const urgent = s.status === "playing" && remMs <= 10000;

  const redTimer = stageEl.querySelector('[data-timer="w"]');
  const blkTimer = stageEl.querySelector('[data-timer="b"]');
  if (redTimer) {
    redTimer.textContent = s.status === "playing" && s.side === "w" ? txt : formatClock(s.turnSeconds * 1000);
    redTimer.classList.toggle("urgent", s.status === "playing" && s.side === "w" && urgent);
  }
  if (blkTimer) {
    blkTimer.textContent = s.status === "playing" && s.side === "b" ? txt : formatClock(s.turnSeconds * 1000);
    blkTimer.classList.toggle("urgent", s.status === "playing" && s.side === "b" && urgent);
  }
}

function renderRoomView() {
  if (!stageEl) return;
  const roomEl = stageEl.querySelector("#pvp-room-view");
  const L = t();
  const s = roomState;

  if (!s) {
    roomEl.innerHTML = `
      <div class="pvp-head">
        <h2 class="pvp-title">⚔️ ${L.roomTag} ${escapeHtml(activeRoomCode || "")}</h2>
        <button type="button" class="pvp-btn pvp-btn-sm" id="pvp-leave-btn" data-testid="pvp-leave-btn">${L.leave}</button>
      </div>
      <div class="pvp-card"><p class="pvp-empty">…</p></div>
    `;
    roomEl.querySelector("#pvp-leave-btn").addEventListener("click", () => leaveRoom(false));
    return;
  }

  const modeLabel = s.mode === "puzzle" ? `${L.modePuzzleShort}・${puzzleDisplayName(s.puzzleSlug)}` : L.modeFullShort;
  const inviteUrl = shareUrlForRoom(s.code);
  const flip = isBoardFlipped();
  const topSide = flip ? "w" : "b";
  const botSide = flip ? "b" : "w";

  const playerBarHtml = (side) => {
    const info = side === "w" ? s.red : s.black;
    const isTurn = s.status === "playing" && s.side === side;
    const isYou = s.you === side;
    const name = info ? info.nick + (isYou ? L.youTag : "") : L.waitingSeat;
    const online = info ? info.online : false;
    const checkHtml = isTurn && s.inCheck ? `<span class="pvp-badge" style="background:#b91c1c;color:#fff;border-color:#fecaca">${L.checkBadge}</span>` : "";
    return `
      <div class="pvp-player-bar ${isTurn ? "is-turn" : ""}" data-testid="pvp-player-${side}">
        <div class="pvp-player-info">
          <span class="pvp-side-dot ${side === "w" ? "red" : "black"}">${side === "w" ? L.redSide : L.blackSide}</span>
          <span class="pvp-online-dot ${online ? "" : "offline"}"></span>
          <span class="pvp-player-name">${escapeHtml(name)}</span>
          ${checkHtml}
        </div>
        <div class="pvp-timer" data-timer="${side}">${formatClock(s.turnSeconds * 1000)}</div>
      </div>
    `;
  };

  // Draw offer banner
  let drawBannerHtml = "";
  if (s.status === "playing" && s.drawOffer && (s.you === "w" || s.you === "b")) {
    if (s.drawOffer === s.you) {
      drawBannerHtml = `<div class="pvp-alert-banner" data-testid="pvp-draw-banner"><p class="pvp-alert-sub">${L.drawOfferedByYou}</p></div>`;
    } else {
      drawBannerHtml = `
        <div class="pvp-alert-banner" data-testid="pvp-draw-banner">
          <p class="pvp-alert-title">🤝 ${L.drawOfferedToYou}</p>
          <div class="pvp-row">
            <button type="button" class="pvp-btn pvp-btn-cta" id="pvp-draw-accept" data-testid="pvp-draw-accept">${L.acceptDraw}</button>
            <button type="button" class="pvp-btn" id="pvp-draw-decline" data-testid="pvp-draw-decline">${L.declineDraw}</button>
          </div>
        </div>
      `;
    }
  }

  // Result / Rematch banner
  let resultBannerHtml = "";
  if (s.status === "finished") {
    const headline = s.winner === "w" ? L.resRedWin : s.winner === "b" ? L.resBlackWin : L.resDraw;
    const reasonText = (L.reasons && L.reasons[s.reason]) || s.reason || "";
    const isPlayer = s.you === "w" || s.you === "b";
    const youRequested = isPlayer && s.rematch && s.rematch[s.you];
    const oppRequested = isPlayer && s.rematch && s.rematch[s.you === "w" ? "b" : "w"];
    let rematchSub = "";
    if (youRequested) rematchSub = `<p class="pvp-alert-sub">${L.rematchWaiting}</p>`;
    else if (oppRequested) rematchSub = `<p class="pvp-alert-sub">⚔️ ${L.rematchInvited}</p>`;

    resultBannerHtml = `
      <div class="pvp-alert-banner" data-testid="pvp-result-banner">
        <p class="pvp-alert-title">🏆 ${headline}（${escapeHtml(reasonText)}）</p>
        ${rematchSub}
        <div class="pvp-row">
          ${isPlayer ? `<button type="button" class="pvp-btn pvp-btn-cta" id="pvp-rematch-btn" data-testid="pvp-rematch-btn" ${youRequested ? "disabled" : ""}>🔁 ${L.rematchBtn}</button>` : ""}
          <button type="button" class="pvp-btn" id="pvp-result-lobby" data-testid="pvp-result-lobby">${L.backLobby}</button>
        </div>
      </div>
    `;
  }

  // Move list
  const movesHtml = (s.moves && s.moves.length)
    ? s.moves.map((m, i) => (i % 2 === 0 ? `<strong>${Math.floor(i / 2) + 1}.</strong> ${escapeHtml(m.cn)}` : ` ${escapeHtml(m.cn)}　`)).join("")
    : L.movesEmpty;

  const isPlayer = s.you === "w" || s.you === "b";

  roomEl.innerHTML = `
    <div class="pvp-room-bar">
      <div class="pvp-room-tags">
        <span class="pvp-badge" data-testid="pvp-room-code">${L.roomTag} ${escapeHtml(s.code)}</span>
        <span class="pvp-badge">${escapeHtml(modeLabel)}</span>
        <span class="pvp-badge" data-testid="pvp-room-theme">🎨 ${escapeHtml(themeDisplayName(s.theme))}</span>
        <span class="pvp-badge" data-testid="pvp-spectator-count">${L.spectators(s.spectatorCount || 0)}</span>
      </div>
      <div class="pvp-room-actions">
        <button type="button" class="pvp-btn pvp-btn-sm pvp-btn-cta" id="pvp-copy-invite" data-testid="pvp-copy-invite">🔗 ${L.copyInvite}</button>
        <button type="button" class="pvp-btn pvp-btn-sm" id="pvp-leave-btn" data-testid="pvp-leave-btn">${L.leave}</button>
      </div>
    </div>

    <div class="pvp-invite-card" data-testid="pvp-invite-card" ${s.status === "waiting" ? "" : "hidden"}>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div>
          <div style="font-size:13px;font-weight:800">${L.waitingTitle}</div>
          <div class="pvp-invite-code">${escapeHtml(s.code)}</div>
        </div>
        <button type="button" class="pvp-btn pvp-btn-cta" id="pvp-copy-full-invite" data-testid="pvp-copy-full-invite">📋 ${L.copyInviteFull}</button>
      </div>
      <div class="pvp-invite-url">${escapeHtml(inviteUrl)}</div>
      <div style="font-size:12px;color:var(--th-ink-dim,#cbbba3)">${L.waitingSub}</div>
    </div>

    <div class="pvp-spec-banner" data-testid="pvp-spectator-banner" ${s.you === "spectator" ? "" : "hidden"}>
      <span>${L.specBanner}</span>
      <button type="button" class="pvp-btn pvp-btn-sm" id="pvp-flip-btn" data-testid="pvp-flip-btn">⇅ ${L.flipView}</button>
    </div>

    ${drawBannerHtml}
    ${resultBannerHtml}
    ${playerBarHtml(topSide)}

    <div class="pvp-board-box">
      <div class="board-wrap">
        <svg id="pvp-board" class="board" data-testid="pvp-board" role="img" aria-label="PvP Xiangqi board"></svg>
      </div>
    </div>

    ${playerBarHtml(botSide)}

    ${isPlayer && s.status === "playing" ? `
      <div class="pvp-controls">
        <button type="button" class="pvp-btn" id="pvp-draw-btn" data-testid="pvp-draw-btn" ${s.drawOffer === s.you ? "disabled" : ""}>🤝 ${L.drawBtn}</button>
        <button type="button" class="pvp-btn pvp-btn-danger" id="pvp-resign-btn" data-testid="pvp-resign-btn">🏳️ ${resignArmed ? L.resignConfirm : L.resignBtn}</button>
      </div>
    ` : ""}

    <div class="pvp-moves" data-testid="pvp-moves">${movesHtml}</div>
  `;

  // Wire buttons
  roomEl.querySelector("#pvp-leave-btn").addEventListener("click", () => leaveRoom(false));
  roomEl.querySelector("#pvp-copy-invite").addEventListener("click", async () => {
    await copyTextSafe(inviteUrl);
    showToast(L.copied);
  });
  const copyFull = roomEl.querySelector("#pvp-copy-full-invite");
  if (copyFull) {
    copyFull.addEventListener("click", async () => {
      await copyTextSafe(L.inviteTemplate(s.code, modeLabel, inviteUrl));
      showToast(L.copied);
    });
  }
  const flipBtn = roomEl.querySelector("#pvp-flip-btn");
  if (flipBtn) {
    flipBtn.addEventListener("click", () => {
      specFlip = !specFlip;
      renderRoomView();
    });
  }
  const drawBtn = roomEl.querySelector("#pvp-draw-btn");
  if (drawBtn) drawBtn.addEventListener("click", () => sendWs({ type: "draw_offer" }));

  const drawAcc = roomEl.querySelector("#pvp-draw-accept");
  if (drawAcc) drawAcc.addEventListener("click", () => sendWs({ type: "draw_response", accept: true }));
  const drawDec = roomEl.querySelector("#pvp-draw-decline");
  if (drawDec) drawDec.addEventListener("click", () => sendWs({ type: "draw_response", accept: false }));

  const resignBtn = roomEl.querySelector("#pvp-resign-btn");
  if (resignBtn) {
    resignBtn.addEventListener("click", () => {
      if (!resignArmed) {
        resignArmed = true;
        resignBtn.textContent = "🏳️ " + L.resignConfirm;
        clearTimeout(resignArmTimer);
        resignArmTimer = setTimeout(() => {
          resignArmed = false;
          if (stageEl) {
            const b = stageEl.querySelector("#pvp-resign-btn");
            if (b) b.textContent = "🏳️ " + t().resignBtn;
          }
        }, 4000);
      } else {
        resignArmed = false;
        clearTimeout(resignArmTimer);
        sendWs({ type: "resign" });
      }
    });
  }

  const rematchBtn = roomEl.querySelector("#pvp-rematch-btn");
  if (rematchBtn) rematchBtn.addEventListener("click", () => sendWs({ type: "rematch" }));
  const resLobby = roomEl.querySelector("#pvp-result-lobby");
  if (resLobby) resLobby.addEventListener("click", () => leaveRoom(false));

  renderPvpBoard();
  updateClockDom();
}

// ============================================================================
// Interactive Board Rendering & Click Handling
// ============================================================================
function renderPvpBoard() {
  if (!stageEl || !roomState) return;
  const board = stageEl.querySelector("#pvp-board");
  if (!board) return;

  const pos = new Position(roomState.fen);
  const flip = isBoardFlipped();
  const X = (x) => LEFT + (flip ? 8 - x : x) * CELL;
  const Y = (y) => TOP + (flip ? y : 9 - y) * CELL;

  board.setAttribute("viewBox", "0 0 " + W + " " + H);
  board.innerHTML = "";

  const defs = svgEl("defs");
  const grad = svgEl("radialGradient", { id: "pvpLastGlow", cx: "50%", cy: "50%", r: "50%" });
  grad.append(
    svgEl("stop", { offset: "0%", "stop-color": "#ffd77a", "stop-opacity": 0.62 }),
    svgEl("stop", { offset: "62%", "stop-color": "#f2b544", "stop-opacity": 0.3 }),
    svgEl("stop", { offset: "100%", "stop-color": "#f2b544", "stop-opacity": 0 })
  );
  const cast = svgEl("filter", { id: "pvpCastShadow", x: "-120%", y: "-120%", width: "340%", height: "340%" });
  cast.append(svgEl("feGaussianBlur", { stdDeviation: "4.2" }));
  const contact = svgEl("filter", { id: "pvpContactShadow", x: "-120%", y: "-120%", width: "340%", height: "340%" });
  contact.append(svgEl("feGaussianBlur", { stdDeviation: "1.8" }));
  const glow = svgEl("filter", { id: "pvpGoldGlow", x: "-50%", y: "-50%", width: "200%", height: "200%" });
  glow.append(svgEl("feGaussianBlur", { in: "SourceGraphic", stdDeviation: "2.2", result: "b" }));
  const gm = svgEl("feMerge");
  gm.append(svgEl("feMergeNode", { in: "b" }), svgEl("feMergeNode", { in: "SourceGraphic" }));
  glow.append(gm);
  defs.append(grad, cast, contact, glow);
  board.append(defs);

  const root = svgEl("g");
  // Symmetric grid (always unflipped coordinates)
  const gx = (x) => LEFT + x * CELL;
  const gy = (y) => TOP + (9 - y) * CELL;

  root.append(svgEl("rect", { x: gx(0) - 4, y: gy(9) - 4, width: 8 * CELL + 8, height: 9 * CELL + 8, class: "frame" }));
  const lines = [];
  for (let x = 0; x < 9; x++) {
    if (x === 0 || x === 8) lines.push([gx(x), gy(0), gx(x), gy(9)]);
    else {
      lines.push([gx(x), gy(0), gx(x), gy(4)]);
      lines.push([gx(x), gy(5), gx(x), gy(9)]);
    }
  }
  for (let y = 0; y < 10; y++) lines.push([gx(0), gy(y), gx(8), gy(y)]);
  lines.push([gx(3), gy(0), gx(5), gy(2)], [gx(5), gy(0), gx(3), gy(2)], [gx(3), gy(9), gx(5), gy(7)], [gx(5), gy(9), gx(3), gy(7)]);
  for (const [x1, y1, x2, y2] of lines) root.append(svgEl("line", { x1: x1 + 0.7, y1: y1 + 0.7, x2: x2 + 0.7, y2: y2 + 0.7, class: "grid-hi" }));
  for (const [x1, y1, x2, y2] of lines) root.append(svgEl("line", { x1, y1, x2, y2, class: "grid" }));

  const stars = [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]];
  for (const [sx, sy] of stars) {
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (sx + dx < 0 || sx + dx > 8 || sy + dy < 0 || sy + dy > 9) continue;
      const cx = gx(sx) + dx * 4;
      const cy = gy(sy) - dy * 4;
      root.append(svgEl("path", { d: `M${cx + dx * 5},${cy} H${cx} V${cy - dy * 5}`, class: "star" }));
    }
  }

  // River labels
  // V5.24.1: river labels + legend identical to index.html / duiyi.html (楚河 left, 漢界 right, unflipped)
  const midY = (gy(5) + gy(4)) / 2;
  for (const [tx, word] of [[gx(2.42), "楚河"], [gx(6.58), "漢界"]]) {
    root.append(svgEl("text", { x: tx, y: midY + 0.9, class: "river-hi", "text-anchor": "middle", "dominant-baseline": "central", text: word }));
    root.append(svgEl("text", { x: tx, y: midY, class: "river", "text-anchor": "middle", "dominant-baseline": "central", text: word }));
  }
  root.append(svgEl("text", {
    x: W / 2,
    y: H - FRAME - 9,
    class: "legend",
    "text-anchor": "middle",
    "dominant-baseline": "central",
    text: "紅 帥仕相傌俥炮兵 · 黑 將士象馬車包卒",
  }));

  // Last move glow
  if (roomState.lastMove && roomState.lastMove.length >= 4) {
    const f = parseSq(roomState.lastMove.slice(0, 2));
    const to = parseSq(roomState.lastMove.slice(2, 4));
    root.append(svgEl("circle", { cx: X(f.x), cy: Y(f.y), r: 22, fill: "url(#pvpLastGlow)" }));
    root.append(svgEl("circle", { cx: X(to.x), cy: Y(to.y), r: 24, fill: "url(#pvpLastGlow)" }));
  }

  // Legal move target dots
  for (const m of legalTargets) {
    const cx = X(m.tx);
    const cy = Y(m.ty);
    if (m.captured) {
      root.append(svgEl("circle", { cx, cy, r: RAD + 2, fill: "none", stroke: "var(--th-sel-ring, #ff6b4a)", "stroke-width": 3, opacity: 0.9 }));
    } else {
      root.append(svgEl("circle", { cx, cy, r: 8, class: "move-dot" }));
    }
  }

  // Pieces — V5.24.1: paint far (screen-top) rows first like app.js / duiyi.js, so nearer discs overlap correctly (also when flipped).
  const rowOrder = flip ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [9, 8, 7, 6, 5, 4, 3, 2, 1, 0];
  for (const y of rowOrder) {
    for (let x = 0; x < 9; x++) {
      const piece = pos.pieceAt(x, y);
      if (!piece) continue;
      const sq = sqName(x, y);
      const red = pieceColor(piece) === "w";
      const pieceArt = hasPieceSet() && (getPieceHref(red, piece) || "").includes("/pieces/");
      const isSel = selectedSq === sq;
      const g = svgEl("g", {
        class: "piece " + (red ? "red" : "black") + (pieceArt ? " piece-art" : "") + (isSel ? " selected" : ""),
        transform: `translate(${X(x)},${Y(y)})`,
        "data-sq": sq,
      });
      g.append(svgEl("ellipse", { cx: 6, cy: BODY_DY + 8.5, rx: RAD, ry: RAD - 2, class: "pshadow pshadow-cast51", filter: "url(#pvpCastShadow)" }));
      g.append(svgEl("ellipse", { cx: 2, cy: BODY_DY + 3, rx: RAD - 1.5, ry: RAD - 2, class: "pshadow pshadow-contact52", filter: "url(#pvpContactShadow)" }));
      const lift = svgEl("g", { class: "lift" });
      const customHref = getPieceHref(red, piece);
      lift.append(svgEl("image", customHref ? {
        href: customHref, x: -24.5, y: -24.5, width: 49, height: 49, class: "disc-img",
      } : {
        href: "./assets/v52/piece-matte.svg?v=v5.2", x: PIECE_OX, y: PIECE_OY, width: PIECE_W, height: PIECE_H, class: "disc-img",
      }));
      const glyph = GLYPH[piece] || piece;
      const face = svgEl("g", { class: "face" });
      face.append(svgEl("text", { x: "-0.55", y: "0.25", "text-anchor": "middle", "dominant-baseline": "central", class: "glyph-sh", text: glyph }));
      face.append(svgEl("text", { x: "0.5", y: "1.55", "text-anchor": "middle", "dominant-baseline": "central", class: "glyph-hi", text: glyph }));
      face.append(svgEl("text", { y: "0.9", "text-anchor": "middle", "dominant-baseline": "central", class: "glyph", text: glyph }));
      lift.append(face);
      if (isSel) {
        lift.append(svgEl("ellipse", { cy: BODY_DY, rx: RAD + 2.4, ry: RAD + 2.2, class: "selected-ring", filter: "url(#pvpGoldGlow)" }));
      }
      g.append(lift);
      root.append(g);
    }
  }

  // Transparent click hitboxes on every intersection
  const canInteract = roomState.status === "playing" && (roomState.you === "w" || roomState.you === "b") && roomState.side === roomState.you;
  const hitLayer = svgEl("g");
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 9; x++) {
      const sq = sqName(x, y);
      const hit = svgEl("rect", {
        x: X(x) - CELL / 2,
        y: Y(y) - CELL / 2,
        width: CELL,
        height: CELL,
        fill: "transparent",
        "data-hit-sq": sq,
        style: canInteract ? "cursor:pointer" : "",
      });
      hit.addEventListener("click", () => handleSquareTap(sq, pos));
      hitLayer.append(hit);
    }
  }
  root.append(hitLayer);
  board.append(root);
}

function handleSquareTap(sq, pos) {
  if (!roomState || roomState.status !== "playing") return;
  if (roomState.you !== "w" && roomState.you !== "b") return;
  if (roomState.side !== roomState.you) return;

  // If tapping a legal destination for the selected piece -> send move!
  if (selectedSq) {
    const match = legalTargets.find((m) => m.to === sq);
    if (match) {
      selectedSq = null;
      legalTargets = [];
      sendWs({ type: "move", uci: match.uci });
      return;
    }
  }

  // Otherwise check if tapping one of your own pieces
  const { x, y } = parseSq(sq);
  const piece = pos.pieceAt(x, y);
  if (piece && pieceColor(piece) === roomState.you) {
    if (selectedSq === sq) {
      selectedSq = null;
      legalTargets = [];
    } else {
      selectedSq = sq;
      legalTargets = pos.legalMoves().filter((m) => m.from === sq);
    }
    renderPvpBoard();
  } else {
    if (selectedSq) {
      selectedSq = null;
      legalTargets = [];
      renderPvpBoard();
    }
  }
}

function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

// ============================================================================
// Boot & Event Wiring
// ============================================================================
function wireEntryButton() {
  const btn = document.querySelector('.mode-tab[data-mode="pvp"]');
  if (btn && !btn.dataset.pvpWired) {
    btn.dataset.pvpWired = "1";
    btn.addEventListener("click", () => openPvpLobby());
  }
}

window.addEventListener("gupu:themechange", () => {
  if (stageEl && !stageEl.hidden) {
    if (activeRoomCode && roomState) renderPvpBoard();
    else renderLobbyView();
  }
});

const refreshLang = () => {
  if (stageEl && !stageEl.hidden) {
    if (activeRoomCode) renderRoomView();
    else { renderLobbyView(); fetchLobbyList(); }
  }
};
if (typeof onLangChange === "function") onLangChange(refreshLang);
window.addEventListener("gupu:langchange", refreshLang);

// Auto-open room if ?room=XXXX is in the URL (zero overhead when absent!)
function checkUrlRoom() {
  try {
    const code = (new URLSearchParams(location.search || "").get("room") || "").trim().toUpperCase();
    if (code && /^[A-Z0-9]{4,8}$/.test(code)) {
      joinRoomByCode(code);
    }
  } catch {}
}

wireEntryButton();
checkUrlRoom();
