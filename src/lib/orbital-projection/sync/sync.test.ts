// Functional verification: mission engine commands, recording/replay, and the display-client
// synchronisation protocol (clock offset, extrapolation, stale/lost detection, recovery, impairment).
import { describe, expect, it, vi } from "vitest";
import { MissionEngine } from "../engine/engine";
import { derive, referenceConfig } from "../engine/mission";
import { Recorder, replayAt, toCsv, isRecording } from "../engine/recorder";
import { period } from "../engine/orbit";
import { SyncHost } from "./host";
import { SyncClient } from "./client";
import { ImpairedTransport, LoopbackHub } from "./transport";
import { parse, msg, offsetFrom, TIMING } from "./protocol";

const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

function rig(clientSkewMs = 0) {
  let t = 1_000_000; // host wall clock, ms
  const clock = { now: () => t, advance: (ms: number) => void (t += ms) };
  const engine = new MissionEngine(referenceConfig(), clock.now);
  const hub = new LoopbackHub();
  const host = new SyncHost(engine, [hub.endpoint()]);
  host.attach();
  const ep = new ImpairedTransport(hub.endpoint(), () => "D-1", () => 0.5);
  const client = new SyncClient(ep, "D-1", "nadir", "Nadir", () => t + clientSkewMs);
  client.attach();
  return { engine, host, client, clock, hub, ep };
}

describe("mission engine", () => {
  it("advances only while running, at the set rate, and never leaps after a stall", () => {
    let t = 0;
    const e = new MissionEngine(referenceConfig(), () => t);
    e.tick();
    t += 1000;
    e.tick();
    expect(e.clock.met).toBe(0);
    e.apply({ type: "rate", rate: 60 });
    e.apply({ type: "play" });
    t += 100;
    e.tick();
    expect(e.clock.met).toBeCloseTo(6, 9);
    t += 10_000; // a background tab: clamped to 0.25 s of wall time
    e.tick();
    expect(e.clock.met).toBeCloseTo(6 + 15, 9);
    e.apply({ type: "pause" });
    t += 1000;
    e.tick();
    expect(e.clock.met).toBeCloseTo(21, 9);
  });
  it("seek, reset and validated orbit changes; every command is logged", () => {
    const e = new MissionEngine(referenceConfig(), () => 0);
    e.apply({ type: "seek", met: 1234 });
    expect(e.clock.met).toBe(1234);
    e.apply({ type: "orbit", orbit: { altitudeKm: 5, inclinationDeg: 400 } });
    expect(e.config.orbit.altitudeKm).toBe(160);
    expect(e.config.orbit.inclinationDeg).toBe(180);
    e.apply({ type: "reset" });
    expect(e.clock.met).toBe(0);
    expect(e.config.orbit.altitudeKm).toBe(400);
    expect(e.events.filter((x) => x.kind === "command").map((x) => x.text)).toEqual(["Seek to MET 00:20:34", "Orbit set: h 160 km, i 180.0°, Ω 0.0°, u₀ 0.0°", "Mission reset to the reference orbit"]);
  });
  it("a scenario can place the clock just before the next eclipse entry", () => {
    const e = new MissionEngine(referenceConfig(), () => 0);
    e.loadScenario({ id: "sunset", title: "Sunset", environment: { mode: "beta", betaDeg: 0, sunAzimuthDeg: 0 }, seek: { to: "entry", offsetS: -30 }, running: false });
    expect(derive(e.config, e.clock.met).light.cylindricalShadow).toBe(false);
    expect(derive(e.config, e.clock.met + 31).light.cylindricalShadow).toBe(true);
  });
  it("logs eclipse entry and exit as the clock crosses them", () => {
    let t = 0;
    const e = new MissionEngine(referenceConfig(), () => t);
    e.loadScenario({ id: "x", title: "x", environment: { mode: "beta", betaDeg: 0, sunAzimuthDeg: 0 }, seek: { to: "entry", offsetS: -5 }, rate: 100, running: true });
    e.tick();
    for (let i = 0; i < 400; i++) {
      t += 100;
      e.tick();
    }
    const ecl = e.events.filter((x) => x.kind === "eclipse").map((x) => x.text);
    expect(ecl[0]).toMatch(/entry/);
    expect(ecl[1]).toMatch(/exit/);
  });
});

