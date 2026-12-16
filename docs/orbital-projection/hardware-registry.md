# Hardware registry and connectivity

Generated 2026-12-16 from `src/lib/orbital-projection/hardware/` by `scripts/orbital-projection-docs.mts`. The page shows the same data.

Representative equipment classes for a terrestrial analogue facility, not selected products. Procedural geometry generated in code from the dimensions listed (no manufacturer CAD was available to this POC). Representative of the equipment class; not a specific product unless a public reference is named. Every specification carries a class: EoI requirement, Public reference specification, Proposed design target, Representative assumption, RFP-dependent, Measured result.

## A — Habitat viewport assembly (`VPA`)

A mockup module wall with a representative window and the display mounted behind it.

| Id | Component | Specifications |
|---|---|---|
| VPA | Habitat viewport assembly | Clear aperture: Ø 508 mm (20 in), after the ISS Destiny science window [public]; Pressure rating: None: terrestrial mockup, not a pressure vessel [assumption]; Display gap behind outer pane: 60 mm [target]; Final window positions and sizes: Per HSFC facility drawings [rfp] |
| VPA-WALL | Module wall section | Skin: 1.6 mm Al 5052 [assumption] |
| VPA-FRAMES | Ring frames and stringers |  |
| VPA-FRAME | Window frame (machined) |  |
| VPA-PANE-O | Outer pane (representative) |  |
| VPA-PANE-I | Inner pane (representative) |  |
| VPA-SPACER | Pane spacer ring |  |
| VPA-SEALS | Seals (2 O-rings) |  |
| VPA-RETAINER | Retaining ring and fasteners |  |
| VPA-TRIM | Interior trim bezel |  |
| VPA-SHUTTER | Manual shutter |  |
| VPA-CRADLE | Display cradle |  |
| VPA-DISPLAY | Viewport display (see B) |  |

## B — Digital viewport display (`VPD`)

A 55-inch UHD LCD class display with its fibre receiver.

| Id | Component | Specifications |
|---|---|---|
| VPD | Digital viewport display | Panel: 55-inch class, 3840 × 2160, VA, 0.315 mm pitch [public]; Luminance: 500 cd/m² (typical) [public]; Required peak luminance: To be set from the window's visual-acuity and adaptation study [rfp]; Input: DisplayPort from the fibre receiver [target] |
| VPD-BEZEL | Front bezel |  |
| VPD-CELL | LCD cell (VA) |  |
| VPD-FILMS | Optical films |  |
| VPD-BLU | LED backlight |  |
| VPD-CHASSIS | Rear chassis (backplate) |  |
| VPD-MAIN | Main board (scaler/SoC) |  |
| VPD-TCON | Timing controller (T-con) board |  |
| VPD-PSU | Power supply board |  |
| VPD-IO | I/O panel |  |
| VPD-VESA | VESA 200 × 200 mounting bracket | Pattern: VESA 200 × 200 [public] |
| VPD-RX | DP-over-fibre receiver |  |
| VPD-VENT | Cooling vents |  |

## C — Projection system (1DLP laser phosphor) (`PJ`)

One projector architecture, followed from laser to lens.

| Id | Component | Specifications |
|---|---|---|
| PJ | Projector — 1DLP laser phosphor | Class reference: 1DLP laser phosphor, 20,600 ISO lm, WUXGA, RGBY wheel (Christie D20WU-HS, discontinued) [public]; Resolution: 1920 × 1200 per projector [public]; Operating power: ≈ 1,880 W (reseller listing) [public]; Lens throw ratio: 0.95–1.22:1 zoom (chosen for a 3.6 m throw) [assumption]; Selected product and brightness: Per screen gain, ambient light and HSFC acceptance [rfp] |
| PJ-ENC | Enclosure and top cover |  |
| PJ-RIG | Rigging frame |  |
| PJ-LASER | Blue laser banks | Wavelength: ≈ 455 nm (blue) [assumption] |
| PJ-DICHROIC | Dichroic mirror |  |
| PJ-PHOSPHOR | Phosphor wheel |  |
| PJ-CWHEEL | Colour wheel (RGBY) | Segments: 4 (RGBY), 2× or 3× speed [public] |
| PJ-ROD | Integrator rod |  |
| PJ-RELAY | Relay lens group |  |
| PJ-MIRROR | Fold mirror |  |
| PJ-TIR | TIR prism |  |
| PJ-DMD | DMD and heat sink |  |
| PJ-LENS | Projection lens (motorised zoom, focus, shift) | Throw ratio: 0.95–1.22:1 [assumption]; Lens shift: ± 30 % V, ± 10 % H [assumption] |
| PJ-COOL | Liquid cooling loop |  |
| PJ-FANS | Fans and air filter |  |
| PJ-PSU | Power supply |  |
| PJ-FORMAT | Formatter and controller boards |  |
| PJ-IO | Input/output panel |  |

