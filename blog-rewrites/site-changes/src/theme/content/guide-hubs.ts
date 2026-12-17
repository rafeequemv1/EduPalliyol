// The five guide hubs (/tools/molecular-docking, /tools/molecular-dynamics, /tools/bioinformatics,
// /tools/data-analysis, /tools/machine-learning). They have no tools yet, so each one is a guide:
// where to start, the free software to install, what we are building, and the questions beginners
// ask. As each tool ships it moves from `planned` into the niche's own tools file, and the hub turns
// into a normal tool hub (src/theme/screens/tools/ToolLayout.jsx, SetHub).

export interface HubGuide {
  /** The opening paragraphs, above the learning path. */
  intro: string[]
  /** "Start here": the order to learn things in. */
  path: {title: string; text: string}[]
  /** Free software, with the official download page. */
  software: {name: string; url: string; text: string; tag: string}[]
  /** The tools being built for this hub. Shown as coming soon, never as links. */
  planned: {name: string; text: string}[]
  faq: {q: string; a: string}[]
}

export interface GuideHub {
  base: string
  name: string
  title: string
  seoTitle: string
  lead: string
  about: {name: string; url: string}
  keywords: string
  subCategory: string
  card: {text: string; icon: string}
  guide: HubGuide
}

export const DOCKING: GuideHub = {
  base: '/tools/molecular-docking',
  name: 'Molecular docking',
  title: 'Molecular docking tools and guide',
  seoTitle: 'Molecular Docking Tools and Beginner Guide (AutoDock Vina)',
  lead: 'Everything you need to run your first docking: how AutoDock Vina works, which free software to install, how to prepare a receptor and ligand, how to set the grid box, and how to read the affinity scores.',
  about: {name: 'AutoDock Vina', url: 'https://vina.scripps.edu/'},
  keywords: 'molecular docking, AutoDock Vina, PDBQT, binding affinity, virtual screening',
  subCategory: 'Computational drug discovery',
  card: {text: 'Vina config files, grid boxes, PDBQT preparation, pose scores and docking error fixes.', icon: 'target'},
  guide: {
    intro: [
      'Molecular docking predicts how a small molecule sits in a protein binding site, and scores how strongly it is likely to bind. It is the cheapest way to narrow thousands of compounds down to a handful worth testing, which is why it is usually the first computational step in a drug-discovery project.',
      'The free, standard route is AutoDock Vina. Everything on this page is free software, and the tools we are building here run entirely in your browser: no install, and nothing you paste is sent to a server.',
    ],
    path: [
      {title: 'Understand what docking can and cannot tell you', text: 'Docking ranks poses with an approximate scoring function. A Vina score of −9 kcal/mol is a reason to test a compound, not a measured binding affinity. Treat the numbers as a ranking, and say so in your paper.'},
      {title: 'Get your protein structure', text: 'Download from the RCSB PDB. Pick a structure with good resolution (better than 2.5 Å), the right organism, and ideally a co-crystallised ligand in the site you care about — it tells you exactly where to put your grid box.'},
      {title: 'Prepare the receptor', text: 'Remove waters and other crystallisation artefacts, keep the chain you need, add hydrogens and assign charges, then save as PDBQT. This is where most beginners get stuck, and where most silent errors are introduced.'},
      {title: 'Prepare the ligand', text: 'Draw or download your compound, generate a sensible 3D conformer, set the protonation state for pH 7.4, and define the rotatable bonds. Save as PDBQT.'},
      {title: 'Set the grid box', text: 'Centre the box on the binding site and make it just big enough for your ligand plus room to move. Too small and the pose cannot fit; too big and the search gets unreliable unless you raise exhaustiveness.'},
      {title: 'Run Vina and read the output', text: 'Vina writes a table of modes with affinity and RMSD from the best pose. Look at the top poses in a viewer before you trust any number — a good score in the wrong pocket is still wrong.'},
      {title: 'Validate by redocking', text: 'Take the co-crystallised ligand out, dock it back in, and measure the RMSD against the crystal pose. Under 2 Å means your setup is sound. Do this before you dock anything new; reviewers ask for it.'},
      {title: 'Scale up to virtual screening', text: 'Once a single dock is reliable, loop over a compound library, collect the scores into one table, and filter. Then look at the top hits by hand.'},
    ],
    software: [
      {name: 'AutoDock Vina', url: 'https://vina.scripps.edu/', tag: 'Docking engine', text: 'The standard free docking program. Fast, well documented, and what most published protocols use.'},
      {name: 'AutoDockTools (MGLTools)', url: 'https://ccsb.scripps.edu/mgltools/', tag: 'Preparation', text: 'The classic way to make PDBQT files and set the grid box. Dated interface, but it is still the reference.'},
      {name: 'Open Babel', url: 'https://openbabel.org/', tag: 'File conversion', text: 'Converts between SMILES, SDF, MOL2, PDB and PDBQT, generates 3D coordinates and adds hydrogens at a chosen pH.'},
      {name: 'PyMOL', url: 'https://pymol.org/', tag: 'Visualisation', text: 'Look at your poses, measure distances, find the binding-site residues and make figures. Free for students and educators.'},
      {name: 'UCSF Chimera / ChimeraX', url: 'https://www.cgl.ucsf.edu/chimerax/', tag: 'Visualisation', text: 'Structure cleanup, hydrogen addition and binding-site analysis, with a friendlier interface than PyMOL.'},
      {name: 'RCSB PDB', url: 'https://www.rcsb.org/', tag: 'Structures', text: 'Where you download protein structures, and where you check resolution, ligands and missing residues before you commit to one.'},
      {name: 'PubChem', url: 'https://pubchem.ncbi.nlm.nih.gov/', tag: 'Compounds', text: 'Free source of ligand structures, SMILES and 3D conformers for almost any known compound.'},
    ],
    planned: [
      {name: 'Vina config file generator', text: 'Fill in a form, get a complete conf.txt with the receptor, ligand, box centre and size, exhaustiveness and modes.'},
      {name: 'Grid box calculator', text: 'Paste a PDB, pick the binding-site residues or a co-crystallised ligand, and get the centre and size in Å with a padding you control.'},
      {name: 'Vina output parser', text: 'Paste log.txt or out.pdbqt and get a sortable pose table, an affinity chart, RMSD clustering and a CSV you can put in a paper.'},
      {name: 'PDBQT and PDB cleaner', text: 'Strip waters, keep one chain, split the ligand from the receptor and fix the records, without installing anything.'},
      {name: 'Docking error explainer', text: 'What "Parse error on line", "Could not find any atoms" and the other Vina messages actually mean, and how to fix each one.'},
      {name: 'Binding affinity to Ki converter', text: 'ΔG in kcal/mol to Ki or Kd in nM, in batches, with ligand efficiency from the heavy-atom count.'},
    ],
    faq: [
      {q: 'What is molecular docking used for?', a: 'Docking predicts the preferred orientation of a small molecule inside a protein binding site and estimates how strongly it binds. It is used to screen compound libraries for likely binders, to suggest how a known drug works, to guide chemical modification of a lead compound, and to generate starting structures for molecular dynamics.'},
      {q: 'Is AutoDock Vina free?', a: 'Yes. AutoDock Vina is free and open source (Apache 2.0) for any use, including commercial work. AutoDockTools, Open Babel and ChimeraX are free too, so a complete docking workflow costs nothing.'},
      {q: 'What is a good docking score?', a: 'For AutoDock Vina, affinities around −7 to −8 kcal/mol are typical for a reasonable binder and below −9 is considered strong, but the number depends heavily on ligand size. Always compare your compounds against a known active docked with exactly the same settings, rather than against an absolute threshold.'},
      {q: 'How do I choose the grid box size?', a: 'The box must contain the whole binding site plus enough room for the ligand to rotate: a common rule is the ligand\'s longest dimension plus about 8–10 Å in each direction. For a focused dock, 20–25 Å per side is usually enough. A blind dock over the whole protein needs a much larger box and a much higher exhaustiveness to stay reliable.'},
      {q: 'Why does Vina give different results each run?', a: 'Vina\'s search is stochastic, so poses and scores vary slightly between runs. Set a fixed seed for reproducibility, raise exhaustiveness (16 or 32 instead of the default 8) for more consistent results, and run the dock several times to check the top pose is stable.'},
      {q: 'Do I need to validate my docking protocol?', a: 'Yes, and it is the first thing a reviewer will ask about. Remove the co-crystallised ligand from your structure, dock it back into the same site with your settings, and compare the result to the crystal pose. An RMSD below 2 Å means your protocol reproduces a known answer and can be trusted on new compounds.'},
    ],
  },
}

