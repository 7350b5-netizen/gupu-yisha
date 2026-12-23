import { DurableObject } from "cloudflare:workers";
import { Position, START_FEN, PUZZLE_FENS, VALID_THEMES, VALID_TURN_SECONDS } from "./xiangqi-rules.js";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // unambiguous uppercase alphanumeric
const DISCONNECT_GRACE_MS = 45_000;
const LOBBY_TTL_MS = 30 * 60_000;
const MAX_NICK_LEN = 18;

function sanitizeNick(raw, fallback = "江湖棋客") {
  const s = String(raw || "").replace(/[\u0000-\u001F<>]/g, "").trim().slice(0, MAX_NICK_LEN);
  return s || fallback;
}

function sanitizeToken(raw) {
  const s = String(raw || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return s.length >= 6 ? s : "";
}

function normalizeCode(raw) {
  return String(raw || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
}

function randomCode(len = 4) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return out;
}

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  let allow = "https://rayimagestudio.com";
  if (
    origin === "https://rayimagestudio.com" ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  ) {
    allow = origin;
  }
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResp(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...corsHeaders(request),
    },
  });
}

// ============================================================================
// LobbyDO — tracks open public rooms for the lobby list & Quick Match
// ============================================================================
export class LobbyDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS open_rooms (
          code TEXT PRIMARY KEY,
          mode TEXT NOT NULL,
          puzzle_slug TEXT,
          theme TEXT NOT NULL,
          host_nick TEXT NOT NULL,
          host_token TEXT NOT NULL,
          turn_seconds INTEGER NOT NULL,
          created_at INTEGER NOT NULL
        )
      `);
    });
  }

  _prune() {
    const cutoff = Date.now() - LOBBY_TTL_MS;
    this.ctx.storage.sql.exec("DELETE FROM open_rooms WHERE created_at < ?", cutoff);
  }

  async fetch(request) {
    const url = new URL(request.url);
    this._prune();

    if (url.pathname === "/ping") {
      return Response.json({ ok: true, do: "LobbyDO" });
    }

    if (url.pathname === "/register" && request.method === "POST") {
      const b = await request.json();
      this.ctx.storage.sql.exec(
        `INSERT OR REPLACE INTO open_rooms
         (code, mode, puzzle_slug, theme, host_nick, host_token, turn_seconds, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        b.code,
        b.mode,
        b.puzzleSlug || null,
        b.theme,
        b.hostNick,
        b.hostToken,
        b.turnSeconds,
        Date.now()
      );
      return Response.json({ ok: true });
    }

    if (url.pathname === "/remove" && request.method === "POST") {
      const b = await request.json();
      this.ctx.storage.sql.exec("DELETE FROM open_rooms WHERE code = ?", b.code);
      return Response.json({ ok: true });
    }

    if (url.pathname === "/list") {
      const rows = this.ctx.storage.sql
        .exec(
          `SELECT code, mode, puzzle_slug, theme, host_nick, turn_seconds, created_at
           FROM open_rooms ORDER BY created_at DESC LIMIT 30`
        )
        .toArray();
      return Response.json({ ok: true, rooms: rows });
    }

    if (url.pathname === "/quickmatch" && request.method === "POST") {
      const b = await request.json();
      const mode = b.mode === "full" || b.mode === "puzzle" ? b.mode : "any";
      const token = String(b.playerToken || "");
      const rows =
        mode === "any"
          ? this.ctx.storage.sql
              .exec(
                `SELECT code, mode, puzzle_slug, theme, host_nick, turn_seconds
                 FROM open_rooms WHERE host_token != ? ORDER BY created_at ASC LIMIT 1`,
                token
              )
              .toArray()
          : this.ctx.storage.sql
              .exec(
                `SELECT code, mode, puzzle_slug, theme, host_nick, turn_seconds
                 FROM open_rooms WHERE host_token != ? AND mode = ? ORDER BY created_at ASC LIMIT 1`,
                token,
                mode
              )
              .toArray();
      if (!rows.length) {
        return Response.json({ ok: true, matched: false });
      }
      const match = rows[0];
      return Response.json({ ok: true, matched: true, roomCode: match.code, room: match });
    }

    return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  }
}

