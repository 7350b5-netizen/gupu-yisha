/* host.js — runs the single-threaded xiangqi engine (KuihuaFish, GPL-3.0-or-later; see COPYING.md / SOURCE.md) in a plain
 * Web Worker. Needs no SharedArrayBuffer / cross-origin isolation, so it also works inside in-app browsers (Instagram, LINE…).
 *   page -> host: {type:"init", base, v}  {type:"cmd", cmd}
 *   host -> page: {type:"ready", simd}  {type:"line", line}  {type:"error", message} */
let engine = null;
const SIMD_PROBE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
self.onmessage = async (event) => {
  const data = event.data || {};
  if (data.type === "init") {
    try {
      const q = data.v ? "?v=" + data.v : "";
      let simd = false;
      try { simd = WebAssembly.validate(SIMD_PROBE); } catch (e) { simd = false; }
      if (typeof DecompressionStream !== "function") throw new Error("no DecompressionStream");
      const netPromise = fetch(data.base + "xiangqi-net.data" + q).then((res) => {
        if (!res.ok || !res.body) throw new Error("net download failed " + res.status);
        return new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      });
      importScripts(data.base + (simd ? "kuihuafish.js" : "kuihuafish-nosimd.js") + q);
      const net = new Uint8Array(await netPromise);
      const Module = {
        locateFile: (path) => data.base + path + q,
        preRun: [() => Module.FS.writeFile("/xiangqi-c07e94a5c7cb.nnue", net)],
      };
      engine = await self.KuihuaFish(Module);
      engine.addMessageListener((line) => self.postMessage({ type: "line", line: String(line) }));
      self.postMessage({ type: "ready", simd });
    } catch (err) {
      self.postMessage({ type: "error", message: String((err && err.message) || err) });
    }
  } else if (data.type === "cmd" && engine) {
    engine.postMessage(data.cmd);
  }
};
