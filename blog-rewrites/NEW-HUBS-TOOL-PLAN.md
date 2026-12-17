# New tool hubs — what to build

Five new hubs, same pattern as `/tools/gaussian`:
`/tools/molecular-docking`, `/tools/molecular-dynamics`, `/tools/bioinformatics`,
`/tools/data-analysis`, `/tools/machine-learning`.

"Gramax" = **GROMACS**, which sits in the molecular-dynamics hub.

## The one hard constraint

The site is Astro on a Cloudflare Worker. Every tool runs **in the browser**, with no
server, no install, no upload to us. So we never run a docking engine, an MD step or a
BLAST search. What we *can* do, and what people actually search for, is everything
around the run:

- prepare the input (config files, grid boxes, job scripts, format conversion)
- read the output (parse logs, rank poses, plot energies, explain the error)
- do the arithmetic (box volume, ion counts, RMSD, Ki from ΔG, descriptors)

That is the same shape as the Gaussian hub, and it is where the search volume is.

---

## 1. Molecular docking — `/tools/molecular-docking`

Highest-demand of the five, and the best fit for browser-only tools. AutoDock Vina is
the centre of gravity; students hit the same five walls every time.

| # | Tool | What it does | Why |
|---|------|--------------|-----|
| 1 | **Vina config generator** | Builds `conf.txt`: receptor, ligand, center_x/y/z, size_x/y/z, exhaustiveness, num_modes, seed, cpu. Presets for blind vs focused docking. | The #1 beginner blocker. "autodock vina config file example" is searched constantly. |
| 2 | **Grid box calculator** | Paste a PDB/PDBQT. Pick residues, a co-crystallised ligand, or the whole protein → center and size in Å, with a padding slider. Warns when the box is too big for the chosen exhaustiveness. | The second blocker, and nobody shows the maths. Pairs with tool 1. |
| 3 | **Vina output parser** | Paste `log.txt` or a multi-model `out.pdbqt` → pose table (mode, affinity, RMSD l.b./u.b.), best pose, a bar chart, clustering by RMSD, CSV export. | Everyone docks a batch and then hand-copies numbers into Excel. |
| 4 | **Binding affinity ↔ Ki converter** | ΔG (kcal/mol) ↔ Ki/Kd (nM, µM, pM) at a chosen temperature. Batch mode: paste a column of affinities. Ligand efficiency (LE, LLE) from heavy-atom count. | Reviewers ask for Ki; people Google the formula every time. |
| 4 | **PDBQT ↔ PDB converter / cleaner** | Strip waters, keep one chain, split altlocs, drop/keep hydrogens, separate ligand from receptor, renumber. Pure text work on PDB records. | The "prepare_receptor4.py won't install" crowd. Huge. |
| 6 | **Docking error explainer** | Chips for the real messages: "Parse error on line…", "Could not find any atoms", "atom type not recognised", "ATOM syntax incorrect", exhaustiveness/box warnings, empty output. | Mirrors the Gaussian error explainer, which is the best-performing page type we have. |
| 7 | **Batch/virtual-screening script generator** | Bash or SLURM loop over a ligand folder, per-ligand log, results collected to CSV. Also the equivalent for Vina `--batch` and for GNINA/smina flags. | Second-project need; keeps people on the hub after tool 1. |
| 8 | **Ligand prep checklist + SMILES helper** | Charge/protonation at a chosen pH (rule-based, honest about limits), rotatable-bond count, Lipinski/Veber flags from SMILES, torsion-tree sanity notes. | Entry point from the cheminformatics side. |

Phase 1 ship: **1, 2, 3, 5, 6.** Phase 2: 4, 7, 8.

---

## 2. Molecular dynamics (GROMACS) — `/tools/molecular-dynamics`

Second-highest demand. GROMACS first; note AMBER/NAMD/LAMMPS equivalents where cheap.

| # | Tool | What it does |
|---|------|--------------|
| 1 | **MDP file generator** | em / nvt / npt / production `.mdp` with the right coupling, constraints, cut-offs, PME settings, dt, nsteps from a target time in ns. Presets: protein in water, membrane, free ligand. Version notes for GROMACS 2018→2025 keyword changes. |
| 2 | **Box, solvation and ion calculator** | Box type and distance → volume, water count, ions for a target concentration (e.g. 0.15 M NaCl) and for neutralising a given charge. Shows the `gmx solvate` / `genion` commands. |
| 3 | **GROMACS error explainer** | The classics: "1-4 interaction out of range", "LINCS warning", "atom name not found in topology", "Fatal error: Residue 'X' not found in residue topology database", "number of coordinates does not match", "System has non-zero total charge", "Can not do Conjugate Gradients with constraints". |
| 4 | **Workflow command builder** | The full pdb2gmx → editconf → solvate → genion → grompp → mdrun chain with the user's file names filled in, copy-paste ready, plus what each step actually does. |
| 5 | **.xvg plotter** | Paste or drop an `.xvg` (RMSD, RMSF, Rg, energy, H-bonds, SASA) → chart with the axis labels read from the file header, running average, block averaging, PNG and CSV export. |
| 6 | **Run-time / resource estimator** | Atoms × ns × dt vs ns/day on a given core or GPU count → wall time, and a SLURM/PBS script. |
| 7 | **Trajectory analysis command picker** | Tells you which `gmx` tool and flags answer your question (RMSD of what, fit to what, `-pbc mol -center`, index groups), including the `make_ndx` selection syntax. |

Phase 1: **1, 2, 3, 5.**

---

## 3. Bioinformatics — `/tools/bioinformatics`

