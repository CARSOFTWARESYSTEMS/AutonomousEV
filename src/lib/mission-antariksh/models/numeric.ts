// Small numerical helpers shared by the Mission ANTARIKSH models: fixed-step RK4, clamping,
// interpolation. Every model integrates with a fixed step so a run is reproducible bit for bit.

export const G0 = 9.80665; // m/s², standard gravity
export const DEG = Math.PI / 180;

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** One classical fourth-order Runge–Kutta step of dy/dt = f(t, y). */
export function rk4(f: (t: number, y: number[]) => number[], t: number, y: number[], h: number): number[] {
  const k1 = f(t, y);
  const y2 = y.map((v, i) => v + (h / 2) * k1[i]);
  const k2 = f(t + h / 2, y2);
  const y3 = y.map((v, i) => v + (h / 2) * k2[i]);
  const k3 = f(t + h / 2, y3);
  const y4 = y.map((v, i) => v + h * k3[i]);
  const k4 = f(t + h, y4);
  return y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/** Throws on a non-finite or out-of-range input, naming the parameter. */
export function requireRange(name: string, v: number, lo = -Infinity, hi = Infinity) {
  if (!Number.isFinite(v)) throw new RangeError(`${name} must be a finite number`);
  if (v < lo || v > hi) throw new RangeError(`${name} must be within [${lo}, ${hi}]`);
}

/** Quintic smoothstep: zero velocity and acceleration at both ends. */
export const quintic = (s: number) => {
  const t = clamp(s, 0, 1);
  return t * t * t * (10 - 15 * t + 6 * t * t);
};
