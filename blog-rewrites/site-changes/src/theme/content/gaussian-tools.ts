// Free Gaussian tools (/tools/gaussian/): each tool's page text, how-to steps and questions (shown on
// the page and given to search engines as structured data). The tools themselves:
// src/theme/tools/gaussian/. No course is promoted on these pages (there is no Gaussian course yet).
import type {QeTool} from './qe-tools'

export type GaussianTool = QeTool

export const GAUSSIAN_BASE = '/tools/gaussian'

export const gaussianHub = {
  title: 'Free Gaussian tools',
  seoTitle: 'Free Gaussian Tools – Input Generator, Log Analyzer, Error Fixes',
  lead: 'Eight tools for Gaussian 16 and 09 users: write .gjf inputs and GenECP blocks, read your .log files, fix imaginary frequencies and error terminations, get Gibbs free energies and cluster job scripts.',
  groups: {
    build: 'Build your inputs',
    analyze: 'Analyse your results',
    workflow: 'Run and fix',
  },
}

/** Nothing to promote yet: the Gaussian pages use the full width. */
export const gaussianPromo = {}

export const gaussianTools: GaussianTool[] = [
  {
    slug: 'input-generator',
    name: 'Gaussian input file generator',
    seoTitle: 'Gaussian Input File Generator – Free Online .gjf Maker (G16, G09)',
    description: 'Make a ready-to-run Gaussian .gjf for optimisations, frequencies, transition states, scans, IRC, TD-DFT and NMR, with the route, solvent, GenECP and %mem written for you.',
    group: 'build', icon: 'file',
    lead: 'Paste a structure, pick the job, method and basis set, and get a complete Gaussian input: Link 0 lines, a valid route, the geometry, scan lines and the GenECP block when you need them, each part explained.',
    steps: ['Paste XYZ coordinates, a .gjf or a Gaussian .log (its last geometry is used), or pick an example.', 'Check the charge and multiplicity: the tool flags impossible combinations.', 'Choose the job (Opt Freq, TS, scan, IRC, TD-DFT, NMR…), the method, basis set and solvent.', 'Set cores and memory, then copy or download the .gjf and run it with g16.'],
    faq: [
      {q: 'How do I write a Gaussian input file?', a: 'A .gjf has Link 0 lines (%chk, %mem, %nprocshared), the route line starting with # (method/basis and job keywords, for example #P B3LYP/6-31G(d) Opt Freq), a blank line, a title, a blank line, the charge and multiplicity, the atoms in Cartesian coordinates (Å), and a blank line at the end.'},
      {q: 'What is the difference between %mem and %nprocshared?', a: '%nprocshared sets how many cores Gaussian uses on one computer; %mem sets the total memory for the whole job (not per core). On a cluster, keep %mem about 10–20% below the memory you ask the scheduler for.'},
      {q: 'Which method and basis set should I start with?', a: 'For organic molecules, B3LYP-D3(BJ)/6-31G(d) or def2-SVP is a good start for geometries and frequencies; refine energies with a triple-zeta basis (def2-TZVP or 6-311+G(d,p)) and a functional such as M06-2X or ωB97X-D. Add diffuse functions (+) for anions.'},
      {q: 'How do I add a solvent in Gaussian?', a: 'Add SCRF=(SMD,Solvent=Water) or SCRF=(PCM,Solvent=Water) to the route. SMD is recommended for solvation free energies. Gaussian uses its own solvent names, such as DiMethylSulfoxide and TetraHydroFuran; the generator writes them for you.'},
      {q: 'How do I set up a relaxed scan?', a: 'Use Opt=ModRedundant and, after the geometry and a blank line, a line such as "B 1 2 S 10 0.1" (bond 1–2, 10 steps of 0.1 Å), "A 1 2 3 S 10 5.0" for an angle or "D 1 2 3 4 S 36 10.0" for a dihedral. Choose Relaxed scan in the generator.'},
    ],
    related: ['genecp-basis-set-builder', 'job-script-generator', 'error-termination-explainer'],
  },
  {
    slug: 'genecp-basis-set-builder',
    name: 'GenECP and mixed basis set builder',
    seoTitle: 'GenECP Basis Set Builder for Gaussian – LANL2DZ, SDD, Mixed Basis',
    description: 'Write the Gen or GenECP block for Gaussian: 6-31G(d) or def2 on light atoms and LANL2DZ or SDD with an effective core potential on metals, in the right order.',
    group: 'build', icon: 'layers',
    lead: 'Paste a molecule with a metal or heavy atom, choose the basis set for each element, and get the Gen/GenECP block and a complete input with every blank line and **** in place.',
    steps: ['Paste the structure (XYZ, .gjf or .log), or start from the palladium example.', 'Choose the default basis for light atoms and for heavy atoms, then change any element in the table.', 'Check which elements get an effective core potential (ECP).', 'Copy the block after your geometry, or download the complete input.'],
    faq: [
      {q: 'What is GenECP in Gaussian?', a: 'GenECP tells Gaussian to read the basis set for each element, and effective core potentials (ECPs), from the input after the geometry. It is used to mix basis sets: for example 6-31G(d) on C, H, N, O and LANL2DZ with its ECP on Pd or Pt.'},
      {q: 'What is the format of a GenECP block?', a: 'After the geometry and one blank line: "C H N O 0", the basis name (6-31G(d)), "****", then "Pd 0", "LANL2DZ", "****". After one more blank line, the ECP section: "Pd 0" and "LANL2DZ". End the file with a blank line.'},
      {q: 'When should I use Gen instead of GenECP?', a: 'Use Gen when every basis is all-electron (no ECP), for example 6-311+G(d,p) on O and 6-31G(d) on C and H. Use GenECP as soon as one element has an ECP (LANL2DZ for Na and heavier, SDD beyond Ar).'},
      {q: 'Do I need GenECP with def2 basis sets?', a: 'Not if every atom uses the same def2 basis: Def2SVP or Def2TZVP in the route add the def2 ECPs for elements beyond Kr automatically. GenECP is needed only to mix basis sets.'},
    ],
    related: ['input-generator', 'structure-converter', 'error-termination-explainer'],
  },
  {
    slug: 'structure-converter',
    name: 'Gaussian log to XYZ and GJF converter',
    seoTitle: 'Gaussian Log to XYZ and GJF Converter – Free Online',
    description: 'Get the optimised (or last) geometry from a Gaussian log as XYZ, a new .gjf or an ORCA input, and every optimisation step as a multi-frame XYZ movie.',
    group: 'build', icon: 'grid',
    lead: 'Paste a Gaussian .log, a .gjf, an XYZ file or an ORCA file, and get the structure back as XYZ, Gaussian input or ORCA input, with the charge and multiplicity carried over.',
    steps: ['Paste or upload a Gaussian log (or a .gjf, XYZ or ORCA file).', 'Check the format, formula and charge the tool found.', 'Edit the route line if you want a different job.', 'Copy or download the XYZ, the .gjf, the ORCA input or the optimisation trajectory.'],
    faq: [
      {q: 'How do I get the optimised geometry from a Gaussian log?', a: 'Gaussian prints "Standard orientation" (and "Input orientation") after every optimisation step. The tool takes the last one, which is the optimised geometry when the log says "Optimization completed" and "Stationary point found".'},
      {q: 'How do I restart a failed optimisation?', a: 'Paste the log here: the last geometry becomes a new .gjf with the same method and basis. Or keep the checkpoint and use Geom=AllCheck Guess=Read in the route.'},
      {q: 'Can I see the whole optimisation as a movie?', a: 'Yes. For logs with several steps the tool writes a multi-frame XYZ with the energy of each step, which VMD, Avogadro, Jmol and Chemcraft play as an animation.'},
    ],
    related: ['log-file-analyzer', 'input-generator', 'imaginary-frequency-fixer'],
  },
  {
    slug: 'log-file-analyzer',
    name: 'Gaussian log file analyzer',
    seoTitle: 'Gaussian Log File Analyzer – Free Online Output Viewer',
    description: 'Read a Gaussian .log in your browser: termination, SCF energy, optimisation convergence, frequencies and IR spectrum, thermochemistry, HOMO–LUMO gap, TD-DFT and NMR.',
    group: 'analyze', icon: 'chart',
    lead: 'Upload a Gaussian 16 or 09 log and see at a glance whether it finished, the final energy, how the optimisation converged, imaginary frequencies, thermochemistry, the IR and UV-Vis spectra and the final geometry.',
    steps: ['Upload the .log (or .out) file, or load an example.', 'Read the status: normal termination, an error with its cause, or unfinished.', 'Check the optimisation charts and the frequencies: a minimum has no imaginary frequency.', 'Copy the energies, thermochemistry and final geometry you need.'],
    faq: [
      {q: 'How do I know if my Gaussian job finished correctly?', a: 'A finished job ends with "Normal termination of Gaussian". Jobs linked with --Link1-- print it once per job. "Error termination via Lnk1e" means it failed in the named link; no termination line at all means it is still running or was killed.'},
      {q: 'Where is the energy in a Gaussian log?', a: 'For HF and DFT, the "SCF Done: E(RB3LYP) = …" line; the last one is the final energy. For MP2 look for EUMP2, for CCSD(T) the "CCSD(T)=" line. Free energies are in the thermochemistry section: "Sum of electronic and thermal Free Energies".'},
      {q: 'How do I check that an optimisation converged?', a: 'Each step prints Maximum Force, RMS Force, Maximum Displacement and RMS Displacement with their thresholds. When all are YES (or the forces are far below threshold), Gaussian prints "Optimization completed" and "Stationary point found". The analyzer plots all four.'},
      {q: 'Is my file uploaded anywhere?', a: 'No. The log is read in your browser and never leaves your computer.'},
    ],
    related: ['imaginary-frequency-fixer', 'thermochemistry-calculator', 'error-termination-explainer'],
  },
  {
    slug: 'imaginary-frequency-fixer',
    name: 'Imaginary frequency fixer',
    seoTitle: 'Fix Imaginary Frequencies in Gaussian – Free Online Tool',
    description: 'Remove an imaginary frequency: displace the structure along the imaginary normal mode from your Gaussian log and get a new .gjf to re-optimise.',
    group: 'analyze', icon: 'target',
    lead: 'Paste the log of a frequency job with an imaginary (negative) frequency. The tool moves the atoms along that mode and writes a new input that optimises down to a true minimum.',
    steps: ['Upload the log of the Freq (or Opt Freq) job.', 'Pick the imaginary mode and how far to move the atoms (0.1–0.3 Å).', 'Choose a direction: either works for a minimum.', 'Run the new .gjf: it optimises with CalcFC and checks the frequencies again.'],
    faq: [
      {q: 'What does an imaginary frequency mean?', a: 'It is a negative force constant: along that motion the energy goes down, so the structure is a saddle point, not a minimum. A minimum has no imaginary frequency; a transition state has exactly one.'},
      {q: 'How do I remove an imaginary frequency in Gaussian?', a: 'Displace the geometry along the imaginary mode (the displacement vectors are printed under the frequency) and re-optimise, ideally with Opt=CalcFC. This tool does the displacement and writes the input.'},
      {q: 'My imaginary frequency is very small (under 50i cm⁻¹). What should I do?', a: 'Small imaginary frequencies are often numerical noise from a loose optimisation or a coarse grid. Re-optimise with Opt=Tight and Int=SuperFineGrid, using the same method for Opt and Freq, before displacing.'},
    ],
    related: ['log-file-analyzer', 'structure-converter', 'input-generator'],
  },
  {
    slug: 'thermochemistry-calculator',
    name: 'Gibbs free energy and thermochemistry calculator',
    seoTitle: 'Gibbs Free Energy from Gaussian – Reaction ΔG and Barrier Calculator',
    description: 'Upload Gaussian frequency logs and get ΔE, ΔH and ΔG of a reaction or a barrier in kcal/mol and kJ/mol, with the 1 M standard-state correction and Eyring rate.',
    group: 'analyze', icon: 'coin',
    lead: 'Upload one log per reactant, product or transition state. The tool reads E, ZPE, H and G from each, lets you use a better single-point energy, and gives reaction energies, barriers, K and rate constants.',
    steps: ['Upload the frequency log of each reactant and product (or the transition state), or type the numbers.', 'Set coefficients for the balanced reaction.', 'Optionally add a higher-level single-point energy for each species.', 'Tick 1 mol/L for reactions in solution, then read ΔG, K or the rate constant.'],
    faq: [
      {q: 'How do I get the Gibbs free energy from Gaussian?', a: 'Run a frequency job. In the log, "Sum of electronic and thermal Free Energies" is G (in Hartree) for an ideal gas at 1 atm and 298.15 K. "Thermal correction to Gibbs Free Energy" is the part to add to a better single-point energy.'},
      {q: 'How do I calculate ΔG of a reaction?', a: 'ΔG = Σ G(products) − Σ G(reactants), each multiplied by its coefficient, converted from Hartree (1 Eh = 627.509 kcal/mol). Use the same method, basis and solvent for every species.'},
      {q: 'What is the 1 M standard-state correction?', a: 'Gaussian\'s G is for 1 atm. In solution the standard state is 1 mol/L, which adds RT·ln(24.46) = 1.89 kcal/mol per species at 298 K. It matters when the number of molecules changes (Δn ≠ 0).'},
    ],
    related: ['log-file-analyzer', 'imaginary-frequency-fixer', 'input-generator'],
  },
  {
    slug: 'error-termination-explainer',
    name: 'Gaussian error termination explainer',
    seoTitle: 'Gaussian Error Termination Explained – l9999, l502, l301, l1 Fixes',
    description: 'Paste your Gaussian error: see what each link (l1, l101, l202, l301, l502, l9999…) does, why the job failed and how to fix it.',
    group: 'workflow', icon: 'alert',
    lead: 'Paste the end of your log or just the error line. The tool finds the known message and the link it failed in, and explains the cause and the fixes: SCF convergence, optimisation steps, basis sets, memory, disk and more.',
    steps: ['Paste the last lines of the .log, or the "Error termination via Lnk1e in …" line.', 'Read the cause the tool found, and what that link does.', 'Apply the fix, using the linked tools for inputs, geometries and job scripts.', 'No match? Browse by link or search by keyword.'],
    faq: [
      {q: 'What does "Error termination via Lnk1e" mean?', a: 'Gaussian runs as a chain of programs called links (l1.exe, l502.exe…). The message names the link that failed: l1 reads the route, l101 the molecule, l202 the geometry, l301 the basis set, l502 the SCF, l9999 ends the job. The real reason is printed a few lines above.'},
      {q: 'How do I fix error termination in l9999?', a: 'It almost always means the optimisation ran out of steps. Restart from the last geometry with Opt=CalcFC and more steps (Opt=(MaxCycles=200)), and check the structure.'},
      {q: 'How do I fix error termination in l502?', a: 'The SCF did not converge. Add SCF=XQC (and MaxCycle=512), check the charge, multiplicity and geometry, or converge a smaller basis first and read its orbitals with Guess=Read.'},
      {q: 'How do I fix error termination in l301?', a: 'Usually an impossible charge and multiplicity, a basis set that does not cover an element (use def2 or LANL2DZ/SDD for heavy atoms), or a badly formatted Gen/GenECP block.'},
    ],
    related: ['input-generator', 'log-file-analyzer', 'job-script-generator'],
  },
  {
    slug: 'job-script-generator',
    name: 'Gaussian job script generator (SLURM, PBS)',
    seoTitle: 'Gaussian SLURM and PBS Job Script Generator (g16, g09)',
    description: 'Make a cluster submission script for Gaussian 16 or 09 with SLURM or PBS: cores, memory, wall time, GAUSS_SCRDIR scratch and formchk, with matching %mem and %nprocshared.',
    group: 'workflow', icon: 'settings',
    lead: 'Fill in your job and cluster details and get a SLURM or PBS script that loads Gaussian, sets a scratch folder, runs g16 and cleans up, plus the %nprocshared and %mem lines that match.',
    steps: ['Choose SLURM or PBS, and g16 or g09.', 'Set the job name, input file, cores, memory and wall time.', 'Copy the %nprocshared and %mem lines into your .gjf.', 'Download the script and submit it with sbatch or qsub.'],
    faq: [
      {q: 'How do I run Gaussian on a SLURM cluster?', a: 'Ask for one node, one task and several CPUs (--cpus-per-task), load the Gaussian module, set GAUSS_SCRDIR to a scratch disk and run "g16 < job.gjf > job.log". %nprocshared in the input must match the CPUs.'},
      {q: 'How much %mem should I set?', a: 'About 80–90% of the memory you request from the scheduler: Gaussian uses some memory on top of %mem, and a job that goes over its allocation is killed.'},
      {q: 'Can Gaussian run on several nodes?', a: 'Only with Linda (%LindaWorkers), which most licences do not include. Usually a Gaussian job runs on one node with shared memory.'},
    ],
    related: ['input-generator', 'error-termination-explainer', 'log-file-analyzer'],
  },
]

export const gaussianToolBySlug: Record<string, GaussianTool> = Object.fromEntries(gaussianTools.map((t) => [t.slug, t]))
