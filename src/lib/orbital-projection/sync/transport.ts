// Transports for the sync protocol. All of them carry JSON-compatible objects.
//   BroadcastTransport  windows and tabs of one browser profile on one origin (same machine).
//   SocketTransport     a WebSocket to the local relay (scripts/orbital-projection-sync-relay.mjs) for other devices.
//   LoopbackHub         an in-page hub: the console's own tiles are real protocol clients over it.
//   ImpairedTransport   wraps a client's receive path with emulated delay, jitter, loss and link-down.
import { NO_IMPAIRMENT, parse, type Impairment, type Message } from "./protocol";

export interface Transport {
  readonly kind: "broadcast" | "socket" | "loopback";
  send(m: Message): void;
  onMessage(fn: (m: Message) => void): () => void;
  close(): void;
  /** Connection state for transports that have one. */
  readonly state: () => "open" | "connecting" | "closed";
}

export class BroadcastTransport implements Transport {
  readonly kind = "broadcast" as const;
  private ch: BroadcastChannel;
  private fns = new Set<(m: Message) => void>();
  constructor(name: string) {
    this.ch = new BroadcastChannel(name);
    this.ch.onmessage = (e: MessageEvent) => {
      const m = parse(e.data);
      if (m) for (const f of this.fns) f(m);
    };
  }
  send(m: Message) {
    this.ch.postMessage(m);
  }
  onMessage(fn: (m: Message) => void) {
    this.fns.add(fn);
    return () => void this.fns.delete(fn);
  }
  close() {
    this.ch.close();
  }
  state = () => "open" as const;
}

export class SocketTransport implements Transport {
  readonly kind = "socket" as const;
  private ws: WebSocket | null = null;
  private fns = new Set<(m: Message) => void>();
  private closed = false;
  private retry = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private queue: Message[] = [];
  lastError = "";
  constructor(readonly url: string) {
    this.open();
  }
  private open() {
    if (this.closed) return;
    try {
      const ws = new WebSocket(this.url);
      this.ws = ws;
      ws.onopen = () => {
        this.retry = 0;
        this.lastError = "";
        for (const m of this.queue.splice(0)) ws.send(JSON.stringify(m));
      };
      ws.onmessage = (e) => {
        let data: unknown = null;
        try {
          data = JSON.parse(typeof e.data === "string" ? e.data : "");
        } catch {
          return;
        }
        const m = parse(data);
        if (m) for (const f of this.fns) f(m);
      };
      ws.onerror = () => {
        this.lastError = "WebSocket error (relay unreachable, blocked as mixed content, or refused)";
      };
      ws.onclose = () => {
        this.ws = null;
        if (this.closed) return;
        this.timer = setTimeout(() => this.open(), Math.min(8000, 500 * 2 ** this.retry++));
      };
    } catch (e) {
      this.lastError = String(e);
      this.timer = setTimeout(() => this.open(), 4000);
    }
  }
  send(m: Message) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m));
    else if (m.type !== "state" && this.queue.length < 50) this.queue.push(m);
  }
  onMessage(fn: (m: Message) => void) {
    this.fns.add(fn);
    return () => void this.fns.delete(fn);
  }
  close() {
    this.closed = true;
    if (this.timer) clearTimeout(this.timer);
    this.ws?.close();
  }
  state = () => (this.ws?.readyState === 1 ? "open" : this.closed ? "closed" : "connecting") as "open" | "connecting" | "closed";
}

/** In-page message hub; each endpoint receives what the others send (like a broadcast medium). */
export class LoopbackHub {
  private eps = new Set<LoopbackEndpoint>();
  endpoint(): LoopbackEndpoint {
    const e = new LoopbackEndpoint(this);
    this.eps.add(e);
    return e;
  }
  deliver(from: LoopbackEndpoint, m: Message) {
    // Asynchronous like a real channel, and a structured copy so no endpoint shares objects with another.
    const copy = JSON.parse(JSON.stringify(m)) as Message;
    queueMicrotask(() => {
      for (const e of this.eps) if (e !== from) e.receive(copy);
    });
  }
  remove(e: LoopbackEndpoint) {
    this.eps.delete(e);
  }
}
export class LoopbackEndpoint implements Transport {
  readonly kind = "loopback" as const;
  private fns = new Set<(m: Message) => void>();
  constructor(private hub: LoopbackHub) {}
  send(m: Message) {
    this.hub.deliver(this, m);
  }
  receive(m: Message) {
    for (const f of this.fns) f(m);
  }
  onMessage(fn: (m: Message) => void) {
    this.fns.add(fn);
    return () => void this.fns.delete(fn);
  }
  close() {
    this.hub.remove(this);
  }
  state = () => "open" as const;
}

/**
 * Network emulation for one client's link, applied at the client in both directions: delay and jitter are
 * one-way (so a ping's round trip carries twice the delay), loss drops incoming state, and down cuts both
 * ways. Messages of type "impair" use the management path and are never impaired, so a link that is down
 * can be brought back up.
 */
export class ImpairedTransport implements Transport {
  get kind() {
    return this.inner.kind;
  }
  impairment: Impairment = { ...NO_IMPAIRMENT };
  private fns = new Set<(m: Message) => void>();
  private off: () => void;
  constructor(private inner: Transport, private self: () => string, private random: () => number = Math.random) {
    this.off = inner.onMessage((m) => this.receive(m));
  }
  private receive(m: Message) {
    if (m.type === "impair") {
      if (m.to === this.self() || m.to === "*") this.impairment = { ...m.impairment };
      for (const f of this.fns) f(m);
      return;
    }
    const im = this.impairment;
    if (im.down) return;
    if (m.type === "state" && im.drop > 0 && this.random() < im.drop) return;
    const delay = this.delay();
    if (delay <= 0) for (const f of this.fns) f(m);
    else setTimeout(() => {
      if (!this.impairment.down) for (const f of this.fns) f(m);
    }, delay);
  }
  private delay() {
    const im = this.impairment;
    return im.delayMs + (im.jitterMs > 0 ? (this.random() * 2 - 1) * im.jitterMs : 0);
  }
  private closed = false;
  send(m: Message) {
    if (this.impairment.down || this.closed) return;
    const delay = this.delay();
    if (delay <= 0) this.inner.send(m);
    else setTimeout(() => {
      if (!this.impairment.down && !this.closed) this.inner.send(m);
    }, delay);
  }
  onMessage(fn: (m: Message) => void) {
    this.fns.add(fn);
    return () => void this.fns.delete(fn);
  }
  close() {
    this.closed = true;
    this.off();
    this.inner.close();
  }
  state = () => (this.impairment.down ? "closed" : this.inner.state());
}

export const channelName = (missionId: string) => `sset13-mission-${missionId}`;
