#!/usr/bin/env node
// SsET 13 Orbital Projection — local sync relay.
//
// A dependency-free WebSocket relay (RFC 6455, text frames only) for display clients on OTHER devices on
// the same LAN. Mission Control and every display client connect to it; each protocol message received
// from one connection is forwarded to all the others. It holds no mission state and makes no decisions:
// the authoritative clock stays in Mission Control.
//
//   node scripts/orbital-projection-sync-relay.mjs [--port 8787] [--host 0.0.0.0] [--allow-origin https://…]
//
// Then in Operate → LAN relay, connect to ws://<this-machine-ip>:8787 and launch displays; a display on
// another device opens …/orbital-projection-screen?client=display&profile=nadir&relay=ws://<ip>:8787
//
// It is for a closed facility LAN. It has no authentication and no TLS: do not expose it to the internet.
// A conventional serverless deployment cannot host it (no persistent sockets); run it on a facility PC.
import { createServer } from "node:http";
import { createHash } from "node:crypto";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};
const PORT = Number(opt("port", process.env.SSET13_RELAY_PORT ?? 8787));
const HOST = opt("host", "0.0.0.0");
const ALLOW = opt("allow-origin", "");
const MAX_MESSAGE = 1 << 20; // 1 MiB: a snapshot is a few kB
const PROTOCOL = "sset13-sync";
const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

let nextId = 1;
const peers = new Map();
const stats = { messages: 0, bytes: 0, rejected: 0 };

function frame(opcode, payload) {
  const len = payload.length;
  const head = len < 126 ? Buffer.alloc(2) : len < 65536 ? Buffer.alloc(4) : Buffer.alloc(10);
  head[0] = 0x80 | opcode;
  if (len < 126) head[1] = len;
  else if (len < 65536) {
    head[1] = 126;
    head.writeUInt16BE(len, 2);
  } else {
    head[1] = 127;
    head.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([head, payload]);
}

function closePeer(p, code = 1000) {
  if (p.closed) return;
  p.closed = true;
  const b = Buffer.alloc(2);
  b.writeUInt16BE(code, 0);
  try {
    p.socket.write(frame(0x8, b));
  } catch {}
  p.socket.end();
  peers.delete(p.id);
  log(`- peer ${p.id} (${p.addr}) closed ${code}; ${peers.size} connected`);
}

function relay(from, text) {
  // Forward only well-formed protocol messages, so the relay cannot be used as a general chat pipe.
  let ok = false;
  try {
    const m = JSON.parse(text);
    ok = m && m.p === PROTOCOL && typeof m.type === "string";
  } catch {}
  if (!ok) {
    stats.rejected++;
    return;
  }
  const out = frame(0x1, Buffer.from(text, "utf8"));
  stats.messages++;
  stats.bytes += out.length;
  for (const p of peers.values()) if (p !== from && !p.closed) p.socket.write(out);
}

function onData(p, chunk) {
  p.buf = Buffer.concat([p.buf, chunk]);
  for (;;) {
    const b = p.buf;
    if (b.length < 2) return;
    const fin = (b[0] & 0x80) !== 0;
    const opcode = b[0] & 0x0f;
    const masked = (b[1] & 0x80) !== 0;
    let len = b[1] & 0x7f;
    let off = 2;
    if (len === 126) {
      if (b.length < 4) return;
      len = b.readUInt16BE(2);
      off = 4;
    } else if (len === 127) {
      if (b.length < 10) return;
      const big = b.readBigUInt64BE(2);
      if (big > BigInt(MAX_MESSAGE)) return closePeer(p, 1009);
      len = Number(big);
      off = 10;
    }
    if (!masked) return closePeer(p, 1002); // clients must mask (RFC 6455 §5.1)
    if (len > MAX_MESSAGE) return closePeer(p, 1009);
    if (b.length < off + 4 + len) return;
    const mask = b.subarray(off, off + 4);
    const data = Buffer.from(b.subarray(off + 4, off + 4 + len));
    for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3];
    p.buf = b.subarray(off + 4 + len);

    if (opcode === 0x8) return closePeer(p, 1000);
    if (opcode === 0x9) {
      p.socket.write(frame(0xa, data));
      continue;
    }
    if (opcode === 0xa) continue;
    if (opcode === 0x1 || opcode === 0x0) {
      p.frag.push(data);
      if (p.frag.reduce((s, x) => s + x.length, 0) > MAX_MESSAGE) return closePeer(p, 1009);
      if (!fin) continue;
      const text = Buffer.concat(p.frag).toString("utf8");
      p.frag = [];
      relay(p, text);
      continue;
    }
    return closePeer(p, 1003); // binary and unknown opcodes are not part of the protocol
  }
}

function log(s) {
  process.stdout.write(`[${new Date().toISOString().slice(11, 19)}] ${s}\n`);
}

const server = createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
    res.end(JSON.stringify({ relay: "sset13-sync", connected: peers.size, ...stats }));
    return;
  }
  res.writeHead(426, { "content-type": "text/plain" });
  res.end("SsET 13 sync relay: WebSocket only. GET /health for status.\n");
});

server.on("upgrade", (req, socket) => {
  const key = req.headers["sec-websocket-key"];
  const origin = req.headers.origin ?? "";
  if (!key || (req.headers.upgrade ?? "").toLowerCase() !== "websocket") {
    socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
    return;
  }
  if (ALLOW && origin !== ALLOW) {
    socket.end("HTTP/1.1 403 Forbidden\r\n\r\n");
    log(`! refused origin ${origin}`);
    return;
  }
  const accept = createHash("sha1").update(key + GUID).digest("base64");
  socket.write(["HTTP/1.1 101 Switching Protocols", "Upgrade: websocket", "Connection: Upgrade", `Sec-WebSocket-Accept: ${accept}`, "", ""].join("\r\n"));
  socket.setNoDelay(true);
  const p = { id: nextId++, socket, buf: Buffer.alloc(0), frag: [], closed: false, addr: `${socket.remoteAddress}:${socket.remotePort}` };
  peers.set(p.id, p);
  log(`+ peer ${p.id} from ${p.addr} (origin ${origin || "none"}); ${peers.size} connected`);
  socket.on("data", (c) => onData(p, c));
  socket.on("error", () => closePeer(p, 1011));
  socket.on("close", () => closePeer(p, 1006));
});

server.listen(PORT, HOST, () => {
  log(`SsET 13 sync relay listening on ws://${HOST}:${PORT} (health: http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}/health)`);
  log("Closed facility LAN only: no authentication, no TLS.");
});

const stop = () => {
  for (const p of [...peers.values()]) closePeer(p, 1001);
  server.close(() => process.exit(0));
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
