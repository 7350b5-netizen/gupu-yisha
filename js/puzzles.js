/**
 * 古譜書庫：每盤棋一筆設定。網址 ?puzzle=<slug>（或完整 id）直接開那一盤；不帶參數開《七星聚會》。
 * 排行榜 / 全球累計用 id（qixing-juhui、qiuyin-xianglong、qianli-duxing…）分開計算，互不影響。
 */
import { CODEX_ENTRIES, QIUYIN_CODEX_ENTRIES, QIANLI_CODEX_ENTRIES, YEMA_CODEX_ENTRIES, codexUnlockedBy, qiuyinCodexUnlockedBy, qianliCodexUnlockedBy, yemaCodexUnlockedBy, KAICHUANG_CODEX_ENTRIES, kaichuangCodexUnlockedBy, CEMA_CODEX_ENTRIES, cemaCodexUnlockedBy, BEISHUI_CODEX_ENTRIES, beishuiCodexUnlockedBy, LUOHUA_CODEX_ENTRIES, luohuaCodexUnlockedBy, MINGXIU_CODEX_ENTRIES, mingxiuCodexUnlockedBy, JIANGGONG_CODEX_ENTRIES, jianggongCodexUnlockedBy, LIQING_CODEX_ENTRIES, liqingCodexUnlockedBy, XILIU_CODEX_ENTRIES, xiliuCodexUnlockedBy, ZHANRU_CODEX_ENTRIES, zhanruCodexUnlockedBy, JINGZHONG_CODEX_ENTRIES, jingzhongCodexUnlockedBy, QIANHOU_CODEX_ENTRIES, qianhouCodexUnlockedBy, QUNSHU_CODEX_ENTRIES, qunshuCodexUnlockedBy, SANXIAN_CODEX_ENTRIES, sanxianCodexUnlockedBy, SANQING_CODEX_ENTRIES, sanqingCodexUnlockedBy, SANQI_CODEX_ENTRIES, sanqiCodexUnlockedBy, PINGMA_CODEX_ENTRIES, pingmaCodexUnlockedBy, QUNHU_CODEX_ENTRIES, qunhuCodexUnlockedBy, JINGXING_CODEX_ENTRIES, jingxingCodexUnlockedBy, JINMEN_CODEX_ENTRIES, jinmenCodexUnlockedBy, WEIZHEN_CODEX_ENTRIES, weizhenCodexUnlockedBy, MENGHU_CODEX_ENTRIES, menghuCodexUnlockedBy, FENGSHAN_CODEX_ENTRIES, fengshanCodexUnlockedBy, FANGMI_CODEX_ENTRIES, fangmiCodexUnlockedBy, XUEYE_CODEX_ENTRIES, xueyeCodexUnlockedBy, ZHIZAO_CODEX_ENTRIES, zhizaoCodexUnlockedBy, TUIXIAN_CODEX_ENTRIES, tuixianCodexUnlockedBy, YUANFEI_CODEX_ENTRIES, yuanfeiCodexUnlockedBy, DIYANG_CODEX_ENTRIES, diyangCodexUnlockedBy, CHUMU_CODEX_ENTRIES, chumuCodexUnlockedBy, PAODA_CODEX_ENTRIES, paodaCodexUnlockedBy, XIAOZHENGDONG_CODEX_ENTRIES, xiaozhengdongCodexUnlockedBy, DAZHENGXI_CODEX_ENTRIES, dazhengxiCodexUnlockedBy, HONGMEN_CODEX_ENTRIES, hongmenCodexUnlockedBy, HUOSHAO_CODEX_ENTRIES, huoshaoCodexUnlockedBy } from "./codex.js?v=v5.36";

