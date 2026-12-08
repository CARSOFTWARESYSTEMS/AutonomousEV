# Simulation and model registry — Mission ANTARIKSH

Generated 2026-12-05 from `src/data/mission-antariksh/models.ts` by `scripts/mission-antariksh-docs.mts`. Source: Invitation for Expression of Interest [EoI] for End-to-End Realization of Mission ANTARIKSH, Ref. EoI No. 02/2026-27, 26 November 2026 (35 pages).

17 models, each implemented in `src/lib/mission-antariksh` and verified by its test file. Fidelity: engineering-illustration models with stated assumptions; none is a certified analysis.

## M-CRF-LAYOUT · Closed Roof Facility layout and clearance checks (v1.0.0)

Check a conceptual facility layout against CRF-01…10 and the SI dimensions: areas, heights, corridor, overlaps, doors, parking, material handling.

- **Systems:** CRF-01…CRF-10 Closed Roof Facility (CRF); AIM-06 BAS Crew Support Module (BCM); SI-01 Mission Control Centre (MCC); SI-02 Astronaut Isolation / Crew Quarters; SI-03 Ground Crew Accommodation; SI-04 Medical Room; SI-06 Mechanical / Machine Room; SI-07 Pump Room
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/crfLayout.ts` · **Tests:** `src/lib/mission-antariksh/models/crfLayout.test.ts`
- **Equations:**
  - $A_{CRF} = W\,D \ge 3600\ \mathrm{m^2}$
  - $A_{AIM} = w\,d \ge 850\ \mathrm{m^2}$
  - $h_{fan} \ge 15\ \mathrm{m}$
  - $R_i \subseteq [c, W-c]\times[c, D-c],\ c = 4\ \mathrm{m}$
  - $R_i \cap R_j = \varnothing$
- **Variables:**
  - $W, D$ — Internal width and depth [m]
  - $c$ — Peripheral corridor width [m]
  - $h_{fan}$ — Floor to underside of ventilation fans [m]
  - $R_i$ — Plan rectangle of a zone, room or bay [m]
- **Inputs:** Building width, depth; Fan underside height; Zone/room/bay rectangles; Doors; Parking bays
- **Outputs:** Pass/fail per requirement with value and limit
- **Initial conditions:** —
- **Boundary conditions:** Rectangles touching edges do not count as overlapping (1 nm tolerance).
- **Valid range:** Plan dimensions 0–500 m.
- **Method / solver:** Exact geometric predicates on axis-aligned rectangles. None (closed form).
- **Assumptions:** Footprint 72 × 50 m; AIM zone 36 × 24 m; SI rooms at EoI dimensions; forklift aisle 3.5 m (representative).
- **Limitations:** Plan view only; no 3D clash detection between items at different heights. Not a substitute for the agency's reference drawing.
- **References:** EoI Appendix A–C, pp31–33

## M-ARM-KIN · Representative five-joint arm kinematics (v1.0.0)

Forward and inverse kinematics, joint limits, quintic trajectories and a keep-out interlock for the representative Bharat Arm.

- **Systems:** SsET 07 Bharat Arm
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/armKinematics.ts` · **Tests:** `src/lib/mission-antariksh/models/armKinematics.test.ts`
- **Equations:**
  - $r = l_1\cos q_2 + l_2\cos(q_2+q_3) + l_3\cos(q_2+q_3+q_4)$
  - $y = h_0 + l_1\sin q_2 + l_2\sin(q_2+q_3) + l_3\sin(q_2+q_3+q_4)$
  - $(x, z) = (r\cos q_1,\ -r\sin q_1)$
  - $D = \dfrac{r_w^2 + y_w^2 - l_1^2 - l_2^2}{2 l_1 l_2},\quad q_3 = -\arccos D$
  - $q_2 = \operatorname{atan2}(y_w, r_w) - \operatorname{atan2}(l_2\sin q_3,\ l_1 + l_2\cos q_3)$
  - $s(\tau) = 10\tau^3 - 15\tau^4 + 6\tau^5$
