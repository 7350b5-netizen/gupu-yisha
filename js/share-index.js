// V5.14: 「分享給朋友」 on the 古譜殘局 page.
import { PUZZLES, SITE_URL, slugFromSearch } from "./puzzles.js?v=v5.9.3";
import { wireShare, wireCopyLink } from "./share.js?v=v5.17.2";

function payload() {
  const params = new URLSearchParams(location.search);
  const raw = params.get("puzzle");
  // No ?puzzle= → the 書庫 entrance: share the main entry URL.
  if (!raw) return { title: "古譜一殺・古譜殘局", text: "來《古譜一殺》挑戰古譜殘局，點開就能直接走棋：", url: SITE_URL };
  const slug = slugFromSearch(location.search);
  const meta = PUZZLES[slug];
  const name = meta ? meta.title : document.getElementById("title").textContent.trim();
  return {
    title: "古譜一殺・" + name,
    text: "這盤古譜殘局《" + name + "》你能破局嗎？點開就能直接走棋：",
    url: SITE_URL + "?puzzle=" + encodeURIComponent(slug),
  };
}
wireShare(document.getElementById("share-friend"), payload);

// V5.17.2: 「複製網址」 copies only the clean URL that 「分享給朋友」 shares (no caption).
wireCopyLink(document.getElementById("copy-link"), () => payload().url);