export const MD: GuideHub = {
  base: '/tools/molecular-dynamics',
  name: 'Molecular dynamics',
  title: 'Molecular dynamics tools and GROMACS guide',
  seoTitle: 'Molecular Dynamics Tools and GROMACS Guide for Beginners',
  lead: 'A practical route into molecular dynamics with GROMACS: the free software to install, the full simulation workflow from PDB to production run, what every .mdp setting does, and how to analyse RMSD, RMSF and Rg.',
  about: {name: 'GROMACS', url: 'https://www.gromacs.org/'},
  keywords: 'molecular dynamics, GROMACS, MD simulation, mdp file, RMSD, RMSF',
  subCategory: 'Computational biophysics',
  card: {text: '.mdp files, box and ion calculations, GROMACS error fixes and .xvg plots for RMSD, RMSF and Rg.', icon: 'chart'},
  guide: {
    intro: [
      'Molecular dynamics simulates how a protein, membrane or complex actually moves, by integrating Newton\'s equations for every atom over nanoseconds or microseconds. Where docking gives you one static pose, MD tells you whether that pose survives, how the protein flexes around it, and how the water behaves.',
      'GROMACS is the most widely used free MD engine, and the one most tutorials assume. This hub is built around it, with notes on where AMBER, NAMD and LAMMPS differ.',
    ],
    path: [
      {title: 'Learn the workflow before the commands', text: 'Every GROMACS run follows the same chain: clean the structure, generate a topology, build a box, add water, add ions, minimise energy, equilibrate in NVT then NPT, then run production. Knowing why each step exists makes the commands easy.'},
      {title: 'Prepare your structure', text: 'Download from the PDB, remove waters and heteroatoms you do not want, decide what to do about missing residues, and check the protonation states of histidines. Rubbish in, rubbish out — and MD will not warn you.'},
      {title: 'Choose a force field', text: 'CHARMM36m, AMBER99SB-ILDN and OPLS-AA are the common choices for proteins. Pick one your field uses, use its matching water model (TIP3P for most), and never mix parameters between force fields.'},
      {title: 'Build the box and solvate', text: 'Put the protein in a box with at least 1.0–1.2 nm between it and the edge, fill it with water, and add ions to neutralise the system and reach a realistic salt concentration such as 0.15 M NaCl.'},
      {title: 'Minimise and equilibrate', text: 'Energy minimisation removes bad contacts. Then NVT brings the system to temperature with the protein restrained, and NPT settles the density and pressure. Skipping or rushing equilibration is the most common cause of a crashed production run.'},
      {title: 'Run production and watch it', text: 'Start with something short — 10–20 ns — and check it behaves before committing to hundreds of nanoseconds. Save frames often enough to analyse but not so often that you fill your disk.'},
      {title: 'Analyse properly', text: 'RMSD tells you whether the structure has settled, RMSF which parts are flexible, Rg whether it stays compact, and hydrogen-bond and SASA analysis what the interactions are doing. Always fix periodic boundary conditions before you analyse anything.'},
      {title: 'Repeat before you conclude', text: 'One trajectory is one sample. Run at least three independent replicas with different starting velocities before claiming a difference between two systems.'},
    ],
    software: [
      {name: 'GROMACS', url: 'https://www.gromacs.org/', tag: 'MD engine', text: 'Free, fast and GPU-accelerated. The default choice for biomolecular MD, with the largest set of tutorials.'},
      {name: 'VMD', url: 'https://www.ks.uiuc.edu/Research/vmd/', tag: 'Visualisation', text: 'Plays trajectories, renders movies and does analysis the GROMACS tools do not. Free for academic use.'},
      {name: 'CHARMM-GUI', url: 'https://www.charmm-gui.org/', tag: 'System setup', text: 'A web service that builds complete systems — including membranes and glycans — and writes the input files for you. Free with registration.'},
      {name: 'PyMOL', url: 'https://pymol.org/', tag: 'Visualisation', text: 'Structure inspection and publication figures from your starting and final frames.'},
      {name: 'MDAnalysis', url: 'https://www.mdanalysis.org/', tag: 'Python analysis', text: 'Reads GROMACS, AMBER and NAMD trajectories into Python so you can write your own analysis.'},
      {name: 'Grace (xmgrace)', url: 'https://plasma-gate.weizmann.ac.il/Grace/', tag: 'Plotting', text: 'The program GROMACS .xvg files are written for. Most people now plot them in Python instead.'},
      {name: 'NAMD', url: 'https://www.ks.uiuc.edu/Research/namd/', tag: 'Alternative engine', text: 'Free for academic use, scales well on large clusters, and pairs naturally with VMD.'},
    ],
    planned: [
      {name: 'GROMACS .mdp file generator', text: 'Minimisation, NVT, NPT and production files with the right coupling, constraints and cut-offs, and version notes for recent GROMACS releases.'},
      {name: 'Box, water and ion calculator', text: 'Box type and distance to volume, water count, and the ions needed to neutralise your system and hit a target salt concentration.'},
      {name: 'GROMACS error explainer', text: 'LINCS warnings, "residue not found in topology database", "number of coordinates does not match" and the rest, with the real cause of each.'},
      {name: '.xvg plotter', text: 'Drop an RMSD, RMSF, Rg or energy file and get a clean chart with running averages, ready to download as PNG or CSV.'},
      {name: 'Command chain builder', text: 'The whole pdb2gmx to mdrun sequence with your file names filled in, and an explanation of what each step does.'},
      {name: 'Simulation time estimator', text: 'System size, run length and hardware to an estimate of wall-clock time, plus a cluster job script.'},
    ],
    faq: [
      {q: 'Is GROMACS free?', a: 'Yes. GROMACS is free and open source under the LGPL, for academic and commercial use alike. It runs on Linux, macOS and Windows (through WSL), and uses NVIDIA, AMD and Intel GPUs.'},
      {q: 'How long should an MD simulation be?', a: 'It depends entirely on what you are asking. Checking whether a docked pose is stable can take 50–100 ns; side-chain rearrangements need hundreds of nanoseconds; large conformational changes or folding need microseconds or enhanced sampling. Run three independent replicas rather than one long trajectory when you can.'},
      {q: 'What computer do I need for molecular dynamics?', a: 'A desktop with a recent NVIDIA GPU will run a typical 50,000-atom protein-in-water system at roughly 50–150 ns per day, which is enough for most student projects. Larger systems or microsecond simulations need a cluster. GROMACS runs on CPU alone, but roughly ten times slower.'},
      {q: 'What does a LINCS warning mean?', a: 'LINCS warnings mean the constraint algorithm could not keep bond lengths fixed, usually because atoms are moving far too fast. The underlying cause is nearly always a bad starting structure, incomplete minimisation or equilibration, an overlapping atom, or a time step that is too large for the constraints you set.'},
      {q: 'Do I need to run docking before MD?', a: 'Only if you need a starting pose for a ligand. Docking gives you a plausible bound structure; MD then tests whether it is stable and shows how the protein responds. Many studies pair the two, and it is a strong combination for a paper.'},
      {q: 'Can I run GROMACS on Windows?', a: 'Yes, through the Windows Subsystem for Linux (WSL2), which is how most Windows users run it, including GPU acceleration. A native Windows build exists but is harder to set up and less commonly used.'},
    ],
  },
}

