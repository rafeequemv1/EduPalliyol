// Gaussian error terminations: what each link does, and the known messages with their causes and
// fixes. `re` finds the message in a log; `link` is the link Gaussian usually stops in.

/** What each link (lNNN.exe) does, for "Error termination via Lnk1e in …/lNNN.exe". */
export const LINKS = {
  1: { name: 'l1', does: 'reads the route section (# line) and the Link 0 commands (%mem, %chk, %nprocshared), then plans the job.', usual: 'A misspelt or impossible keyword, a bad option in parentheses, or a Link 0 problem such as a missing checkpoint file or too much %mem.' },
  101: { name: 'l101', does: 'reads the title, the charge and multiplicity line and the molecule specification.', usual: 'A missing blank line (after the route, after the title or at the very end), a wrong charge/multiplicity line, or a geometry line it cannot read.' },
  103: { name: 'l103', does: 'is the Berny optimiser: it builds internal coordinates and takes each optimisation step.', usual: 'Angles close to 180° (linear bends) that break the internal coordinates, or a structure that changed too much between steps.' },
  202: { name: 'l202', does: 'puts the molecule in its standard orientation, finds its symmetry and checks the distances between atoms.', usual: 'Two atoms too close together (often Bohr/Å confusion or a duplicated atom), or symmetry problems during an optimisation.' },
  301: { name: 'l301', does: 'builds the basis set (including Gen and GenECP input) and checks the charge and multiplicity against the electrons.', usual: 'An impossible charge/multiplicity, a basis set that does not cover an element, or a badly formatted Gen/GenECP block.' },
  302: { name: 'l302', does: 'computes the one-electron integrals and reads the effective core potentials.', usual: 'ECP input problems, or a basis set that does not match the ECP.' },
  401: { name: 'l401', does: 'makes the initial guess for the orbitals, or reads it from the checkpoint file (Guess=Read).', usual: 'Guess=Read with a checkpoint that is missing, from another molecule, or from another basis set.' },
  502: { name: 'l502', does: 'runs the SCF iterations (Hartree–Fock or DFT).', usual: 'The SCF did not converge, a PCM cavity problem, or an inaccurate DFT integration grid.' },
  508: { name: 'l508', does: 'is the quadratically convergent SCF (SCF=QC).', usual: 'Even the QC algorithm failed: the geometry, charge or multiplicity is probably wrong.' },
  601: { name: 'l601', does: 'does the population analysis (Mulliken charges, NBO with Pop=NBO).', usual: 'Pop=NBO options or a damaged checkpoint.' },
  701: { name: 'l701', does: 'computes one-electron integral derivatives (forces).', usual: 'Memory, or a basis/ECP combination without derivatives.' },
  703: { name: 'l703', does: 'computes two-electron integral derivatives (forces).', usual: 'Memory or disk space.' },
  716: { name: 'l716', does: 'collects the forces and the Hessian, prints frequencies and hands the step to the optimiser.', usual: 'Problems with the force constants or the coordinates during an optimisation or frequency job.' },
  801: { name: 'l801', does: 'transforms the integrals to the molecular-orbital basis for post-HF and excited-state methods.', usual: 'Too little memory or disk for MP2, CCSD or TD-DFT.' },
  914: { name: 'l914', does: 'computes CIS and TD-DFT excited states.', usual: 'Too many states asked for, or excited states that do not converge.' },
  1002: { name: 'l1002', does: 'solves the coupled-perturbed equations for frequencies, NMR and polarisabilities.', usual: 'Memory or disk, or an SCF that was not tightly converged.' },
  1110: { name: 'l1110', does: 'computes two-electron integral derivatives for frequencies.', usual: 'Memory or disk.' },
  9999: { name: 'l9999', does: 'ends the job and writes the archive entry. An error here almost always means an optimisation or IRC ran out of steps.', usual: 'The optimisation did not converge within its maximum number of steps.' },
}