// ============================================================================
// RoomDO — authoritative Xiangqi room with SQLite persistence & WS Hibernation
// ============================================================================
export class RoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.stateObj = null;
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_state (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          json TEXT NOT NULL
        )
      `);
      const rows = this.ctx.storage.sql.exec("SELECT json FROM room_state WHERE id = 1").toArray();
      if (rows.length) {
        try {
          this.stateObj = JSON.parse(rows[0].json);
        } catch {
          this.stateObj = null;
        }
      }
    });
  }

  _save() {
    if (!this.stateObj) return;
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO room_state (id, json) VALUES (1, ?)",
      JSON.stringify(this.stateObj)
    );
  }

  _getSocketMeta(ws) {
    try {
      return ws.deserializeAttachment() || {};
    } catch {
      return {};
    }
  }

  _countConnections() {
    const sockets = this.ctx.getWebSockets();
    let redOnline = false;
    let blackOnline = false;
    const specTokens = new Set();
    for (const ws of sockets) {
      const meta = this._getSocketMeta(ws);
      if (!this.stateObj) continue;
      if (this.stateObj.red && meta.token === this.stateObj.red.token) redOnline = true;
      else if (this.stateObj.black && meta.token === this.stateObj.black.token) blackOnline = true;
      else specTokens.add(meta.token || meta.connId || Math.random());
    }
    return { redOnline, blackOnline, spectatorCount: specTokens.size };
  }

  _publicState(forRole) {
    const s = this.stateObj;
    if (!s) return null;
    const conn = this._countConnections();
    const pos = new Position(s.fen);
    return {
      code: s.code,
      mode: s.mode,
      puzzleSlug: s.puzzleSlug || null,
      theme: s.theme,
      turnSeconds: s.turnSeconds,
      isPublic: !!s.isPublic,
      status: s.status, // "waiting" | "playing" | "finished"
      round: s.round || 1,
      initialFen: s.initialFen,
      fen: s.fen,
      side: pos.side, // "w" | "b"
      inCheck: pos.isCheck(),
      moves: s.moves,
      lastMove: s.lastMove || null,
      red: s.red ? { nick: s.red.nick, online: conn.redOnline, disconnectedAt: s.red.disconnectedAt || null } : null,
      black: s.black ? { nick: s.black.nick, online: conn.blackOnline, disconnectedAt: s.black.disconnectedAt || null } : null,
      spectatorCount: conn.spectatorCount,
      turnDeadline: s.turnDeadline || null,
      drawOffer: s.drawOffer || null, // "w" | "b" | null
      rematch: s.rematch || { w: false, b: false },
      winner: s.winner || null, // "w" | "b" | "draw" | null
      reason: s.reason || null, // "checkmate" | "stalemate" | "resign" | "timeout" | "disconnect_timeout" | "draw_agreed"
      you: forRole || "spectator",
      serverTime: Date.now(),
    };
  }

  _broadcast(type = "state", extra = null) {
    if (!this.stateObj) return;
    const sockets = this.ctx.getWebSockets();
    for (const ws of sockets) {
      const meta = this._getSocketMeta(ws);
      let role = "spectator";
      if (this.stateObj.red && meta.token === this.stateObj.red.token) role = "w";
      else if (this.stateObj.black && meta.token === this.stateObj.black.token) role = "b";
      if (meta.role !== role) {
        try { ws.serializeAttachment({ ...meta, role }); } catch {}
      }
      const payload = { type, state: this._publicState(role) };
      if (extra) Object.assign(payload, extra);
      try {
        ws.send(JSON.stringify(payload));
      } catch {
        // dead socket
      }
    }
  }

  async _scheduleAlarm() {
    const s = this.stateObj;
    if (!s || s.status !== "playing") {
      try { await this.ctx.storage.deleteAlarm(); } catch {}
      return;
    }
    const deadlines = [];
    if (s.turnDeadline) deadlines.push(s.turnDeadline);
    if (s.red && s.red.disconnectedAt) deadlines.push(s.red.disconnectedAt + DISCONNECT_GRACE_MS);
    if (s.black && s.black.disconnectedAt) deadlines.push(s.black.disconnectedAt + DISCONNECT_GRACE_MS);
    if (deadlines.length) {
      const next = Math.min(...deadlines);
      await this.ctx.storage.setAlarm(Math.max(Date.now() + 250, next));
    }
  }

  async _removeFromLobby() {
    if (!this.stateObj || !this.stateObj.isPublic) return;
    try {
      const lobby = this.env.LOBBY.get(this.env.LOBBY.idFromName("global"));
      await lobby.fetch("https://internal/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: this.stateObj.code }),
      });
    } catch {}
  }

  _checkTimeouts() {
    const s = this.stateObj;
    if (!s || s.status !== "playing") return false;
    const now = Date.now();
    if (s.turnDeadline && now >= s.turnDeadline) {
      const pos = new Position(s.fen);
      s.status = "finished";
      s.winner = pos.side === "w" ? "b" : "w";
      s.reason = "timeout";
      s.turnDeadline = null;
      s.drawOffer = null;
      this._save();
      return true;
    }
    if (s.red && s.red.disconnectedAt && now >= s.red.disconnectedAt + DISCONNECT_GRACE_MS) {
      s.status = "finished";
      s.winner = "b";
      s.reason = "disconnect_timeout";
      s.turnDeadline = null;
      s.drawOffer = null;
      this._save();
      return true;
    }
    if (s.black && s.black.disconnectedAt && now >= s.black.disconnectedAt + DISCONNECT_GRACE_MS) {
      s.status = "finished";
      s.winner = "w";
      s.reason = "disconnect_timeout";
      s.turnDeadline = null;
      s.drawOffer = null;
      this._save();
      return true;
    }
    return false;
  }

  async alarm() {
    if (this._checkTimeouts()) {
      this._broadcast("state");
    } else {
      await this._scheduleAlarm();
    }
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/create" && request.method === "POST") {
      if (this.stateObj) {
        return Response.json({ ok: false, error: "room_exists" }, { status: 409 });
      }
      const b = await request.json();
      const mode = b.mode === "puzzle" ? "puzzle" : "full";
      const puzzleSlug = mode === "puzzle" && PUZZLE_FENS[b.puzzleSlug] ? b.puzzleSlug : (mode === "puzzle" ? "qixing" : null);
      const initialFen = mode === "puzzle" ? PUZZLE_FENS[puzzleSlug] : START_FEN;
      const theme = VALID_THEMES.includes(b.theme) ? b.theme : "classic";
      const turnSeconds = VALID_TURN_SECONDS.includes(Number(b.turnSeconds)) ? Number(b.turnSeconds) : 60;
      const nick = sanitizeNick(b.nickname, "紅方房主");
      const token = sanitizeToken(b.playerToken) || crypto.randomUUID();

      this.stateObj = {
        code: b.code,
        mode,
        puzzleSlug,
        theme,
        turnSeconds,
        isPublic: !!b.isPublic,
        status: "waiting",
        round: 1,
        initialFen,
        fen: initialFen,
        moves: [],
        lastMove: null,
        red: { token, nick, disconnectedAt: null },
        black: null,
        turnDeadline: null,
        drawOffer: null,
        rematch: { w: false, b: false },
        winner: null,
        reason: null,
        createdAt: Date.now(),
      };
      this._save();

      if (this.stateObj.isPublic) {
        const lobby = this.env.LOBBY.get(this.env.LOBBY.idFromName("global"));
        await lobby.fetch("https://internal/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: this.stateObj.code,
            mode: this.stateObj.mode,
            puzzleSlug: this.stateObj.puzzleSlug,
            theme: this.stateObj.theme,
            hostNick: nick,
            hostToken: token,
            turnSeconds: this.stateObj.turnSeconds,
          }),
        });
      }

      return Response.json({ ok: true, roomCode: this.stateObj.code, seat: "w", state: this._publicState("w") });
    }

    if (url.pathname === "/info") {
      if (!this.stateObj) return Response.json({ ok: false, error: "room_not_found" }, { status: 404 });
      this._checkTimeouts();
      return Response.json({ ok: true, state: this._publicState("spectator") });
    }

    if (request.headers.get("Upgrade") === "websocket") {
      if (!this.stateObj) {
        return Response.json({ ok: false, error: "room_not_found" }, { status: 404 });
      }
      this._checkTimeouts();

      const token = sanitizeToken(url.searchParams.get("token")) || crypto.randomUUID();
      const nick = sanitizeNick(url.searchParams.get("nick"), "江湖棋客");
      const s = this.stateObj;

      let role = "spectator";
      let justStarted = false;

      if (s.red && s.red.token === token) {
        role = "w";
        s.red.disconnectedAt = null;
        if (url.searchParams.get("nick")) s.red.nick = nick;
      } else if (s.black && s.black.token === token) {
        role = "b";
        s.black.disconnectedAt = null;
        if (url.searchParams.get("nick")) s.black.nick = nick;
      } else if (!s.black && s.status === "waiting") {
        role = "b";
        s.black = { token, nick, disconnectedAt: null };
        s.status = "playing";
        s.turnDeadline = Date.now() + s.turnSeconds * 1000;
        justStarted = true;
      }

      this._save();
      if (justStarted) {
        await this._removeFromLobby();
      }
      await this._scheduleAlarm();

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, [token]);
      server.serializeAttachment({ token, nick, role, connId: crypto.randomUUID() });

      // Send welcome to this socket and broadcast updated state to all
      try {
        server.send(JSON.stringify({ type: "welcome", role, state: this._publicState(role) }));
      } catch {}
      this._broadcast("state");

      return new Response(null, { status: 101, webSocket: client });
    }

    return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  async webSocketMessage(ws, message) {
    if (!this.stateObj) return;
    let msg;
    try {
      msg = JSON.parse(typeof message === "string" ? message : new TextDecoder().decode(message));
    } catch {
      return;
    }

    if (msg.type === "ping") {
      try { ws.send(JSON.stringify({ type: "pong", serverTime: Date.now() })); } catch {}
      return;
    }

    if (this._checkTimeouts()) {
      this._broadcast("state");
      return;
    }

    const meta = this._getSocketMeta(ws);
    const s = this.stateObj;
    let role = "spectator";
    if (s.red && meta.token === s.red.token) role = "w";
    else if (s.black && meta.token === s.black.token) role = "b";

    const sendErr = (code, text) => {
      try { ws.send(JSON.stringify({ type: "error", code, message: text })); } catch {}
    };

    if (msg.type === "move") {
      if (s.status !== "playing") return sendErr("NOT_PLAYING", "目前不在對局中");
      if (role !== "w" && role !== "b") return sendErr("SPECTATOR", "旁觀者無法落子");
      const pos = new Position(s.fen);
      if (pos.side !== role) return sendErr("NOT_YOUR_TURN", "尚未輪到你行棋");

      const uci = String(msg.uci || "").trim().toLowerCase();
      const legals = pos.legalMoves();
      if (!legals.some((m) => m.uci === uci)) {
        return sendErr("ILLEGAL_MOVE", "不合法的走法");
      }

      const cn = pos.notation(uci);
      pos.make(uci);
      s.fen = pos.fen();
      s.lastMove = uci;
      s.moves.push({ uci, cn, side: role, at: Date.now() });
      s.drawOffer = null;

      const out = pos.outcome();
      if (out) {
        s.status = "finished";
        s.winner = out.end === "red_win" ? "w" : "b";
        s.reason = out.reason; // "checkmate" | "stalemate"
        s.turnDeadline = null;
      } else {
        s.turnDeadline = Date.now() + s.turnSeconds * 1000;
      }

      this._save();
      await this._scheduleAlarm();
      this._broadcast("state");
      return;
    }

    if (msg.type === "resign") {
      if (s.status !== "playing") return;
      if (role !== "w" && role !== "b") return;
      s.status = "finished";
      s.winner = role === "w" ? "b" : "w";
      s.reason = "resign";
      s.turnDeadline = null;
      s.drawOffer = null;
      this._save();
      await this._scheduleAlarm();
      this._broadcast("state");
      return;
    }

    if (msg.type === "draw_offer") {
      if (s.status !== "playing") return;
      if (role !== "w" && role !== "b") return;
      if (s.drawOffer === role) return;
      s.drawOffer = role;
      this._save();
      this._broadcast("state");
      return;
    }

    if (msg.type === "draw_response") {
      if (s.status !== "playing") return;
      if (role !== "w" && role !== "b") return;
      if (!s.drawOffer || s.drawOffer === role) return;
      if (msg.accept) {
        s.status = "finished";
        s.winner = "draw";
        s.reason = "draw_agreed";
        s.turnDeadline = null;
        s.drawOffer = null;
        this._save();
        await this._scheduleAlarm();
      } else {
        s.drawOffer = null;
        this._save();
      }
      this._broadcast("state");
      return;
    }

    if (msg.type === "rematch") {
      if (s.status !== "finished") return;
      if (role !== "w" && role !== "b") return;
      if (!s.rematch) s.rematch = { w: false, b: false };
      s.rematch[role] = true;
      if (s.rematch.w && s.rematch.b) {
        // Swap Red & Black seats for the new round!
        const oldRed = s.red;
        const oldBlack = s.black;
        s.red = oldBlack ? { ...oldBlack, disconnectedAt: null } : null;
        s.black = oldRed ? { ...oldRed, disconnectedAt: null } : null;
        s.fen = s.initialFen;
        s.moves = [];
        s.lastMove = null;
        s.status = "playing";
        s.winner = null;
        s.reason = null;
        s.drawOffer = null;
        s.rematch = { w: false, b: false };
        s.round = (s.round || 1) + 1;
        s.turnDeadline = Date.now() + s.turnSeconds * 1000;
        this._save();
        await this._scheduleAlarm();
      } else {
        this._save();
      }
      this._broadcast("state");
      return;
    }
  }

  async webSocketClose(ws) {
    if (!this.stateObj) return;
    const meta = this._getSocketMeta(ws);
    const s = this.stateObj;
    // Check if the same token still has another live socket
    const remaining = this.ctx.getWebSockets().filter((other) => other !== ws && this._getSocketMeta(other).token === meta.token);
    if (remaining.length === 0 && s.status === "playing") {
      if (s.red && meta.token === s.red.token) {
        s.red.disconnectedAt = Date.now();
        this._save();
        await this._scheduleAlarm();
      } else if (s.black && meta.token === s.black.token) {
        s.black.disconnectedAt = Date.now();
        this._save();
        await this._scheduleAlarm();
      }
    }
    this._broadcast("state");
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }
}

// ============================================================================
// Worker Entrypoint
// ============================================================================
export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/health") {
      return jsonResp(request, { ok: true, service: "gupu-yisha-pvp", version: "v5.24" });
    }

    // POST /api/rooms — create a new PvP room
    if (path === "/api/rooms" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResp(request, { ok: false, error: "invalid_json" }, 400);
      }

      for (let attempt = 0; attempt < 6; attempt++) {
        const code = randomCode(4);
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const res = await stub.fetch("https://internal/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, code }),
        });
        if (res.status === 409) continue;
        const data = await res.json();
        return jsonResp(request, data, res.status);
      }
      return jsonResp(request, { ok: false, error: "code_exhausted" }, 503);
    }

    // GET /api/rooms/:code — inspect room metadata
    const roomMatch = path.match(/^\/api\/rooms\/([A-Za-z0-9]{4,8})$/);
    if (roomMatch && request.method === "GET") {
      const code = normalizeCode(roomMatch[1]);
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      const res = await stub.fetch("https://internal/info");
      const data = await res.json();
      return jsonResp(request, data, res.status);
    }

    // GET /api/lobby — list open public rooms
    if (path === "/api/lobby" && request.method === "GET") {
      const lobby = env.LOBBY.get(env.LOBBY.idFromName("global"));
      const res = await lobby.fetch("https://internal/list");
      const data = await res.json();
      return jsonResp(request, data, res.status);
    }

    // POST /api/lobby/quickmatch — find an open public room
    if (path === "/api/lobby/quickmatch" && request.method === "POST") {
      let body = {};
      try { body = await request.json(); } catch {}
      const lobby = env.LOBBY.get(env.LOBBY.idFromName("global"));
      const res = await lobby.fetch("https://internal/quickmatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      return jsonResp(request, data, res.status);
    }

    // GET /ws/room/:code — WebSocket upgrade into RoomDO
    const wsMatch = path.match(/^\/ws\/room\/([A-Za-z0-9]{4,8})$/);
    if (wsMatch) {
      if (request.headers.get("Upgrade") !== "websocket") {
        return jsonResp(request, { ok: false, error: "expected_websocket" }, 426);
      }
      const code = normalizeCode(wsMatch[1]);
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
      return stub.fetch(request);
    }

    return jsonResp(request, { ok: false, error: "not_found" }, 404);
  },
};