## D — EVA projection screen (`SCR`)

A rigid cylindrical screen with three blended projectors.

| Id | Component | Specifications |
|---|---|---|
| SCR | EVA cylindrical projection screen | Radius: 4.0 m [target]; Arc: 156° (3 × 58° − 2 × 9° overlap) [target]; Surface: Matte white, gain 1.0 [assumption]; Final geometry: Per EVA mockup and HSFC facility drawings [rfp] |
| SCR-SURFACE | Screen surface panels |  |
| SCR-RIBS | Vertical ribs |  |
| SCR-BEAMS | Top and bottom curved beams |  |
| SCR-FEET | Adjustable levelling feet |  |
| SCR-TURNBUCKLE | Alignment turnbuckles |  |
| SCR-TRUSS | Projector truss |  |
| SCR-PJ1 | Projector 1 (left) |  |
| SCR-PJ2 | Projector 2 (centre) |  |
| SCR-PJ3 | Projector 3 (right) |  |
| SCR-HANDRAIL | EVA handrail mockup |  |

## E — Rendering workstation (`RN`)

A 4U rack render node with a professional GPU.

| Id | Component | Specifications |
|---|---|---|
| RN | Rendering workstation (4U rack) | GPU: Professional GPU, 4 × DP 1.4a, 250 W (NVIDIA RTX 5000 Ada class) [public]; Frame-lock: Quadro Sync II class card (planned, untested) [public]; CPU / memory: Workstation CPU, 256 GB DDR5 ECC [assumption] |
| RN-CHASSIS | 4U chassis and lid |  |
| RN-MB | Motherboard (EEB) |  |
| RN-CPU | CPU and tower cooler |  |
| RN-DIMM | Memory (8 × 32 GB RDIMM) |  |
| RN-GPU | GPU | Board power: 250 W [public] |
| RN-SYNC | Frame-lock card | Status: Planned; no frame-lock is claimed [target] |
| RN-NVME | NVMe storage |  |
| RN-PSU | Redundant power supplies (2 × 1600 W) |  |
| RN-FANS | Fan wall (3 × 120 mm) |  |
| RN-NIC | Dual 10GbE network |  |
| RN-RAILS | Slide rails |  |

## F — Synchronisation and network (`NET`)

Render rack, 10 GbE switch, PTP grandmaster and fibre video transmitters.

| Id | Component | Specifications |
|---|---|---|
| NET | Render rack, network and timing | Rack: 42U, 600 × 1000 mm, front/rear perforated doors [assumption]; Time distribution: IEEE 1588 PTP from a GNSS grandmaster (proposed); the browser POC estimates offsets with NTP-style pings [target] |
| NET-RACK | 42U equipment rack |  |
| NET-SW | 10 GbE managed switch (PTP boundary clock) |  |
| NET-GM | PTP grandmaster clock |  |
| NET-ANT | GNSS antenna and lead-in |  |
| NET-FTX | DP-over-fibre transmitters |  |
| NET-PATCH | Patch panel (LC + RJ45) |  |
| NET-NODES | Render nodes RN-1…RN-4 (see E) |  |
| NET-CABLES | Cable management |  |

## G — Electrical infrastructure (`PWR`)

Distribution board, online UPS, rack PDUs and earthing.

| Id | Component | Specifications |
|---|---|---|
| PWR | Electrical infrastructure | UPS: Online double conversion, 10 kVA / 10 kW [assumption]; Earthing: TN-S, single earth bar per rack, bonded to the facility earth [target]; Electrical standards and supply: Per HSFC facility specification [rfp] |
| PWR-DB | Distribution board |  |
| PWR-UPS | Online UPS 10 kVA |  |
| PWR-PDU-A | Rack PDU A (metered) |  |
| PWR-PDU-B | Rack PDU B (metered) |  |
| PWR-PDU-M | Mockup power distribution |  |
| PWR-EARTH | Earth bar and bonding |  |
| PWR-TRAY | Cable tray (ladder) |  |