- **Variables:**
  - $q_1…q_5$ — Joint angles (yaw, shoulder, elbow, wrist pitch, wrist roll) [rad]
  - $l_1, l_2, l_3$ — Link lengths (2.4, 2.2, 0.6) [m]
  - $h_0$ — Shoulder height (1.4) [m]
  - $r_w, y_w$ — Wrist centre in the arm plane [m]
- **Inputs:** Joint angles (FK) or target position and tool pitch (IK); Keep-out volumes
- **Outputs:** Link points and tool pose; Joint solution or reason (unreachable / joint limit); Interlock clearance
- **Initial conditions:** Any joint vector within limits.
- **Boundary conditions:** Targets with |D| > 1 are unreachable; joint limits as listed in the model.
- **Valid range:** Reach up to 5.2 m from the shoulder.
- **Method / solver:** Closed-form geometric IK (elbow-up branch); segment–sphere distance for the interlock. None (closed form).
- **Assumptions:** All geometry and limits are representative (RFP-SSET-04).
- **Limitations:** No dynamics, payload inertia or actuator model yet. Only spherical keep-out volumes.
- **References:** Craig, Introduction to Robotics, ch. 3–4 (standard planar-arm IK)

## M-SOLAR-DEPLOY · Solar-array hinge deployment dynamics (v1.0.0)

Deployment and stowage time, hinge torque, lock-in and jam/stall detection for the SsET 11 demonstrator.

- **Systems:** SsET 11 Deployable Solar Array; AIM-02 Gaganyaan Service Module (SM)
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/solarArray.ts` · **Tests:** `src/lib/mission-antariksh/models/solarArray.test.ts`
- **Equations:**
  - $J\ddot\theta = N\eta\,\tau_m - c\,\dot\theta - \tau_f\tanh(\dot\theta/\varepsilon) - k\,\theta$
  - $\tau_m = \operatorname{clamp}\big(K_p N(\omega_{cmd} - \dot\theta),\ \pm\tau_{max}\big)$
- **Variables:**
  - $\theta$ — Root-hinge angle [rad]
  - $J$ — Wing inertia about the hinge (6) [kg·m²]
  - $N, \eta$ — Gear ratio (100), efficiency (0.7) [–]
  - $\tau_m$ — Motor torque, limit 0.45 [N·m]
  - $c, \tau_f, k$ — Damping (2), friction (3), harness stiffness (2) [N·m·s/rad, N·m, N·m/rad]
- **Inputs:** Direction (deploy/stow); Parameters; Optional jam angle
- **Outputs:** θ(t), ω(t), motor and hinge torque; Lock time, stow time, stall time
- **Initial conditions:** θ = 0 (deploy) or θlock (stow), at rest.
- **Boundary conditions:** Lock-in at 90°; hard stop at 0°.
- **Valid range:** Parameters ≥ 0; runs up to 3,600 s.
- **Method / solver:** Fixed-step RK4, h = 1 ms; Coulomb friction smoothed with tanh (ε = 10⁻³ rad/s). Explicit RK4.
- **Assumptions:** Vertical hinge axis on the ground demonstrator: no gravity torque. Inter-panel hinges slaved by a cable loop: one degree of freedom.
- **Limitations:** Rigid panels; no panel flexibility or latch impact dynamics.
- **References:** Standard single-axis motor–gearbox model

## M-CW-REL · Clohessy–Wiltshire relative motion and capture check (v1.0.0)

Relative motion of a chaser near a target in a circular orbit, under joystick/pilot acceleration, with a capture-envelope check and sensor dropout.

- **Systems:** SsET 04 Docking Simulation Kit; SsET 05.1 Mechanical Docking Platform
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/relativeMotion.ts` · **Tests:** `src/lib/mission-antariksh/models/relativeMotion.test.ts`
- **Equations:**
  - $\ddot x = 3n^2x + 2n\dot y + a_x$
  - $\ddot y = -2n\dot x + a_y$
  - $\ddot z = -n^2 z + a_z$
  - $n = \sqrt{\mu/a^3}$