export const BIOINFORMATICS: GuideHub = {
  base: '/tools/bioinformatics',
  name: 'Bioinformatics',
  title: 'Bioinformatics tools and guide',
  seoTitle: 'Free Bioinformatics Tools and Beginner Guide',
  lead: 'A starting point for sequence analysis: how to read FASTA and FASTQ, run and interpret BLAST, align sequences, build a phylogenetic tree, and which free software and databases to learn first.',
  about: {name: 'NCBI', url: 'https://www.ncbi.nlm.nih.gov/'},
  keywords: 'bioinformatics, FASTA, BLAST, sequence alignment, genomics',
  subCategory: 'Bioinformatics',
  card: {text: 'Sequence conversion and translation, FASTA and FASTQ utilities, BLAST parsing and structure checks.', icon: 'list'},
  guide: {
    intro: [
      'Bioinformatics is the analysis of biological sequence and structure data — DNA, RNA, proteins and genomes — with computational methods. In practice it is a small set of skills used over and over: handling sequence files, searching databases, aligning sequences, and interpreting what the alignment means.',
      'Almost everything in this field is free and open. The hard part is not access, it is knowing which tool answers which question, and what the output actually means.',
    ],
    path: [
      {title: 'Get comfortable with sequence formats', text: 'FASTA for sequences, FASTQ for reads with quality scores, GenBank for annotated records, GFF and BED for features, VCF for variants. Almost every error in a bioinformatics pipeline is a format or header problem.'},
      {title: 'Learn the command line', text: 'Bash, file redirection, grep, awk and pipes will save you more time than any single program. Most bioinformatics software has no interface at all.'},
      {title: 'Master BLAST', text: 'Understand E-value, bit score, identity and query coverage, and when to use blastn, blastp, blastx and tblastn. Knowing that a low E-value is not the same as biological relevance is half the job.'},
      {title: 'Learn alignment', text: 'Pairwise alignment for two sequences, multiple alignment (MAFFT, MUSCLE, Clustal Omega) for families. Look at your alignment before you build anything on top of it.'},
      {title: 'Build a phylogenetic tree', text: 'From a trimmed multiple alignment, choose a substitution model, build the tree with IQ-TREE or MEGA, and get bootstrap support. A tree without support values says nothing.'},
      {title: 'Pick up Python or R', text: 'Biopython for sequences, pandas for tables, Bioconductor for expression data. Once your analysis needs doing twice, it needs scripting.'},
      {title: 'Work with structures', text: 'Read a PDB file, check resolution and missing residues, find binding sites, and predict a structure with AlphaFold when no experimental one exists.'},
      {title: 'Make your work reproducible', text: 'Record software versions, keep your commands in a script, and use conda environments. Reviewers increasingly ask, and your future self will too.'},
    ],
    software: [
      {name: 'NCBI BLAST', url: 'https://blast.ncbi.nlm.nih.gov/', tag: 'Database search', text: 'The sequence search everyone starts with, free on the web and as a local command-line tool.'},
      {name: 'Biopython', url: 'https://biopython.org/', tag: 'Python library', text: 'Parses every common format, talks to NCBI, and handles sequences, alignments and structures.'},
      {name: 'MAFFT', url: 'https://mafft.cbrc.jp/alignment/software/', tag: 'Alignment', text: 'Fast and accurate multiple sequence alignment, free, with a web server if you do not want to install it.'},
      {name: 'IQ-TREE', url: 'http://www.iqtree.org/', tag: 'Phylogenetics', text: 'Maximum-likelihood trees with automatic model selection and fast bootstrap support.'},
      {name: 'MEGA', url: 'https://www.megasoftware.net/', tag: 'Phylogenetics', text: 'A free graphical program for alignment and tree building — the gentlest way in if the command line is new to you.'},
      {name: 'UniProt', url: 'https://www.uniprot.org/', tag: 'Database', text: 'Curated protein sequences and annotation: function, domains, modifications and cross-references.'},
      {name: 'AlphaFold DB', url: 'https://alphafold.ebi.ac.uk/', tag: 'Structures', text: 'Predicted structures for nearly every known protein, free to download, with per-residue confidence scores.'},
      {name: 'Galaxy', url: 'https://usegalaxy.org/', tag: 'Workflows', text: 'Run real pipelines through a browser with no installation and no command line. Good for learning and for teaching.'},
    ],
    planned: [
      {name: 'Sequence toolkit', text: 'Reverse complement, transcription, six-frame translation, GC content, melting temperature and ORF finding in one place.'},
      {name: 'FASTA and FASTQ utilities', text: 'Validate, rewrap, rename headers, split, merge, deduplicate and subset by ID, plus read-length and quality summaries.'},
      {name: 'PDB structure inspector', text: 'Chains, ligands, missing atoms, gaps and resolution — the "is this file usable" check before docking or MD.'},
      {name: 'BLAST result parser', text: 'Turn tabular or text BLAST output into a sortable table with identity and coverage filters and a CSV export.'},
      {name: 'Primer designer and checker', text: 'Melting temperature, GC clamp, hairpins, self-dimers and amplicon size from a template sequence.'},
      {name: 'Alignment viewer', text: 'Paste an alignment and see it coloured by residue property, with a consensus and an identity matrix.'},
    ],
    faq: [
      {q: 'What is bioinformatics in simple terms?', a: 'Bioinformatics uses computers to make sense of biological data, mainly DNA, RNA and protein sequences and structures. Typical questions are: what is this unknown sequence, how are these organisms related, which genes changed between two conditions, and what does this protein look like.'},
      {q: 'Do I need to learn programming for bioinformatics?', a: 'For basic work — a BLAST search, an alignment, a tree in MEGA — no. For anything repeated or anything involving sequencing data, yes. Start with the Unix command line, then Python with Biopython, and add R if you work with gene expression.'},
      {q: 'What does the E-value in BLAST mean?', a: 'The E-value is the number of hits of at least that score you would expect by chance in a database of that size. Smaller means more significant: below 1e-5 is usually treated as a real match, and below 1e-50 as a very strong one. A good E-value with 20% query coverage still may not mean the proteins share a function.'},
      {q: 'Which free bioinformatics software should I learn first?', a: 'BLAST for searching, MAFFT or Clustal Omega for alignment, MEGA or IQ-TREE for trees, and Biopython for anything you need to automate. All are free, and all are standard enough that published methods sections will assume them.'},
      {q: 'Can I do bioinformatics without a powerful computer?', a: 'Most sequence-level work runs fine on an ordinary laptop, and web servers such as NCBI, EBI and Galaxy do the heavy lifting for free. Genome assembly, large read mapping and structure prediction need far more memory, but Galaxy and free cloud notebooks cover a lot of that.'},
    ],
  },
}