## H — Calibration equipment (`CAL`)

Calibration camera at the eye point, targets and photometry.

| Id | Component | Specifications |
|---|---|---|
| CAL | Calibration equipment | Camera: 12 MP GigE machine-vision camera, 8 mm C-mount lens [assumption]; Method: Structured-light patterns → screen-to-projector mapping → warp mesh; photometer for luminance; colorimeter for chromaticity [target]; Status: Software model only; no physical calibration performed [target] |
| CAL-CAM | Calibration camera |  |
| CAL-LENS | C-mount lens |  |
| CAL-TRIPOD | Tripod and eye-point mount |  |
| CAL-TARGET | ChArUco alignment target |  |
| CAL-PHOTO | Photometer / colorimeter |  |
| CAL-FIDUCIAL | Screen fiducials |  |

## I — Mission Control workstation (`MCW`)

The operator position that hosts the simulation.

| Id | Component | Specifications |
|---|---|---|
| MCW | Mission Control workstation | Displays: 2 × 27-inch, 2560 × 1440 [assumption]; Software: This application in Operate mode (host) [measured] |
| MCW-DESK | Console desk |  |
| MCW-DISPLAYS | Operator displays and arms |  |
| MCW-PC | Simulation host workstation |  |
| MCW-INPUT | Keyboard and mouse |  |
| MCW-NET | Network drop |  |

## Connectivity

37 nodes, 82 connections. *Planned* connections (frame lock) are not part of the tested POC.