- **Variables:**
  - $x, y, z$ — Radial, along-track, cross-track offset [m]
  - $n$ — Mean motion (400 km: 1.13 × 10⁻³) [rad/s]
  - $a_x, a_y, a_z$ — Control acceleration [m/s²]
- **Inputs:** Initial relative state; Acceleration command; Dropout windows
- **Outputs:** State history, range, range rate, sensor validity; Contact/capture result and reason
- **Initial conditions:** Chaser on +V-bar, typically 30–100 m.
- **Boundary conditions:** Contact when y ≤ 0; capture if lateral ≤ 0.10 m and 0.02 ≤ closing ≤ 0.10 m/s (representative).
- **Valid range:** Ranges much smaller than the orbit radius (linearisation).
- **Method / solver:** RK4, h = 0.1 s; verified against the closed-form solution. Explicit RK4.
- **Assumptions:** Circular 400 km reference orbit; no J2, drag or attitude dynamics. Capture envelope is representative, not an agency value.
- **Limitations:** Linearised; invalid for large separations or eccentric orbits.
- **References:** Clohessy & Wiltshire, J. Aerospace Sci. 27(9), 1960; Curtis, Orbital Mechanics for Engineering Students, ch. 7

## M-NBS-BUOY · Buoyancy, ballast trim and drag (v1.0.0)

Net buoyancy, ballast to neutral, terminal velocity, vertical motion with added mass, pool volume, hydrostatic pressure and anchoring load of the flooded static module.

- **Systems:** AIM-08 Neutral Buoyancy Simulator (NBL/NBS); AIM-09 BAS static module for NBL operations (BNM)
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/buoyancy.ts` · **Tests:** `src/lib/mission-antariksh/models/buoyancy.test.ts`
- **Equations:**
  - $F_{net} = \rho g V - m g$
  - $(m + C_a\rho V)\,\ddot z = F_{net} - \tfrac12\rho C_d A\,|\dot z|\dot z$
  - $m_b = \dfrac{\rho V - m}{1 - \rho/\rho_b}$
  - $v_t = \sqrt{2|F_{net}|/(\rho C_d A)}$
  - $p = \rho g h$
- **Variables:**
  - $\rho$ — Water density (997) [kg/m³]
  - $V$ — Displaced volume [m³]
  - $C_d, A$ — Drag coefficient, frontal area [–, m²]
  - $C_a$ — Added-mass coefficient [–]
  - $\rho_b$ — Ballast density (lead, 11,340) [kg/m³]
- **Inputs:** Body mass, volume, drag data; Ballast density
- **Outputs:** Net buoyancy, ballast mass, terminal velocity, z(t)
- **Initial conditions:** At rest.
- **Boundary conditions:** Pool 10 × 10 × 5 m.
- **Valid range:** Depth 0–100 m; ballast denser than water.
- **Method / solver:** RK4, h = 10 ms for z(t); closed form otherwise. Explicit RK4.
- **Assumptions:** Fresh water at 25 °C. Suited subject 145 kg, 0.165 m³ (representative). Static module 2,400 kg aluminium structure (representative).
- **Limitations:** Vertical motion only; constant drag coefficient. Neutral buoyancy is not microgravity.
- **References:** Archimedes' principle; standard quadratic drag

## M-PUMP-OP · Pump and system curve operating point (v1.0.0)

NBS circulation: operating flow and head, shaft power, pool turnover, fill time, speed change and filter clogging.

- **Systems:** SI-07 Pump Room; AIM-08 Neutral Buoyancy Simulator (NBL/NBS)
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/pumpSystem.ts` · **Tests:** `src/lib/mission-antariksh/models/pumpSystem.test.ts`
- **Equations:**
  - $H_p = H_0(N/N_0)^2 - kQ^2$
  - $H_s = H_{st} + r(1 + \kappa)Q^2$
  - $Q^* = \sqrt{\dfrac{H_0(N/N_0)^2 - H_{st}}{k + r(1+\kappa)}}$
  - $P = \rho g Q H/\eta$
  - $t_{turn} = V/Q^*$
