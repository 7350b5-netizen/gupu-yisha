// V5.14: 「分享給朋友」 on the 江湖對弈 page.
import { wireShare, wireCopyLink } from "./share.js?v=v5.17.2";
const DUIYI_URL = "https://rayimagestudio.com/gupu-yisha/duiyi.html";
wireShare(document.getElementById("share-friend"), () => ({
  title: "古譜一殺・江湖對弈",
  text: "來《古譜一殺・江湖對弈》跟象棋引擎全盤實戰一局，免下載直接下：",
  url: DUIYI_URL,
}));
// V5.17.2: 「複製網址」 copies only the clean 江湖對弈 URL.
wireCopyLink(document.getElementById("copy-link"), () => DUIYI_URL);
