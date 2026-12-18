// V5.14: 「分享給朋友」 on the 江湖對弈 page.
import { wireShare } from "./share.js?v=v5.16";
wireShare(document.getElementById("share-friend"), () => ({
  title: "古譜一殺・江湖對弈",
  text: "來《古譜一殺・江湖對弈》跟象棋引擎全盤實戰一局，免下載直接下：",
  url: "https://rayimagestudio.com/gupu-yisha/duiyi.html",
}));