- **Variables:**
  - $Q$ — Flow [m³/h]
  - $H$ — Head [m]
  - $\kappa$ — Filter clogging factor (0–3) [–]
  - $\eta$ — Pump efficiency (0.7) [–]
- **Inputs:** Pump curve, system curve, speed, clogging
- **Outputs:** Q*, H*, power, turnover time
- **Initial conditions:** —
- **Boundary conditions:** Dead-head when shut-off head ≤ static head.
- **Valid range:** Speed 0–1.2 × nominal; clogging 0–3.
- **Method / solver:** Closed form. None.
- **Assumptions:** Representative curve coefficients (H0 = 18 m, k = 6 × 10⁻⁴, r = 4 × 10⁻⁴ m/(m³/h)²).
- **Limitations:** Single pump; no NPSH or transient analysis.
- **References:** Pump affinity laws; Darcy–Weisbach quadratic loss

## M-SSTS-BEAM · Simply supported mild-steel beam under module loads (v1.0.0)

Deflection, bending moment and stress of an SSTS bearer under self-weight and saddle loads.

- **Systems:** AIM-10 Supporting Structural Truss System (SSTS)
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/trussBeam.ts` · **Tests:** `src/lib/mission-antariksh/models/trussBeam.test.ts`
- **Equations:**
  - $\delta_{udl}(x) = \dfrac{w x (L^3 - 2Lx^2 + x^3)}{24EI}$
  - $\delta_P(x) = \dfrac{P b x (L^2 - b^2 - x^2)}{6EIL},\ x \le a$
  - $\sigma = M_{max}/Z,\quad Z = I/(d/2)$
- **Variables:**
  - $L$ — Span (8) [m]
  - $E$ — Modulus (200 GPa) [Pa]
  - $I$ — Second moment (2.04 × 10⁻⁴) [m⁴]
  - $w$ — Self-weight per metre [N/m]
  - $P$ — Saddle load [N]
- **Inputs:** Beam properties; Point loads
- **Outputs:** δ(x), M(x), max deflection vs span/300, stress vs allowable
- **Initial conditions:** —
- **Boundary conditions:** Pinned at both ends.
- **Valid range:** Linear elastic, small deflection.
- **Method / solver:** Superposition of closed-form Euler–Bernoulli solutions, 161 points. None.
- **Assumptions:** Section, masses, span and limits are representative (RFP-AIM-06).
- **Limitations:** Not a design check: no connections, buckling, dynamic loads or code checks.
- **References:** Roark's Formulas for Stress and Strain, Table 8.1

## M-SMS-YAW · Yaw chair rotational dynamics with emergency stop (v1.0.0)

Speed-profile tracking under a torque limit and emergency-stop braking, on a virtual mannequin.

- **Systems:** SsET 09 Space Motion Sickness Induction Chair
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/yawChair.ts` · **Tests:** `src/lib/mission-antariksh/models/yawChair.test.ts`
- **Equations:**
  - $J\dot\omega = \tau - b\,\omega$
  - $\tau = \operatorname{clamp}(K_p(\omega_{ref} - \omega),\ \pm\tau_{max})$
  - $t_{stop} = \dfrac{J}{b}\ln\!\left(1 + \dfrac{b\,\omega_0}{\tau_{brake}}\right)$
- **Variables:**
  - $J$ — Chair + mannequin inertia (25) [kg·m²]
  - $b$ — Viscous friction (0.5) [N·m·s/rad]
  - $\tau_{max}, \tau_{brake}$ — Drive limit (60), brake (80) [N·m]
