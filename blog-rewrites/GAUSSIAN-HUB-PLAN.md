# Gaussian tool hub: www.scidart.com/tools/gaussian

## Why build it (demand)

No keyword-volume tool is connected, so the volumes below are **estimates**. The tiers come from
Gaussian's user base, search suggestions, and the data we do have.

| Search people make | Estimated demand | Who ranks now | Our chance |
|---|---|---|---|
| gaussian error termination / l9999 / l502 / l301 / l1 | High (asked for every failed job) | University wikis, mailing-list threads, ResearchGate | **Very good**: no single clear page that diagnoses errors |
| gaussian input file / gjf generator | Medium | Desktop software only (GaussView, Avogadro, Open Babel) | **Very good**: no free web generator exists |
| gaussian log file analyzer / viewer / extract energy | Medium | GaussSum, cclib, Python scripts (all local) | **Very good**: no online analyzer |
| gaussian imaginary frequency fix | Medium | Forum answers only | **Very good**: no tool does it |
| genecp gaussian / lanl2dz mixed basis | Medium | Tutorials, Basis Set Exchange | Good |
| gibbs free energy gaussian / thermochemistry | Medium | Gaussian white paper, blogs | Good |
| gaussian log to xyz | Medium | Open Babel, scripts | Good |
| gaussian slurm script / g16 job script | Low–medium | Cluster wikis | Good |

What we have measured:
- On scidart.com, the new **QE input generator** reached about position 4 in Google within weeks.
  Tool pages rank fast on this site.
- On moldraw.com, converter searches are large: "smiles to structure" got 11k impressions and
  4.3k clicks in 90 days. Searches for "do X online" convert well.

## Who it is for
- MSc and PhD students in chemistry running Gaussian 16 or 09 on a university cluster.
- Their problems, in order: writing the .gjf, failed jobs, reading the .log, imaginary
  frequencies, mixed basis sets for metals, free energies.

## Phase 1 (built now): 8 tools

| # | Page | Group | Main search target |
|---|---|---|---|
| 1 | /tools/gaussian/input-generator | Build | gaussian input file generator, gjf |
| 2 | /tools/gaussian/genecp-basis-set-builder | Build | genecp gaussian, lanl2dz |
| 3 | /tools/gaussian/structure-converter | Build | gaussian log to xyz, xyz to gjf |
| 4 | /tools/gaussian/log-file-analyzer | Analyse | gaussian log file analyzer |
| 5 | /tools/gaussian/imaginary-frequency-fixer | Analyse | remove imaginary frequency gaussian |
| 6 | /tools/gaussian/thermochemistry-calculator | Analyse | gibbs free energy gaussian |
| 7 | /tools/gaussian/error-termination-explainer | Run and fix | gaussian error termination l9999 l502 … |
| 8 | /tools/gaussian/job-script-generator | Run and fix | gaussian slurm script g16 |

Everything runs in the browser. Files never leave the computer, and the pages say so: this is a
selling point for unpublished research.

The input generator also covers relaxed scans (ModRedundant), transition states, IRC, TD-DFT, NMR
and stability checks, with SMD/PCM solvents, so these don't need separate pages yet.

## Phase 2 (later, based on Search Console)
- IR/Raman and UV-Vis (TD-DFT) spectrum plotters from a .log
- NMR shielding to chemical shift
- Optimisation convergence plotter (already inside the log analyzer)
- Gaussian ↔ ORCA keyword translator, which links the two hubs
- Blog post: "Gaussian error termination: every link error explained", linking to the explainer

## Promotion
- There is no Gaussian course yet, so the Gaussian pages promote nothing (the owner's decision):
  the tools use the full page width. When a course exists, add it to `gaussianPromo` in
  src/theme/content/gaussian-tools.ts and the course panel appears on the right.
- The hub card is on /tools next to Quantum ESPRESSO and ORCA.
- Later: link from moldraw.com (draw a molecule, export XYZ, then make a Gaussian input).

## Status
- Live since 2026-12-17 (r98, live deployment #161). Every tool was checked in a browser with its example.
- To do: submit /tools/gaussian in Search Console; phase 2 tools; error-termination blog post.