describe("recording and replay", () => {
  it("replay reproduces the recorded mission time and configuration", () => {
    let t = 0;
    const e = new MissionEngine(referenceConfig(), () => t);
    const r = new Recorder(e);
    r.interval = 0.5;
    r.begin();
    e.apply({ type: "rate", rate: 10 });
    e.apply({ type: "play" });
    for (let i = 0; i < 40; i++) {
      t += 100;
      e.tick();
    }
    e.apply({ type: "orbit", orbit: { altitudeKm: 500 } });
    for (let i = 0; i < 20; i++) {
      t += 100;
      e.tick();
    }
    const rec = r.end()!;
    expect(isRecording(JSON.parse(JSON.stringify(rec)))).toBe(true);
    const mid = replayAt(rec, 2.0);
    expect(mid.clock.met).toBeCloseTo(20, 0);
    expect(mid.config.orbit.altitudeKm).toBe(400);
    expect(replayAt(rec, 5.5).config.orbit.altitudeKm).toBe(500);
    const csv = toCsv(rec);
    expect(csv.split("\n")[0]).toMatch(/^t,met,rate,running/);
    expect(csv).toMatch(/Orbit set: h 500 km/);
  });
});

describe("synchronisation protocol", () => {
  it("rejects foreign or wrong-version messages", () => {
    expect(parse({ p: "other", v: 1, type: "state" })).toBeNull();
    expect(parse({ p: "sset13-sync", v: 2, type: "state" })).toBeNull();
    expect(parse(msg({ type: "bye", from: "x", sent: 0 }))).not.toBeNull();
  });
  it("NTP offset arithmetic", () => {
    // Client is 100 ms behind the host, 10 ms each way.
    const o = offsetFrom(0, 110, 111, 21);
    expect(o.offset).toBeCloseTo(100, 9);
    expect(o.rtt).toBeCloseTo(20, 9);
  });
  it("a client shows the host's mission time, after estimating a 5 s clock skew", async () => {
    const { engine, host, client, clock } = rig(-5000);
    engine.apply({ type: "rate", rate: 60 });
    engine.apply({ type: "play" });
    client.ping();
    await flush();
    expect(client.offset!.offset).toBeCloseTo(5000, 6);
    clock.advance(40);
    host.publish();
    await flush();
    clock.advance(30); // between updates the client extrapolates
    engine.tick();
    expect(Math.abs(client.displayMet()! - engine.clock.met)).toBeLessThan(1e-6);
    expect(client.link()).toBe("ok");
  });
  it("a goodbye marks the display closed; a later heartbeat (window restored) reopens it", async () => {
    const { host, client } = rig();
    client.heartbeat();
    await flush();
    expect(host.clients.get("D-1")?.closed).toBe(false);
    client.bye();
    await flush();
    expect(host.clients.get("D-1")?.closed).toBe(true);
    client.heartbeat();
    await flush();
    expect(host.clients.get("D-1")?.closed).toBe(false);
  });
  it("host registers the client and measures its alignment from heartbeats", async () => {
    const { engine, host, client, clock } = rig();
    engine.apply({ type: "play" });
    await flush();
    client.ping();
    await flush();
    host.publish();
    await flush();
    client.displayMet();
    client.heartbeat();
    await flush();
    const rec = host.clients.get("D-1")!;
    expect(rec.label).toBe("Nadir");
    expect(host.link(rec)).toBe("connected");
    expect(Math.abs(host.alignmentMs(rec)!)).toBeLessThan(1);
    clock.advance(TIMING.clientStaleMs + 10);
    expect(host.link(rec)).toBe("stale");
    clock.advance(TIMING.clientLostMs);
    expect(host.link(rec)).toBe("lost");
  });
  it("stale after 1 s, lost after 4 s holding the last state, then recovers by a cut", async () => {
    const { engine, host, client, clock } = rig();
    engine.apply({ type: "rate", rate: 10 });
    engine.apply({ type: "play" });
    await flush();
    host.publish();
    await flush();
    clock.advance(1200);
    expect(client.link()).toBe("stale");
    const staleMet = client.displayMet()!;
    clock.advance(4000);
    expect(client.link()).toBe("lost");
    const held = client.displayMet()!;
    clock.advance(2000);
    expect(client.displayMet()).toBe(held); // holds, never guesses forward
    expect(held).toBeGreaterThan(staleMet);
    engine.tick();
    host.publish();
    await flush();
    expect(client.link()).toBe("ok");
    expect(Math.abs(client.displayMet()! - engine.clock.met)).toBeLessThan(1e-6);
    expect(client.events.some((e) => /Resynchronised after LOST/.test(e.text))).toBe(true);
  });
  it("an emulated one-way delay doubles the round trip, keeps the offset unbiased and shows in the state age", async () => {
    vi.useFakeTimers();
    try {
      const { engine, host, client, clock } = rig();
      const step = async (ms: number) => {
        for (let k = 0; k < ms; k += 5) {
          clock.advance(5);
          await vi.advanceTimersByTimeAsync(5);
        }
      };
      engine.apply({ type: "play" });
      await flush();
      host.impair("D-1", { delayMs: 300, jitterMs: 0, drop: 0, down: false });
      await flush();
      client.ping();
      await step(650);
      expect(client.offset!.rtt).toBeGreaterThanOrEqual(595);
      expect(client.offset!.rtt).toBeLessThanOrEqual(610);
      expect(Math.abs(client.offset!.offset)).toBeLessThanOrEqual(5);
      host.publish();
      await step(305);
      const age = client.status().stateAgeMs;
      expect(age).toBeGreaterThanOrEqual(295);
      expect(age).toBeLessThanOrEqual(315);
    } finally {
      vi.useRealTimers();
    }
  });
  it("emulated loss drops state; link-down cuts it; the management path restores it", async () => {
    const { engine, host, client, clock, ep } = rig();
    engine.apply({ type: "play" });
    await flush();
    host.impair("D-1", { delayMs: 0, jitterMs: 0, drop: 1, down: false });
    await flush();
    expect(ep.impairment.drop).toBe(1);
    const seq = client.seq;
    host.publish();
    await flush();
    expect(client.seq).toBe(seq); // dropped
    host.impair("D-1", { delayMs: 0, jitterMs: 0, drop: 0, down: true });
    await flush();
    host.publish();
    await flush();
    expect(client.seq).toBe(seq);
    clock.advance(4500);
    expect(client.link()).toBe("lost");
    host.impair("D-1", { delayMs: 0, jitterMs: 0, drop: 0, down: false });
    await flush();
    host.publish();
    await flush();
    expect(client.link()).toBe("ok");
  });
  it("one host, several clients: same environment, different perspectives", async () => {
    let t = 0;
    const engine = new MissionEngine(referenceConfig(), () => t);
    const hub = new LoopbackHub();
    const host = new SyncHost(engine, [hub.endpoint()]);
    host.attach();
    const clients = (["nadir", "zenith", "forward", "aft"] as const).map((p, i) => {
      const c = new SyncClient(hub.endpoint(), `D-${i}`, p, p, () => t);
      c.attach();
      return c;
    });
    engine.apply({ type: "rate", rate: 30 });
    engine.apply({ type: "play" });
    t += period(engine.config.orbit) * 10; // wall time passes; publish brings everyone up to date
    engine.tick();
    host.publish();
    await flush();
    const ds = clients.map((c) => c.derived()!);
    for (const d of ds) {
      expect(d.met).toBeCloseTo(engine.clock.met, 9);
      expect(d.light.state).toBe(ds[0].light.state);
      expect(d.sun).toEqual(ds[0].sun);
    }
    expect(host.clients.size).toBe(4);
  });
});
