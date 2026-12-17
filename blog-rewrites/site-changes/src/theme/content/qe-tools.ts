// Free research tools (/tools/): the hub's text and every Quantum ESPRESSO tool's page text, its
// how-to steps and questions (shown on the page and given to search engines as structured data).
// The tools themselves: src/theme/tools/qe/. Courses and the community promoted beside them: `promo`.

export interface QeTool {
  slug: string
  name: string
  seoTitle: string
  description: string
  group: 'build' | 'analyze' | 'workflow'
  icon: string
  lead: string
  steps: string[]
  faq: {q: string; a: string}[]
  related: string[]
}

export const toolsHub = {
  eyebrow: 'Free tools for researchers',
  title: 'Free research tools by Scidart Academy',
  lead: 'Browser-based calculators, generators and plotters for researchers. Free, no sign-up, and your files never leave your computer.',
  qeTitle: 'Quantum ESPRESSO tools',
  qeLead: 'Seventeen tools for every step of a Quantum ESPRESSO (pw.x) project: build inputs, choose pseudopotentials and k-points, fix errors, and plot bands, DOS and equations of state.',
  groups: {
    build: 'Build your inputs',
    analyze: 'Analyse your results',
    workflow: 'Plan and run',
  },
  privacy: 'Everything runs in your browser. Nothing you paste or upload is sent to a server.',
  /** The main /tools hub: one card per niche (src/theme/screens/tools/ToolLayout.jsx). */
  collectionsTitle: 'Choose your field',
  /** The main hub's gallery: a field list on the left, every tool searchable on the right. */
  allLabel: 'All tools',
  searchLabel: 'Search every tool',
  searchPlaceholder: 'Search every tool \u2014 try "NMR", "k-points", "RMSD"',
  galleryTitle: 'Every free tool',
  shortTitle: 'Free research tools',
  countLabel: 'free tools, all in your browser',
  emptyText: 'Nothing matches that. Try a shorter word, or pick a field on the left.',
  clearLabel: 'Clear the search',
  openHubText: 'Open the full hub',
  guideLabel: 'Guide',
}

/** What the tool pages promote, on the right. */
export const promo = {
  course: {
    slug: 'beginners-guide-to-materials-modeling-using-quantum-espresso',
    title: 'Beginners Guide to Materials Modeling using Quantum Espresso',
    cover: 'https://ezycourse-2-public-files-pull-zone.b-cdn.net/01a21f1e-b1e6-7a21-8f12-47cda48d8598/images/d2112c54979014ad1ddd46c9acedfbff.png?width=640',
    eyebrow: 'Learn Quantum ESPRESSO',
    pitch: 'A hands-on DFT course for beginners: the whole Quantum ESPRESSO workflow, from setup to band structures.',
    points: ['Set up your computational environment', 'SCF input and output explained (bulk Si)', 'Cutoff convergence, relax and vc-relax', 'Smearing, k-points, DOS and band structures', 'Spin-polarised Ni: PDOS and magnetisation'],
    cta: 'View the course',
  },
  advanced: {
    slug: 'advanced-quantum-espresso-online-workshop',
    title: 'Advanced Quantum Espresso Online Workshop',
    cover: 'https://ezycourse-2-public-files-pull-zone.b-cdn.net/01a21f1e-b1e6-7a21-8f12-47cda48d8598/images/1d9c9b8954e613f29b19b2e4ed1a6d21.webp?width=640',
    cta: 'Next step: the advanced workshop',
  },
  community: {
    href: '/community/quantum-espresso-2025',
    title: 'Quantum ESPRESSO community',
    text: 'Stuck on an error or a result? Ask researchers who run QE every day.',
    cta: 'Join the community',
  },
}

const CRS = 'the Scidart course Beginners Guide to Materials Modeling using Quantum Espresso'