export const DATA_ANALYSIS: GuideHub = {
  base: '/tools/data-analysis',
  name: 'Research data analysis',
  title: 'Research data analysis tools and statistics guide',
  seoTitle: 'Research Data Analysis Tools and Statistics Guide for Scientists',
  lead: 'Which statistical test to use and why, how to fit a curve, how to report error and uncertainty, and how to make a figure a journal will accept — with the free software to do all of it.',
  about: {name: 'R Project for Statistical Computing', url: 'https://www.r-project.org/'},
  keywords: 'data analysis, statistics, t-test, ANOVA, curve fitting, error bars',
  subCategory: 'Research statistics',
  card: {text: 'Choosing a statistical test, t-tests and ANOVA, curve fitting, error propagation and publication charts.', icon: 'grid'},
  guide: {
    intro: [
      'Most research data analysis comes down to a handful of decisions: is the difference I see real, how well does my model fit, how certain am I, and how do I show it. Getting those four right matters more than knowing any particular software.',
      'This hub is for the experimental scientist with a results table and a deadline, not for statisticians. The emphasis is on choosing correctly and reporting honestly.',
    ],
    path: [
      {title: 'Know your data type first', text: 'Continuous, count, proportion or categorical; paired or independent; one group, two, or many. Every test choice follows from these, and getting them wrong is the most common statistical error in published papers.'},
      {title: 'Check the assumptions', text: 'Most standard tests assume roughly normal data and similar variances. Check with a Q-Q plot and a Shapiro-Wilk test, and switch to a non-parametric test (Mann-Whitney, Kruskal-Wallis) when they fail rather than hoping nobody notices.'},
      {title: 'Choose the right test', text: 'Two independent groups: t-test. Two paired measurements: paired t-test. Three or more groups: ANOVA with a post-hoc test. Two factors: two-way ANOVA. Relationship between variables: correlation or regression.'},
      {title: 'Report effect size, not just p', text: 'A p-value tells you whether an effect exists, not whether it matters. Report Cohen\'s d, eta-squared or a confidence interval alongside it. Journals increasingly insist.'},
      {title: 'Fit curves correctly', text: 'Use the model the chemistry or biology implies — Michaelis-Menten, four-parameter logistic for dose-response, exponential for decay — report parameter standard errors, and look at the residual plot, not only R².'},
      {title: 'Handle uncertainty', text: 'Propagate measurement error through your calculations, round to a sensible number of significant figures, and be explicit about whether your error bars are SD, SEM or a confidence interval.'},
      {title: 'Plan sample size in advance', text: 'A power calculation before the experiment tells you how many replicates you need. Doing it afterwards to explain a null result is not the same thing.'},
      {title: 'Make the figure readable', text: 'Show the individual data points when n is small, label axes with units, pick a colourblind-safe palette, and export vector graphics at the journal\'s required resolution.'},
    ],
    software: [
      {name: 'R', url: 'https://www.r-project.org/', tag: 'Statistics', text: 'Free, the standard in many fields, and able to do any analysis you will ever need. Steeper to learn than a spreadsheet, far more capable.'},
      {name: 'RStudio / Posit', url: 'https://posit.co/download/rstudio-desktop/', tag: 'Environment', text: 'The interface that makes R usable, with a free desktop version.'},
      {name: 'Python with SciPy', url: 'https://scipy.org/', tag: 'Statistics', text: 'scipy.stats, statsmodels and pandas cover almost everything, and fit naturally if you already script your analysis.'},
      {name: 'JASP', url: 'https://jasp-stats.org/', tag: 'Point and click', text: 'A free, friendly alternative to SPSS with both classical and Bayesian tests, and output you can paste into a paper.'},
      {name: 'jamovi', url: 'https://www.jamovi.org/', tag: 'Point and click', text: 'Free and spreadsheet-like, built on R, good for teaching and for anyone avoiding code.'},
      {name: 'Matplotlib and seaborn', url: 'https://matplotlib.org/', tag: 'Figures', text: 'Publication-quality charts from Python, with full control over every element.'},
      {name: 'Inkscape', url: 'https://inkscape.org/', tag: 'Figures', text: 'Free vector editor for assembling multi-panel figures and fixing labels without rasterising anything.'},
      {name: 'G*Power', url: 'https://www.psychologie.hhu.de/arbeitsgruppen/allgemeine-psychologie-und-arbeitspsychologie/gpower', tag: 'Power analysis', text: 'The free standard for sample-size and power calculations across the common test types.'},
    ],
    planned: [
      {name: 'Statistical test chooser', text: 'Answer a few questions about your design and data, and get the right test, its assumptions, and the sentence to write in your methods.'},
      {name: 't-test and ANOVA calculator', text: 'Paste your columns and get means, SD, SEM, the test statistic, p, degrees of freedom, effect size and post-hoc comparisons with a chart.'},
      {name: 'Curve fitting', text: 'Linear, polynomial, exponential, Michaelis-Menten and four-parameter dose-response fits with parameter errors and residual plots.'},
      {name: 'Error propagation calculator', text: 'Enter an expression and your measured values with uncertainties, and get the propagated result, correctly rounded, with the working shown.'},
      {name: 'Outlier and normality checker', text: 'Grubbs and Dixon Q tests, Shapiro-Wilk, Q-Q plots and box plots, so you can justify every point you exclude.'},
      {name: 'Publication chart maker', text: 'Paste a table and get a clean bar, scatter or box plot with proper error bars, downloadable as PNG or SVG.'},
    ],
    faq: [
      {q: 'Which statistical test should I use?', a: 'It depends on three things: how many groups you are comparing, whether the measurements are paired, and whether the data are roughly normal. Two independent normal groups need an unpaired t-test; two paired measurements a paired t-test; three or more groups a one-way ANOVA with a post-hoc test; and non-normal data their non-parametric equivalents (Mann-Whitney, Wilcoxon, Kruskal-Wallis).'},
      {q: 'Should my error bars be SD or SEM?', a: 'Standard deviation describes how spread out your data are; standard error describes how precisely you have estimated the mean. Use SD when you want to show variability in the sample, SEM or a 95% confidence interval when you want to show the precision of the mean. Whichever you choose, say so in the figure legend — leaving it out is a common reviewer complaint.'},
      {q: 'What does p < 0.05 actually mean?', a: 'It means that if there were truly no effect, you would see a difference this large or larger less than 5% of the time. It does not tell you the effect is large, important or reproducible, and it is not the probability that your hypothesis is true. Always report an effect size and a confidence interval alongside it.'},
      {q: 'What is the best free alternative to GraphPad Prism?', a: 'For point-and-click analysis, JASP and jamovi are the closest free equivalents and produce publication-ready output. For full control, R with ggplot2 or Python with seaborn will do everything Prism does and more, at the cost of a steeper start.'},
      {q: 'How many replicates do I need?', a: 'Enough to detect the effect size you care about at your chosen significance level and power — typically 80%. A power calculation in G*Power before you start will give you the number. Three replicates is a convention, not a justification, and is often underpowered for small effects.'},
    ],
  },
}