Broadest audience, lowest per-tool depth. These are quick utilities people use weekly,
so they bring repeat traffic even though each one is small.

| # | Tool |
|---|------|
| 1 | **Sequence toolkit** — reverse complement, transcribe, translate (6 frames, selectable codon table), GC%, melting temperature, molecular weight, ORF finder. |
| 2 | **FASTA/FASTQ utilities** — validate, wrap/unwrap, rename headers by pattern, split/merge, dedupe, subset by ID list, FASTQ→FASTA, read-length and quality summary. |
| 3 | **Primer designer / checker** — Tm (nearest-neighbour), GC clamp, hairpin and dimer check, amplicon size from a template. |
| 4 | **Format converter** — FASTA ↔ Clustal ↔ PHYLIP ↔ Stockholm ↔ NEXUS; GFF/BED/VCF column inspection and interconversion where defined. |
| 5 | **BLAST result parser** — paste tabular (`-outfmt 6`) or text output → sortable table, identity/coverage filters, best hit per query, CSV. |
| 6 | **Codon usage and optimiser** — codon frequency table for a chosen organism, CAI, back-translation with a chosen bias. |
| 7 | **PDB structure inspector** — chains, residues, missing atoms, ligands, HETATM list, resolution, gaps; the "is this file usable" check before docking or MD. Links across to the docking hub. |
| 8 | **Alignment viewer** — paste an alignment, coloured by residue property, identity/similarity matrix, consensus. |

Phase 1: **1, 2, 7**, then 5.

---

## 4. Data analysis — `/tools/data-analysis`

Aimed at the "I have a results table and a deadline" reader. Highest commercial pull of
the five, because it leads straight into a paid course.

| # | Tool |
|---|------|
| 1 | **Statistical test chooser** — a few questions (how many groups, paired or not, data type, normality) → the right test, the assumption it rests on, and the sentence to write in the paper. |
| 2 | **t-test / ANOVA calculator** — paste columns → means, SD, SEM, t or F, p, df, effect size (Cohen's d, η²), post-hoc (Tukey), with a plot. |
| 3 | **Curve fitting** — linear, polynomial, exponential, Michaelis–Menten, dose–response (IC50/EC50, 4PL) → parameters with standard errors, R², residual plot. |
| 4 | **Error and uncertainty propagation** — an expression plus measured values and uncertainties → the propagated result, correctly rounded, with the working shown. |
| 5 | **Outlier and normality checker** — Grubbs, Dixon Q, Shapiro–Wilk, Q–Q plot, box plot. |
| 6 | **Descriptive statistics + chart maker** — paste a table → summary stats and a publication-styled chart (bar with SEM, scatter with fit, box) downloadable as PNG/SVG. |
| 7 | **Sample size / power calculator** — for a t-test, ANOVA or proportion, from effect size and α. |
| 8 | **Unit and concentration converter** — molarity, dilutions, %w/v, buffer recipes. Small, but very high repeat use in a lab. |

Phase 1: **1, 2, 3, 6.**

---

## 5. Machine learning — `/tools/machine-learning`

The newest demand and the least well served for *scientists specifically*. Keep it
science-flavoured, not another generic ML blog.

| # | Tool |
|---|------|
| 1 | **Metric calculator** — paste true vs predicted → accuracy, precision, recall, F1, MCC, ROC-AUC with the curve, PR-AUC, confusion matrix; for regression R², RMSE, MAE, Q². |
| 2 | **Train/test/validation splitter** — random, stratified, scaffold or cluster split for molecular data, time-based for series; downloads the split files and explains why random splits inflate QSAR scores. |
| 3 | **Model chooser for small scientific data** — a guide: n < 100? features > samples? → what actually works (regularised regression, SVM, gradient boosting) and what will overfit. |
| 4 | **Descriptor / feature calculator** — from SMILES: MW, logP, TPSA, counts, simple fingerprints → a CSV ready for scikit-learn. Bridges to the docking hub. |
| 5 | **Learning-curve and overfitting diagnostic** — paste train vs validation scores per epoch or per size → the chart and a plain-language verdict. |
| 6 | **Cross-validation planner** — k-fold vs LOO vs nested, with the leakage traps spelled out for spectra, images and molecules. |
| 7 | **Code scaffold generator** — a scikit-learn or PyTorch script matching the choices made in tools 2, 3 and 6, ready to paste into Colab. |

Phase 1: **1, 2, 3.**

---

## Build order

1. **Molecular docking** (1, 2, 3, 5, 6) — best demand-to-effort ratio, and we already
   have PDB parsing from the Gaussian/ORCA work.
2. **Molecular dynamics** (1, 2, 3, 5) — reuses the chart and log-parser components.
3. **Data analysis** (1, 2, 3, 6) — new maths, but no chemistry parsing; feeds a course.
4. **Bioinformatics** (1, 2, 7) — many small tools, fast to ship once the shell exists.
5. **Machine learning** (1, 2, 3) — last, because the audience overlaps the others.

Each hub ships first as a **guide page** (learning path, free software with official
links, FAQ, "tools coming soon" stated honestly), then fills with tools. That way the
five URLs are live and indexable now, and nothing on them is a false promise.

## Reuse from the Gaussian build

- `ToolLayout` / `SetHub` / `MainHub`, `tools.css`, `tools-seo.ts`, `ToolPage.astro`
- the log-input + sample-file pattern (`parts.jsx`)
- the error-chip component (`ErrorExplainer`) — drop in a new error table per hub
- the chart components from `LogAnalyzer`
- the SLURM/PBS generator from `JobScriptGenerator`

So hubs 2–5 cost far less than Gaussian did.
