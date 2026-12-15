/* host.js — runs the xiangqi engine inside its own Web Worker, so nothing the engine does (loading, thread start-up,
 * waiting on its search threads) can ever block the page's main thread. Messages:
 *   page -> host: {type:"init", url}  {type:"cmd", cmd}
 *   host -> page: {type:"ready"}  {type:"line", line}  {type:"error", message} */
let engine = null;
self.onmessage = async (event) => {
  const data = event.data || {};
  if (data.type === "init") {
    try {
      importScripts(data.url);
      engine = await self.Stockfish({
        mainScriptUrlOrBlob: data.url,
        locateFile: (path) => new URL(path, data.url).href,
      });
      engine.addMessageListener((line) => self.postMessage({ type: "line", line: String(line) }));
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({ type: "error", message: String((err && err.message) || err) });
    }
  } else if (data.type === "cmd" && engine) {
    engine.postMessage(data.cmd);
  }
};