- **Inputs:** Target speed, ramp rate, hold; E-stop time
- **Outputs:** θ(t), ω(t), torque, stop time
- **Initial conditions:** At rest.
- **Boundary conditions:** Speed ≤ 6 rad/s in the model.
- **Valid range:** Ramp 0.001–5 rad/s².
- **Method / solver:** RK4, h = 1 ms. Explicit RK4.
- **Assumptions:** Representative inertia and friction; virtual mannequin.
- **Limitations:** No human exposure profile or physiological model.
- **References:** Rigid-body rotation about a fixed axis

## M-VIB-SDOF · Seat vibration, single degree of freedom with base excitation (v1.0.0)

Transmissibility, resonance and time response of the crew seat to shaker motion, on a virtual mannequin.

- **Systems:** SsET 03 Vibro-Acoustic Simulation System
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/seatVibration.ts` · **Tests:** `src/lib/mission-antariksh/models/seatVibration.test.ts`
- **Equations:**
  - $m\ddot x + c(\dot x - \dot y) + k(x - y) = 0$
  - $T(r) = \sqrt{\dfrac{1 + (2\zeta r)^2}{(1 - r^2)^2 + (2\zeta r)^2}}$
  - $r = f/f_n$
- **Variables:**
  - $m$ — Seat + mannequin (90) [kg]
  - $f_n$ — Natural frequency (5) [Hz]
  - $\zeta$ — Damping ratio (0.2) [–]
  - $Y$ — Base amplitude [m]
- **Inputs:** Frequency, amplitude
- **Outputs:** T(f), x(t), seat acceleration
- **Initial conditions:** At rest.
- **Boundary conditions:** Amplitude ≤ 0.2 m.
- **Valid range:** 0–500 Hz.
- **Method / solver:** Closed form for T(f); RK4, h = 1 ms for x(t). Explicit RK4.
- **Assumptions:** Linear seat; representative parameters.
- **Limitations:** One axis; no acoustic field model yet.
- **References:** Rao, Mechanical Vibrations, §3.6

## M-ORBIT-VIEW · Orbit period, eclipse and day/night state (v1.0.0)

Drive the viewport displays: orbital period, eclipse fraction and sunlit/shadow state along the orbit.

- **Systems:** SsET 13 Orbital Projection Screen
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/orbitView.ts` · **Tests:** `src/lib/mission-antariksh/models/orbitView.test.ts`
- **Equations:**
  - $T = 2\pi\sqrt{a^3/\mu}$
  - $f_e = \dfrac{1}{\pi}\arccos\!\dfrac{\sqrt{h^2 + 2Rh}}{a\cos\beta}$
  - $\text{shadow: } \mathbf r\cdot\hat s < 0 \wedge |\mathbf r - (\mathbf r\cdot\hat s)\hat s| < R$
- **Variables:**
  - $a, h$ — Semi-major axis, altitude [m]
  - $\beta$ — Beta angle [rad]
  - $R$ — Earth radius (6,378,137) [m]
- **Inputs:** Altitude, beta angle
- **Outputs:** Period, eclipse fraction, sunlit flag over the orbit
- **Initial conditions:** —
- **Boundary conditions:** No eclipse for |β| ≥ asin(R/a).
- **Valid range:** 100–50,000 km altitude.
- **Method / solver:** Closed form; cylindrical shadow. None.
- **Assumptions:** Circular orbit, spherical Earth, cylindrical shadow (no penumbra).
- **Limitations:** No ground track or Earth rotation yet.
- **References:** Curtis, Orbital Mechanics for Engineering Students, ch. 2

## M-OFFLOAD · Constant-tension gravity offload with trolley tracking (v1.0.0)

Cable tension, residual weight, trolley tracking lag and lateral force during translation, on a virtual mannequin.

