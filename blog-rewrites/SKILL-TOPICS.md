# Scidart skill topics — saved catalogue

Saved 24 December 2026, before the `/skills` section was removed from scidart.com.

This is the full content of `src/theme/content/skills.ts` and the six built entries it
pulled from `src/theme/content/labs.ts`, written out so nothing is lost when those files
go. Each row is a topic that was either live, or listed on the site as coming soon.

The direction from here: skills become **regular EzyCourse courses**, not a separate
section. Powder XRD is the first one (`powder-xrd`, built 24 Dec 2026, 7 chapters,
7 text lessons + 7 quizzes, free).

---

## Built and live (6)

These had full definitions in `labs.ts`. Only powder XRD ever had a working page
(`src/pages/labs/powder-xrd.astro`, `src/islands/labs/powder-xrd.tsx`); the other five
were defined but never built.

| Slug | Title | Area | Level | Min | Outcomes |
| --- | --- | --- | --- | --- | --- |
| `powder-xrd` | Identify an unknown crystal with powder X-ray diffraction | Materials | Undergraduate to PhD | 68 | Bragg's law · Miller indices · Systematic absences · Peak indexing · Phase identification · Scherrer size |
| `cyclic-voltammetry` | Read a cyclic voltammogram | Chemistry | Undergraduate to PhD | 30 | Randles–Ševčík · Peak separation · Diffusion control |
| `molecular-orbitals` | Molecular orbitals and the HOMO–LUMO gap | Computational | Undergraduate | 25 | Hückel theory · Conjugation · Frontier orbitals |
| `band-structure` | From atoms to bands: build a band structure | Materials | Masters to PhD | 40 | Tight binding · Brillouin zone · Band gap |
| `beer-lambert` | Measure a concentration with UV–Vis | Analytical | Undergraduate | 20 | Calibration · Absorbance · Linear range |
| `nanoparticle-growth` | Control nanoparticle size: nucleation and growth | Materials | Masters to PhD | 30 | LaMer model · Ostwald ripening · Size distribution |

### Their leads

- **powder-xrd** — See Bragg's law at work, explore crystal planes in 3D, run a diffractometer, then index the peaks and name your mystery samples.
- **cyclic-voltammetry** — Change scan rate and concentration, and learn to tell reversible, quasi-reversible and irreversible electron transfer apart.
- **molecular-orbitals** — Build π systems from ethylene to β-carotene and watch the gap and colour change, then check it against a DFT calculation.
- **band-structure** — Bring atoms together into a chain, then a crystal, and see bands, gaps and effective mass appear.
- **beer-lambert** — Make a calibration series, find where Beer–Lambert breaks down, and work out an unknown.
- **nanoparticle-growth** — Steer a LaMer synthesis with temperature and precursor dosing, and see the size distribution respond.

---

## Coming soon — instrumentation (14)

Carried over from the earlier skills.scidart.com app (the owner, 13 December 2026).
All `area: instrumentation`, `kind: simulation`, no page was ever built.

| Slug | Title | Level | Min | Outcomes |
| --- | --- | --- | --- | --- |
| `nmr-spectroscopy` | NMR spectroscopy: from nuclear spins to structure | Beginner to intermediate | 135 | Chemical shift · Spin coupling · Spectrum interpretation |
| `mass-spectrometry` | Mass spectrometry: ionisation and fragmentation | Beginner friendly | 150 | Electron ionisation · Quadrupole filtering · Fragmentation patterns |
| `hplc-chromatography` | HPLC: high-performance liquid chromatography | Intermediate | 75 | Column chemistry · Retention time · Peak resolution |
| `ir-spectroscopy` | Infrared spectroscopy and FTIR analysis | Beginner to advanced | 150 | Selection rules · Interferometry · Functional groups |
| `raman-spectroscopy` | Raman spectroscopy and micro-Raman imaging | Beginner to advanced | 150 | Inelastic scattering · Material fingerprints · Raman mapping |
| `uv-vis-spectroscopy` | UV-Vis spectroscopy: absorption and concentration | Beginner friendly | 45 | Monochromators · Cuvettes · Beer-Lambert law |
| `xps-spectroscopy` | X-ray photoelectron spectroscopy (XPS) | Intermediate to advanced | 90 | Photoemission · Binding energy · Chemical shifts |
| `single-crystal-xrd` | Single-crystal X-ray diffraction | Intermediate to advanced | 90 | Goniometry · Reciprocal space · Structure solution |
| `atomic-force-microscopy` | Atomic force microscopy (AFM) | Beginner friendly | 75 | Tip and cantilever · Imaging modes · Force spectroscopy |
| `electron-microscopy` | Electron microscopy: SEM and TEM | Intermediate | 80 | Electron optics · SEM vs TEM · Image analysis |
| `fluorescence-microscopy` | Fluorescence microscopy and live-cell imaging | Beginner friendly | 45 | Fluorophores · Filter cubes · Confocal imaging |
| `gel-electrophoresis` | Gel electrophoresis and molecular sizing | Beginner to advanced | 150 | Agarose and SDS-PAGE · Ladders · Band sizing |
| `spin-coating` | Spin coating: thin-film deposition | Beginner | 45 | Process stages · Film thickness · Defects |
| `microfluidics-lab-on-chip` | Microfluidics and single-cell lab-on-a-chip | Advanced | 270 | Soft lithography · Droplet generation · Cell sorting |