export const qeTools: QeTool[] = [
  {
    slug: 'input-generator',
    name: 'Quantum ESPRESSO input file generator',
    seoTitle: 'Quantum ESPRESSO Input File Generator (pw.x) – Free Online',
    description: 'Generate a ready-to-run pw.x input for scf, relax, vc-relax, nscf or bands from a CIF, POSCAR or XYZ, with SSSP pseudopotentials, cutoffs and k-points set for you.',
    group: 'build', icon: 'file',
    lead: 'Paste a structure, pick the calculation, and get a complete pw.x input with SSSP pseudopotentials, cutoffs, smearing and a k-point grid chosen for you, each line explained.',
    steps: ['Paste a CIF, POSCAR, XYZ or existing QE input, or pick an example.', 'Choose the calculation (scf, relax, vc-relax, nscf or bands), metal or insulator, and spin.', 'Check the suggested cutoffs and k-point grid, and change them if you need to.', 'Copy or download the input and run it with pw.x.'],
    faq: [
      {q: 'How do I create an input file for Quantum ESPRESSO?', a: 'A pw.x input has three namelists (&CONTROL, &SYSTEM, &ELECTRONS, plus &IONS and &CELL for relaxations) and the cards ATOMIC_SPECIES, CELL_PARAMETERS, ATOMIC_POSITIONS and K_POINTS. This generator writes all of them from your structure file, using ibrav = 0 with the cell in ångström so any crystal works.'},
      {q: 'Which ecutwfc and ecutrho should I use?', a: 'Start from the SSSP recommendation for the element with the highest cutoff in your system: the generator takes it automatically. For production results, run a convergence test (see the convergence test planner) until the total energy changes by less than about 1 meV per atom.'},
      {q: 'What is the difference between relax and vc-relax?', a: 'relax moves the atoms in a fixed cell. vc-relax also changes the cell shape and volume to remove stress, so use it to find the equilibrium lattice; it needs the &CELL namelist and a higher ecutrho for accurate stress.'},
      {q: 'Should I use smearing?', a: 'Use smearing (occupations = smearing, Marzari–Vanderbilt, about 0.01–0.02 Ry) for metals and for systems you are unsure about. For clear insulators and semiconductors, fixed occupations are fine and slightly faster.'},
    ],
    related: ['structure-converter', 'pseudopotential-finder', 'k-point-calculator'],
  },
  {
    slug: 'structure-converter',
    name: 'CIF, POSCAR and XYZ to Quantum ESPRESSO converter',
    seoTitle: 'CIF to Quantum ESPRESSO Converter (POSCAR, XYZ) – Free Online',
    description: 'Convert CIF, POSCAR or XYZ files into Quantum ESPRESSO CELL_PARAMETERS and ATOMIC_POSITIONS, or a QE input back to POSCAR, XYZ or CIF. Symmetry is expanded automatically.',
    group: 'build', icon: 'layers',
    lead: 'Turn a CIF, POSCAR or XYZ into the cards pw.x needs, or convert a QE input back to POSCAR, extended XYZ or CIF. Symmetry operations in a CIF are applied to give the full cell.',
    steps: ['Paste or upload the structure file.', 'Pick the output: QE cards, POSCAR, XYZ or CIF.', 'Check the atom count, formula and shortest distance.', 'Copy or download the result.'],
    faq: [
      {q: 'How do I convert a CIF file to a Quantum ESPRESSO input?', a: 'Read the cell lengths and angles into CELL_PARAMETERS (with ibrav = 0), apply the CIF symmetry operations to the listed sites to get every atom, and write them as ATOMIC_POSITIONS crystal. This tool does all of it and adds ATOMIC_SPECIES with SSSP pseudopotentials.'},
      {q: 'Why does my converted cell have more atoms than the CIF lists?', a: 'A CIF usually lists only the symmetry-unique sites. The full conventional cell is made by applying all the symmetry operations, so an 8-atom diamond cell comes from 1 or 2 listed sites. For a smaller primitive cell, use a POSCAR of the primitive cell instead.'},
      {q: 'Does it handle partial occupancies?', a: 'No. DFT needs an ordered structure: sites with partial occupancy are kept as full and a warning is shown. Build an ordered supercell (for example with a special quasirandom structure) first.'},
    ],
    related: ['input-generator', 'ibrav-explorer', 'k-point-calculator'],
  },
  {
    slug: 'k-point-calculator',
    name: 'K-point grid calculator',
    seoTitle: 'K-Point Mesh Calculator for Quantum ESPRESSO (Monkhorst–Pack)',
    description: 'Calculate a Monkhorst–Pack k-point grid for Quantum ESPRESSO from your cell and a target k-spacing, with the K_POINTS automatic line, shift advice and k-points per atom.',
    group: 'build', icon: 'grid',
    lead: 'Give a cell and a k-spacing and get the Monkhorst–Pack grid for K_POINTS automatic, the real spacing along each direction, and whether to shift it.',
    steps: ['Paste a structure or enter the lattice parameters.', 'Choose a k-spacing (coarse, normal or fine) or type your own.', 'Read the grid and the K_POINTS line.', 'Use it, then confirm it with a convergence test.'],
    faq: [
      {q: 'How many k-points do I need in Quantum ESPRESSO?', a: 'Enough that the total energy and the property you care about stop changing. A k-spacing of about 0.25 Å⁻¹ (2π included) is a sensible start for semiconductors; metals usually need 0.15 Å⁻¹ or finer plus smearing. Always confirm with a convergence test.'},
      {q: 'What does "4 4 4 1 1 1" mean in K_POINTS automatic?', a: 'The first three numbers are the divisions along each reciprocal vector; the last three shift the grid by half a step (1) or not (0). Unshifted grids include Γ.'},
      {q: 'Should I shift the k-point grid?', a: 'A shifted grid often converges faster for cubic cells. Do not shift hexagonal cells along a and b (it breaks the symmetry), and keep Γ (no shift) for nscf runs used for DOS or when you need the Γ point.'},
    ],
    related: ['input-generator', 'k-path-generator', 'convergence-planner'],
  },
  {
    slug: 'pseudopotential-finder',
    name: 'SSSP pseudopotential and cutoff finder',
    seoTitle: 'Quantum ESPRESSO Pseudopotential Finder – SSSP Cutoffs (ecutwfc, ecutrho)',
    description: 'Find the recommended SSSP pseudopotential and ecutwfc/ecutrho cutoffs for every element (SSSP 1.3 efficiency and precision), and the cutoffs for your whole system.',
    group: 'build', icon: 'target',
    lead: 'Click elements on the periodic table to see the SSSP 1.3 (PBE) pseudopotential file and recommended cutoffs. Select several to get the cutoffs your whole system needs.',
    steps: ['Choose SSSP efficiency or precision.', 'Click the elements in your material.', 'Read the pseudopotential files and the system cutoffs (the highest of them).', 'Copy the ATOMIC_SPECIES card and the cutoffs into your input.'],
    faq: [
      {q: 'Which pseudopotential should I use in Quantum ESPRESSO?', a: 'For PBE calculations the Standard Solid-State Pseudopotentials (SSSP) are a well-tested default: each element\'s pseudopotential was chosen for accuracy and efficiency, with verified cutoffs. Use the efficiency set for most work and the precision set when you need tighter accuracy.'},
      {q: 'How do I choose ecutwfc and ecutrho for several elements?', a: 'Take the highest recommended ecutwfc and the highest ecutrho of all the elements in your system. Ultrasoft and PAW pseudopotentials need ecutrho of about 8–12 × ecutwfc; norm-conserving ones need 4 ×.'},
      {q: 'Where do I download the SSSP pseudopotentials?', a: 'From the SSSP page on Materials Cloud (materialscloud.org/discover/sssp). Put the .upf files in the folder you set as pseudo_dir.'},
    ],
    related: ['input-generator', 'convergence-planner', 'error-explainer'],
  },
  {
    slug: 'error-explainer',
    name: 'Quantum ESPRESSO error explainer',
    seoTitle: 'Quantum ESPRESSO Errors Explained – Causes and Fixes',
    description: 'Fix common Quantum ESPRESSO errors: S matrix not positive definite, convergence NOT achieved, cholesky, too many bands not converged, readpp file not found and more.',
    group: 'analyze', icon: 'alert',
    lead: 'Paste the error or the end of your output, or search the list. Each error comes with what it means, the usual causes and the fixes that work.',
    steps: ['Paste your pw.x output or the error line, or search by keyword.', 'Read the matching errors with their causes.', 'Apply the fixes in order, simplest first.', 'Still stuck? Ask in the Quantum ESPRESSO community.'],
    faq: [
      {q: 'What does "S matrix not positive definite" mean?', a: 'The overlap matrix in the diagonalisation is not positive definite, usually because atoms are too close (a broken structure or wrong units), the pseudopotential has ghost states, or the run is diverging. Check distances first, then try diagonalization = \'cg\', a lower mixing_beta, or another pseudopotential.'},
      {q: 'How do I fix "convergence NOT achieved" in Quantum ESPRESSO?', a: 'Lower mixing_beta (0.3 or 0.1), use smearing for metals, increase electron_maxstep, use mixing_mode = \'local-TF\' for slabs and surfaces, and check magnetic settings. Check the structure is sensible first.'},
      {q: 'Is "eigenvalues not converged" a problem?', a: 'A few unconverged eigenvalues in early SCF steps are usually harmless. If it keeps happening, switch to diagonalization = \'cg\' or \'ppcg\' and check the structure.'},
    ],
    related: ['output-analyzer', 'input-generator', 'job-script-generator'],
  },
  {
    slug: 'unit-converter',
    name: 'Quantum ESPRESSO unit converter',
    seoTitle: 'Rydberg to eV Converter – Ry, Hartree, Bohr, Å, kbar, GPa',
    description: 'Convert the units Quantum ESPRESSO uses: Rydberg, Hartree, eV, kJ/mol and cm⁻¹; bohr and Å; kbar, GPa and Ry/bohr³; forces in Ry/bohr and eV/Å.',
    group: 'build', icon: 'settings',
    lead: 'Type a value in any unit and see it in all the others. Built for the units pw.x prints: Rydberg, bohr, kbar and Ry/bohr.',
    steps: ['Pick the quantity: energy, length, pressure or force.', 'Type the value in any unit.', 'Read every other unit at once.'],
    faq: [
      {q: 'How many eV is one Rydberg?', a: '1 Ry = 13.605693 eV, and 1 Hartree = 2 Ry = 27.211386 eV (CODATA 2018). Quantum ESPRESSO prints energies in Ry.'},
      {q: 'How do I convert bohr to ångström?', a: '1 bohr = 0.529177 Å, so 1 Å = 1.889726 bohr. celldm(1) in a QE input is the lattice parameter in bohr.'},
      {q: 'What units is the stress in pw.x output?', a: 'The total stress is printed in Ry/bohr³ and in kbar. 1 kbar = 0.1 GPa, and 1 Ry/bohr³ = 14 710.5 GPa.'},
    ],
    related: ['output-analyzer', 'energy-calculators', 'eos-fitter'],
  },
  {
    slug: 'output-analyzer',
    name: 'pw.x output analyzer',
    seoTitle: 'Quantum ESPRESSO Output Analyzer – Energy, SCF Convergence, Forces',
    description: 'Paste a pw.x output to get the total energy, Fermi level, band gap, SCF convergence plot, forces, stress, relaxation steps, timing and warnings, in seconds.',
    group: 'analyze', icon: 'chart',
    lead: 'Paste or upload a pw.x output file. You get the final energy, Fermi level or gap, forces, stress, a plot of SCF convergence and relaxation, the run time and any warnings.',
    steps: ['Paste the output or upload the .out file.', 'Read the summary: energy, Fermi level, forces, stress and time.', 'Check the SCF and relaxation plots for convergence.', 'Look at warnings and open the error explainer if needed.'],
    faq: [
      {q: 'How do I find the total energy in Quantum ESPRESSO output?', a: 'The converged total energy is the line that starts with "!" ("!    total energy  = … Ry"). In a relaxation, the last one is the energy of the final structure.'},
      {q: 'Where is the band gap in pw.x output?', a: 'With fixed occupations pw.x prints "highest occupied, lowest unoccupied level (ev)"; the gap is their difference. With smearing it prints "the Fermi energy is", and you need a band structure or DOS to see the gap.'},
      {q: 'How do I know if my relaxation converged?', a: 'Look for "bfgs converged" and "End of BFGS Geometry Optimization", with the total force below forc_conv_thr. The analyzer plots the energy and force at each step.'},
    ],
    related: ['error-explainer', 'band-structure-plotter', 'unit-converter'],
  },
  {
    slug: 'band-structure-plotter',
    name: 'Band structure plotter',
    seoTitle: 'Quantum ESPRESSO Band Structure Plotter (bands.x .gnu) – Online',
    description: 'Plot Quantum ESPRESSO band structures from the bands.x .dat.gnu file, with high-symmetry labels, Fermi level at zero, band gap detection and SVG/PNG export.',
    group: 'analyze', icon: 'chart',
    lead: 'Upload the .dat.gnu file from bands.x, set the Fermi level, and get a clean band structure with high-symmetry labels, the band gap and an image to download.',
    steps: ['Run pw.x (bands) and bands.x, then upload the .gnu file.', 'Enter the Fermi energy (or VBM) from the scf output.', 'Add high-symmetry labels from the bands.x output.', 'Download the plot as SVG or PNG.'],
    faq: [
      {q: 'How do I plot a band structure from Quantum ESPRESSO?', a: 'Run an scf, then pw.x with calculation = \'bands\' and a K_POINTS crystal_b path, then bands.x. bands.x writes filband.gnu with one block per band; upload it here and set the Fermi level from the scf run.'},
      {q: 'Where do I find the x positions of the high-symmetry points?', a: 'bands.x prints them in its output as "high-symmetry point: … x coordinate". Paste those lines into the labels box and name each point.'},
      {q: 'How is the band gap calculated?', a: 'From the plotted bands: the lowest band energy above the Fermi level minus the highest band energy below it, and whether both are at the same k-point (direct) or not (indirect).'},
    ],
    related: ['k-path-generator', 'dos-pdos-plotter', 'output-analyzer'],
  },
  {
    slug: 'dos-pdos-plotter',
    name: 'DOS and PDOS plotter',
    seoTitle: 'Quantum ESPRESSO DOS and PDOS Plotter (dos.x, projwfc.x) – Online',
    description: 'Plot total DOS from dos.x and projected DOS from projwfc.x, summed by element or orbital (s, p, d, f), with the Fermi level at zero and image export.',
    group: 'analyze', icon: 'chart',
    lead: 'Upload the dos.x output or the projwfc.x pdos files. The tool sums the projections by element or by orbital and plots them with the Fermi level at zero.',
    steps: ['Run nscf, then dos.x or projwfc.x.', 'Upload the .dos file or all the pdos_atm# files (and pdos_tot).', 'Choose to sum by element, orbital or element + orbital.', 'Set the energy window and download the plot.'],
    faq: [
      {q: 'How do I plot PDOS from projwfc.x?', a: 'projwfc.x writes one file per atom and orbital, named like prefix.pdos_atm#1(Si)_wfc#2(p). The second column is the PDOS summed over m. Upload all of them: the tool reads the element and orbital from each name and adds them up.'},
      {q: 'Why is my DOS spiky?', a: 'The nscf k-point grid is too coarse or the broadening (degauss in dos.x, or DeltaE) is too small. Use a denser nscf grid with occupations = \'tetrahedra\' for the smoothest DOS.'},
      {q: 'Where is the Fermi energy for the DOS?', a: 'dos.x writes it in the header of the .dos file ("EFermi = … eV"), and the tool reads it from there. For pdos files, take it from the nscf output.'},
    ],
    related: ['band-structure-plotter', 'output-analyzer', 'k-point-calculator'],
  },
  {
    slug: 'k-path-generator',
    name: 'High-symmetry k-path generator',
    seoTitle: 'Quantum ESPRESSO K-Path Generator – High-Symmetry Points (crystal_b)',
    description: 'Generate a high-symmetry k-point path for Quantum ESPRESSO band structures (K_POINTS crystal_b / tpiba_b) for cubic, fcc, bcc, hexagonal, tetragonal and orthorhombic lattices.',
    group: 'build', icon: 'map-pin',
    lead: 'Pick your lattice and get the standard high-symmetry path, ready to paste as K_POINTS for a pw.x bands run, with the number of points per segment set from a density you choose.',
    steps: ['Choose the Bravais lattice and the ibrav your input uses.', 'Edit the path if you want a different route.', 'Set the k-point density.', 'Paste the K_POINTS card into your bands input.'],
    faq: [
      {q: 'What are the high-symmetry points of an fcc lattice?', a: 'Γ (0,0,0), X (0,1,0), W (½,1,0), K (¾,¾,0), L (½,½,½) and U (¼,1,¼), in units of 2π/a. A standard path is Γ–X–W–K–Γ–L–U–W–L–K.'},
      {q: 'What is the difference between crystal_b and tpiba_b?', a: 'Both give the corners of a path with the number of points to the next corner. crystal_b coordinates are in units of the reciprocal lattice vectors of your cell; tpiba_b ones are Cartesian, in 2π/a. For fcc and bcc this tool uses tpiba_b with ibrav 2 or 3, which avoids basis mistakes.'},
      {q: 'Which path should I use for a low-symmetry crystal?', a: 'Use a tool that analyses your exact structure, such as SeeK-path on Materials Cloud, for monoclinic and triclinic cells. The paths here cover the common higher-symmetry lattices.'},
    ],
    related: ['band-structure-plotter', 'ibrav-explorer', 'phonon-input-helper'],
  },
  {
    slug: 'eos-fitter',
    name: 'Equation of state fitter',
    seoTitle: 'Birch–Murnaghan Equation of State Fitter – Bulk Modulus & Lattice Constant',
    description: 'Fit energy–volume data from Quantum ESPRESSO to the 3rd-order Birch–Murnaghan equation of state: equilibrium volume, lattice constant, bulk modulus B₀ and B′.',
    group: 'analyze', icon: 'chart',
    lead: 'Paste energy against volume or lattice constant from a series of scf runs. The tool fits a third-order Birch–Murnaghan equation of state and gives V₀, a₀, B₀ and B′.',
    steps: ['Run scf at 5–9 lattice constants around equilibrium.', 'Paste the pairs (a or V, energy) and choose the units.', 'Read V₀, a₀, the bulk modulus and B′.', 'Check the fit and residuals on the plot.'],
    faq: [
      {q: 'How do I calculate the bulk modulus with Quantum ESPRESSO?', a: 'Compute the total energy at several volumes around equilibrium (±5 %), then fit an equation of state. B₀ = V d²E/dV² at the minimum. QE has ev.x for this; this tool does the same fit in the browser and plots it.'},
      {q: 'How many points do I need for an equation of state?', a: 'At least 5, ideally 7–9, spread evenly about ±3–6 % in lattice constant around the minimum, all with the same cutoffs and k-points.'},
      {q: 'Why is my bulk modulus wrong?', a: 'Usually from unconverged cutoffs (stress and EOS need higher ecutwfc than energies), points too far from the minimum, or mixing data from different settings.'},
    ],
    related: ['unit-converter', 'convergence-planner', 'output-analyzer'],
  },
  {
    slug: 'ibrav-explorer',
    name: 'ibrav and celldm explorer',
    seoTitle: 'Quantum ESPRESSO ibrav & celldm Explorer – Lattice Vectors Calculator',
    description: 'See the lattice vectors Quantum ESPRESSO builds for each ibrav and celldm, convert to CELL_PARAMETERS, and get a, b, c, α, β, γ and the volume of any cell.',
    group: 'build', icon: 'layers',
    lead: 'Pick an ibrav, enter celldm or A, B, C, and see exactly the vectors pw.x will build, the cell volume, and the matching CELL_PARAMETERS for ibrav = 0. Or paste vectors to get the cell parameters.',
    steps: ['Choose the ibrav.', 'Enter celldm(1) in bohr (or a in Å) and the other parameters it needs.', 'Read the vectors, volume and the ibrav = 0 equivalent.', 'Or paste CELL_PARAMETERS to get a, b, c and the angles.'],
    faq: [
      {q: 'What is ibrav in Quantum ESPRESSO?', a: 'ibrav tells pw.x which Bravais lattice to build from the lattice parameters celldm (or A, B, C, cosAB…). ibrav = 0 means you give the three vectors yourself in CELL_PARAMETERS.'},
      {q: 'What is celldm(1)?', a: 'The lattice parameter a in bohr. celldm(2) and celldm(3) are b/a and c/a, and celldm(4–6) are cosines of the angles, depending on the ibrav.'},
      {q: 'Is ibrav = 0 or a specific ibrav better?', a: 'Both give the same physics. A specific ibrav makes symmetry detection reliable and k-paths easier; ibrav = 0 is simpler when you convert from a CIF or POSCAR.'},
    ],
    related: ['structure-converter', 'k-path-generator', 'unit-converter'],
  },
  {
    slug: 'job-script-generator',
    name: 'HPC job script generator',
    seoTitle: 'Quantum ESPRESSO SLURM / PBS Job Script Generator (pw.x, mpirun)',
    description: 'Generate SLURM or PBS job scripts for pw.x, ph.x and other Quantum ESPRESSO programs, with MPI tasks, OpenMP threads, k-point pools (-nk) and wall time.',
    group: 'workflow', icon: 'settings',
    lead: 'Choose the scheduler, program and resources and get a job script that runs Quantum ESPRESSO with MPI, OpenMP threads and k-point pools set sensibly.',
    steps: ['Choose SLURM or PBS and the QE program.', 'Set nodes, tasks per node, threads and wall time.', 'Set k-point pools (-nk) and the module to load.', 'Download the script and submit it (sbatch or qsub).'],
    faq: [
      {q: 'How do I run Quantum ESPRESSO in parallel?', a: 'Use MPI: mpirun -np N pw.x -nk P -in pw.in > pw.out. N is the number of MPI processes and -nk splits them into P pools over k-points, which scales very well when you have several k-points.'},
      {q: 'How many pools (-nk) should I use?', a: 'A divisor of the number of MPI processes that is not larger than the number of irreducible k-points. Start with one pool per node or per socket, so each pool keeps the FFT inside a node.'},
      {q: 'Should I use OpenMP threads?', a: 'Pure MPI is usually fastest for small and medium systems. Use 2–4 OpenMP threads per MPI process when memory is tight; set OMP_NUM_THREADS to match.'},
    ],
    related: ['convergence-planner', 'error-explainer', 'input-generator'],
  },
  {
    slug: 'convergence-planner',
    name: 'Convergence test planner',
    seoTitle: 'ecutwfc & K-Point Convergence Test for Quantum ESPRESSO – Planner & Plot',
    description: 'Plan cutoff (ecutwfc) and k-point convergence tests for Quantum ESPRESSO: generate the inputs and a bash loop, then paste the energies to see when 1 meV/atom is reached.',
    group: 'workflow', icon: 'target',
    lead: 'Generate a ready bash script that runs a series of ecutwfc or k-point values, then paste the energies to see where your result converges to the threshold you choose.',
    steps: ['Paste your scf input and choose cutoff or k-point test.', 'Set the range and the dual (ecutrho/ecutwfc).', 'Download the script and run it.', 'Paste the energies back to read the converged value.'],
    faq: [
      {q: 'How do I do a convergence test in Quantum ESPRESSO?', a: 'Run scf calculations with increasing ecutwfc (keeping ecutrho/ecutwfc fixed) and the same k-points, and look at the total energy per atom. The cutoff is converged when the change to the next value is below your threshold, often 1 meV/atom. Then do the same with the k-point grid.'},
      {q: 'What threshold should I use?', a: 'About 1 meV/atom for total energies is common. Forces, stress and phonons often need tighter settings, so test the property you will compute.'},
      {q: 'Should I converge ecutwfc or k-points first?', a: 'Test the cutoff at a reasonable k-grid, then the k-grid at the converged cutoff. They are nearly independent, so one pass of each is usually enough.'},
    ],
    related: ['pseudopotential-finder', 'k-point-calculator', 'job-script-generator'],
  },
  {
    slug: 'energy-calculators',
    name: 'Formation, adsorption and surface energy calculator',
    seoTitle: 'Formation, Adsorption & Surface Energy Calculator for DFT (Quantum ESPRESSO)',
    description: 'Calculate formation energy per atom, adsorption energy, surface energy (J/m²), cohesive and vacancy formation energy from Quantum ESPRESSO total energies.',
    group: 'analyze', icon: 'coin',
    lead: 'Enter the total energies from your runs and get formation, adsorption, surface, cohesive and vacancy formation energies with the formula shown, in eV, kJ/mol or J/m².',
    steps: ['Choose the quantity.', 'Enter the total energies (Ry or eV) and counts.', 'Read the result with the formula used.', 'Copy it into your notes or paper.'],
    faq: [
      {q: 'How do I calculate formation energy from DFT?', a: 'E_f = [E(compound) − Σ nᵢ μᵢ] / N, where μᵢ is the energy per atom of element i in its reference state (bulk metal, O₂ molecule…) and N the number of atoms. A negative value means the compound is stable against its elements.'},
      {q: 'How is adsorption energy calculated?', a: 'E_ads = E(slab + adsorbate) − E(slab) − E(adsorbate), all with the same cutoffs. Negative means binding. Use the same cell for the slab with and without the adsorbate.'},
      {q: 'How do I calculate surface energy?', a: 'γ = [E(slab) − n E(bulk per formula unit)] / (2A) for a symmetric slab with two equal surfaces of area A. Multiply eV/Å² by 16.02 to get J/m².'},
    ],
    related: ['unit-converter', 'output-analyzer', 'eos-fitter'],
  },
  {
    slug: 'phonon-input-helper',
    name: 'Phonon input generator (ph.x, q2r.x, matdyn.x)',
    seoTitle: 'Quantum ESPRESSO Phonon Input Generator – ph.x, q2r.x, matdyn.x',
    description: 'Generate ph.x, q2r.x and matdyn.x inputs for phonon dispersions and phonon DOS in Quantum ESPRESSO, with the q-grid, acoustic sum rule and a high-symmetry path.',
    group: 'workflow', icon: 'layers',
    lead: 'Set the prefix, q-grid and lattice and get the three inputs for a full phonon workflow: ph.x on a q-grid, q2r.x for force constants and matdyn.x for dispersions or phonon DOS.',
    steps: ['Run a well-converged scf first (tight conv_thr).', 'Set the prefix, outdir and q-grid here.', 'Choose dispersion (with a path) or phonon DOS.', 'Run ph.x, then q2r.x, then matdyn.x.'],
    faq: [
      {q: 'How do I calculate phonons with Quantum ESPRESSO?', a: 'Run scf with tight convergence, then ph.x with ldisp = .true. and a q-grid (nq1, nq2, nq3), then q2r.x to get real-space force constants, then matdyn.x to get frequencies along a path or the phonon DOS.'},
      {q: 'Why do I get negative (imaginary) phonon frequencies?', a: 'Small ones near Γ usually come from too-loose convergence or a missing acoustic sum rule: set asr = \'crystal\' and tighten conv_thr and tr2_ph. Large ones across the zone mean the structure is not at a minimum or is dynamically unstable.'},
      {q: 'What q-grid should I use?', a: 'Often 4×4×4 is a good start for simple solids, and it must be compatible with the k-grid (the k-grid should be a multiple of the q-grid in each direction).'},
    ],
    related: ['k-path-generator', 'input-generator', 'job-script-generator'],
  },
  {
    slug: 'vibrational-thermochemistry',
    name: 'Phonon and vibrational thermochemistry',
    seoTitle: 'Quantum ESPRESSO Phonon Thermodynamics – ZPE and Free Energy',
    description: 'Turn ph.x or dynmat.x frequencies into zero-point energy, vibrational free energy, entropy and heat capacity at any temperature, for a solid, a surface or a molecule in a box.',
    group: 'analyze', icon: 'coin',
    lead: 'Paste your phonon frequencies and get the numbers you add to a total energy: the zero-point energy, F_vib at your temperature, the entropy and the heat capacity — in eV, kJ/mol and Ry.',
    steps: ['Run ph.x (or dynmat.x) and upload the output, or paste a list of frequencies in cm⁻¹.', 'Choose a solid or surface (vibrations only) or a molecule in a box (the full ideal gas).', 'Set the temperature.', 'Add F_vib to your pw.x total energy, and take the same difference you take with total energies.'],
    faq: [
      {q: 'How do I get the zero-point energy from Quantum ESPRESSO?', a: 'Run a phonon calculation with ph.x, then add half of each frequency: ZPE = ½ Σ hνᵢ. At the Γ point this is a few tenths of an eV for a small cell. This tool reads the frequencies from the output and adds them up for you.'},
      {q: 'What is the vibrational free energy and why do I need it?', a: 'A pw.x total energy is the static energy at 0 K with the nuclei frozen. F_vib = ZPE + E_thermal − T·S is what you add to get a free energy at a real temperature. For a reaction or an adsorption energy, compute it for every structure and take the same difference.'},
      {q: 'Can I use Γ-point frequencies for a solid?', a: 'For a molecule in a box, yes. For a solid, a Γ-only calculation misses the whole phonon dispersion, and the free energy from it is only a rough guide. Do it properly with a q-mesh and matdyn.x to make a phonon density of states, then weight by that.'},
      {q: 'Why do I have negative frequencies at Γ?', a: 'Three of them, at a few cm⁻¹, are the acoustic modes and numerical noise, and leaving them out is correct — the acoustic sum rule in dynmat.x cleans them up. Anything larger is a real imaginary mode: your structure is a saddle point, not a minimum, and needs relaxing harder before the thermodynamics means anything.'},
      {q: 'How do I compare with a molecular code?', a: 'Switch to the molecule mode and paste the relaxed geometry too. Then you get translation and rotation as well, as an ideal gas at 1 atm — the same quantity Gaussian and ORCA print, so the numbers are comparable.'},
    ],
    related: ['phonon-input-helper', 'output-analyzer', 'energy-calculators'],
  },
]

export const qeToolBySlug = Object.fromEntries(qeTools.map((t) => [t.slug, t])) as Record<string, QeTool>
export const QE_BASE = '/tools/quantumespresso'
export const courseNote = CRS