export const GAUSSIAN_ERRORS = [
  {
    id: 'opt-steps', link: 9999, level: 'error', re: /Number of steps exceeded|Optimization stopped\.\s*\n\s*--\s*Number of steps exceeded/,
    title: 'The optimisation ran out of steps (l9999)',
    why: 'The Berny optimiser used all its steps (by default 100, or fewer for large molecules) without meeting the four convergence criteria. Usual causes: a poor starting structure, a very flat energy surface (floppy groups, weak complexes), or a structure that oscillates between two shapes.',
    fix: ['Restart from the last geometry, not the first: paste the log in the structure converter, or use Geom=AllCheck Guess=Read with the same %chk.', 'Compute force constants at the first step: Opt=CalcFC (or Opt=ReadFC from an earlier Freq run). This fixes most oscillating optimisations.', 'Give it more steps: Opt=(MaxCycles=200).', 'For a floppy molecule, take smaller steps: Opt=(MaxStep=10). For a very flat surface, a Freq run first and Opt=ReadFC helps.', 'If the forces are tiny but the displacement never converges, the structure is probably fine: check it with Freq (no imaginary frequencies = a minimum).'],
  },
  {
    id: 'eigen', link: 9999, level: 'error', re: /Wrong number of Negative eigenvalues/,
    title: 'Wrong number of negative eigenvalues (TS search)',
    why: 'A transition-state search (Opt=TS) needs exactly one negative eigenvalue of the Hessian. Gaussian found none (the structure is closer to a minimum) or more than one, and stops by default.',
    fix: ['Add NoEigenTest: Opt=(TS,CalcFC,NoEigenTest). This lets the search continue.', 'Start from a better guess: a relaxed scan along the reaction coordinate, taking the highest point, or QST2/QST3 with reactant and product structures.', 'Use CalcFC (or CalcAll for difficult cases) so the Hessian is accurate from the start.', 'After the search, a Freq job must show exactly one imaginary frequency along the reaction coordinate.'],
  },
  {
    id: 'scf', link: 502, level: 'error', re: /Convergence failure -- run terminated|>>>>>>>>>> Convergence criterion not met/,
    title: 'The SCF did not converge (l502)',
    why: 'The SCF iterations ran out of cycles (64 by default in Gaussian 16, 128 in some setups). Common causes: a poor starting guess, a small HOMO–LUMO gap (transition metals, radicals, stretched bonds), the wrong charge or multiplicity, or a bad geometry.',
    fix: ['Add SCF=XQC: it switches to the quadratically convergent algorithm when the normal one fails. Combine with SCF=(XQC,MaxCycle=512).', 'Check the charge, multiplicity and geometry first (atoms too close? wrong spin state?).', 'Converge a smaller basis set or a cheaper method first, then read its orbitals: %oldchk=small.chk with Guess=Read.', 'For a difficult open-shell case try SCF=(VShift=400) or SCF=Fermi, and check the wavefunction with Stable=Opt.', 'During an optimisation the SCF often fails only at a strange geometry: restart from the last sensible geometry.'],
  },
  {
    id: 'mult', link: 301, level: 'error', re: /The combination of multiplicity\s+\d+\s+and\s+\d+\s+electrons is impossible/,
    title: 'Charge and multiplicity do not fit the number of electrons (l301)',
    why: 'An even number of electrons needs an odd multiplicity (1, 3, 5…) and an odd number needs an even one (2, 4…). The charge on the "charge multiplicity" line changes the electron count.',
    fix: ['Check the line after the title: it must be "charge multiplicity", for example "0 1" or "-1 2".', 'Count the electrons with the charge and multiplicity calculator (in the ORCA tools; it works the same for Gaussian).', 'Radicals need a doublet (2) or higher; Gaussian uses UHF/UKS automatically for open shells.', 'With a Gen/GenECP basis, check that the ECP is applied: an ECP removes core electrons, which changes the count Gaussian expects.'],
  },
  {
    id: 'basis-range', link: 301, level: 'error', re: /Atomic number out of range for .* basis set|basis set .* not defined for/i,
    title: 'The basis set does not cover an element (l301)',
    why: 'Most Pople basis sets (6-31G(d), 6-311+G(d,p)) stop at krypton, and some correlation-consistent sets skip the transition metals. Gaussian stops when an atom has no basis functions.',
    fix: ['Use a basis set that covers every element: Def2SVP or Def2TZVP cover H to Rn and add the effective core potentials automatically.', 'Or keep your basis for the light atoms and give the heavy ones LANL2DZ or SDD with GenECP: the GenECP builder writes the block.', 'Check for typos in element symbols (Cl, not CL followed by numbers).'],
  },
  {
    id: 'gen-format', link: 301, level: 'error', re: /End of file reading basis center|Unrecognized atomic symbol .* in basis|Error reading basis set|Missing.*\*\*\*\*/i,
    title: 'The Gen / GenECP block cannot be read (l301)',
    why: 'With Gen or GenECP, Gaussian reads the basis after the geometry: one blank line, then for each set of elements "El El 0", the basis name or its functions, and "****". The ECP block follows after one more blank line. A missing blank line, a missing "****" or an element in the molecule with no basis stops it.',
    fix: ['Make sure there is exactly one blank line between the geometry and the basis block, and between the basis block and the ECP block.', 'End every element group with ****.', 'Give every element in the molecule a basis, and every heavy element an ECP.', 'End the file with a blank line. The GenECP builder writes the whole block in the right order.'],
  },
  {
    id: 'syntax', link: 1, level: 'error', re: /QPErr --- A SYNTAX ERROR WAS DETECTED IN THE INPUT LINE|Unrecognized keyword|Keyword .* not recognized/i,
    title: 'Syntax error in the route line (l1)',
    why: 'A keyword or an option in the # line is misspelt, not available in your Gaussian version, used twice, or has unbalanced parentheses. Gaussian prints the route with a marker (a "|" or "^") under the place it could not read.',
    fix: ['Look at the lines just above the error: the marker points at the problem.', 'Common mistakes: "B3LYP/6-31G*" works but "6-31G(d" does not; "Opt Freq" needs a space; options use "=": SCRF=(SMD,Solvent=Water).', 'Solvent names have Gaussian spellings: DiMethylSulfoxide, TetraHydroFuran, DiChloroMethane, n-Hexane.', 'EmpiricalDispersion=GD3BJ needs Gaussian 09 rev. D.01 or newer.', 'Build the route with the input generator, which writes valid Gaussian 16 keywords.'],
  },
  {
    id: 'eof-zsymb', link: 101, level: 'error', re: /End of file in ZSymb|End of file in GetChg/,
    title: 'Gaussian reached the end of the file too early (l101)',
    why: 'Gaussian reads the input in sections separated by blank lines. "End of file in ZSymb" or "GetChg" means a section is missing: usually the blank line after the geometry, the title, or the charge and multiplicity line.',
    fix: ['The order must be: Link 0 lines, route, blank line, title, blank line, "charge multiplicity", the atoms, and a blank line at the end of the file.', 'Files edited on Windows and copied to Linux can lose the last newline: add one or two empty lines at the end.', 'The title line cannot be empty: write any text there.'],
  },
  {
    id: 'distance', link: 202, level: 'error', re: /Small interatomic distances encountered|Problem with the distance matrix/,
    title: 'Atoms are too close together (l202)',
    why: 'Two atoms are closer than Gaussian allows. Usually the coordinates are in Bohr but read as Å (or the reverse), an atom is duplicated, or an optimisation collapsed.',
    fix: ['Open the structure in GaussView or Avogadro and look for overlapping atoms.', 'Check the units: Gaussian reads Å by default; add Units=Bohr if your coordinates are in Bohr.', 'If it happened during an optimisation, restart from an earlier sensible geometry with Opt=CalcFC.', 'Only if you are sure the structure is right: Geom=NoCrowd turns off the check.'],
  },
  {
    id: 'formbx', link: 103, level: 'error', re: /FormBX had a problem|Linear angle in (Bend|Tors)|Bend failed for angle|Error in internal coordinate system|Tors failed for dihedral/,
    title: 'The optimiser cannot handle a linear angle (l103 / l9999)',
    why: 'Berny optimises in redundant internal coordinates. When three atoms become (nearly) linear, the bend and torsion coordinates around them break down.',
    fix: ['Optimise in Cartesian coordinates: Opt=Cartesian (slower but robust).', 'Or keep the internal coordinates and restart from the last geometry: Gaussian rebuilds them for the new structure.', 'For truly linear fragments (alkynes, CO₂, metal–CO), Opt=Cartesian is the usual fix.'],
  },
  {
    id: 'galloc', link: 1, level: 'error', re: /galloc:\s+could not allocate memory/,
    title: 'Gaussian could not get the memory you asked for (galloc)',
    why: '%mem asks for more memory than the computer (or your job allocation) can give. Gaussian takes all of %mem when it starts.',
    fix: ['Lower %mem: on a cluster, keep it about 10–20% below the memory you request from the scheduler.', 'Make sure %mem is total memory for the job (not per core).', 'Check the units: %mem=16GB, not %mem=16 (which means 16 words).'],
  },
  {
    id: 'oom', link: null, level: 'error', re: /Out-of-memory error in routine|Use %mem=\d+\s*MW to provide the minimum amount of memory/,
    title: 'Not enough memory for this step',
    why: '%mem is too small for this step (often frequencies, MP2, CCSD, TD-DFT or a large basis set). Gaussian prints the minimum it needs.',
    fix: ['Raise %mem to at least the amount Gaussian names (1 MW = 8 MB), plus a margin.', 'If your computer has no more memory, use fewer cores (%nprocshared): some steps need memory per core.', 'For frequencies of big molecules, Freq=NoRaman saves memory and time.'],
  },
  {
    id: 'disk', link: null, level: 'error', re: /Erroneous write|Write error in NtrExt1|No space left on device|Operation on file out of range|Erroneous read/,
    title: 'Gaussian could not write its scratch files (disk full)',
    why: 'Gaussian writes large temporary files (.rwf, .int, .d2e) to GAUSS_SCRDIR. The disk or your quota filled up, or the scratch folder was removed while the job ran.',
    fix: ['Point GAUSS_SCRDIR to a disk with space (a local scratch disk on a cluster) and check your quota.', 'Limit the read–write file: %rwf=/scratch/job.rwf,40GB or MaxDisk=40GB in the route.', 'Delete old .rwf and core files from earlier failed jobs.', 'The job script generator sets up a scratch folder and cleans it at the end.'],
  },
  {
    id: 'chk-missing', link: 1, level: 'error', re: /FileIO operation on non-existent file|Cannot open (checkpoint|chk)|No such file or directory.*\.chk/i,
    title: 'The checkpoint file is missing',
    why: 'The input reads something from a checkpoint (Guess=Read, Geom=Check, Geom=AllCheck, Opt=ReadFC, %oldchk) but the .chk file is not where Gaussian looks, or has another name.',
    fix: ['Copy the .chk into the folder the job runs in (or the scratch folder) before it starts.', 'Use %oldchk=old.chk to read from one file and %chk=new.chk to write to another.', 'Checkpoints from another Gaussian version or another computer type may need formchk and unfchk to convert them.'],
  },
  {
    id: 'quadrature', link: 502, level: 'error', re: /Inaccurate quadrature in CalDSu/,
    title: 'Inaccurate DFT integration grid (l502)',
    why: 'The numerical integration of the DFT functional lost accuracy, often for diffuse basis sets, anions or Minnesota functionals (M06-2X) on a coarse grid, or a strange geometry.',
    fix: ['Use a finer grid: Int=UltraFine (the default in Gaussian 16) or Int=SuperFineGrid.', 'Check the geometry for atoms that are too close or too far apart.', 'Add SCF=XQC if the SCF also struggles.'],
  },
  {
    id: 'pcm', link: 502, level: 'error', re: /Inv3 failed in PCMMkU|Error on total polarization charges|PCM cavity|GePol: .*error/i,
    title: 'Solvation (PCM/SMD) cavity problem',
    why: 'The solvent cavity built around the molecule has a problem: holes, overlapping spheres, or a geometry that changed a lot during an optimisation.',
    fix: ['Check the geometry first: a broken structure gives a broken cavity.', 'Try another cavity: SCRF=(SMD,Solvent=Water,Read) with Radii=UFF, or the default SES/SAS options.', 'Optimise in the gas phase first, then re-optimise in solvent from that structure.', 'Try the other model: PCM instead of SMD or the reverse.'],
  },
  {
    id: 'segv', link: null, level: 'error', re: /segmentation violation|Segmentation fault|Killed by signal|forrtl: severe/i,
    title: 'Gaussian crashed (segmentation fault)',
    why: 'A Gaussian program crashed. Often memory: %mem higher than the job allocation, a too-small stack, or too many cores for the memory. It can also be a damaged checkpoint or scratch file.',
    fix: ['Lower %mem below the job allocation, or ask the scheduler for more memory.', 'Run with fewer cores (%nprocshared) to see whether it is a memory issue.', 'Start from a fresh checkpoint (no Guess=Read) and an empty scratch folder.', 'Ask your cluster support which Gaussian version and environment (module) to use.'],
  },
  {
    id: 'killed', link: null, level: 'error', re: /DUE TO TIME LIMIT|CANCELLED AT|Exceeded job memory limit|oom-kill|walltime .* exceeded|job killed/i,
    title: 'The scheduler stopped the job (time or memory limit)',
    why: 'The job used more wall time or memory than you asked the scheduler for, so it was killed. The Gaussian log then ends without "Normal termination" or any error message.',
    fix: ['Ask for more time (#SBATCH --time) or more memory (#SBATCH --mem), keeping %mem 10–20% below it.', 'Restart an optimisation from its last geometry with Geom=AllCheck Guess=Read and the same %chk, or Opt=Restart.', 'Split long jobs: optimise first, run frequencies in a second job.'],
  },
  {
    id: 'link9999', link: 9999, level: 'error', re: /Error termination request processed by link 9999/,
    title: 'Error termination in link 9999',
    why: 'Link 9999 ends every job. An error there almost always means an optimisation or IRC did not finish within its maximum number of steps; the cause is printed a few lines above.',
    fix: ['Search the log for "Optimization stopped" or "Number of steps exceeded" and follow the fixes for the optimisation running out of steps.', 'Restart from the last geometry with Opt=CalcFC and more steps.'],
  },
  {
    id: 'imaginary', link: null, level: 'warning', re: /\*{4,}\s*\d+ imaginary frequencies \(negative Signs\)\s*\*{4,}/,
    title: 'Imaginary frequencies after an optimisation',
    why: 'A true minimum has no imaginary (negative) frequencies and a transition state exactly one. An imaginary mode means the structure is a saddle point: it can still go down in energy along that motion.',
    fix: ['Displace the structure along the imaginary mode and re-optimise: the imaginary frequency fixer does this from your log.', 'Use Opt=Tight and Int=UltraFine for small imaginary frequencies (under about 50i cm⁻¹), which are often numerical noise.', 'Make sure the optimisation and the frequency job used the same method, basis set and solvent.'],
  },
]

/** The known messages in a log, each with the line it was found on. */
export function findGaussianErrors(text) {
  const t = String(text || '')
  const found = []
  for (const e of GAUSSIAN_ERRORS) {
    const m = e.re.exec(t)
    if (!m) continue
    const a = t.lastIndexOf('\n', m.index) + 1
    const b = t.indexOf('\n', m.index)
    found.push({ ...e, line: t.slice(a, b < 0 ? undefined : b).trim() })
  }
  // A specific l9999 explanation makes the generic one redundant.
  return found.some((e) => e.id === 'opt-steps' || e.id === 'eigen') ? found.filter((e) => e.id !== 'link9999') : found
}

/** The link an error termination happened in, from "Error termination via Lnk1e in …/l502.exe". */
export function errorLinkOf(text) {
  const t = String(text || '')
  // A bare "l502" counts only in a short text (someone typing the link), not in a whole log.
  const m = /Error termination via Lnk1e in \S*?[/\\]?l(\d+)\.exe/.exec(t) || /Error termination request processed by link (\d+)/.exec(t) || (t.length < 200 ? /\bl(?:ink\s*)?(\d{1,4})(?:\.exe)?\b/i.exec(t) : null)
  return m && LINKS[+m[1]] ? +m[1] : null
}