- **Systems:** SsET 06 Internal Gravity Offload System; SsET 10 Extra Vehicular Activity Mobility Simulation Systems; AIM-04 BAS Lab Module (BLM)
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/gravityOffload.ts` · **Tests:** `src/lib/mission-antariksh/models/gravityOffload.test.ts`
- **Equations:**
  - $\tau_T\dot T = f m g - T$
  - $\tau_x\dot x_t = \operatorname{clamp}(x_s - x_t,\ \pm v_{max}\tau_x)$
  - $W_r = mg - T\cos\varphi,\quad F_h = T\sin\varphi,\quad \varphi = \operatorname{atan}\dfrac{x_s - x_t}{L_c}$
- **Variables:**
  - $f$ — Offload fraction (5/6: lunar-weight example) [–]
  - $m$ — Mannequin + suit (120) [kg]
  - $\tau_T, \tau_x$ — Tension and trolley time constants [s]
- **Inputs:** Translation speed and distance
- **Outputs:** Tension, residual weight, lateral force, tracking error
- **Initial conditions:** Zero tension; trolley above the subject.
- **Boundary conditions:** f ≤ 0.95.
- **Valid range:** Speeds 0–3 m/s.
- **Method / solver:** Forward Euler, h = 1 ms (first-order lags). Explicit Euler.
- **Assumptions:** Representative loop time constants.
- **Limitations:** Vertical dynamics of the subject not modelled.
- **References:** Standard first-order servo model

## M-AIRBEARING · Planar floating bodies with impulsive contact (v1.0.0)

Low-friction planar motion of spacecraft models, thruster impulses and contact with restitution.

- **Systems:** SsET 08 Non Precision Planar Air Bearing Floor and Miniature Robotic Arm
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/airBearing.ts` · **Tests:** `src/lib/mission-antariksh/models/airBearing.test.ts`
- **Equations:**
  - $m\dot{\mathbf v} = -c_v\mathbf v$
  - $j = \dfrac{-(1 + e)\,\mathbf v_{rel}\cdot\hat n}{1/m_1 + 1/m_2}$
- **Variables:**
  - $c_v$ — Viscous coefficient (0.002) [N·s/m]
  - $e$ — Restitution (0.6) [–]
- **Inputs:** Disks (mass, radius, state); Impulses
- **Outputs:** States over time; momentum and energy
- **Initial conditions:** User-defined.
- **Boundary conditions:** Unbounded table (edges not modelled).
- **Valid range:** 0 ≤ e ≤ 1.
- **Method / solver:** Exact exponential decay per step; pairwise impulse resolution. Semi-analytic step.
- **Assumptions:** Disks; no rotation coupling at contact (frictionless contact).
- **Limitations:** No table tilt or air-film dynamics.
- **References:** Newton's restitution law

## M-HATCH · Hatch, latch and docking-capture state machines (v1.0.0)

Timed hatch and latch transitions, the airlock interlock, the docking capture sequence and jam faults.

- **Systems:** SsET 05 Docking Adaptors and Hatches; AIM-03 BAS Airlock Module (BAM); AIM-07 BAS Node / Connector Module (BNM); SsET 05.1 Mechanical Docking Platform
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/hatchMechanism.ts` · **Tests:** `src/lib/mission-antariksh/models/hatchMechanism.test.ts`
- **Equations:**
  - $\text{closed-latched} \to \text{unlatching} \to \text{closed-unlatched} \to \text{opening} \to \text{open}$
  - $\text{free} \to \text{contact} \to \text{soft-capture} \to \text{retracting} \to \text{hard-latched}$
- **Variables:**
  - $o, l$ — Open and latch fractions [0–1]
- **Inputs:** Commands; Interlock permissives; Contact check; Jam state
- **Outputs:** Hatch and dock state, open/latch fractions, reasons for refusal
- **Initial conditions:** Hatches closed and latched; dock free.
- **Boundary conditions:** Commands refused out of order or without permissive.
- **Valid range:** —
- **Method / solver:** Discrete-event with linear transition timing. None.
- **Assumptions:** Transition times are representative.
- **Limitations:** No mechanism loads or contact dynamics.
- **References:** —

## M-TORSO · Compression actuator on a virtual mannequin (v1.0.0)

Actuator response to scenario cues, mannequin force, a configurable test-rig force limit and actuator jam.

- **Systems:** SsET 02 Upper Torso Compression System
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/torsoCompression.ts` · **Tests:** `src/lib/mission-antariksh/models/torsoCompression.test.ts`
- **Equations:**
  - $\tau_a\dot x = \operatorname{clamp}(x_{cmd} - x,\ \pm r_{max}\tau_a)$
  - $F = k_m\max(0,\ x - x_0)$
  - $x_{cmd} \le x_0 + F_{lim}/k_m$
