/**
 * V5.25: paint the opening pieces as soon as the empty SVG board is parsed.
 * Classic script (not a module) so it does not wait for the app.js module graph
 * or the puzzle tree JSON. app.js / duiyi.js replace this preview with the live board.
 */
(function () {
  var board = document.getElementById("board");
  if (!board || board.getAttribute("data-boot") === "1") return;

  var START_FEN = {
    qixing: "4rk3/3P5/4bP3/9/9/8P/9/1p2p2C1/3p1p3/4K1RR1 w - - 0 1",
    "qixing-juhui": "4rk3/3P5/4bP3/9/9/8P/9/1p2p2C1/3p1p3/4K1RR1 w - - 0 1",
    qiuyin: "3ak4/4a4/4b4/9/2p6/5R2P/9/9/4p1p2/5K2R w - - 0 1",
    "qiuyin-xianglong": "3ak4/4a4/4b4/9/2p6/5R2P/9/9/4p1p2/5K2R w - - 0 1",
    qianli: "4k4/9/3aP3b/p8/9/6n2/2P3p2/4R4/3p1p3/4K4 w - - 0 1",
    "qianli-duxing": "4k4/9/3aP3b/p8/9/6n2/2P3p2/4R4/3p1p3/4K4 w - - 0 1",
    yema: "2bak4/4a4/4b4/9/6NRR/2B6/1rP1P4/3pB4/4p4/3K5 w - - 0 1",
    "yema-caotian": "2bak4/4a4/4b4/9/6NRR/2B6/1rP1P4/3pB4/4p4/3K5 w - - 0 1",
    kaichuang: "1n1k1a3/R8/b2ab4/2R6/9/6C2/9/4C4/3pArn1c/4K4 w - - 0 1",
    "kaichuang-yaoyue": "1n1k1a3/R8/b2ab4/2R6/9/6C2/9/4C4/3pArn1c/4K4 w - - 0 1",
    cema: "2bak1C2/3caP3/4b4/3N1Cn2/9/9/9/8n/4p4/5K3 w - - 0 1",
    "cema-rucheng": "2bak1C2/3caP3/4b4/3N1Cn2/9/9/9/8n/4p4/5K3 w - - 0 1",
    beishui: "3R4C/3P1P3/4kan2/9/C4PbN1/1n3N3/9/5p3/r3p4/3K5 w - - 0 1",
    "beishui-zhansheng": "3R4C/3P1P3/4kan2/9/C4PbN1/1n3N3/9/5p3/r3p4/3K5 w - - 0 1",
    luohua: "3a1k3/R3a4/4b1P2/3R4C/9/4C1N2/r8/9/2r1p4/3K5 w - - 0 1",
    "luohua-liushui": "3a1k3/R3a4/4b1P2/3R4C/9/4C1N2/r8/9/2r1p4/3K5 w - - 0 1",
    mingxiu: "3r1k3/C5P2/b4a3/CR2R4/9/9/9/2n6/5pr2/4K4 w - - 0 1",
    "mingxiu-zhandao": "3r1k3/C5P2/b4a3/CR2R4/9/9/9/2n6/5pr2/4K4 w - - 0 1",
    jianggong: "4ka3/4aN3/9/RC7/2b2Pb2/9/9/4pp3/3nr3r/5K3 w - - 0 1",
    "jianggong-diaowei": "4ka3/4aN3/9/RC7/2b2Pb2/9/9/4pp3/3nr3r/5K3 w - - 0 1",
    liqing: "4ka3/2R1aR3/3cb4/9/3N5/9/9/C3C4/3p1pnr1/4K4 w - - 0 1",
    "liqing-diguo": "4ka3/2R1aR3/3cb4/9/3N5/9/9/C3C4/3p1pnr1/4K4 w - - 0 1",
    xiliu: "2Pak4/CR2a1P2/4b2R1/9/9/1C7/4c4/9/2nr1p3/1r1cK1B2 w - - 0 1",
    "xiliu-tunbing": "2Pak4/CR2a1P2/4b2R1/9/9/1C7/4c4/9/2nr1p3/1r1cK1B2 w - - 0 1",
    zhanru: "2b1ka3/4a3c/4b4/6n2/7RN/9/9/3CCR3/2rp1p3/4KAr1c w - - 0 1",
    "zhanru-liehuo": "2b1ka3/4a3c/4b4/6n2/7RN/9/9/3CCR3/2rp1p3/4KAr1c w - - 0 1",
    jingzhong: "C4kbN1/R2Pa4/4ca3/4rNR2/6b2/6c2/9/4C4/4p3r/5K3 w - - 0 1",
    "jingzhong-baoguo": "C4kbN1/R2Pa4/4ca3/4rNR2/6b2/6c2/9/4C4/4p3r/5K3 w - - 0 1",
    qianhou: "3ak4/4a4/4b4/6N2/9/3rC4/4c4/4BR2C/1n1rA4/4KA3 w - - 0 1",
    "qianhou-juelun": "3ak4/4a4/4b4/6N2/9/3rC4/4c4/4BR2C/1n1rA4/4KA3 w - - 0 1",
    qunshu: "3k2b2/4P4/crR1b2Rc/9/9/9/9/1C3N1C1/4p1r2/2p2K3 w - - 0 1",
    "qunshu-zhengxue": "3k2b2/4P4/crR1b2Rc/9/9/9/9/1C3N1C1/4p1r2/2p2K3 w - - 0 1",
    sanxian: "3k5/1PR1a4/2Nab3b/6C2/9/4n4/9/9/2cp5/1rc1K2R1 w - - 0 1",
    "sanxian-yuezu": "3k5/1PR1a4/2Nab3b/6C2/9/4n4/9/9/2cp5/1rc1K2R1 w - - 0 1",
    sanqing: "3ak1P1P/4a4/9/9/4p3C/c3C1R2/9/5p3/2rp5/4K1R2 w - - 0 1",
    "sanqing-zhuge": "3ak1P1P/4a4/9/9/4p3C/c3C1R2/9/5p3/2rp5/4K1R2 w - - 0 1",
    sanqi: "2b1ka3/3Pa4/4b1c2/6RC1/3R2c2/8C/9/2n6/3p3r1/4K4 w - - 0 1",
    "sanqi-zhouyu": "2b1ka3/3Pa4/4b1c2/6RC1/3R2c2/8C/9/2n6/3p3r1/4K4 w - - 0 1",
    pingma: "2b2a3/C3a4/3kb4/9/9/5RN2/9/1C7/r2r1p3/4K4 w - - 0 1",
    "pingma-dujiang": "2b2a3/C3a4/3kb4/9/9/5RN2/9/1C7/r2r1p3/4K4 w - - 0 1",
    qunhu: "2bk1a3/1R2a2N1/rCc1b4/9/9/9/9/4C2R1/3r1p3/4K4 w - - 0 1",
    "qunhu-zhengcan": "2bk1a3/1R2a2N1/rCc1b4/9/9/9/9/4C2R1/3r1p3/4K4 w - - 0 1",
    jingxing: "6b2/1N3k2C/5a3/3R5/9/R8/9/4c1n2/3p5/3AKAr1c w - - 0 1",
    "jingxing-zisui": "6b2/1N3k2C/5a3/3R5/9/R8/9/4c1n2/3p5/3AKAr1c w - - 0 1",
    jinmen: "3ak4/R3a1P1R/b3b4/1C7/4c4/9/9/9/2r3r2/4K4 w - - 0 1",
    "jinmen-dailou": "3ak4/R3a1P1R/b3b4/1C7/4c4/9/9/9/2r3r2/4K4 w - - 0 1",
    weizhen: "2b2k3/1R2a1P2/3a5/4p1N2/6b2/9/3nP4/4C1C2/3rAp3/c1nAK4 w - - 0 1",
    "weizhen-sihai": "2b2k3/1R2a1P2/3a5/4p1N2/6b2/9/3nP4/4C1C2/3rAp3/c1nAK4 w - - 0 1",
    menghu: "2bakcb2/4a4/9/2N6/1C7/3R5/4R4/4K4/5r3/2n2r3 w - - 0 1",
    "menghu-rushan": "2bakcb2/4a4/9/2N6/1C7/3R5/4R4/4K4/5r3/2n2r3 w - - 0 1",
    fengshan: "1Nba1k1n1/7P1/9/1P2R1n2/5rb2/9/9/C3R4/3p1r3/c3K4 w - - 0 1",
    "fengshan-kailu": "1Nba1k1n1/7P1/9/1P2R1n2/5rb2/9/9/C3R4/3p1r3/c3K4 w - - 0 1",
    fangmi: "3ack3/1NR1a1P2/3n2R2/9/2C6/9/9/9/1r2p2r1/3K5 w - - 0 1",
    "fangmi-liuhe": "3ack3/1NR1a1P2/3n2R2/9/2C6/9/9/9/1r2p2r1/3K5 w - - 0 1",
    xueye: "1c2kar2/3Pa4/N3b4/4C2R1/2b1CR3/9/9/9/5p3/2rnK4 w - - 0 1",
    "xueye-fangdai": "1c2kar2/3Pa4/N3b4/4C2R1/2b1CR3/9/9/9/5p3/2rnK4 w - - 0 1",
    zhizao: "3k5/4R4/4b3R/2r1p4/9/7C1/9/9/5pr2/4K4 w - - 0 1",
    "zhizao-zhusuo": "3k5/4R4/4b3R/2r1p4/9/7C1/9/9/5pr2/4K4 w - - 0 1",
    tuixian: "C3ka3/4aP1r1/nR2c4/p8/6b2/9/9/2C6/3p1p3/c1rAK4 w - - 0 1",
    "tuixian-shibu": "C3ka3/4aP1r1/nR2c4/p8/6b2/9/9/2C6/3p1p3/c1rAK4 w - - 0 1",
    yuanfei: "4k3C/5N1rC/5c3/4p4/4N4/9/9/6n2/2r2p3/3RK4 w - - 0 1",
    "yuanfei-leitian": "4k3C/5N1rC/5c3/4p4/4N4/9/9/6n2/2r2p3/3RK4 w - - 0 1",
    diyang: "1rbckaP2/3PaP1r1/1P2b4/1R7/Nn7/CRBp1n3/4C4/9/4p1p2/1c3K3 w - - 0 1",
    "diyang-chufan": "1rbckaP2/3PaP1r1/1P2b4/1R7/Nn7/CRBp1n3/4C4/9/4p1p2/1c3K3 w - - 0 1",
    chumu: "C3ka1r1/3Ra4/9/5NR2/9/9/9/9/r2p1pc2/4K4 w - - 0 1",
    "chumu-jingxin": "C3ka1r1/3Ra4/9/5NR2/9/9/9/9/r2p1pc2/4K4 w - - 0 1",
    xingrong: "2b1ka3/3Ra4/1c2b3c/N8/R8/6B2/4C1r2/C8/4Ap1n1/3AK4 w - - 0 1",
    "xingrong-chuhao": "2b1ka3/3Ra4/1c2b3c/N8/R8/6B2/4C1r2/C8/4Ap1n1/3AK4 w - - 0 1",
    zaobi: "3a1k3/2R1a4/3cb1n2/1C2N4/2b1C3R/9/9/9/r1r2p3/4K4 w - - 0 1",
    "zaobi-touguang": "3a1k3/2R1a4/3cb1n2/1C2N4/2b1C3R/9/9/9/r1r2p3/4K4 w - - 0 1",
    minmian: "4ka3/3RaP1n1/6R2/9/4P4/6C2/9/9/2rrp4/c4K3 w - - 0 1",
    "minmian-tongxin": "4ka3/3RaP1n1/6R2/9/4P4/6C2/9/9/2rrp4/c4K3 w - - 0 1",
    pima: "3k1a1R1/9/2cab4/2n1R4/2b6/4P4/3N5/3CB4/1r1p4r/4K4 w - - 0 1",
    "pima-pinghu": "3k1a1R1/9/2cab4/2n1R4/2b6/4P4/3N5/3CB4/1r1p4r/4K4 w - - 0 1",
    yanche: "2bk1a3/9/3a5/7N1/9/9/C7C/1p7/1np2p1r1/4K4 w - - 0 1",
    "yanche-kunji": "2bk1a3/9/3a5/7N1/9/9/C7C/1p7/1np2p1r1/4K4 w - - 0 1",
    lushuai: "3aka2R/1R7/c1P2P3/2P1rr3/2N5C/7C1/9/3p5/4p4/1p1K5 w - - 0 1",
    "lushuai-yingyang": "3aka2R/1R7/c1P2P3/2P1rr3/2N5C/7C1/9/3p5/4p4/1p1K5 w - - 0 1",
    paoda: "1r1k1CR2/1P3P3/6P2/c8/9/9/4P4/6p2/3p1r3/4K4 w - - 0 1",
    "paoda-lianglang": "1r1k1CR2/1P3P3/6P2/c8/9/9/4P4/6p2/3p1r3/4K4 w - - 0 1",
    xiaozhengdong: "4ck3/3PP4/b4r3/8C/8C/7R1/6P1R/3p5/4p4/3K5 w - - 0 1",
    "xiao-zhengdong": "4ck3/3PP4/b4r3/8C/8C/7R1/6P1R/3p5/4p4/3K5 w - - 0 1",
    dazhengxi: "4ck3/2P1P4/5r3/6C2/6C2/6R1R/9/p2p5/4p4/3K2B2 w - - 0 1",
    "da-zhengxi": "4ck3/2P1P4/5r3/6C2/6C2/6R1R/9/p2p5/4p4/3K2B2 w - - 0 1",
    hongmen: "9/4R4/3k5/3r2P2/9/7C1/7C1/c1p1p4/3Npp1R1/3K5 w - - 0 1",
    "hongmen-yeyan": "9/4R4/3k5/3r2P2/9/7C1/7C1/c1p1p4/3Npp1R1/3K5 w - - 0 1",
    huoshao: "3k5/4R4/4b3C/9/1P4RCc/6B2/9/4p4/3pp2p1/5K3 w - - 0 1",
    "huoshao-lianying": "3k5/4R4/4b3C/9/1P4RCc/6B2/9/4p4/3pp2p1/5K3 w - - 0 1",
    duiyi: "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1",
  };

  var GLYPH = {
    K: "帥", A: "仕", B: "相", N: "傌", R: "俥", C: "炮", P: "兵",
    k: "將", a: "士", b: "象", n: "馬", r: "車", c: "包", p: "卒",
  };

  var CELL = 48, LEFT = 41, TOP = 41, BOTTOM = 60, RAD = 23, FRAME = 20;
  var PIECE_PX = 47 / 616;
  var PIECE_W = 772 * PIECE_PX, PIECE_H = 784 * PIECE_PX;
  var PIECE_OX = -360 * PIECE_PX, PIECE_OY = -362 * PIECE_PX;
  var BODY_DY = (370 - 362) * PIECE_PX;
  var W = LEFT * 2 + 8 * CELL;
  var H = TOP + 9 * CELL + BOTTOM;
  var SVGNS = "http://www.w3.org/2000/svg";
  var PIECE_SET = /^(starwars|ink|park|macaron|kyoto|parchment|garden|tile)$/;

  function el(name, attrs) {
    var node = document.createElementNS(SVGNS, name);
    if (!attrs) return node;
    for (var k in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, k) || attrs[k] == null) continue;
      if (k === "text") node.textContent = String(attrs[k]);
      else node.setAttribute(k, String(attrs[k]));
    }
    return node;
  }
  function X(x) { return LEFT + x * CELL; }
  function Y(y) { return TOP + (9 - y) * CELL; }

  function currentTheme() {
    var drawn = (document.documentElement.getAttribute("data-theme-draw") || "").toLowerCase();
    if (PIECE_SET.test(drawn) || drawn === "classic") return drawn;
    var attr = (document.documentElement.dataset.theme || "").toLowerCase();
    if (PIECE_SET.test(attr)) return attr;
    return "classic";
  }

  function openingFen() {
    var path = (location.pathname || "").toLowerCase();
    if (path.indexOf("duiyi") >= 0) return START_FEN.duiyi;
    var raw = "";
    try { raw = (new URLSearchParams(location.search || "").get("puzzle") || "").trim().toLowerCase(); } catch (e) {}
    return START_FEN[raw] || START_FEN.qixing;
  }

  function parseFen(fen) {
    var rows = String(fen).trim().split(/\s+/)[0].split("/");
    var out = [];
    for (var r = 0; r < rows.length && r < 10; r++) {
      var y = 9 - r, x = 0, row = rows[r];
      for (var i = 0; i < row.length; i++) {
        var ch = row.charAt(i);
        if (ch >= "1" && ch <= "9") x += Number(ch);
        else { out.push({ x: x, y: y, piece: ch }); x++; }
      }
    }
    return out;
  }

  function pieceHref(theme, piece) {
    if (!PIECE_SET.test(theme)) return "./assets/v52/piece-matte.svg?v=v5.2";
    var up = piece.toUpperCase();
    var file = (piece === up ? "r-" : "b-") + up;
    return "./assets/themes/" + theme + "/pieces/" + file + ".webp?v=v5.23";
  }

  var theme = currentTheme();
  var pieces = parseFen(openingFen());
  board.setAttribute("viewBox", "0 0 " + W + " " + H);
  board.setAttribute("data-boot", "1");

  var defs = el("defs");
  var cast = el("filter", { id: "castShadow", x: "-120%", y: "-120%", width: "340%", height: "340%" });
  cast.appendChild(el("feGaussianBlur", { stdDeviation: "4.2" }));
  var contact = el("filter", { id: "contactShadow", x: "-120%", y: "-120%", width: "340%", height: "340%" });
  contact.appendChild(el("feGaussianBlur", { stdDeviation: "1.8" }));
  defs.appendChild(cast);
  defs.appendChild(contact);

  var root = el("g");
  var gx0 = X(0), gy0 = Y(9);
  root.appendChild(el("rect", { x: gx0 - 4, y: gy0 - 4, width: 8 * CELL + 8, height: 9 * CELL + 8, class: "frame" }));
  var lines = [];
  for (var x = 0; x < 9; x++) {
    if (x === 0 || x === 8) lines.push([X(x), Y(0), X(x), Y(9)]);
    else {
      lines.push([X(x), Y(0), X(x), Y(4)]);
      lines.push([X(x), Y(5), X(x), Y(9)]);
    }
  }
  for (var y = 0; y < 10; y++) lines.push([X(0), Y(y), X(8), Y(y)]);
  lines.push([X(3), Y(0), X(5), Y(2)], [X(5), Y(0), X(3), Y(2)], [X(3), Y(9), X(5), Y(7)], [X(5), Y(9), X(3), Y(7)]);
  for (var li = 0; li < lines.length; li++) {
    var ln = lines[li];
    root.appendChild(el("line", { x1: ln[0] + 0.7, y1: ln[1] + 0.7, x2: ln[2] + 0.7, y2: ln[3] + 0.7, class: "grid-hi" }));
  }
  for (var lj = 0; lj < lines.length; lj++) {
    var ln2 = lines[lj];
    root.appendChild(el("line", { x1: ln2[0], y1: ln2[1], x2: ln2[2], y2: ln2[3], class: "grid" }));
  }
  var stars = [[1, 2], [7, 2], [1, 7], [7, 7], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]];
  for (var s = 0; s < stars.length; s++) {
    var sx = stars[s][0], sy = stars[s][1];
    var dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (var d = 0; d < dirs.length; d++) {
      var dx = dirs[d][0], dy = dirs[d][1];
      if (sx + dx < 0 || sx + dx > 8 || sy + dy < 0 || sy + dy > 9) continue;
      var cx = X(sx) + dx * 4, cy = Y(sy) - dy * 4;
      root.appendChild(el("path", { d: "M" + (cx + dx * 5) + "," + cy + " H" + cx + " V" + (cy - dy * 5), class: "star" }));
    }
  }
  var midY = (Y(5) + Y(4)) / 2;
  root.appendChild(el("text", { x: X(2.42), y: midY + 0.9, class: "river-hi", "text-anchor": "middle", "dominant-baseline": "central", text: "楚河" }));
  root.appendChild(el("text", { x: X(6.58), y: midY + 0.9, class: "river-hi", "text-anchor": "middle", "dominant-baseline": "central", text: "漢界" }));
  root.appendChild(el("text", { x: X(2.42), y: midY, class: "river", "text-anchor": "middle", "dominant-baseline": "central", text: "楚河" }));
  root.appendChild(el("text", { x: X(6.58), y: midY, class: "river", "text-anchor": "middle", "dominant-baseline": "central", text: "漢界" }));
  root.appendChild(el("text", {
    x: W / 2, y: H - FRAME - 9, class: "legend", "text-anchor": "middle", "dominant-baseline": "central",
    text: "紅 帥仕相傌俥炮兵 · 黑 將士象馬車包卒",
  }));

  pieces.sort(function (a, b) { return b.y - a.y || a.x - b.x; });
  for (var p = 0; p < pieces.length; p++) {
    var pc = pieces[p];
    var red = pc.piece === pc.piece.toUpperCase();
    var g = el("g", { class: "piece " + (red ? "red" : "black") + (PIECE_SET.test(theme) ? " piece-art" : "") });
    g.style.transform = "translate(" + X(pc.x) + "px, " + Y(pc.y) + "px)";
    g.appendChild(el("ellipse", { cx: 6, cy: BODY_DY + 8.5, rx: RAD, ry: RAD - 2, class: "pshadow pshadow-cast51", filter: "url(#castShadow)" }));
    g.appendChild(el("ellipse", { cx: 2, cy: BODY_DY + 3, rx: RAD - 1.5, ry: RAD - 2, class: "pshadow pshadow-contact52", filter: "url(#contactShadow)" }));
    var lift = el("g", { class: "lift" });
    var href = pieceHref(theme, pc.piece);
    if (PIECE_SET.test(theme)) {
      lift.appendChild(el("image", { href: href, x: -24.5, y: -24.5, width: 49, height: 49, class: "disc-img" }));
    } else {
      lift.appendChild(el("image", { href: href, x: PIECE_OX, y: PIECE_OY, width: PIECE_W, height: PIECE_H, class: "disc-img" }));
    }
    var glyph = GLYPH[pc.piece] || pc.piece;
    var face = el("g", { class: "face" });
    face.appendChild(el("text", { x: "-0.55", y: "0.25", "text-anchor": "middle", "dominant-baseline": "central", class: "glyph-sh", text: glyph }));
    face.appendChild(el("text", { x: "0.5", y: "1.55", "text-anchor": "middle", "dominant-baseline": "central", class: "glyph-hi", text: glyph }));
    face.appendChild(el("text", { y: "0.9", "text-anchor": "middle", "dominant-baseline": "central", class: "glyph", text: glyph }));
    lift.appendChild(face);
    g.appendChild(lift);
    root.appendChild(g);
  }

  board.appendChild(defs);
  board.appendChild(root);
})();
