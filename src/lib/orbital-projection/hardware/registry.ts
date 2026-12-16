// Engineering asset registry for the SsET 13 hardware digital twins (assemblies A–I). Each record is
// the single source for the explorer tree, the 3D builder's part ids, the inspector and the docs.
// Geometry is procedural (built in code from the listed dimensions): representative, not manufacturer CAD.

export type SpecClass = "eoi" | "public" | "target" | "assumption" | "rfp" | "measured";
export const SPEC_CLASS: Record<SpecClass, string> = {
  eoi: "EoI requirement",
  public: "Public reference specification",
  target: "Proposed design target",
  assumption: "Representative assumption",
  rfp: "RFP-dependent",
  measured: "Measured result",
};

export interface Spec {
  label: string;
  value: string;
  cls: SpecClass;
  ref?: string;
}
export interface FailureMode {
  mode: string;
  effect: string;
  detect: string;
  mitigate: string;
}
export type AssemblyId = "VPA" | "VPD" | "PJ" | "SCR" | "RN" | "NET" | "PWR" | "CAL" | "MCW";

export interface Component {
  id: string;
  name: string;
  parent: string | null;
  assembly: AssemblyId;
  fn: string;
  how?: string;
  construction?: string;
  material?: string;
  dims?: string;
  specs?: Spec[];
  interfaces?: { mech?: string[]; elec?: string[]; opt?: string[]; comm?: string[] };
  failure?: FailureMode[];
  verify?: string[];
  refs?: string[];
  physics?: string[];
  /** Assembly direction (unit vector, assembly frame) and the order it is removed in a teardown (1 first). */
  explode?: [number, number, number];
  step?: number;
  /** Connectivity graph nodes this component stands for. */
  graph?: string[];
}

export const PROVENANCE = "Procedural geometry generated in code from the dimensions listed (no manufacturer CAD was available to this POC). Representative of the equipment class; not a specific product unless a public reference is named.";
export const LICENCE = "Original work in this repository.";

export interface AssemblyDef {
  id: AssemblyId;
  letter: string;
  name: string;
  summary: string;
  root: string;
}

export const ASSEMBLIES: AssemblyDef[] = [
  { id: "VPA", letter: "A", name: "Habitat viewport assembly", summary: "A mockup module wall with a representative window and the display mounted behind it.", root: "VPA" },
  { id: "VPD", letter: "B", name: "Digital viewport display", summary: "A 55-inch UHD LCD class display with its fibre receiver.", root: "VPD" },
  { id: "PJ", letter: "C", name: "Projection system (1DLP laser phosphor)", summary: "One projector architecture, followed from laser to lens.", root: "PJ" },
  { id: "SCR", letter: "D", name: "EVA projection screen", summary: "A rigid cylindrical screen with three blended projectors.", root: "SCR" },
  { id: "RN", letter: "E", name: "Rendering workstation", summary: "A 4U rack render node with a professional GPU.", root: "RN" },
  { id: "NET", letter: "F", name: "Synchronisation and network", summary: "Render rack, 10 GbE switch, PTP grandmaster and fibre video transmitters.", root: "NET" },
  { id: "PWR", letter: "G", name: "Electrical infrastructure", summary: "Distribution board, online UPS, rack PDUs and earthing.", root: "PWR" },
  { id: "CAL", letter: "H", name: "Calibration equipment", summary: "Calibration camera at the eye point, targets and photometry.", root: "CAL" },
  { id: "MCW", letter: "I", name: "Mission Control workstation", summary: "The operator position that hosts the simulation.", root: "MCW" },
];

const A = (x: number, y: number, z: number): [number, number, number] => [x, y, z];