- **Variables:**
  - $x$ — Actuator stroke [m]
  - $k_m$ — Mannequin stiffness (8,000) [N/m]
  - $F_{lim}$ — Test-rig limit (300) — not a human limit [N]
- **Inputs:** Cue amplitude over time; Optional jam time
- **Outputs:** Stroke, force, limiting and jam flags
- **Initial conditions:** Retracted.
- **Boundary conditions:** Stroke 0–60 mm.
- **Valid range:** Cue 0–1.
- **Method / solver:** Forward Euler, h = 1 ms. Explicit Euler.
- **Assumptions:** Linear mannequin; representative actuator.
- **Limitations:** No human exposure value is stated or implied (RFP-SSET-06).
- **References:** —

## M-CAMERA · Pinhole camera field of view and visibility (v1.0.0)

Field of view, coverage at distance and whether a target is in a camera's frustum.

- **Systems:** SsET 12 Camera System
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/models/cameraCoverage.ts` · **Tests:** `src/lib/mission-antariksh/models/cameraCoverage.test.ts`
- **Equations:**
  - $\mathrm{HFOV} = 2\arctan\dfrac{w}{2f}$
  - $W(d) = 2d\tan(\mathrm{HFOV}/2)$
- **Variables:**
  - $w, h$ — Sensor width, height [mm]
  - $f$ — Focal length [mm]
- **Inputs:** Lens; Camera pose; Target point
- **Outputs:** FOV, footprint, in-view flag
- **Initial conditions:** —
- **Boundary conditions:** Near 0.1 m, far 200 m.
- **Valid range:** f 0.5–1,000 mm.
- **Method / solver:** Closed form. None.
- **Assumptions:** Ideal pinhole, no distortion.
- **Limitations:** No occlusion by geometry yet.
- **References:** Pinhole camera model

## M-TELEMETRY · Telemetry provenance, sensor model and recording (v1.0.0)

Every displayed value with unit, provenance, quality and model; reproducible sensor noise; limits and alarms; recording and replay.

- **Systems:** Telemetry Modules; IoT Frameworks; Specialized Sensor Arrays; SI-01 Mission Control Centre (MCC); AIM-05 BAS Utility Module (BUM)
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/telemetry.ts` · **Tests:** `src/lib/mission-antariksh/telemetry.test.ts`
- **Equations:**
  - $y_k = x_k + b + \dot b\,t_k + \sigma\,\varepsilon_k,\quad \varepsilon_k \sim \mathcal N(0, 1)$
  - $\varepsilon = \sqrt{-2\ln u_1}\cos(2\pi u_2)$
- **Variables:**
  - $b, \dot b$ — Bias, drift [channel unit, per s]
  - $\sigma$ — Noise standard deviation [channel unit]
  - $u_1, u_2$ — mulberry32 uniforms from a seed [–]
- **Inputs:** Truth value from a model; Sensor parameters and seed; Dropout windows
- **Outputs:** Sample {value, unit, source, quality, t, component, model}; Alarm level; CSV export
- **Initial conditions:** Seeded PRNG.
- **Boundary conditions:** LIVE HARDWARE only with a registered device binding (none exists).
- **Valid range:** —
- **Method / solver:** Seeded PRNG + Box–Muller. None.
- **Assumptions:** Gaussian noise; linear drift.
- **Limitations:** No transport layer (MQTT/TLS) implemented yet.
- **References:** Box & Muller (1958)

