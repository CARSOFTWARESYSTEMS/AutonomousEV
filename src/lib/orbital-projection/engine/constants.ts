// Physical constants for the SsET 13 orbital engine. Units: km, s, rad unless a name says otherwise.
// Every value carries its source; nothing here is an HSFC parameter.

/** Earth gravitational parameter, km³/s² (WGS 84 / EGM96 value, IERS Conventions 2010 Table 1.1). */
export const MU_EARTH = 398600.4418;
/** Earth equatorial radius, km (WGS 84 semi-major axis). The engine treats the Earth as a sphere of this radius. */
export const R_EARTH = 6378.137;
/** Earth rotation rate, rad/s (WGS 84 / IERS nominal mean angular velocity). */
export const OMEGA_EARTH = 7.2921150e-5;
/** Astronomical unit, km (IAU 2012 Resolution B2). */
export const AU_KM = 149597870.7;
/** Solar radius, km (IAU 2015 Resolution B3 nominal). */
export const R_SUN = 695700;
/** Julian date of the J2000.0 epoch (2000-01-01 12:00 TT, treated as UTC here; the 64 s offset is below the model's accuracy). */
export const JD_J2000 = 2451545.0;
/** Unix epoch as a Julian date. */
export const JD_UNIX = 2440587.5;
export const DAY_S = 86400;
export const DEG = Math.PI / 180;
export const TWO_PI = Math.PI * 2;

/** Atmosphere constants for the renderer and the sunlight-reddening model (scale heights km, coefficients 1/km at sea level). */
export const ATMOSPHERE = {
  /** Height of the modelled shell above the sphere, km. Scattering above it is negligible for the rendering. */
  top: 100,
  rayleighScaleHeight: 8.0,
  mieScaleHeight: 1.2,
  /** Rayleigh scattering at 680, 550, 440 nm (Bruneton & Neyret 2008, Table 1). */
  rayleigh: [5.802e-3, 13.558e-3, 33.1e-3] as const,
  mieScattering: 3.996e-3,
  mieExtinction: 4.44e-3,
  mieG: 0.8,
  /** Ozone absorption (Bruneton 2017 reference implementation), tent layer centred at 25 km, half-width 15 km. */
  ozone: [0.65e-3, 1.881e-3, 0.085e-3] as const,
} as const;