export const COMPONENTS: Component[] = [
  // ───────────── A. Habitat viewport assembly (frame: +Z toward the crew, −Z outboard, Y up)
  { id: "VPA", name: "Habitat viewport assembly", parent: null, assembly: "VPA", fn: "Gives the crew in the terrestrial mockup a window whose view is the synchronised orbital scene.", how: "A real window frame and glazing in the mockup wall, with a display behind it. The display shows the scene rendered for the observer's eye through the aperture (off-axis projection), so the view shifts correctly as the head moves.", construction: "Curved wall panel on ring frames; machined aluminium window frame; two-pane representative glazing with seals and a bolted retaining ring; interior trim; manual shutter; display cradle bolted to the frames.", dims: "Wall section 1.40 × 1.20 m, R 2.10 m; aperture Ø 508 mm", specs: [{ label: "Clear aperture", value: "Ø 508 mm (20 in), after the ISS Destiny science window", cls: "public", ref: "R-DESTINY" }, { label: "Pressure rating", value: "None: terrestrial mockup, not a pressure vessel", cls: "assumption" }, { label: "Display gap behind outer pane", value: "60 mm", cls: "target" }, { label: "Final window positions and sizes", value: "Per HSFC facility drawings", cls: "rfp" }], refs: ["R-DESTINY", "R-EOI"], graph: ["VPD-N"] },
  { id: "VPA-WALL", name: "Module wall section", parent: "VPA", assembly: "VPA", fn: "Represents the habitat module's inner wall around the window and carries the frame loads.", construction: "1.6 mm 5052-H32 aluminium skin rolled to R 2.10 m, riveted to two ring frames and four stringers; interior close-out panels with quarter-turn fasteners.", material: "Aluminium 5052-H32 skin, 6061-T6 frames", dims: "1400 × 1200 mm, R 2100 mm", explode: A(0, 0, -1), step: 9, specs: [{ label: "Skin", value: "1.6 mm Al 5052", cls: "assumption" }] },
  { id: "VPA-FRAMES", name: "Ring frames and stringers", parent: "VPA-WALL", assembly: "VPA", fn: "Stiffen the curved skin and carry the window frame and display cradle.", material: "6061-T6 Z-section, 60 × 40 × 3 mm", explode: A(0, 0, -1), step: 10 },
  { id: "VPA-FRAME", name: "Window frame (machined)", parent: "VPA", assembly: "VPA", fn: "Holds the glazing stack square to the aperture and transfers its load to the wall.", construction: "Machined ring with a seal groove on each pane seat, 16 M6 tapped holes for the retaining ring, bolted to the skin doubler with 24 M6 fasteners.", material: "Aluminium 6061-T6, hard anodised", dims: "OD 720 mm, ID 508 mm, depth 70 mm", explode: A(0, 0, 1), step: 8, failure: [{ mode: "Frame distortion on a non-flat wall", effect: "Pane stress, seal leakage (dust)", detect: "Flatness check, 0.2 mm feeler", mitigate: "Shim the doubler before torquing" }] },
  { id: "VPA-PANE-O", name: "Outer pane (representative)", parent: "VPA", assembly: "VPA", fn: "Outboard glazing: in flight the debris pane; in the mockup a clear, low-iron glass pane.", material: "Low-iron tempered glass, 8 mm, AR-coated both faces", dims: "Ø 560 mm", explode: A(0, 0, 1), step: 6, physics: ["Reflectance per uncoated face R = ((n−1)/(n+1))² ≈ 4 % at n = 1.5; AR coating brings it below 1 %, which keeps the display's image free of ghost reflections of the cabin lights."] },
  { id: "VPA-PANE-I", name: "Inner pane (representative)", parent: "VPA", assembly: "VPA", fn: "Crew-side pane; the flight equivalent is the pressure pane.", material: "Low-iron tempered glass, 10 mm, AR-coated", dims: "Ø 560 mm", explode: A(0, 0, 1), step: 5 },
  { id: "VPA-SPACER", name: "Pane spacer ring", parent: "VPA", assembly: "VPA", fn: "Holds the panes 20 mm apart, parallel.", material: "Black-anodised aluminium", explode: A(0, 0, 1), step: 5.5 },
  { id: "VPA-SEALS", name: "Seals (2 O-rings)", parent: "VPA", assembly: "VPA", fn: "Seat each pane without point loads and keep dust out of the gap.", material: "Silicone, 4 mm cord", explode: A(0, 0, 1), step: 4, failure: [{ mode: "Seal extrusion", effect: "Pane contact with metal; chipping", detect: "Visual inspection at each pane change", mitigate: "Groove fill ≤ 85 %" }] },
  { id: "VPA-RETAINER", name: "Retaining ring and fasteners", parent: "VPA", assembly: "VPA", fn: "Clamps the glazing stack into the frame.", construction: "Machined ring with 16 M6 × 20 A4 socket-head cap screws on a 640 mm PCD, torqued to 6 N·m in a star pattern.", material: "Aluminium 6061-T6; A4-70 stainless fasteners", explode: A(0, 0, 1), step: 3 },
  { id: "VPA-TRIM", name: "Interior trim bezel", parent: "VPA", assembly: "VPA", fn: "Finishes the opening on the crew side and hides the fasteners.", material: "Thermoformed ABS, light grey", explode: A(0, 0, 1), step: 1 },
  { id: "VPA-SHUTTER", name: "Manual shutter", parent: "VPA", assembly: "VPA", fn: "Covers the window as the flight window's shutter would; also blacks out the display during calibration.", material: "Aluminium leaf on a hinge, crank on the crew side", explode: A(0, 0, -1), step: 7 },
  { id: "VPA-CRADLE", name: "Display cradle", parent: "VPA", assembly: "VPA", fn: "Holds the display square to the aperture, 60 mm behind the outer pane, with fine adjustment.", construction: "Welded 40 × 40 × 3 mm steel box frame on four M10 jack screws for tilt and spacing; VESA 200 × 200 interface plate.", material: "S275 steel, powder-coated black", explode: A(0, 0, -1), step: 11 },
  { id: "VPA-DISPLAY", name: "Viewport display (see B)", parent: "VPA", assembly: "VPA", fn: "Shows the off-axis-projected orbital view for this window.", explode: A(0, 0, -1), step: 12, graph: ["VPD-N"] },

  // ───────────── B. Digital viewport display (frame: +Z = screen front)
  { id: "VPD", name: "Digital viewport display", parent: null, assembly: "VPD", fn: "Emits the rendered orbital view behind a mockup window.", how: "A direct-lit LED backlight is homogenised by diffuser and brightness-enhancement films; the VA LCD cell modulates each subpixel; the main board scales and times the DisplayPort input from the fibre receiver.", dims: "1237 × 709 × 29 mm (55-inch class)", specs: [{ label: "Panel", value: "55-inch class, 3840 × 2160, VA, 0.315 mm pitch", cls: "public", ref: "R-QM55C" }, { label: "Luminance", value: "500 cd/m² (typical)", cls: "public", ref: "R-QM55C" }, { label: "Required peak luminance", value: "To be set from the window's visual-acuity and adaptation study", cls: "rfp" }, { label: "Input", value: "DisplayPort from the fibre receiver", cls: "target" }], refs: ["R-QM55C"], graph: ["VPD-N", "VPD-Z", "VPD-F", "VPD-A"] },
  { id: "VPD-BEZEL", name: "Front bezel", parent: "VPD", assembly: "VPD", fn: "Frames and protects the LCD cell edge.", material: "Extruded aluminium, black anodised, 11.5 mm", explode: A(0, 0, 1), step: 1 },
  { id: "VPD-CELL", name: "LCD cell (VA)", parent: "VPD", assembly: "VPD", fn: "Modulates light per subpixel.", how: "Liquid-crystal molecules between two glass substrates rotate polarisation under each TFT's field; crossed polarisers turn that into transmission.", construction: "Colour-filter glass, LC layer, TFT array glass, front and rear polarisers; COF drivers along the top edge.", dims: "1209.6 × 680.4 mm active", explode: A(0, 0, 1), step: 2, physics: ["Transmission T = T₀ sin²(2ψ) sin²(πΔn d/λ) for an LC retarder between crossed polarisers."] },
  { id: "VPD-FILMS", name: "Optical films", parent: "VPD", assembly: "VPD", fn: "Spread and redirect the backlight forward evenly.", construction: "Diffuser plate, two prism (brightness-enhancement) films crossed at 90°, top diffuser.", explode: A(0, 0, 1), step: 3 },
  { id: "VPD-BLU", name: "LED backlight", parent: "VPD", assembly: "VPD", fn: "Light source behind the cell.", construction: "Direct-lit white LED strips on aluminium-core boards over a reflector sheet.", explode: A(0, 0, 1), step: 4, failure: [{ mode: "LED string open", effect: "Dark band", detect: "Uniformity image from the calibration camera", mitigate: "Spare display; 9-point uniformity at acceptance" }] },
  { id: "VPD-CHASSIS", name: "Rear chassis (backplate)", parent: "VPD", assembly: "VPD", fn: "Structural back of the display; carries the boards and the VESA interface.", material: "Pressed galvanised steel, 0.8 mm", explode: A(0, 0, -1), step: 5 },
  { id: "VPD-MAIN", name: "Main board (scaler/SoC)", parent: "VPD", assembly: "VPD", fn: "Receives DisplayPort/HDMI, scales and frame-buffers, outputs to the T-con; network control.", explode: A(0, 0, -1), step: 6, interfaces: { elec: ["DP in", "HDMI in ×2", "RJ45 control", "RS-232"], comm: ["LAN: power and input control (N-21…N-24)"] } },
  { id: "VPD-TCON", name: "Timing controller (T-con) board", parent: "VPD", assembly: "VPD", fn: "Converts the video stream to the panel's row/column driver timing.", explode: A(0, 0, -1), step: 6.5 },
  { id: "VPD-PSU", name: "Power supply board", parent: "VPD", assembly: "VPD", fn: "AC–DC conversion for the backlight driver and logic.", explode: A(0, 0, -1), step: 7, interfaces: { elec: ["IEC C14 inlet, 100–240 V AC"] } },
  { id: "VPD-IO", name: "I/O panel", parent: "VPD", assembly: "VPD", fn: "Physical connectors for power, video and control.", explode: A(0, 0, -1), step: 7.5 },
  { id: "VPD-VESA", name: "VESA 200 × 200 mounting bracket", parent: "VPD", assembly: "VPD", fn: "Mechanical interface to the cradle.", material: "Steel, M6 × 4", specs: [{ label: "Pattern", value: "VESA 200 × 200", cls: "public", ref: "R-QM55C" }], explode: A(0, 0, -1), step: 8 },
  { id: "VPD-RX", name: "DP-over-fibre receiver", parent: "VPD", assembly: "VPD", fn: "Converts the optical video link back to DisplayPort at the display.", interfaces: { opt: ["LC duplex, OM3"], elec: ["DP out (short latching lead)", "12 V DC"] }, explode: A(0, -1, -0.4), step: 8.5, graph: ["FRX-1", "FRX-2", "FRX-3", "FRX-4"] },
  { id: "VPD-VENT", name: "Cooling vents", parent: "VPD", assembly: "VPD", fn: "Convective cooling path; the cradle leaves 50 mm above and below for airflow.", explode: A(0, 0, -1), step: 9 },

  // ───────────── C. Projector (frame: +Z = lens direction, Y up)
  { id: "PJ", name: "Projector — 1DLP laser phosphor", parent: null, assembly: "PJ", fn: "Projects one third of the EVA panorama onto the cylindrical screen.", how: "Blue laser diodes excite a phosphor wheel for yellow, blue passes for blue; a colour wheel sequences R/G/B/Y; an integrator rod homogenises the light; relay optics and a TIR prism illuminate one DMD, whose mirrors tilt ±12° per pixel; the lens images the DMD onto the screen.", dims: "≈ 620 × 800 × 300 mm without lens (class envelope)", specs: [{ label: "Class reference", value: "1DLP laser phosphor, 20,600 ISO lm, WUXGA, RGBY wheel (Christie D20WU-HS, discontinued)", cls: "public", ref: "R-D20" }, { label: "Resolution", value: "1920 × 1200 per projector", cls: "public", ref: "R-D20" }, { label: "Operating power", value: "≈ 1,880 W (reseller listing)", cls: "public", ref: "R-D20" }, { label: "Lens throw ratio", value: "0.95–1.22:1 zoom (chosen for a 3.6 m throw)", cls: "assumption" }, { label: "Selected product and brightness", value: "Per screen gain, ambient light and HSFC acceptance", cls: "rfp" }], refs: ["R-D20"], graph: ["PJ-1", "PJ-2", "PJ-3"] },
  { id: "PJ-ENC", name: "Enclosure and top cover", parent: "PJ", assembly: "PJ", fn: "Protects the optics, guides cooling air, carries the rigging points.", material: "Steel chassis, PC/ABS covers", explode: A(0, 1, 0), step: 1 },
  { id: "PJ-RIG", name: "Rigging frame", parent: "PJ", assembly: "PJ", fn: "Bolts the projector to the truss with fine yaw/pitch/roll adjustment.", material: "Steel frame, M12 truss clamps, secondary safety cable", explode: A(0, 1, 0), step: 0.5, failure: [{ mode: "Clamp slip", effect: "Image moves; blend seams open", detect: "Calibration camera drift check", mitigate: "Torque-marked clamps, safety cable, periodic recalibration" }] },
  { id: "PJ-LASER", name: "Blue laser banks", parent: "PJ", assembly: "PJ", fn: "Primary light source.", how: "Arrays of 455 nm laser diodes, collimated, combined by a mirror stair.", construction: "Two diode banks on copper cold plates in the liquid loop.", explode: A(-1, 0, 0), step: 6, specs: [{ label: "Wavelength", value: "≈ 455 nm (blue)", cls: "assumption" }], failure: [{ mode: "Diode ageing", effect: "Brightness falls; blend mismatch", detect: "Photometer check against the acceptance value", mitigate: "Constant-brightness mode with headroom" }] },
  { id: "PJ-DICHROIC", name: "Dichroic mirror", parent: "PJ", assembly: "PJ", fn: "Reflects blue to the phosphor; transmits the yellow emission back.", explode: A(0, 1, 0), step: 5 },
  { id: "PJ-PHOSPHOR", name: "Phosphor wheel", parent: "PJ", assembly: "PJ", fn: "Converts blue laser light to broadband yellow.", how: "A spinning wheel spreads the laser's heat load over the phosphor ring.", explode: A(0, 1, 0), step: 4 },
  { id: "PJ-CWHEEL", name: "Colour wheel (RGBY)", parent: "PJ", assembly: "PJ", fn: "Time-sequences the light into colour fields for the single DMD.", specs: [{ label: "Segments", value: "4 (RGBY), 2× or 3× speed", cls: "public", ref: "R-D20" }], explode: A(0, 1, 0), step: 3.5 },
  { id: "PJ-ROD", name: "Integrator rod", parent: "PJ", assembly: "PJ", fn: "Homogenises the beam to a uniform rectangle matching the DMD aspect.", physics: ["Multiple total internal reflections in a rectangular rod tile the input into many virtual sources: uniformity improves with rod length / width."], explode: A(0, 1, 0), step: 3 },
  { id: "PJ-RELAY", name: "Relay lens group", parent: "PJ", assembly: "PJ", fn: "Images the rod exit onto the DMD.", explode: A(0, 1, 0), step: 2.8 },
  { id: "PJ-MIRROR", name: "Fold mirror", parent: "PJ", assembly: "PJ", fn: "Turns the illumination path into the TIR prism.", explode: A(0, 1, 0), step: 2.6 },
  { id: "PJ-TIR", name: "TIR prism", parent: "PJ", assembly: "PJ", fn: "Separates the illumination going to the DMD from the image light leaving it.", explode: A(0, 1, 0), step: 2.4 },
  { id: "PJ-DMD", name: "DMD and heat sink", parent: "PJ", assembly: "PJ", fn: "Forms the image: each micromirror tilts ±12° to send light into the lens (on) or a light dump (off).", explode: A(0, 1, 0), step: 2.2, physics: ["Grey levels by pulse-width modulation within each colour field."] },
  { id: "PJ-LENS", name: "Projection lens (motorised zoom, focus, shift)", parent: "PJ", assembly: "PJ", fn: "Images the DMD onto the screen at the chosen throw.", physics: ["Throw ratio TR = D / W (projection distance over image width)."], specs: [{ label: "Throw ratio", value: "0.95–1.22:1", cls: "assumption" }, { label: "Lens shift", value: "± 30 % V, ± 10 % H", cls: "assumption" }], explode: A(0, 0, 1), step: 1.5 },
  { id: "PJ-COOL", name: "Liquid cooling loop", parent: "PJ", assembly: "PJ", fn: "Removes laser bank heat: pump, cold plates, radiator and fans.", explode: A(1, 0, 0), step: 7, failure: [{ mode: "Pump failure", effect: "Laser over-temperature shutdown", detect: "Projector status over the network (N-11…N-13)", mitigate: "Status alarm on the console; spare projector" }] },
  { id: "PJ-FANS", name: "Fans and air filter", parent: "PJ", assembly: "PJ", fn: "Air path through the radiator and the electronics; dust filter at the intake.", explode: A(1, 0, 0), step: 7.5 },
  { id: "PJ-PSU", name: "Power supply", parent: "PJ", assembly: "PJ", fn: "AC–DC conversion and laser drivers.", interfaces: { elec: ["IEC C20 inlet, 200–240 V AC, 16 A"] }, explode: A(-1, 0, 0), step: 8 },
  { id: "PJ-FORMAT", name: "Formatter and controller boards", parent: "PJ", assembly: "PJ", fn: "Video processing, warp and blend engine, DMD formatting, network control.", explode: A(0, -1, 0), step: 9 },
  { id: "PJ-IO", name: "Input/output panel", parent: "PJ", assembly: "PJ", fn: "DP, HDMI, HDBaseT, 3G-SDI inputs; RJ45 control; RS-232.", explode: A(0, 0, -1), step: 9.5, interfaces: { elec: ["DP in from FRX-5…7", "RJ45 control (N-11…N-13)"] } },

  // ───────────── D. Screen (frame: Y up, observer at the origin, screen toward −Z)
  { id: "SCR", name: "EVA cylindrical projection screen", parent: null, assembly: "SCR", fn: "Surrounds the EVA observer with the external orbital view.", how: "Three projectors above the observer each light a 58° arc; neighbouring images overlap by 9° and are edge-blended to one seamless image.", dims: "R 4.0 m, 156° arc, 2.4 m high, bottom edge 0.5 m above floor", specs: [{ label: "Radius", value: "4.0 m", cls: "target" }, { label: "Arc", value: "156° (3 × 58° − 2 × 9° overlap)", cls: "target" }, { label: "Surface", value: "Matte white, gain 1.0", cls: "assumption" }, { label: "Final geometry", value: "Per EVA mockup and HSFC facility drawings", cls: "rfp" }], graph: ["SCR-1"] },
  { id: "SCR-SURFACE", name: "Screen surface panels", parent: "SCR", assembly: "SCR", fn: "Rigid, seamless projection surface.", construction: "Six aluminium-honeycomb panels, joints filled and painted with projection coating.", explode: A(0, 0, -1), step: 1 },
  { id: "SCR-RIBS", name: "Vertical ribs", parent: "SCR", assembly: "SCR", fn: "Hold the panels to the radius.", material: "Rolled aluminium box section", explode: A(0, 0, -1), step: 2 },
  { id: "SCR-BEAMS", name: "Top and bottom curved beams", parent: "SCR", assembly: "SCR", fn: "Tie the ribs into a rigid arc.", explode: A(0, 1, 0), step: 3 },
  { id: "SCR-FEET", name: "Adjustable levelling feet", parent: "SCR", assembly: "SCR", fn: "Level the structure on the floor, ±25 mm.", explode: A(0, -1, 0), step: 4 },
  { id: "SCR-TURNBUCKLE", name: "Alignment turnbuckles", parent: "SCR", assembly: "SCR", fn: "Fine-tune the radius at each rib against the survey.", explode: A(0, 0, -1), step: 3.5 },
  { id: "SCR-TRUSS", name: "Projector truss", parent: "SCR", assembly: "SCR", fn: "Carries the three projectors above and behind the observer.", material: "Aluminium box truss 290 × 290 mm on two posts", explode: A(0, 1, 0), step: 5 },
  { id: "SCR-PJ1", name: "Projector 1 (left)", parent: "SCR", assembly: "SCR", fn: "Left 58° segment.", explode: A(0, 1, 0), step: 6, graph: ["PJ-1"] },
  { id: "SCR-PJ2", name: "Projector 2 (centre)", parent: "SCR", assembly: "SCR", fn: "Centre 58° segment.", explode: A(0, 1, 0), step: 6, graph: ["PJ-2"] },
  { id: "SCR-PJ3", name: "Projector 3 (right)", parent: "SCR", assembly: "SCR", fn: "Right 58° segment.", explode: A(0, 1, 0), step: 6, graph: ["PJ-3"] },
  { id: "SCR-HANDRAIL", name: "EVA handrail mockup", parent: "SCR", assembly: "SCR", fn: "The observer's physical reference at the eye point.", explode: A(0, -1, 0), step: 7 },

  // ───────────── E. Render node (frame: +Z = front panel, Y up; 19-inch 4U)
  { id: "RN", name: "Rendering workstation (4U rack)", parent: null, assembly: "RN", fn: "Renders the viewports assigned to it from the shared mission state.", how: "Receives the state over the network, evaluates the same engine as the host, renders each assigned camera at the display's native resolution, and outputs DisplayPort to the fibre transmitters.", dims: "482.6 × 177.8 × 650 mm (19-inch, 4U)", specs: [{ label: "GPU", value: "Professional GPU, 4 × DP 1.4a, 250 W (NVIDIA RTX 5000 Ada class)", cls: "public", ref: "R-RTX5000" }, { label: "Frame-lock", value: "Quadro Sync II class card (planned, untested)", cls: "public", ref: "R-RTX5000" }, { label: "CPU / memory", value: "Workstation CPU, 256 GB DDR5 ECC", cls: "assumption" }], refs: ["R-RTX5000"], graph: ["RN-1", "RN-2", "RN-3", "RN-4"] },
  { id: "RN-CHASSIS", name: "4U chassis and lid", parent: "RN", assembly: "RN", fn: "Structure, airflow path and EMI enclosure.", material: "SGCC steel 1.2 mm", explode: A(0, 1, 0), step: 1 },
  { id: "RN-MB", name: "Motherboard (EEB)", parent: "RN", assembly: "RN", fn: "Carries the CPU, memory, PCIe slots and I/O.", explode: A(0, 1, 0), step: 7 },
  { id: "RN-CPU", name: "CPU and tower cooler", parent: "RN", assembly: "RN", fn: "Runs the engine, scene graph and driver.", explode: A(0, 1, 0), step: 5 },
  { id: "RN-DIMM", name: "Memory (8 × 32 GB RDIMM)", parent: "RN", assembly: "RN", fn: "System memory.", explode: A(0, 1, 0), step: 6 },
  { id: "RN-GPU", name: "GPU", parent: "RN", assembly: "RN", fn: "Renders the viewport images.", explode: A(0, 1, 0), step: 3, interfaces: { elec: ["PCIe 4.0 ×16", "12V-2×6 power"], comm: ["4 × DisplayPort 1.4a"] }, specs: [{ label: "Board power", value: "250 W", cls: "public", ref: "R-RTX5000" }] },
  { id: "RN-SYNC", name: "Frame-lock card", parent: "RN", assembly: "RN", fn: "Locks scan-out across GPUs and nodes to house sync (planned).", explode: A(0, 1, 0), step: 3.5, specs: [{ label: "Status", value: "Planned; no frame-lock is claimed", cls: "target" }] },
  { id: "RN-NVME", name: "NVMe storage", parent: "RN", assembly: "RN", fn: "OS, imagery and recordings.", explode: A(0, 1, 0), step: 6.5 },
  { id: "RN-PSU", name: "Redundant power supplies (2 × 1600 W)", parent: "RN", assembly: "RN", fn: "Either supply carries the node, so one PDU can fail.", explode: A(0, 0, -1), step: 2, interfaces: { elec: ["PSU 1 C14 from PDU-A", "PSU 2 C14 from PDU-B"] } },
  { id: "RN-FANS", name: "Fan wall (3 × 120 mm)", parent: "RN", assembly: "RN", fn: "Front-to-back airflow.", explode: A(0, 1, 0), step: 4 },
  { id: "RN-NIC", name: "Dual 10GbE network", parent: "RN", assembly: "RN", fn: "Mission state in, telemetry out; PTP-capable.", explode: A(0, 1, 0), step: 7.5 },
  { id: "RN-RAILS", name: "Slide rails", parent: "RN", assembly: "RN", fn: "Service access without unplugging.", explode: A(-1, 0, 0), step: 8 },

  // ───────────── F. Network and synchronisation (frame: rack front +Z)
  { id: "NET", name: "Render rack, network and timing", parent: null, assembly: "NET", fn: "Connects the simulation host, render nodes, displays and projectors; distributes time.", specs: [{ label: "Rack", value: "42U, 600 × 1000 mm, front/rear perforated doors", cls: "assumption" }, { label: "Time distribution", value: "IEEE 1588 PTP from a GNSS grandmaster (proposed); the browser POC estimates offsets with NTP-style pings", cls: "target", ref: "R-1588" }] },
  { id: "NET-RACK", name: "42U equipment rack", parent: "NET", assembly: "NET", fn: "Mounts and earths the equipment; manages airflow.", explode: A(0, 0, -1), step: 9 },
  { id: "NET-SW", name: "10 GbE managed switch (PTP boundary clock)", parent: "NET", assembly: "NET", fn: "Star network for state, control and monitoring.", explode: A(0, 0, 1), step: 2, graph: ["SW-1"], interfaces: { comm: ["24 × 10GBASE-T/SFP+", "PTP boundary clock"], elec: ["Redundant PSUs from PDU-A and PDU-B"] }, failure: [{ mode: "Switch failure", effect: "Every render node loses state: all displays STALE then LOST", detect: "Heartbeats stop at the host", mitigate: "Redundant PSUs; cold spare; documented recovery" }] },
  { id: "NET-GM", name: "PTP grandmaster clock", parent: "NET", assembly: "NET", fn: "GNSS-disciplined time source for the facility.", explode: A(0, 0, 1), step: 3, graph: ["GM-1"] },
  { id: "NET-ANT", name: "GNSS antenna and lead-in", parent: "NET", assembly: "NET", fn: "Sky view for the grandmaster.", explode: A(0, 1, 0), step: 3.2, graph: ["ANT-1"] },
  { id: "NET-FTX", name: "DP-over-fibre transmitters", parent: "NET", assembly: "NET", fn: "Carry DisplayPort from the rack to the mockup and EVA bay over OM3 fibre.", explode: A(0, 0, 1), step: 4, graph: ["FTX-1", "FTX-2", "FTX-3", "FTX-4", "FTX-5", "FTX-6", "FTX-7"] },
  { id: "NET-PATCH", name: "Patch panel (LC + RJ45)", parent: "NET", assembly: "NET", fn: "Terminates the facility cabling.", explode: A(0, 0, 1), step: 5 },
  { id: "NET-NODES", name: "Render nodes RN-1…RN-4 (see E)", parent: "NET", assembly: "NET", fn: "Installed render nodes.", explode: A(0, 0, 1), step: 6, graph: ["RN-1", "RN-2", "RN-3", "RN-4"] },
  { id: "NET-CABLES", name: "Cable management", parent: "NET", assembly: "NET", fn: "Horizontal managers and rear vertical lacing bars; every cable labelled at both ends.", explode: A(0, 0, -1), step: 7 },

  // ───────────── G. Electrical
  { id: "PWR", name: "Electrical infrastructure", parent: null, assembly: "PWR", fn: "Protected, earthed and partly uninterruptible power for the facility.", specs: [{ label: "UPS", value: "Online double conversion, 10 kVA / 10 kW", cls: "assumption" }, { label: "Earthing", value: "TN-S, single earth bar per rack, bonded to the facility earth", cls: "target" }, { label: "Electrical standards and supply", value: "Per HSFC facility specification", cls: "rfp" }] },
  { id: "PWR-DB", name: "Distribution board", parent: "PWR", assembly: "PWR", fn: "Isolation and protection: main switch, MCBs, 30 mA RCDs.", explode: A(0, 0, 1), step: 1, graph: ["GRID", "DB-1"] },
  { id: "PWR-UPS", name: "Online UPS 10 kVA", parent: "PWR", assembly: "PWR", fn: "Keeps the simulation host, network and render nodes running through mains loss.", how: "Rectifier → DC bus with battery → inverter: the load always runs from the inverter, so a mains loss has no transfer gap.", explode: A(0, 0, 1), step: 2, graph: ["UPS-1"], failure: [{ mode: "Battery end of life", effect: "Short runtime", detect: "Self-test via SNMP (N-31)", mitigate: "Annual battery test" }] },
  { id: "PWR-PDU-A", name: "Rack PDU A (metered)", parent: "PWR", assembly: "PWR", fn: "Feeds supply 1 of each redundant load.", explode: A(-1, 0, 0), step: 3, graph: ["PDU-A"] },
  { id: "PWR-PDU-B", name: "Rack PDU B (metered)", parent: "PWR", assembly: "PWR", fn: "Feeds supply 2 of each redundant load.", explode: A(1, 0, 0), step: 3, graph: ["PDU-B"] },
  { id: "PWR-PDU-M", name: "Mockup power distribution", parent: "PWR", assembly: "PWR", fn: "Switched outlets for the viewport displays and receivers.", explode: A(0, 0, 1), step: 4, graph: ["PDU-M"] },
  { id: "PWR-EARTH", name: "Earth bar and bonding", parent: "PWR", assembly: "PWR", fn: "Protective earth for every metal enclosure; rack doors bonded.", explode: A(0, -1, 0), step: 5 },
  { id: "PWR-TRAY", name: "Cable tray (ladder)", parent: "PWR", assembly: "PWR", fn: "Separate runs for power and data, 300 mm apart.", explode: A(0, 1, 0), step: 6 },

  // ───────────── H. Calibration
  { id: "CAL", name: "Calibration equipment", parent: null, assembly: "CAL", fn: "Measures geometry, brightness and colour so the displays can be corrected.", specs: [{ label: "Camera", value: "12 MP GigE machine-vision camera, 8 mm C-mount lens", cls: "assumption" }, { label: "Method", value: "Structured-light patterns → screen-to-projector mapping → warp mesh; photometer for luminance; colorimeter for chromaticity", cls: "target" }, { label: "Status", value: "Software model only; no physical calibration performed", cls: "target" }] },
  { id: "CAL-CAM", name: "Calibration camera", parent: "CAL", assembly: "CAL", fn: "Sees all three projector images from the eye point.", explode: A(0, 1, 0), step: 1, graph: ["CAL-1"] },
  { id: "CAL-LENS", name: "C-mount lens", parent: "CAL", assembly: "CAL", fn: "Wide field covering the 156° screen in two poses.", explode: A(0, 0, 1), step: 1.5 },
  { id: "CAL-TRIPOD", name: "Tripod and eye-point mount", parent: "CAL", assembly: "CAL", fn: "Puts the camera's entrance pupil at the design eye point.", explode: A(0, -1, 0), step: 2 },
  { id: "CAL-TARGET", name: "ChArUco alignment target", parent: "CAL", assembly: "CAL", fn: "Calibrates the camera's intrinsics and distortion.", explode: A(1, 0, 0), step: 3 },
  { id: "CAL-PHOTO", name: "Photometer / colorimeter", parent: "CAL", assembly: "CAL", fn: "Measures luminance (cd/m²) and chromaticity for brightness and colour matching.", explode: A(-1, 0, 0), step: 4 },
  { id: "CAL-FIDUCIAL", name: "Screen fiducials", parent: "CAL", assembly: "CAL", fn: "Surveyed markers on the screen edge tie the warp to the physical geometry.", explode: A(0, 0, -1), step: 5 },

  // ───────────── I. Mission Control
  { id: "MCW", name: "Mission Control workstation", parent: null, assembly: "MCW", fn: "The operator position: runs the authoritative simulation host and this console.", specs: [{ label: "Displays", value: "2 × 27-inch, 2560 × 1440", cls: "assumption" }, { label: "Software", value: "This application in Operate mode (host)", cls: "measured" }] },
  { id: "MCW-DESK", name: "Console desk", parent: "MCW", assembly: "MCW", fn: "Operator furniture with cable management.", explode: A(0, -1, 0), step: 4 },
  { id: "MCW-DISPLAYS", name: "Operator displays and arms", parent: "MCW", assembly: "MCW", fn: "Console and the overview.", explode: A(0, 0, -1), step: 1 },
  { id: "MCW-PC", name: "Simulation host workstation", parent: "MCW", assembly: "MCW", fn: "Runs the mission engine and the sync host.", explode: A(1, 0, 0), step: 2, graph: ["MCW-1"] },
  { id: "MCW-INPUT", name: "Keyboard and mouse", parent: "MCW", assembly: "MCW", fn: "Operator input.", explode: A(0, 0, 1), step: 3 },
  { id: "MCW-NET", name: "Network drop", parent: "MCW", assembly: "MCW", fn: "Wall outlet to the switch (N-01).", explode: A(0, -1, 0), step: 3.5 },
];

export const componentById = (id: string) => COMPONENTS.find((c) => c.id === id);
export const childrenOf = (id: string | null) => COMPONENTS.filter((c) => c.parent === id);
export const assemblyOf = (id: string): AssemblyDef | undefined => {
  const c = componentById(id);
  return c ? ASSEMBLIES.find((a) => a.id === c.assembly) : undefined;
};
export function ancestors(id: string): string[] {
  const out: string[] = [];
  let c = componentById(id);
  while (c?.parent) {
    out.unshift(c.parent);
    c = componentById(c.parent);
  }
  return out;
}
export function descendants(id: string): string[] {
  const out: string[] = [];
  const walk = (p: string) => {
    for (const c of childrenOf(p)) {
      out.push(c.id);
      walk(c.id);
    }
  };
  walk(id);
  return out;
}
export function searchComponents(q: string): Component[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return COMPONENTS.filter((c) => `${c.id} ${c.name} ${c.fn} ${c.material ?? ""}`.toLowerCase().includes(s));
}