## M-SCENARIO · Mission clock, scenario, faults and campaign plan (v1.0.0)

A representative integrated rehearsal on one clock: phases mapped to EoI systems, SsET 02/03 cue levels, fault injection, and the campaign plan from the EoI quantum.

- **Systems:** Mission Control Software; Mission Campaigns & Operations; SI-01 Mission Control Centre (MCC); AIM-01 Gaganyaan Crew Module (CM); SsET 03 Vibro-Acoustic Simulation System
- **Status:** Implemented & tested
- **Implementation:** `src/lib/mission-antariksh/scenario.ts` · **Tests:** `src/lib/mission-antariksh/scenario.test.ts`
- **Equations:**
  - $\text{phase}(t) = P_i:\ t \in [t_i, t_{i+1})$
  - $\text{cue}(t) = c_{i-1} + (c_i - c_{i-1})\min(1, (t - t_i)/2)$
- **Variables:**
  - $t$ — Mission clock (compressed) [s]
  - $c_i$ — Cue level of phase i [0–1]
- **Inputs:** Mission time; Injected faults
- **Outputs:** Phase, active systems, cue levels, event log; Campaign plan and contract timeline
- **Initial conditions:** t = 0, pre-launch.
- **Boundary conditions:** 290 s compressed mission.
- **Valid range:** —
- **Method / solver:** Discrete-event. None.
- **Assumptions:** Phases, durations and cue levels are representative; official scenarios come from the agency.
- **Limitations:** Compressed time; not a procedure.
- **References:** EoI Sections 1.6, 2, 6

## Planned simulations (not implemented)

| System | Simulation |
|---|---|
| CRF-01…CRF-10 Closed Roof Facility (CRF) | Representative structural loading of the building frame |
| CRF-01…CRF-10 Closed Roof Facility (CRF) | HVAC and utility visualisation |
| CRF-01…CRF-10 Closed Roof Facility (CRF) | Emergency egress paths and travel distances |
| CRF-01…CRF-10 Closed Roof Facility (CRF) | Modular assembly and relocation planning |
| AIM-01 Gaganyaan Crew Module (CM) | Control-panel operations against the scenario clock |
| AIM-06 BAS Crew Support Module (BCM) | Environmental monitoring (temperature, humidity, CO₂ sensors) |
| AIM-10 Supporting Structural Truss System (SSTS) | Bolted assembly / disassembly sequence |
| SI-01 Mission Control Centre (MCC) | Voice loop / crew communications |
| SI-02 Astronaut Isolation / Crew Quarters | Crew schedule and resource monitoring |
| SI-04 Medical Room | Readiness checklist workflow |
| SI-06 Mechanical / Machine Room | Generator state and fault scenarios |
| SsET 01 IVA and EVA Simulation Suits | Joint range-of-motion and reach envelope |
| SsET 01 IVA and EVA Simulation Suits | Cooling-garment heat balance |
| SsET 03 Vibro-Acoustic Simulation System | Acoustic field |
| SsET 10 Extra Vehicular Activity Mobility Simulation Systems | Reach and clearance at the task panel |
| SsET 11 Deployable Solar Array | Photovoltaic output (optional, supporting) |
| SsET 12 Camera System | Network failure on a stream |
| SsET 13 Orbital Projection Screen | Multi-display synchronisation |
| SsET 14 Health and Fitness System | Synthetic signal-quality view |
| SsET 15 Virtual Reality Systems | WebXR session |
| IoT Frameworks | Physical gateway with secure transport (MQTT/TLS) |
| Mission Control Software | Operator roles and command authorisation |
| Facility Utilities (Civil, Electrical, HVAC, Plumbing, Fire Safety) | Electrical load and HVAC sizing |
