// M-HATCH · SsET 05 Docking Adaptors and Hatches, AIM-03 airlock and AIM-07 node hatches.
// A timed state machine per hatch, a docking capture/latch sequence, and the airlock interlock:
// the outer hatch may unlatch only while the inner hatch is closed and latched (and vice versa).
// Durations are representative.

export type HatchState = "closed-latched" | "unlatching" | "closed-unlatched" | "opening" | "open" | "closing" | "latching" | "jammed";
export type HatchCommand = "unlatch" | "open" | "close" | "latch" | "reset";

export const HATCH_TIMES = { unlatching: 4, opening: 6, closing: 6, latching: 4 } as const;

export interface Hatch {
  id: string;
  state: HatchState;
  /** Seconds left in the current transition. */
  remaining: number;
  /** 0 closed … 1 fully open, for the renderer. */
  open: number;
  /** 0 unlatched … 1 latched. */
  latch: number;
  jamOn?: HatchState;
}

export const hatch = (id: string, jamOn?: HatchState): Hatch => ({ id, state: "closed-latched", remaining: 0, open: 0, latch: 1, jamOn });

const NEXT: Partial<Record<HatchCommand, [HatchState, HatchState]>> = {
  unlatch: ["closed-latched", "unlatching"],
  open: ["closed-unlatched", "opening"],
  close: ["open", "closing"],
  latch: ["closed-unlatched", "latching"],
};

export interface CommandResult {
  hatch: Hatch;
  accepted: boolean;
  reason?: string;
}

/** Apply a command, honouring an optional interlock permissive. */
export function command(h: Hatch, cmd: HatchCommand, permissive: { ok: boolean; reason?: string } = { ok: true }): CommandResult {
  if (cmd === "reset") return h.state === "jammed" ? { hatch: { ...h, state: h.latch > 0.5 ? "closed-latched" : h.open > 0.5 ? "open" : "closed-unlatched", remaining: 0, jamOn: undefined }, accepted: true } : { hatch: h, accepted: false, reason: "not jammed" };
  if (h.state === "jammed") return { hatch: h, accepted: false, reason: "hatch jammed: reset required" };
  if (!permissive.ok) return { hatch: h, accepted: false, reason: permissive.reason ?? "interlock" };
  const rule = NEXT[cmd];
  if (!rule || h.state !== rule[0]) return { hatch: h, accepted: false, reason: `cannot ${cmd} from ${h.state}` };
  const s = rule[1] as keyof typeof HATCH_TIMES;
  return { hatch: { ...h, state: rule[1], remaining: HATCH_TIMES[s] }, accepted: true };
}

/** Advance time by dt seconds. */
export function advance(h: Hatch, dt: number): Hatch {
  if (h.remaining <= 0 || h.state === "jammed") return h;
  const s = h.state as keyof typeof HATCH_TIMES;
  const total = HATCH_TIMES[s];
  const remaining = Math.max(0, h.remaining - dt);
  const k = 1 - remaining / total;
  if (h.jamOn === h.state && k >= 0.5) {
    const half = { ...h, remaining: 0, state: "jammed" as const };
    return s === "opening" ? { ...half, open: 0.5 } : s === "closing" ? { ...half, open: 0.5 } : s === "latching" || s === "unlatching" ? { ...half, latch: 0.5 } : half;
  }
  const done = remaining === 0;
  switch (h.state) {
    case "unlatching":
      return { ...h, remaining, latch: 1 - k, state: done ? "closed-unlatched" : h.state };
    case "opening":
      return { ...h, remaining, open: k, state: done ? "open" : h.state };
    case "closing":
      return { ...h, remaining, open: 1 - k, state: done ? "closed-unlatched" : h.state };
    case "latching":
      return { ...h, remaining, latch: k, state: done ? "closed-latched" : h.state };
    default:
      return h;
  }
}

/** Airlock rule: a hatch may unlatch only while the other is closed and latched. */
export function airlockPermissive(other: Hatch) {
  return other.state === "closed-latched" ? { ok: true } : { ok: false, reason: `interlock: ${other.id} must be closed and latched` };
}

// ── Docking capture sequence (SsET 05 with 05.1) ──
export type DockState = "free" | "contact" | "soft-capture" | "retracting" | "hard-latched" | "undocking" | "aborted";
export const DOCK_TIMES = { contact: 1, "soft-capture": 3, retracting: 8, undocking: 6 } as const;

export interface Dock {
  state: DockState;
  remaining: number;
  /** Hooks closed fraction 0…1. */
  hooks: number;
}

export const dock = (): Dock => ({ state: "free", remaining: 0, hooks: 0 });

/** Contact begins capture if the contact check passed; otherwise the attempt is aborted. */
export function onContact(d: Dock, capture: boolean): Dock {
  if (d.state !== "free") return d;
  return capture ? { state: "contact", remaining: DOCK_TIMES.contact, hooks: 0 } : { state: "aborted", remaining: 0, hooks: 0 };
}

export function advanceDock(d: Dock, dt: number): Dock {
  if (d.remaining <= 0) return d;
  const remaining = Math.max(0, d.remaining - dt);
  if (remaining > 0) return { ...d, remaining, hooks: d.state === "retracting" ? 1 - remaining / DOCK_TIMES.retracting : d.hooks };
  switch (d.state) {
    case "contact":
      return { state: "soft-capture", remaining: DOCK_TIMES["soft-capture"], hooks: 0 };
    case "soft-capture":
      return { state: "retracting", remaining: DOCK_TIMES.retracting, hooks: 0 };
    case "retracting":
      return { state: "hard-latched", remaining: 0, hooks: 1 };
    case "undocking":
      return { state: "free", remaining: 0, hooks: 0 };
    default:
      return { ...d, remaining };
  }
}

export function undock(d: Dock): Dock {
  return d.state === "hard-latched" ? { state: "undocking", remaining: DOCK_TIMES.undocking, hooks: 1 } : d;
}

/** Hatches at a docking interface may unlatch only when the interface is hard-latched. */
export const dockPermissive = (d: Dock) => (d.state === "hard-latched" ? { ok: true } : { ok: false, reason: "interlock: interface not hard-latched" });