export const PUZZLES = {
  qixing: {
    slug: "qixing",
    id: "qixing-juhui",
    title: "七星聚會",
    tree: "./data/qixing_tree.json",
    startFen: "4rk3/3P5/4bP3/9/9/8P/9/1p2p2C1/3p1p3/4K1RR1 w - - 0 1",
    keyMoveCn: "炮二平四",
    // V5.4: 已發布的長片《七星聚會完整版》(2026-12-03 19:00 首播，頻道 RSS 核對過)
    youtubeUrl: "https://www.youtube.com/watch?v=2ZbylGBSmGo",
    // V5.5 覆盤：手寫解說＋古譜主變／變化（引擎驗證，work/v55/build_review.mjs 產生）。
    review: "./data/qixing_review.json",
    codex: CODEX_ENTRIES,
    unlock: codexUnlockedBy,
  },
  qiuyin: {
    slug: "qiuyin",
    id: "qiuyin-xianglong",
    title: "蚯蚓降龍",
    tree: "./data/qiuyin_tree.json",
    startFen: "3ak4/4a4/4b4/9/2p6/5R2P/9/9/4p1p2/5K2R w - - 0 1",
    keyMoveCn: "兵一進一",
    // 長片原定 12/20 才發布；發布後把網址填進 youtubeUrl，現在先導到頻道首頁。
    youtubeUrl: "",
    // 還沒有手寫解說：覆盤只用古譜樹自動產生的第二層短評。
    review: "",
    codex: QIUYIN_CODEX_ENTRIES,
    unlock: qiuyinCodexUnlockedBy,
  },
  qianli: {
    slug: "qianli",
    id: "qianli-duxing",
    title: "千里獨行",
    tree: "./data/qianli_tree.json",
    startFen: "4k4/9/3aP3b/p8/9/6n2/2P3p2/4R4/3p1p3/4K4 w - - 0 1",
    keyMoveCn: "車五平二",
    // V5.6: 已發布的長片《千里獨行完整版》(2026-12-13 19:30)
    youtubeUrl: "https://www.youtube.com/watch?v=WWnNdY-P8Fg",
    // 手寫解說：竹香齋／百局兩條古譜主變（depth 26 逐手全著法）＋三種將軍的陷阱線（取自古譜樹）。
    review: "./data/qianli_review.json",
    codex: QIANLI_CODEX_ENTRIES,
    unlock: qianliCodexUnlockedBy,
  },
  yema: {
    slug: "yema",
    id: "yema-caotian",
    title: "野馬操田",
    tree: "./data/yema_tree.json",
    startFen: "2bak4/4a4/4b4/9/6NRR/2B6/1rP1P4/3pB4/4p4/3K5 w - - 0 1",
    // 起手兩步都能守和：古譜主變車一進四，另一步車二進四。
    keyMoveCn: "車一進四",
    keyMovesCn: ["車一進四", "車二進四"],
    // 已發布的長片《野馬操田完整版》(2026-12-05 19:50)
    youtubeUrl: "https://www.youtube.com/watch?v=uax4MIXPWdw",
    // 手寫解說：正局古譜主變 85 手＋長將作負示範＋車二進四活路＋兩條陷阱線。
    review: "./data/yema_review.json",
    codex: YEMA_CODEX_ENTRIES,
    unlock: yemaCodexUnlockedBy,
  },
  // V5.9.2：影片做過的五局補進遊戲（樹：work/v592/gen/<slug>/，起手數字對照各局 audit）。
  // 紅先勝的局（goal: "win"）只有將死黑方才算破局，和棋不算。
  kaichuang: {
    slug: "kaichuang",
    id: "kaichuang-yaoyue",
    title: "開窗邀月",
    tree: "./data/kaichuang_tree.json",
    startFen: "1n1k1a3/R8/b2ab4/2R6/9/6C2/9/4C4/3pArn1c/4K4 w - - 0 1",
    keyMoveCn: "車七進三",
    goal: "win",
    // 已發布的 Ep1《開窗邀月》(2026-11-28)
    youtubeUrl: "https://www.youtube.com/watch?v=TfLRyImmbXM",
    review: "",
    codex: KAICHUANG_CODEX_ENTRIES,
    unlock: kaichuangCodexUnlockedBy,
  },
  cema: {
    slug: "cema",
    id: "cema-rucheng",
    title: "策馬入城",
    tree: "./data/cema_tree.json",
    startFen: "2bak1C2/3caP3/4b4/3N1Cn2/9/9/9/8n/4p4/5K3 w - - 0 1",
    keyMoveCn: "兵四進一",
    goal: "win",
    // 已發布的 Ep2《策馬入城》(2026-11-30)
    youtubeUrl: "https://www.youtube.com/watch?v=xhwaLoySuS8",
    review: "",
    codex: CEMA_CODEX_ENTRIES,
    unlock: cemaCodexUnlockedBy,
  },
  beishui: {
    slug: "beishui",
    id: "beishui-zhansheng",
    title: "背水戰勝",
    tree: "./data/beishui_tree.json",
    startFen: "3R4C/3P1P3/4kan2/9/C4PbN1/1n3N3/9/5p3/r3p4/3K5 w - - 0 1",
    keyMoveCn: "車六平五",
    goal: "win",
    youtubeUrl: "",
    // V5.20.2: IG 拋題盤貼文；有設定 igUrl 的關卡才會顯示「回 IG 貼文留言討論」按鈕（對局中＋破關戰報）。
    igUrl: "https://www.instagram.com/reel/DhP6YxiTvVN/",
    review: "./data/beishui_review.json",
    codex: BEISHUI_CODEX_ENTRIES,
    unlock: beishuiCodexUnlockedBy,
  },
  // V5.21：第三局新增紅先勝《落花流水》（明《適情雅趣》卷三第 200 局），樹：/workspace/古譜一殺/落花流水/gen/
  luohua: {
    slug: "luohua",
    id: "luohua-liushui",
    title: "落花流水",
    tree: "./data/luohua_tree.json",
    startFen: "3a1k3/R3a4/4b1P2/3R4C/9/4C1N2/r8/9/2r1p4/3K5 w - - 0 1",
    keyMoveCn: "車六進三",
    goal: "win",
    youtubeUrl: "",
    review: "./data/luohua_review.json",
    codex: LUOHUA_CODEX_ENTRIES,
    unlock: luohuaCodexUnlockedBy,
  },
  mingxiu: {
    slug: "mingxiu",
    id: "mingxiu-zhandao",
    title: "明修棧道",
    tree: "./data/mingxiu_tree.json",
    startFen: "3r1k3/C5P2/b4a3/CR2R4/9/9/9/2n6/5pr2/4K4 w - - 0 1",
    keyMoveCn: "兵三平四",
    goal: "win",
    youtubeUrl: "",
    review: "./data/mingxiu_review.json",
    codex: MINGXIU_CODEX_ENTRIES,
    unlock: mingxiuCodexUnlockedBy,
  },
  jianggong: {
    slug: "jianggong",
    id: "jianggong-diaowei",
    title: "姜公釣渭",
    tree: "./data/jianggong_tree.json",
    startFen: "4ka3/4aN3/9/RC7/2b2Pb2/9/9/4pp3/3nr3r/5K3 w - - 0 1",
    keyMoveCn: "車九進三",
    goal: "win",
    youtubeUrl: "",
    review: "./data/jianggong_review.json",
    codex: JIANGGONG_CODEX_ENTRIES,
    unlock: jianggongCodexUnlockedBy,
  },
  liqing: {
    slug: "liqing",
    id: "liqing-diguo",
    title: "立傾敵國",
    tree: "./data/liqing_tree.json",
    startFen: "4ka3/2R1aR3/3cb4/9/3N5/9/9/C3C4/3p1pnr1/4K4 w - - 0 1",
    keyMoveCn: "車七進一",
    goal: "win",
    youtubeUrl: "",
    review: "./data/liqing_review.json",
    codex: LIQING_CODEX_ENTRIES,
    unlock: liqingCodexUnlockedBy,
  },
  xiliu: {
    slug: "xiliu",
    id: "xiliu-tunbing",
    title: "細柳屯兵",
    tree: "./data/xiliu_tree.json",
    startFen: "2Pak4/CR2a1P2/4b2R1/9/9/1C7/4c4/9/2nr1p3/1r1cK1B2 w - - 0 1",
    keyMoveCn: "車二進二",
    goal: "win",
    youtubeUrl: "",
    review: "./data/xiliu_review.json",
    codex: XILIU_CODEX_ENTRIES,
    unlock: xiliuCodexUnlockedBy,
  },
  zhanru: {
    slug: "zhanru",
    id: "zhanru-liehuo",
    title: "戰如烈火",
    tree: "./data/zhanru_tree.json",
    startFen: "2b1ka3/4a3c/4b4/6n2/7RN/9/9/3CCR3/2rp1p3/4KAr1c w - - 0 1",
    keyMoveCn: "車四進七",
    goal: "win",
    youtubeUrl: "",
    review: "./data/zhanru_review.json",
    codex: ZHANRU_CODEX_ENTRIES,
    unlock: zhanruCodexUnlockedBy,
  },
  jingzhong: {
    slug: "jingzhong",
    id: "jingzhong-baoguo",
    title: "精忠報國",
    tree: "./data/jingzhong_tree.json",
    startFen: "C4kbN1/R2Pa4/4ca3/4rNR2/6b2/6c2/9/4C4/4p3r/5K3 w - - 0 1",
    keyMoveCn: "車三進三",
    goal: "win",
    youtubeUrl: "",
    review: "./data/jingzhong_review.json",
    codex: JINGZHONG_CODEX_ENTRIES,
    unlock: jingzhongCodexUnlockedBy,
  },
  qianhou: {
    slug: "qianhou",
    id: "qianhou-juelun",
    title: "前後絕倫",
    tree: "./data/qianhou_tree.json",
    startFen: "3ak4/4a4/4b4/6N2/9/3rC4/4c4/4BR2C/1n1rA4/4KA3 w - - 0 1",
    keyMoveCn: "車四進七",
    goal: "win",
    youtubeUrl: "",
    review: "./data/qianhou_review.json",
    codex: QIANHOU_CODEX_ENTRIES,
    unlock: qianhouCodexUnlockedBy,
  },
  qunshu: {
    slug: "qunshu",
    id: "qunshu-zhengxue",
    title: "群鼠爭穴",
    tree: "./data/qunshu_tree.json",
    startFen: "3k2b2/4P4/crR1b2Rc/9/9/9/9/1C3N1C1/4p1r2/2p2K3 w - - 0 1",
    keyMoveCn: "車七進二",
    goal: "win",
    youtubeUrl: "",
    review: "./data/qunshu_review.json",
    codex: QUNSHU_CODEX_ENTRIES,
    unlock: qunshuCodexUnlockedBy,
  },
  sanxian: {
    slug: "sanxian",
    id: "sanxian-yuezu",
    title: "三獻刖足",
    tree: "./data/sanxian_tree.json",
    startFen: "3k5/1PR1a4/2Nab3b/6C2/9/4n4/9/9/2cp5/1rc1K2R1 w - - 0 1",
    keyMoveCn: "車二進九",
    goal: "win",
    youtubeUrl: "",
    review: "./data/sanxian_review.json",
    codex: SANXIAN_CODEX_ENTRIES,
    unlock: sanxianCodexUnlockedBy,
  },
  sanqing: {
    slug: "sanqing",
    id: "sanqing-zhuge",
    title: "三請諸葛",
    tree: "./data/sanqing_tree.json",
    startFen: "3ak1P1P/4a4/9/9/4p3C/c3C1R2/9/5p3/2rp5/4K1R2 w - - 0 1",
    keyMoveCn: "兵三平四",
    goal: "win",
    youtubeUrl: "",
    review: "./data/sanqing_review.json",
    codex: SANQING_CODEX_ENTRIES,
    unlock: sanqingCodexUnlockedBy,
  },
  sanqi: {
    slug: "sanqi",
    id: "sanqi-zhouyu",
    title: "三氣周瑜",
    tree: "./data/sanqi_tree.json",
    startFen: "2b1ka3/3Pa4/4b1c2/6RC1/3R2c2/8C/9/2n6/3p3r1/4K4 w - - 0 1",
    keyMoveCn: "炮一進五",
    goal: "win",
    youtubeUrl: "",
    review: "./data/sanqi_review.json",
    codex: SANQI_CODEX_ENTRIES,
    unlock: sanqiCodexUnlockedBy,
  },
  pingma: {
    slug: "pingma",
    id: "pingma-dujiang",
    title: "憑馬渡江",
    tree: "./data/pingma_tree.json",
    startFen: "2b2a3/C3a4/3kb4/9/9/5RN2/9/1C7/r2r1p3/4K4 w - - 0 1",
    keyMoveCn: "車四平六",
    goal: "win",
    youtubeUrl: "",
    review: "./data/pingma_review.json",
    codex: PINGMA_CODEX_ENTRIES,
    unlock: pingmaCodexUnlockedBy,
  },
  qunhu: {
    slug: "qunhu",
    id: "qunhu-zhengcan",
    title: "群虎爭餐",
    tree: "./data/qunhu_tree.json",
    startFen: "2bk1a3/1R2a2N1/rCc1b4/9/9/9/9/4C2R1/3r1p3/4K4 w - - 0 1",
    keyMoveCn: "車八平六",
    goal: "win",
    youtubeUrl: "",
    review: "./data/qunhu_review.json",
    codex: QUNHU_CODEX_ENTRIES,
    unlock: qunhuCodexUnlockedBy,
  },
  jingxing: {
    slug: "jingxing",
    id: "jingxing-zisui",
    title: "徑行自遂",
    tree: "./data/jingxing_tree.json",
    startFen: "6b2/1N3k2C/5a3/3R5/9/R8/9/4c1n2/3p5/3AKAr1c w - - 0 1",
    keyMoveCn: "車六進二",
    goal: "win",
    youtubeUrl: "",
    review: "./data/jingxing_review.json",
    codex: JINGXING_CODEX_ENTRIES,
    unlock: jingxingCodexUnlockedBy,
  },
  jinmen: {
    slug: "jinmen",
    id: "jinmen-dailou",
    title: "金門待漏",
    tree: "./data/jinmen_tree.json",
    startFen: "3ak4/R3a1P1R/b3b4/1C7/4c4/9/9/9/2r3r2/4K4 w - - 0 1",
    keyMoveCn: "車一進一",
    goal: "win",
    youtubeUrl: "",
    review: "./data/jinmen_review.json",
    codex: JINMEN_CODEX_ENTRIES,
    unlock: jinmenCodexUnlockedBy,
  },
  weizhen: {
    slug: "weizhen",
    id: "weizhen-sihai",
    title: "威鎮四海",
    tree: "./data/weizhen_tree.json",
    startFen: "2b2k3/1R2a1P2/3a5/4p1N2/6b2/9/3nP4/4C1C2/3rAp3/c1nAK4 w - - 0 1",
    keyMoveCn: "兵三平四",
    goal: "win",
    youtubeUrl: "",
    review: "./data/weizhen_review.json",
    codex: WEIZHEN_CODEX_ENTRIES,
    unlock: weizhenCodexUnlockedBy,
  },
  menghu: {
    slug: "menghu",
    id: "menghu-rushan",
    title: "猛虎入山",
    tree: "./data/menghu_tree.json",
    startFen: "2bakcb2/4a4/9/2N6/1C7/3R5/4R4/4K4/5r3/2n2r3 w - - 0 1",
    keyMoveCn: "車六進五",
    goal: "win",
    youtubeUrl: "",
    review: "./data/menghu_review.json",
    codex: MENGHU_CODEX_ENTRIES,
    unlock: menghuCodexUnlockedBy,
  },
  fengshan: {
    slug: "fengshan",
    id: "fengshan-kailu",
    title: "逢山開路",
    tree: "./data/fengshan_tree.json",
    startFen: "1Nba1k1n1/7P1/9/1P2R1n2/5rb2/9/9/C3R4/3p1r3/c3K4 w - - 0 1",
    keyMoveCn: "前車平四",
    goal: "win",
    youtubeUrl: "",
    review: "./data/fengshan_review.json",
    codex: FENGSHAN_CODEX_ENTRIES,
    unlock: fengshanCodexUnlockedBy,
  },
  fangmi: {
    slug: "fangmi",
    id: "fangmi-liuhe",
    title: "放彌六合",
    tree: "./data/fangmi_tree.json",
    startFen: "3ack3/1NR1a1P2/3n2R2/9/2C6/9/9/9/1r2p2r1/3K5 w - - 0 1",
    keyMoveCn: "車三平四",
    goal: "win",
    youtubeUrl: "",
    review: "./data/fangmi_review.json",
    codex: FANGMI_CODEX_ENTRIES,
    unlock: fangmiCodexUnlockedBy,
  },
  xueye: {
    slug: "xueye",
    id: "xueye-fangdai",
    title: "雪夜訪戴",
    tree: "./data/xueye_tree.json",
    startFen: "1c2kar2/3Pa4/N3b4/4C2R1/2b1CR3/9/9/9/5p3/2rnK4 w - - 0 1",
    keyMoveCn: "車四進四",
    goal: "win",
    youtubeUrl: "",
    review: "./data/xueye_review.json",
    codex: XUEYE_CODEX_ENTRIES,
    unlock: xueyeCodexUnlockedBy,
  },
  zhizao: {
    slug: "zhizao",
    id: "zhizao-zhusuo",
    title: "直造竹所",
    tree: "./data/zhizao_tree.json",
    startFen: "3k5/4R4/4b3R/2r1p4/9/7C1/9/9/5pr2/4K4 w - - 0 1",
    keyMoveCn: "車五進一",
    goal: "win",
    youtubeUrl: "",
    review: "./data/zhizao_review.json",
    codex: ZHIZAO_CODEX_ENTRIES,
    unlock: zhizaoCodexUnlockedBy,
  },
  tuixian: {
    slug: "tuixian",
    id: "tuixian-shibu",
    title: "退閒式步",
    tree: "./data/tuixian_tree.json",
    startFen: "C3ka3/4aP1r1/nR2c4/p8/6b2/9/9/2C6/3p1p3/c1rAK4 w - - 0 1",
    keyMoveCn: "車八進二",
    goal: "win",
    youtubeUrl: "",
    review: "./data/tuixian_review.json",
    codex: TUIXIAN_CODEX_ENTRIES,
    unlock: tuixianCodexUnlockedBy,
  },
  yuanfei: {
    slug: "yuanfei",
    id: "yuanfei-leitian",
    title: "鳶飛淚天",
    tree: "./data/yuanfei_tree.json",
    startFen: "4k3C/5N1rC/5c3/4p4/4N4/9/9/6n2/2r2p3/3RK4 w - - 0 1",
    keyMoveCn: "馬四進二",
    goal: "win",
    youtubeUrl: "",
    review: "./data/yuanfei_review.json",
    codex: YUANFEI_CODEX_ENTRIES,
    unlock: yuanfeiCodexUnlockedBy,
  },
  diyang: {
    slug: "diyang",
    id: "diyang-chufan",
    title: "羝羊觸藩",
    tree: "./data/diyang_tree.json",
    startFen: "1rbckaP2/3PaP1r1/1P2b4/1R7/Nn7/CRBp1n3/4C4/9/4p1p2/1c3K3 w - - 0 1",
    keyMoveCn: "兵三平四",
    goal: "win",
    youtubeUrl: "",
    review: "./data/diyang_review.json",
    codex: DIYANG_CODEX_ENTRIES,
    unlock: diyangCodexUnlockedBy,
  },
  chumu: {
    slug: "chumu",
    id: "chumu-jingxin",
    title: "觸目驚心",
    tree: "./data/chumu_tree.json",
    startFen: "C3ka1r1/3Ra4/9/5NR2/9/9/9/9/r2p1pc2/4K4 w - - 0 1",
    keyMoveCn: "車六平五",
    goal: "win",
    youtubeUrl: "",
    review: "./data/chumu_review.json",
    codex: CHUMU_CODEX_ENTRIES,
    unlock: chumuCodexUnlockedBy,
  },
  paoda: {
    slug: "paoda",
    id: "paoda-lianglang",
    title: "炮打兩狼關",
    tree: "./data/paoda_tree.json",
    startFen: "1r1k1CR2/1P3P3/6P2/c8/9/9/4P4/6p2/3p1r3/4K4 w - - 0 1",
    keyMoveCn: "炮四平八",
    youtubeUrl: "",
    review: "",
    codex: PAODA_CODEX_ENTRIES,
    unlock: paodaCodexUnlockedBy,
  },
  xiaozhengdong: {
    slug: "xiaozhengdong",
    id: "xiao-zhengdong",
    title: "小征東",
    tree: "./data/xiaozhengdong_tree.json",
    startFen: "4ck3/3PP4/b4r3/8C/8C/7R1/6P1R/3p5/4p4/3K5 w - - 0 1",
    keyMoveCn: "兵五進一",
    youtubeUrl: "",
    review: "",
    codex: XIAOZHENGDONG_CODEX_ENTRIES,
    unlock: xiaozhengdongCodexUnlockedBy,
  },
  dazhengxi: {
    slug: "dazhengxi",
    id: "da-zhengxi",
    title: "大征西",
    tree: "./data/dazhengxi_tree.json",
    startFen: "4ck3/2P1P4/5r3/6C2/6C2/6R1R/9/p2p5/4p4/3K2B2 w - - 0 1",
    keyMoveCn: "前炮平四",
    youtubeUrl: "",
    review: "",
    codex: DAZHENGXI_CODEX_ENTRIES,
    unlock: dazhengxiCodexUnlockedBy,
  },
  // 紅先黑勝（goal: "survive"）：古譜與引擎都判紅方必輸，挑戰撐幾回合；排行榜陣亡組本來就是撐越多回合排越前。
  hongmen: {
    slug: "hongmen",
    id: "hongmen-yeyan",
    title: "鴻門宴",
    tree: "./data/hongmen_tree.json",
    startFen: "9/4R4/3k5/3r2P2/9/7C1/7C1/c1p1p4/3Npp1R1/3K5 w - - 0 1",
    keyMoveCn: "前炮平六",
    goal: "survive",
    youtubeUrl: "",
    review: "",
    codex: HONGMEN_CODEX_ENTRIES,
    unlock: hongmenCodexUnlockedBy,
  },
  huoshao: {
    slug: "huoshao",
    id: "huoshao-lianying",
    title: "火燒連營",
    tree: "./data/huoshao_tree.json",
    startFen: "3k5/4R4/4b3C/9/1P4RCc/6B2/9/4p4/3pp2p1/5K3 w - - 0 1",
    keyMoveCn: "車三進四",
    goal: "survive",
    youtubeUrl: "",
    review: "",
    codex: HUOSHAO_CODEX_ENTRIES,
    unlock: huoshaoCodexUnlockedBy,
  },
};

