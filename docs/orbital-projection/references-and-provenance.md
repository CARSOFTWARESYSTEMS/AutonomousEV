# References and asset provenance

Generated 2026-12-16 from `src/lib/orbital-projection/content/references.ts` by `scripts/orbital-projection-docs.mts`. The page shows the same data.

Status records what was actually done with each source: *read*, *search summary* (facts taken from a search result or summary, not the full document), *cited, not read*, or *used as dataset*. No organisation listed has reviewed or endorsed this work.

| Id | Source | Used for | Values taken | Licence | Status |
|---|---|---|---|---|---|
| R-EOI | HSFC Expression of Interest HSFC/EoI/02/2026-27, SsET 13 Orbital Projection Screen (page 35) (Supplied by the owner (EOI_26112026.pdf)) | All | Integrated visual display system; synchronised orbital Earth views, space backgrounds, day/night transitions; module viewports and EVA simulation activities. | HSFC document, quoted for traceability | read |
| R-7009 | NASA-STD-7009B, Standard for Models and Simulations — <https://standards.nasa.gov/standard/nasa/nasa-std-7009> | Verification framework | Credibility documentation: intended use, assumptions, verification, validation, uncertainty, limitations. | NASA technical standard (public) | cited, not read |
| R-SES | NASA JSC Systems Engineering Simulator — <https://www.nasa.gov/general/systems-engineering-simulator/> | Facility architecture | Crew-in-the-loop simulation with out-the-window visual systems. | NASA web page | cited, not read |
| R-TRICK | NASA Trick Simulation Environment — <https://github.com/nasa/trick> | Simulation host | Real-time simulation executive with variable server and data recording. | NASA Open Source Agreement | cited, not read |
| R-JEOD | NASA JSC Engineering Orbital Dynamics (JEOD) — <https://github.com/nasa/jeod> | Orbital mechanics | High-fidelity orbital dynamics; the POC's two-body model is far simpler. | NASA Open Source Agreement | cited, not read |
| R-BM | NASA Blue Marble / VIIRS corrected reflectance via NASA GIBS (layer VIIRS_NOAA20_CorrectedReflectance_TrueColor, 14 Jan and 21 Mar 2023) — <https://nasa-gibs.github.io/gibs-api-docs/> | Earth imagery (day) | Global true-colour mosaic with real clouds of those days, 4096 × 2048 (≈9.8 km per pixel at the equator); regional 50–95° E, 5° S–40° N at 4096 px (≈1.2 km per pixel). | NASA imagery: free to use with credit, no endorsement. | used as dataset |
| R-BLACK | NASA Earth Observatory, Black Marble 2016 (3 km) — <https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/> | Earth imagery (night) | City lights composite, 2048 × 1024. | NASA imagery: credit NASA Earth Observatory. | used as dataset |
| R-AA | Astronomical Almanac, low-precision formulas for the Sun; IAU 1982 GMST — <https://aa.usno.navy.mil/faq/sun_approx> | Solar ephemeris, Earth rotation | Solar direction to ≈0.01° (1950–2050). | US Government publication | cited, not read |
| R-VALLADO | Vallado, Fundamentals of Astrodynamics and Applications (4th ed.) (ISBN 978-1881883180) | Orbit, frames, eclipse | Two-body circular orbit, ECI/ECEF/LVLH frames, cylindrical and conical shadow models. | Textbook | cited, not read |
| R-BRUNETON | Bruneton & Neyret, Precomputed Atmospheric Scattering (2008); Bruneton 2017 reference implementation — <https://ebruneton.github.io/precomputed_atmospheric_scattering/> | Atmosphere rendering | Rayleigh 5.802/13.558/33.1 ×10⁻³ km⁻¹, H = 8 km; Mie 3.996 ×10⁻³ km⁻¹, H = 1.2 km; ozone absorption. | BSD-3-Clause (implementation); coefficients are physical constants | cited, not read |
| R-DESTINY | ISS US Laboratory (Destiny) science window — <https://www.smithsonianmag.com/air-space-magazine/window-on-the-world-1142261/> | Habitat viewport | 20 in (≈51 cm) clear aperture; three fused-silica panes plus a scratch pane; two 1.25 in pressure panes; > 90 % transmission 400–750 nm. | Public article (facts only) | search summary |
| R-D20 | Christie D20WU-HS 1DLP laser projector (discontinued) — product page and datasheet — <https://www.christiedigital.com/products/end-of-production/projectors/christie-d20wu-hs/> | Projector | 1DLP laser phosphor, 20,600 ISO lm / 18,500 ANSI lm, WUXGA 1920 × 1200, 4-segment RGBY colour wheel, < 42 kg; one reseller lists 1,880 W operating power. | Manufacturer data (facts only) | search summary |
| R-RTX5000 | NVIDIA RTX 5000 Ada Generation datasheet — <https://www.nvidia.com/en-us/products/workstations/rtx-5000/> | Rendering workstation GPU | 4 × DisplayPort 1.4a (four 4096 × 2160 at 120 Hz); 250 W board power; frame lock needs a separately sold Quadro Sync II card (one card syncs up to 4 boards). | Manufacturer data (facts only) | search summary |
| R-QM55C | Samsung QM55C 55-inch UHD signage display — <https://www.samsung.com/in/business/smart-signage/uhd-4k-signage/crystal-uhd-signage-qmc-55-inch-lh55qmcebgclxl/> | Viewport display | 3840 × 2160 VA, 0.315 mm pixel pitch, 500 cd/m²; depth ≈28.5 mm; VESA 200 × 200. | Manufacturer data (facts only) | search summary |
| R-1588 | IEEE 1588-2019 Precision Time Protocol — <https://standards.ieee.org/ieee/1588/6825/> | Timing distribution | Sub-microsecond clock distribution on Ethernet with hardware time-stamping. | IEEE standard | cited, not read |
| R-NTP | RFC 5905, Network Time Protocol v4 — <https://www.rfc-editor.org/rfc/rfc5905> | Clock-offset estimation | Offset θ = ((t1 − t0) + (t2 − t3))/2, delay δ = (t3 − t0) − (t2 − t1); clock filter keeps the minimum-delay sample. | IETF RFC | cited, not read |
| R-JSCLIGHT | NASA JSC Lighting Environment Test Facility — <https://www.nasa.gov/reference/jsc-lighting/> | Lighting realism | Simulation of orbital lighting conditions for crew tasks. | NASA web page | cited, not read |
| R-MOCKUP | NASA JSC Analogs and Mockups (Space Vehicle Mockup Facility) — <https://www.nasa.gov/reference/jsc-analogs-mockups/> | Terrestrial facility | Full-scale mockups for crew training. | NASA web page | cited, not read |
| R-YALE | Yale Bright Star Catalogue (positions and magnitudes of the named stars used) — <http://tdc-www.harvard.edu/catalogs/bsc5.html> | Star field | J2000 positions of 58 bright stars entered to ≈0.1°; fainter stars statistical. | Public catalogue | cited, not read |

## Assets shipped with the page

| File | Origin | Licence and credit |
|---|---|---|
| `public/space/human-spaceflight/orbital-projection/earth/earth-day-viirs-2k.webp`, `-4k.webp` | NASA GIBS, VIIRS NOAA-20 corrected reflectance (R-BM), reprojected and encoded for this page | NASA imagery, free to use with credit; no endorsement |
| `…/earth-region-viirs-2k.webp`, `-4k.webp` | Same VIIRS source, regional crop 50–95° E, 5° S–40° N | As above |
| `…/earth-night-2k.webp`, `…/earth-region-night.webp` | NASA Earth Observatory Black Marble 2016, 3 km (R-BLACK); global and the same regional crop | NASA imagery, credit NASA Earth Observatory |

Everything else — station, interior, facility, hardware assemblies, materials, star field — is procedural geometry and shaders written for this page. No third-party 3D models, textures or fonts beyond the site's existing fonts are used.

## Specification classes

- **eoi** — EoI requirement
- **public** — Public reference specification
- **target** — Proposed design target
- **assumption** — Representative assumption
- **rfp** — RFP-dependent
- **measured** — Measured result
