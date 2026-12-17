// What a tool's card says in the /tools gallery: a drawn mark (src/theme/tools/shared/ToolGlyph.jsx)
// and one short line. The long description stays on the tool's own page; a card only has to say
// what the tool does, in a glance. Keyed '<hub>/<slug>'.
export const TOOL_CARDS: Record<string, {glyph: string; text: string; name?: string}> = {
  /* Quantum ESPRESSO */
  'qe/input-generator': {glyph: 'input', text: 'Build a ready-to-run pw.x input.', name: 'Input generator'},
  'qe/structure-converter': {glyph: 'convert', text: 'CIF or POSCAR into a QE cell.', name: 'Structure converter'},
  'qe/k-point-calculator': {glyph: 'grid', text: 'Pick a k-point grid for your cell.', name: 'K-point grid calculator'},
  'qe/pseudopotential-finder': {glyph: 'element', text: 'The SSSP pseudopotential and cutoffs.', name: 'Pseudopotential finder'},
  'qe/error-explainer': {glyph: 'alert', text: 'What a QE error means, and the fix.', name: 'Error explainer'},
  'qe/unit-converter': {glyph: 'units', text: 'Ry, Ha, eV, bohr, Å, kbar.', name: 'Unit converter'},
  'qe/output-analyzer': {glyph: 'report', text: 'Energy, forces and convergence at a glance.', name: 'Output analyzer'},
  'qe/band-structure-plotter': {glyph: 'bands', text: 'Plot bands and read the gap.', name: 'Band structure plotter'},
  'qe/dos-pdos-plotter': {glyph: 'dos', text: 'Plot the DOS and the PDOS per orbital.', name: 'DOS and PDOS plotter'},
  'qe/k-path-generator': {glyph: 'path', text: 'A high-symmetry path for any lattice.', name: 'K-path generator'},
  'qe/eos-fitter': {glyph: 'eos', text: 'Fit E(V) for the lattice constant.', name: 'Equation of state fitter'},
  'qe/ibrav-explorer': {glyph: 'cell', text: 'Choose ibrav and celldm with confidence.', name: 'ibrav and celldm explorer'},
  'qe/job-script-generator': {glyph: 'script', text: 'A SLURM or PBS script for your cluster.', name: 'Job script generator'},
  'qe/convergence-planner': {glyph: 'converge', text: 'Plan your cutoff and k-point tests.', name: 'Convergence planner'},
  'qe/energy-calculators': {glyph: 'energy', text: 'Formation, adsorption and surface energies.', name: 'Energy calculators'},
  'qe/phonon-input-helper': {glyph: 'phonon', text: 'Set up ph.x, q2r.x and matdyn.x.', name: 'Phonon input generator'},
  'qe/vibrational-thermochemistry': {glyph: 'thermo', text: 'ZPE and free energy from phonons.', name: 'Phonon thermochemistry'},

  /* ORCA */
  'orca/input-generator': {glyph: 'input', text: 'Build an ORCA input file.', name: 'Input generator'},
  'orca/structure-converter': {glyph: 'molecule', text: 'XYZ, ORCA and Gaussian coordinates.', name: 'Structure converter'},
  'orca/charge-multiplicity-calculator': {glyph: 'charge', text: 'Get the charge and multiplicity right.', name: 'Charge and multiplicity'},
  'orca/method-basis-set-advisor': {glyph: 'advisor', text: 'Choose a functional and a basis set.', name: 'Method and basis advisor'},
  'orca/output-analyzer': {glyph: 'report', text: 'Energies, geometry and warnings.', name: 'Output analyzer'},
  'orca/ir-spectrum-plotter': {glyph: 'spectrum', text: 'Plot the IR spectrum from an output.', name: 'IR spectrum plotter'},
  'orca/uv-vis-spectrum-plotter': {glyph: 'wave', text: 'Plot TD-DFT excitations as a spectrum.', name: 'UV-Vis spectrum plotter'},
  'orca/nmr-shift-calculator': {glyph: 'nmr', text: 'Shielding into ppm, against a reference.', name: 'NMR shift calculator'},
  'orca/reaction-energy-calculator': {glyph: 'reaction', text: 'Reaction energies and barriers.', name: 'Reaction energy calculator'},
  'orca/boltzmann-calculator': {glyph: 'populations', text: 'Conformer populations at any temperature.', name: 'Boltzmann populations'},
  'orca/energy-unit-converter': {glyph: 'units', text: 'Hartree, eV, kcal/mol, cm⁻¹.', name: 'Energy unit converter'},
  'orca/job-script-generator': {glyph: 'script', text: 'A SLURM or PBS script with the right cores.', name: 'Job script generator'},
  'orca/error-explainer': {glyph: 'alert', text: 'What an ORCA error means, and the fix.', name: 'Error explainer'},
  'orca/thermochemistry-calculator': {glyph: 'thermo', text: 'Gibbs free energy at any temperature.', name: 'Thermochemistry calculator'},
  'orca/homo-lumo-diagram': {glyph: 'orbitals', text: 'The HOMO-LUMO gap and an orbital diagram.', name: 'HOMO-LUMO diagram'},

  /* Gaussian */
  'gaussian/input-generator': {glyph: 'input', text: 'Build a .gjf input file.', name: 'Input generator'},
  'gaussian/genecp-basis-set-builder': {glyph: 'basis', text: 'Mixed basis sets and ECPs, written out.', name: 'GenECP basis builder'},
  'gaussian/structure-converter': {glyph: 'convert', text: 'A log into XYZ or a new .gjf.', name: 'Structure converter'},
  'gaussian/log-file-analyzer': {glyph: 'report', text: 'Energy, geometry and warnings from a .log.', name: 'Log file analyzer'},
  'gaussian/imaginary-frequency-fixer': {glyph: 'imaginary', text: 'Get rid of an imaginary frequency.', name: 'Imaginary frequency fixer'},
  'gaussian/thermochemistry-calculator': {glyph: 'thermo', text: 'Gibbs free energy at any temperature.', name: 'Thermochemistry calculator'},
  'gaussian/error-termination-explainer': {glyph: 'alert', text: 'What the error termination means.', name: 'Error termination explainer'},
  'gaussian/job-script-generator': {glyph: 'script', text: 'A SLURM or PBS script with matching %mem.', name: 'Job script generator'},
  'gaussian/ir-spectrum-plotter': {glyph: 'spectrum', text: 'Plot IR and Raman spectra from a .log.', name: 'IR and Raman plotter'},
  'gaussian/uv-vis-spectrum-plotter': {glyph: 'wave', text: 'Plot TD-DFT excitations as a spectrum.', name: 'UV-Vis spectrum plotter'},
  'gaussian/nmr-shift-calculator': {glyph: 'nmr', text: 'Shielding into ppm, against a reference.', name: 'NMR shift calculator'},
  'gaussian/boltzmann-population-calculator': {glyph: 'populations', text: 'Conformer populations at any temperature.', name: 'Boltzmann populations'},
  'gaussian/charge-multiplicity-calculator': {glyph: 'charge', text: 'Get the charge and multiplicity right.', name: 'Charge and multiplicity'},
  'gaussian/method-basis-set-advisor': {glyph: 'advisor', text: 'Choose a functional and a basis set.', name: 'Method and basis advisor'},
  'gaussian/homo-lumo-diagram': {glyph: 'orbitals', text: 'The HOMO-LUMO gap and an orbital diagram.', name: 'HOMO-LUMO diagram'},
  'gaussian/scan-plotter': {glyph: 'scan', text: 'Plot a relaxed potential energy scan.', name: 'Scan plotter'},
  'gaussian/irc-plotter': {glyph: 'irc', text: 'Plot the reaction path and both barriers.', name: 'IRC plotter'},
  'gaussian/normal-mode-viewer': {glyph: 'modes', text: 'Watch a vibration move, mode by mode.', name: 'Normal mode viewer'},

  /* Across programs */
  'compchem/input-converter': {glyph: 'convert', text: 'One geometry, five programs.', name: 'Input converter'},
  'compchem/method-equivalence': {glyph: 'translate', text: 'The same keyword in each program.', name: 'Keyword translator'},
  'compchem/bond-angle-dihedral': {glyph: 'ruler', text: 'Bond lengths, angles and dihedrals.', name: 'Bond, angle and dihedral'},
  'compchem/rmsd-calculator': {glyph: 'overlay', text: 'How far apart two structures really are.', name: 'RMSD calculator'},
  'compchem/bsse-counterpoise': {glyph: 'ghost', text: 'Counterpoise-corrected interaction energy.', name: 'BSSE counterpoise'},
  'compchem/error-explainer': {glyph: 'alert', text: 'Any error, from any of the three.', name: 'Error explainer'},

  /* Bioinformatics */
  'bioinformatics/reverse-complement': {glyph: 'revcomp', text: 'The other strand, 5\u2032 to 3\u2032.', name: 'Reverse complement'},
  'bioinformatics/dna-to-protein-translator': {glyph: 'codon', text: 'Six frames, three codes, ORFs.', name: 'Translate and find ORFs'},
  'bioinformatics/gc-content-calculator': {glyph: 'basepair', text: 'GC, composition and codon usage.', name: 'GC content and stats'},
  'bioinformatics/protein-properties-calculator': {glyph: 'protein', text: 'Mass, pI and the A280 of 1 mg/mL.', name: 'Protein parameters'},
  'bioinformatics/primer-tm-calculator': {glyph: 'primer', text: 'Nearest-neighbour Tm, your salt.', name: 'Primer Tm'},
  'bioinformatics/delta-delta-ct-calculator': {glyph: 'qpcr', text: 'Fold change from Ct values.', name: 'qPCR \u0394\u0394Ct'},
  'bioinformatics/dna-quantity-converter': {glyph: 'tube', text: 'ng, pmol, copies and A260.', name: 'DNA quantity'},
  'bioinformatics/restriction-enzyme-digest': {glyph: 'scissors', text: 'Sites, fragments and a gel.', name: 'Restriction digest'},
  'bioinformatics/primer-designer': {glyph: 'primerpair', text: 'A matched pair for any template.', name: 'Primer designer'},
  'bioinformatics/sequence-alignment': {glyph: 'alignment', text: 'Align two sequences, exactly.', name: 'Sequence alignment'},
  'bioinformatics/codon-optimization-tool': {glyph: 'codonopt', text: 'A gene your host will express.', name: 'Codon optimiser'},
  'bioinformatics/oligo-calculator': {glyph: 'droplet', text: 'Resuspend, dilute, read an A260.', name: 'Oligo calculator'},
  'bioinformatics/fasta-fastq-toolkit': {glyph: 'fastafile', text: 'Check, filter and convert files.', name: 'FASTA and FASTQ tools'},

  /* The hubs whose tools are still being built */
  'molecular-docking': {glyph: 'dock', text: 'Docking with AutoDock Vina, start to finish.'},
  'molecular-dynamics': {glyph: 'md', text: 'GROMACS simulations, start to finish.'},
  'data-analysis': {glyph: 'chart', text: 'Statistics and plots for research data.'},
  'machine-learning': {glyph: 'brain', text: 'Machine learning for scientific data.'},
}

/** The mark beside each field in the gallery's left panel. */
export const HUB_GLYPHS: Record<string, string> = {
  qe: 'cell',
  orca: 'molecule',
  gaussian: 'basis',
  compchem: 'convert',
  'molecular-docking': 'dock',
  'molecular-dynamics': 'md',
  bioinformatics: 'dna',
  'data-analysis': 'chart',
  'machine-learning': 'brain',
}