export const DEFAULT_SLUG = "qixing";

/** V5.4 channel funnel. */
export const CHANNEL = {
  youtube: "https://www.youtube.com/channel/UCfENJAS69bzh0CyrsihL-1g",
  instagram: "https://www.instagram.com/gupu_yisha/",
  threads: "https://www.threads.net/@gupu_yisha",
};
export const SITE_URL = "https://rayimagestudio.com/gupu-yisha/";

/** The puzzle's own walkthrough video, or the channel when its long-form isn't out yet. */
export function walkthroughOf(meta) {
  if (meta && meta.youtubeUrl) return { url: meta.youtubeUrl, label: "看這盤完整解析（YouTube）", exact: true };
  return { url: CHANNEL.youtube, label: "看古譜一殺解析（YouTube）", exact: false };
}

/**
 * V5.9.3 prominent video links (main screen + 古譜書庫 row buttons).
 * exact → the puzzle's own YouTube video; otherwise the channel, labelled honestly 「看古譜一殺頻道」.
 */
export function videoLinkOf(meta) {
  if (meta && meta.youtubeUrl) return { url: meta.youtubeUrl, mainLabel: "看這局古譜解說", listLabel: "看解說影片", exact: true };
  return { url: CHANNEL.youtube, mainLabel: "看古譜一殺頻道", listLabel: "看古譜一殺頻道", exact: false };
}

/** V5.20.2: the puzzle's IG post (拋題盤), or "" when the puzzle has none → no IG discussion button. */
export function igPostOf(meta) {
  const u = meta && typeof meta.igUrl === "string" ? meta.igUrl.trim() : "";
  return /^https:\/\/(www\.)?instagram\.com\//.test(u) ? u : "";
}

/** Clean canonical link that opens this exact puzzle (七星聚會 is the bare site URL). */
export function puzzleUrl(slug) {
  return slug && slug !== DEFAULT_SLUG ? SITE_URL + "?puzzle=" + slug : SITE_URL;
}

/** slug or id (any case, 前後空白) → slug; unknown → null. */
export function slugOf(value) {
  const v = String(value == null ? "" : value).trim().toLowerCase();
  if (!v) return null;
  for (const p of Object.values(PUZZLES)) if (v === p.slug || v === p.id) return p.slug;
  return null;
}

/** Which puzzle a URL search string asks for (default 七星聚會). */
export function slugFromSearch(search) {
  let raw = null;
  try {
    raw = new URLSearchParams(search || "").get("puzzle");
  } catch {
    raw = null;
  }
  return slugOf(raw) || DEFAULT_SLUG;
}