export const ML: GuideHub = {
  base: '/tools/machine-learning',
  name: 'Machine learning for science',
  title: 'Machine learning tools and guide for researchers',
  seoTitle: 'Machine Learning for Scientists – Tools and Beginner Guide',
  lead: 'Machine learning for research data, not for tech demos: which model suits a small scientific dataset, how to split and validate it honestly, which metrics to report, and how to avoid the leakage that makes results look too good.',
  about: {name: 'scikit-learn', url: 'https://scikit-learn.org/'},
  keywords: 'machine learning, scientific data, model validation, QSAR, cross-validation',
  subCategory: 'Scientific machine learning',
  card: {text: 'Model metrics, honest train and test splits, cross-validation planning and molecular descriptors.', icon: 'layers'},
  guide: {
    intro: [
      'Machine learning has become ordinary in research — predicting properties from structures, classifying images, finding patterns in spectra. What makes scientific machine learning different is the data: small, expensive, correlated, and easy to leak between training and test sets without noticing.',
      'This hub focuses on doing it honestly. A model with an R² of 0.95 that fell for a bad split is worse than no model, because you will believe it.',
    ],
    path: [
      {title: 'Decide whether you need it', text: 'With fifty samples and three variables, a regression and a scatter plot will serve you better than a neural network. Machine learning earns its place when the relationship is genuinely non-linear or high-dimensional.'},
      {title: 'Learn Python and scikit-learn', text: 'pandas for the table, scikit-learn for the models, matplotlib for the plots. This combination covers the overwhelming majority of scientific machine learning.'},
      {title: 'Split the data before you touch it', text: 'Hold out a test set first and do not look at it again. Scale, select features and tune hyperparameters inside the training set only — doing any of it beforehand leaks the answer and inflates your score.'},
      {title: 'Split it the right way', text: 'Random splits are wrong for correlated data. Use scaffold or cluster splits for molecules, subject-wise splits for patients, and time-based splits for anything sequential. This single choice explains most irreproducible results in the field.'},
      {title: 'Start simple', text: 'Ridge or lasso regression, then random forest or gradient boosting. Simple models are interpretable, hard to overfit, and on small scientific datasets usually beat deep learning anyway.'},
      {title: 'Validate with cross-validation', text: 'K-fold on the training set to compare models, nested cross-validation when you are also tuning hyperparameters. Report the spread across folds, not just the mean.'},
      {title: 'Report the right metrics', text: 'Accuracy is misleading on imbalanced data — use MCC, balanced accuracy or the precision-recall curve. For regression report RMSE and MAE in real units alongside R², and compare against a trivial baseline.'},
      {title: 'Check what the model learned', text: 'Feature importance, SHAP values and partial dependence tell you whether the model found chemistry or found an artefact. If the most important feature is sample index or batch number, you have a problem.'},
    ],
    software: [
      {name: 'scikit-learn', url: 'https://scikit-learn.org/', tag: 'Core library', text: 'Free and the right default for scientific data: regression, classification, clustering, cross-validation and metrics with one consistent interface.'},
      {name: 'Google Colab', url: 'https://colab.research.google.com/', tag: 'Environment', text: 'Run Python notebooks in a browser with a free GPU, nothing to install. The easiest place to start.'},
      {name: 'pandas', url: 'https://pandas.pydata.org/', tag: 'Data handling', text: 'Loads, cleans and reshapes your results table before any model sees it.'},
      {name: 'RDKit', url: 'https://www.rdkit.org/', tag: 'Chemistry', text: 'Free cheminformatics: molecular descriptors, fingerprints and scaffold splits for QSAR and property prediction.'},
      {name: 'PyTorch', url: 'https://pytorch.org/', tag: 'Deep learning', text: 'For images, spectra, graphs and sequences, once you genuinely have the data to justify it.'},
      {name: 'XGBoost / LightGBM', url: 'https://xgboost.readthedocs.io/', tag: 'Tabular models', text: 'Gradient boosting that routinely beats deep learning on tabular scientific data.'},
      {name: 'SHAP', url: 'https://shap.readthedocs.io/', tag: 'Interpretation', text: 'Explains what drove each prediction, which is usually what a reviewer wants to see.'},
      {name: 'Optuna', url: 'https://optuna.org/', tag: 'Tuning', text: 'Hyperparameter search that is far more efficient than a grid, and easy to wrap around scikit-learn.'},
    ],
    planned: [
      {name: 'Model metric calculator', text: 'Paste true and predicted values for accuracy, precision, recall, F1, MCC, ROC-AUC and a confusion matrix, or R², RMSE and MAE for regression.'},
      {name: 'Train and test splitter', text: 'Random, stratified, scaffold, cluster and time-based splits, with an explanation of why a random split inflates scores on molecular data.'},
      {name: 'Model chooser for small data', text: 'A guide to what actually works when you have fewer than a hundred samples or more features than samples.'},
      {name: 'Descriptor calculator', text: 'Molecular weight, logP, TPSA, counts and fingerprints from SMILES, exported as a CSV ready for scikit-learn.'},
      {name: 'Overfitting diagnostic', text: 'Paste training and validation scores and get a learning curve with a plain-language verdict on what is going wrong.'},
      {name: 'Cross-validation planner', text: 'K-fold, leave-one-out or nested, with the leakage traps spelled out for spectra, images and molecules.'},
    ],
    faq: [
      {q: 'How much data do I need for machine learning?', a: 'There is no fixed number, but a useful guide is at least ten samples per feature for classical models. With fewer than about fifty samples, use regularised regression with cross-validation and treat the result as exploratory. Deep learning generally needs thousands of samples unless you are fine-tuning a pretrained model.'},
      {q: 'Why is my model perfect on training data and useless on new data?', a: 'That is overfitting: the model memorised the training set instead of learning a general pattern. Common causes are too many features for too few samples, hyperparameters tuned on the test set, and data leakage from scaling or feature selection applied before the split. Use cross-validation, simplify the model and check your splitting order.'},
      {q: 'What is data leakage?', a: 'Leakage is any information from the test set influencing training. It happens when you normalise the whole dataset before splitting, select features using all the data, split correlated samples randomly so near-duplicates land on both sides, or tune on the test set. It produces impressive scores that collapse on genuinely new data.'},
      {q: 'Should I use deep learning for my research data?', a: 'Usually not, at least not first. On tabular scientific data of the size most labs produce, gradient boosting and regularised regression typically match or beat neural networks while being faster and interpretable. Deep learning earns its place with images, spectra, graphs or sequences, and with thousands of samples.'},
      {q: 'Which metric should I report?', a: 'For balanced classification, accuracy with a confusion matrix. For imbalanced classification, MCC, balanced accuracy or the precision-recall curve, never accuracy alone. For regression, RMSE and MAE in the units of your measurement alongside R², and always compare against a trivial baseline such as predicting the mean.'},
    ],
  },
}

export const guideHubs = {
  'molecular-docking': DOCKING,
  'molecular-dynamics': MD,
  bioinformatics: BIOINFORMATICS,
  'data-analysis': DATA_ANALYSIS,
  'machine-learning': ML,
}