### Their leads

- **nmr-spectroscopy** — Align spins in a 3D spectrometer, watch the FID form and read a spectrum back to a molecule.
- **mass-spectrometry** — Ionise a sample, tune a quadrupole mass filter and read the fragments that identify a molecule.
- **hplc-chromatography** — Walk through the instrument stack, watch molecules separate on the column and run a separation.
- **ir-spectroscopy** — See how a Michelson interferometer works, then assign functional groups with ATR-FTIR.
- **raman-spectroscopy** — Scatter light off a sample, read its vibrational fingerprint and map a surface with micro-Raman.
- **uv-vis-spectroscopy** — Follow light through a dual-beam spectrophotometer and measure concentration with Beer-Lambert.
- **xps-spectroscopy** — Operate a UHV spectrometer, read core-level binding energies and their chemical shifts.
- **single-crystal-xrd** — Mount a crystal on a goniometer, collect a diffraction pattern and solve its 3D structure.
- **atomic-force-microscopy** — Align the laser, bring the tip down and image a surface at the nanoscale, then run force curves.
- **electron-microscopy** — Explore the column, compare scanning and transmission imaging, and analyse real samples.
- **fluorescence-microscopy** — Pick fluorophores and filter cubes, compare widefield and confocal, and image stained cells.
- **gel-electrophoresis** — Run agarose and SDS-PAGE gels, calibrate with a ladder and size DNA and protein bands.
- **spin-coating** — Deposit, spin up, spin off and evaporate: see how speed and viscosity set film thickness.
- **microfluidics-lab-on-chip** — Make a PDMS chip, generate picolitre droplets and sort single cells at high speed.

---

## Coming soon — other areas (2)

| Slug | Title | Area | Level | Min | Outcomes |
| --- | --- | --- | --- | --- | --- |
| `molecular-docking` | Molecular docking for drug design | Computational | Beginner | 60 | Binding pockets · Docking scores · Drug-target complexes |
| `intro-to-nanomaterials` | Introduction to nanomaterials | Materials | Beginner to intermediate | 90 | 0D to 3D · Quantum confinement · Characterisation |

- **molecular-docking** — Explore protein structures and binding pockets, then dock a drug into its target.
- **intro-to-nanomaterials** — From 0D dots to 3D networks: quantum confinement, synthesis routes and how each is characterised.

---

## The areas and kinds that classified them

Areas: `instrumentation` (Instrumentation), `materials` (Materials science),
`chemistry` (Chemistry), `computational` (Computational), `analytical` (Analytical methods).

Kinds: `simulation` (Interactive simulation, CTA "Start the simulation"),
`course` (Short course, CTA "Open the course").

## The hub copy that went with them

- Eyebrow: Scidart Skills
- Title: Learn research skills by doing them
- SEO title: Scidart Skills: Interactive Simulations for Scientists and Engineers
- Lead: Short, hands-on skills built around interactive simulations: run the experiment,
  watch the science respond, and analyse realistic data, step by step. The first step of
  every skill is free; Scidart Skills opens them all.
- The four-step method: **Predict** (commit to an answer before you see the data) ·
  **Run it** (set up the experiment and watch the simulation respond) · **Analyse**
  (work with data the way you would in your own lab) · **Reflect** (explain what you saw,
  and see where real samples go wrong).

A membership, "Scidart Skills", was defined to open every skill
(`src/lib/data/skills-access.ts`, `SKILLS_MEMBERSHIP`); its subscription never opened.