| Id | From | To | Kind | Connector · medium | Length | Notes |
|---|---|---|---|---|---|---|
| P-01 | GRID:Incomer | DB-1:Main switch 63 A | power | Hard-wired · 4 mm² Cu, 3-core + E | 12 m |  |
| P-02 | DB-1:MCB-3 32 A C | UPS-1:Input terminals | power | Hard-wired · 4 mm² Cu, 3-core + E | 9 m |  |
| P-03 | UPS-1:Output C19 #1 | PDU-A:C20 inlet | power | IEC C19 / C20 · 1.5 mm² H05VV-F | 2 m |  |
| P-04 | UPS-1:Output C19 #2 | PDU-B:C20 inlet | power | IEC C19 / C20 · 1.5 mm² H05VV-F | 2 m |  |
| P-10A | PDU-A:C13 #1 | RN-1:PSU 1 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1.5 m |  |
| P-10B | PDU-B:C13 #1 | RN-1:PSU 2 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1.5 m |  |
| P-11A | PDU-A:C13 #2 | RN-2:PSU 1 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1.5 m |  |
| P-11B | PDU-B:C13 #2 | RN-2:PSU 2 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1.5 m |  |
| P-12A | PDU-A:C13 #3 | RN-3:PSU 1 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1.5 m |  |
| P-12B | PDU-B:C13 #3 | RN-3:PSU 2 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1.5 m |  |
| P-13A | PDU-A:C13 #4 | RN-4:PSU 1 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1.5 m |  |
| P-13B | PDU-B:C13 #4 | RN-4:PSU 2 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1.5 m |  |
| P-20A | PDU-A:C13 #6 | SW-1:PSU 1 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1 m |  |
| P-20B | PDU-B:C13 #6 | SW-1:PSU 2 C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1 m |  |
| P-21 | PDU-A:C13 #7 | GM-1:C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 1 m |  |
| P-31 | PDU-B:C13 #8 | FTX-1:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 1 m |  |
| P-32 | PDU-B:C13 #9 | FTX-2:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 1 m |  |
| P-33 | PDU-B:C13 #10 | FTX-3:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 1 m |  |
| P-34 | PDU-B:C13 #11 | FTX-4:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 1 m |  |
| P-35 | PDU-B:C13 #12 | FTX-5:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 1 m |  |
| P-36 | PDU-B:C13 #13 | FTX-6:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 1 m |  |
| P-37 | PDU-B:C13 #14 | FTX-7:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 1 m |  |
| P-40 | DB-1:MCB-4 16 A C + RCD 30 mA | PDU-M:Inlet | power | Hard-wired · 4 mm² Cu, 3-core + E | 24 m |  |
| P-41 | PDU-M:Outlet 1 | VPD-N:C8/C14 inlet | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 2 m |  |
| P-42 | PDU-M:Outlet 2 | VPD-Z:C8/C14 inlet | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 2 m |  |
| P-43 | PDU-M:Outlet 3 | VPD-F:C8/C14 inlet | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 2 m |  |
| P-44 | PDU-M:Outlet 4 | VPD-A:C8/C14 inlet | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 2 m |  |
| P-51 | PDU-M:Outlet 5 | FRX-1:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 2 m |  |
| P-52 | PDU-M:Outlet 6 | FRX-2:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 2 m |  |
| P-53 | PDU-M:Outlet 7 | FRX-3:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 2 m |  |
| P-54 | PDU-M:Outlet 8 | FRX-4:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 2 m |  |
| P-61 | DB-1:MCB-5 16 A C + RCD | PJ-1:C20 inlet | power | IEC C19 / C20 · 1.5 mm² H05VV-F | 18 m | 1,880 W class load on a dedicated 16 A circuit |
| P-62 | DB-1:MCB-6 16 A C + RCD | PJ-2:C20 inlet | power | IEC C19 / C20 · 1.5 mm² H05VV-F | 18 m | 1,880 W class load on a dedicated 16 A circuit |
| P-63 | DB-1:MCB-7 16 A C + RCD | PJ-3:C20 inlet | power | IEC C19 / C20 · 1.5 mm² H05VV-F | 18 m | 1,880 W class load on a dedicated 16 A circuit |
| P-67 | DB-1:MCB-8 16 A C | FRX-5:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 18 m |  |
| P-68 | DB-1:MCB-8 16 A C | FRX-6:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 18 m |  |
| P-69 | DB-1:MCB-8 16 A C | FRX-7:DC adaptor | power | IEC C13 / 12 V DC adaptor · 1.5 mm² H05VV-F | 18 m |  |
| P-70 | PDU-B:C13 #15 | MCW-1:C14 | power | IEC C13 / C14 · 1.5 mm² H05VV-F | 15 m | UPS-backed circuit to the control room |
| P-71 | SW-1:Port 20 PoE+ (802.3at) | CAL-1:GigE PoE input | power | RJ45 PoE+ · 1.5 mm² H05VV-F | 18 m | Power over the same Cat 6A cable as N-30 |
| N-01 | MCW-1:NIC 10GbE | SW-1:Port 1 | network | RJ45 8P8C · Cat 6A S/FTP | 15 m | Simulation host: authoritative state out |
| N-02 | RN-1:NIC port 0 | SW-1:Port 2 | network | RJ45 8P8C · Cat 6A S/FTP | 1.5 m | State in, telemetry out |
| N-03 | RN-2:NIC port 0 | SW-1:Port 3 | network | RJ45 8P8C · Cat 6A S/FTP | 1.5 m | State in, telemetry out |
| N-04 | RN-3:NIC port 0 | SW-1:Port 4 | network | RJ45 8P8C · Cat 6A S/FTP | 1.5 m | State in, telemetry out |
| N-05 | RN-4:NIC port 0 | SW-1:Port 5 | network | RJ45 8P8C · Cat 6A S/FTP | 1.5 m | State in, telemetry out |
| N-06 | GM-1:PTP port | SW-1:Port 24 (PTP boundary clock) | network | RJ45 8P8C · Cat 6A S/FTP | 1 m | IEEE 1588 PTP |
| N-11 | PJ-1:RJ45 control | SW-1:Port 11 | network | RJ45 8P8C · Cat 6A S/FTP | 20 m | Projector control and status |
| N-12 | PJ-2:RJ45 control | SW-1:Port 12 | network | RJ45 8P8C · Cat 6A S/FTP | 20 m | Projector control and status |
| N-13 | PJ-3:RJ45 control | SW-1:Port 13 | network | RJ45 8P8C · Cat 6A S/FTP | 20 m | Projector control and status |
| N-21 | VPD-N:RJ45 control | SW-1:Port 14 | network | RJ45 8P8C · Cat 6A S/FTP | 25 m | Display power and input control |
| N-22 | VPD-Z:RJ45 control | SW-1:Port 15 | network | RJ45 8P8C · Cat 6A S/FTP | 25 m | Display power and input control |
| N-23 | VPD-F:RJ45 control | SW-1:Port 16 | network | RJ45 8P8C · Cat 6A S/FTP | 25 m | Display power and input control |
| N-24 | VPD-A:RJ45 control | SW-1:Port 17 | network | RJ45 8P8C · Cat 6A S/FTP | 25 m | Display power and input control |
| N-30 | CAL-1:GigE PoE | SW-1:Port 20 (PoE) | network | RJ45 8P8C · Cat 6A S/FTP | 18 m | Calibration images |
| N-31 | UPS-1:Network card | SW-1:Port 21 | network | RJ45 8P8C · Cat 6A S/FTP | 1 m | UPS status (SNMP) |
| T-01 | ANT-1:N-type | GM-1:SMA antenna in | timing | N-type / SMA · LMR-400 coax | 30 m | GNSS time reference |
| T-11 | RN-1:Sync card port 2 | RN-2:Sync card port 1 | timing | RJ45 frame-lock · Cat 5e | 0.5 m | Frame-lock chain (Quadro Sync II class); planned, not tested · planned |
| T-12 | RN-2:Sync card port 2 | RN-3:Sync card port 1 | timing | RJ45 frame-lock · Cat 5e | 0.5 m | Frame-lock chain (Quadro Sync II class); planned, not tested · planned |
| T-13 | RN-3:Sync card port 2 | RN-4:Sync card port 1 | timing | RJ45 frame-lock · Cat 5e | 0.5 m | Frame-lock chain (Quadro Sync II class); planned, not tested · planned |
| V-01 | RN-1:GPU DP 1 | FTX-1:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| F-01 | FTX-1:LC duplex | FRX-1:LC duplex | video | LC duplex · OM3 multimode fibre | 30 m |  |
| V-11 | FRX-1:DP out | VPD-N:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| V-02 | RN-2:GPU DP 1 | FTX-2:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| F-02 | FTX-2:LC duplex | FRX-2:LC duplex | video | LC duplex · OM3 multimode fibre | 30 m |  |
| V-12 | FRX-2:DP out | VPD-Z:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| V-03 | RN-3:GPU DP 1 | FTX-3:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| F-03 | FTX-3:LC duplex | FRX-3:LC duplex | video | LC duplex · OM3 multimode fibre | 32 m |  |
| V-13 | FRX-3:DP out | VPD-F:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| V-04 | RN-3:GPU DP 2 | FTX-4:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| F-04 | FTX-4:LC duplex | FRX-4:LC duplex | video | LC duplex · OM3 multimode fibre | 34 m |  |
| V-14 | FRX-4:DP out | VPD-A:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| V-05 | RN-4:GPU DP 1 | FTX-5:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| F-05 | FTX-5:LC duplex | FRX-5:LC duplex | video | LC duplex · OM3 multimode fibre | 22 m |  |
| V-15 | FRX-5:DP out | PJ-1:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| V-06 | RN-4:GPU DP 2 | FTX-6:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| F-06 | FTX-6:LC duplex | FRX-6:LC duplex | video | LC duplex · OM3 multimode fibre | 22 m |  |
| V-16 | FRX-6:DP out | PJ-2:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| V-07 | RN-4:GPU DP 3 | FTX-7:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| F-07 | FTX-7:LC duplex | FRX-7:LC duplex | video | LC duplex · OM3 multimode fibre | 22 m |  |
| V-17 | FRX-7:DP out | PJ-3:DP in | video | DisplayPort (latching) · DP 1.4 passive copper | 1 m |  |
| O-01 | PJ-1:Projection lens | SCR-1:Segment 1 | optical | Free-space light path · Air | 3.6 m |  |
| O-02 | PJ-2:Projection lens | SCR-1:Segment 2 | optical | Free-space light path · Air | 3.6 m |  |
| O-03 | PJ-3:Projection lens | SCR-1:Segment 3 | optical | Free-space light path · Air | 3.6 m |  |

## Fault presets

- **Unplug nadir video** — V-11 (fibre receiver → nadir display) disconnected: the display loses its input; RN-1 keeps rendering.
- **Unplug RN-3 network** — N-04 (RN-3 → switch) disconnected: forward and aft stop receiving state, go STALE then LOST.
- **Remove PDU-A power** — Rack PDU A off: render nodes and the switch stay up on their second supply; GM-1 and the PDU-A-only loads stop.
- **Mains failure** — Facility mains lost: the UPS carries the rack on battery; the mockup displays and projectors go dark.
- **Knock projector 2** — PJ-2 yawed 1.2° and pitched −0.6°: its image shifts on the screen and the blend seams break.
