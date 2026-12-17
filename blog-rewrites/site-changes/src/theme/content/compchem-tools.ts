// Free cross-program computational chemistry tools (/tools/computational-chemistry/): the things
// you need whichever code you run — converting between input formats, comparing keywords, measuring
// geometries, RMSD and counterpoise. The tools themselves: src/theme/tools/compchem/.
import type {QeTool} from './qe-tools'

export type CompchemTool = QeTool

export const COMPCHEM_BASE = '/tools/computational-chemistry'

export const compchemHub = {
  title: 'Free computational chemistry tools',
  seoTitle: 'Free Computational Chemistry Tools – Input Converter, RMSD, BSSE',
  lead: 'Six tools that work across Gaussian, ORCA and Quantum ESPRESSO: convert a structure into any program\u2019s input, translate keywords between programs, look up an error message, measure bonds and angles, compare two geometries by RMSD, and correct basis set superposition error.',
  groups: {
    build: 'Move between programs',
    analyze: 'Measure and compare',
    workflow: 'Fix what went wrong',
  },
}

/** Nothing promoted beside these pages yet. */
export const compchemPromo = {}

export const compchemTools: CompchemTool[] = [
  {
    slug: 'input-converter',
    name: 'Universal input file converter',
    seoTitle: 'Convert Between Gaussian, ORCA, Quantum ESPRESSO and Psi4 Inputs',
    description: 'Paste a structure in any format and get a ready-to-run input for Gaussian, ORCA, Quantum ESPRESSO, NWChem or Psi4, with the route, keywords and resources written for you.',
    group: 'build', icon: 'grid',
    lead: 'One structure in, any program out. Paste an XYZ, a .gjf, an ORCA input or an ORCA output, choose your program and job type, and get a complete input file with the right syntax for every line.',
    steps: ['Paste or upload a structure — XYZ, Gaussian input, ORCA input or ORCA output all work.', 'Pick the program you are moving to and what kind of job you want.', 'Check the charge, multiplicity and the number of cores.', 'Copy or download the input, then change the method and basis to suit your work.'],
    faq: [
      {q: 'How do I convert a Gaussian input to ORCA?', a: 'The coordinates are the same; everything around them differs. Gaussian uses a # route line and a blank-line-separated layout, ORCA a ! keyword line and a * xyz charge mult block ended with *. Paste the .gjf here and pick ORCA, and the layout is rewritten for you.'},
      {q: 'Can I run a molecule in Quantum ESPRESSO?', a: 'Yes, in a box with vacuum around it, at the Γ point, with assume_isolated = \u2018martyna-tuckerman\u2019. The converter writes that for you. It is worth doing when the same system must also run as a solid or a surface; for ordinary molecular work a Gaussian-basis code is easier and faster.'},
      {q: 'Does the converter choose a method for me?', a: 'It fills in a sensible default so the file runs, not a recommendation for your chemistry. Change the functional and basis to what your work needs — the method and basis set advisor goes through that choice.'},
      {q: 'Will the same functional give the same answer in two programs?', a: 'Close, but not identical. Default grids, convergence thresholds and some functional definitions differ — Gaussian\u2019s B3LYP uses VWN3 where most programs use VWN5. Never mix numbers from two programs inside one comparison.'},
      {q: 'What formats can I paste in?', a: 'Plain XYZ, a Gaussian input, an ORCA input, an ORCA output (the last geometry is taken), or bare lines of "element x y z". Coordinates are read in ångström.'},
    ],
    related: ['method-equivalence', 'bond-angle-dihedral', 'error-explainer'],
  },
  {
    slug: 'method-equivalence',
    name: 'Keyword translator between programs',
    seoTitle: 'Gaussian vs ORCA vs Quantum ESPRESSO Keywords – Side by Side',
    description: 'A searchable table of what the same thing is called in Gaussian, ORCA and Quantum ESPRESSO: job types, functionals, dispersion, basis sets, solvent models and resource settings.',
    group: 'build', icon: 'list',
    lead: 'You know what you want to do in one program and need the keyword in another. Search the table and get all three side by side, with a note where the two are not quite the same thing.',
    steps: ['Search for what you want to do, or browse the groups.', 'Read the row across: Gaussian, ORCA and Quantum ESPRESSO.', 'Check the note underneath — some pairs look equivalent and are not.', 'Use the input converter to write the whole file.'],
    faq: [
      {q: 'What is the ORCA equivalent of Gaussian\u2019s Opt Freq?', a: '! Opt Freq on the ! line, which does the same two things: optimise the geometry, then compute the frequencies at the optimised structure. The difference is the defaults around it, not the job.'},
      {q: 'How do I add dispersion in each program?', a: 'Gaussian: EmpiricalDispersion=GD3BJ in the route. ORCA: D3BJ or D4 on the ! line. Quantum ESPRESSO: vdw_corr = \u2018grimme-d3\u2019 in &SYSTEM. All three are the same family of corrections.'},
      {q: 'Is %mem in Gaussian the same as %maxcore in ORCA?', a: 'No, and this catches people out. Gaussian\u2019s %mem is the total memory for the job; ORCA\u2019s %maxcore is per core. Asking for %maxcore 16000 on 8 cores asks for 128 GB, not 16 GB.'},
      {q: 'Is SMD available in all three?', a: 'Gaussian has SCRF=(SMD,Solvent=Water) and ORCA has CPCM(Water) with SMD available through %cpcm. Quantum ESPRESSO has Environ for continuum solvation, which is a separate module rather than a keyword, and works differently.'},
    ],
    related: ['input-converter', 'error-explainer', 'bsse-counterpoise'],
  },
  {
    slug: 'bond-angle-dihedral',
    name: 'Bond length, angle and dihedral calculator',
    seoTitle: 'Bond Length and Dihedral Angle Calculator from XYZ Coordinates',
    description: 'Measure any bond, angle or dihedral in a structure, list every bond and angle at once, and get the rotational constants and whether the molecule is linear.',
    group: 'analyze', icon: 'target',
    lead: 'Paste a structure and get its geometry measured: pick four atoms for a distance, angle and dihedral, or read the full table of every bond and angle, ready to download as CSV.',
    steps: ['Paste or upload a structure in any supported format.', 'Pick atoms from the dropdowns to measure one distance, angle or dihedral.', 'Read the full bond and angle tables below.', 'Download everything as CSV for your supporting information.'],
    faq: [
      {q: 'How do I measure a dihedral angle from coordinates?', a: 'A dihedral is the angle between the plane through atoms 1, 2 and 3 and the plane through 2, 3 and 4, measured about the 2–3 axis, and it runs from −180° to +180°. The sign tells you which way the far end is twisted, so keep it when you report a conformation.'},
      {q: 'How does the tool decide which atoms are bonded?', a: 'Two atoms count as bonded when they are closer than 1.2 times the sum of their covalent radii. That is the same rule most viewers use for drawing. It is a drawing rule, not a calculation of bonding, so you can change the factor when it gets a metal or a hydrogen bond wrong.'},
      {q: 'Does the atom numbering match my input file?', a: 'Yes. The atoms are numbered in the order they appear in your file, starting at 1, which is the numbering Gaussian and ORCA use in their output and in ModRedundant lines.'},
      {q: 'What are the rotational constants for?', a: 'They are what a microwave spectroscopist measures, and they are also what sets the rotational entropy in any thermochemistry calculation. Comparing a calculated constant with an experimental one is a sharp test of a geometry.'},
    ],
    related: ['rmsd-calculator', 'input-converter', 'error-explainer'],
  },
  {
    slug: 'rmsd-calculator',
    name: 'RMSD calculator for two structures',
    seoTitle: 'RMSD Calculator – Compare Two Molecular Structures Online',
    description: 'Superimpose two structures and get the RMSD in ångström, the per-atom deviations, and the second structure rotated onto the first, all in your browser.',
    group: 'analyze', icon: 'layers',
    lead: 'How different are these two geometries, really? Paste both and the tool removes position and orientation, superimposes them properly, and tells you the RMSD and exactly which atoms moved.',
    steps: ['Paste the first structure — a crystal structure, or a geometry from one program.', 'Paste the second — the optimised structure, another conformer, or the same molecule from another program.', 'Turn on mass weighting if you want the heavy atoms to decide the fit.', 'Read the RMSD, see which atoms moved most, and download the aligned structure.'],
    faq: [
      {q: 'What counts as a good RMSD?', a: 'Below about 0.1 Å the two structures are the same geometry, differing only by convergence. Between 0.1 and 0.5 Å the heavy atoms agree and something flexible does not. Above 0.5 Å you are looking at two different conformers.'},
      {q: 'Why do my two structures need the same atom order?', a: 'RMSD compares atom 1 with atom 1, atom 2 with atom 2, and so on. If the files list the atoms in different orders, the comparison is meaningless, so the tool refuses rather than returning a wrong number. Reorder one file first.'},
      {q: 'What does the superposition actually do?', a: 'It moves both structures to their centres and finds the rotation that minimises the distance between them — the Kabsch algorithm. Reflections are excluded, so an enantiomer does not fit onto its mirror image.'},
      {q: 'When should I mass-weight the RMSD?', a: 'When the hydrogens are free to rotate and you care about the heavy-atom frame. Mass weighting lets carbon, nitrogen and oxygen set the fit and stops a spinning methyl group dominating the number.'},
      {q: 'Can I compare a calculated structure with a crystal structure?', a: 'Yes, and it is one of the most useful checks there is — but strip the solvent and the symmetry copies first, keep only the one molecule, and remember that a crystal geometry is a packed one, so small differences are expected.'},
    ],
    related: ['bond-angle-dihedral', 'input-converter', 'method-equivalence'],
  },
  {
    slug: 'bsse-counterpoise',
    name: 'BSSE counterpoise correction calculator',
    seoTitle: 'BSSE Counterpoise Correction Calculator – Interaction Energy',
    description: 'Work out the counterpoise-corrected interaction energy of a complex from five energies, with the BSSE, the deformation energy and the binding energy in kcal/mol and kJ/mol.',
    group: 'analyze', icon: 'coin',
    lead: 'Type in the five energies from your ghost-atom jobs and get the interaction energy that is actually worth reporting, with the basis set superposition error spelled out and a warning when the basis set is too small to trust.',
    steps: ['Run the dimer, each monomer in the dimer basis (ghost atoms), and each monomer in its own basis — all at the dimer geometry.', 'Type the five energies in Hartree.', 'Add the relaxed monomer energies if you want the deformation and binding energies too.', 'Report the counterpoise-corrected interaction energy.'],
    faq: [
      {q: 'What is basis set superposition error?', a: 'Inside a complex, each molecule can borrow basis functions from the other, so it is described a little better there than on its own. That makes the complex look too stable. BSSE is how much of the apparent binding is this artefact rather than real interaction.'},
      {q: 'How does the counterpoise correction work?', a: 'Each monomer is computed again in the full basis set of the complex, with the other molecule present as ghost atoms — basis functions with no nucleus and no electrons. Then both sides of the subtraction use the same basis, and the artefact cancels. The correction always makes the binding weaker.'},
      {q: 'How much BSSE is too much?', a: 'If the correction is more than about a third of the raw interaction energy, the basis set is too small and the corrected number is still unreliable. With a triple-zeta basis BSSE is usually a few percent; with 6-31G(d) it can be half the binding energy.'},
      {q: 'What is the difference between interaction energy and binding energy?', a: 'The interaction energy holds both molecules in the shape they take inside the complex. The binding energy starts from each molecule relaxed on its own, so it also pays the deformation cost. Papers usually mean the interaction energy — say which one you are quoting.'},
      {q: 'How do I run this in Gaussian or ORCA?', a: 'Gaussian does the whole thing in one job with Counterpoise=2 and a Fragment= label on every atom. In ORCA, write the ghost atoms with a colon after the element symbol and run the five jobs yourself. Either way, keep the geometry identical in all of them.'},
    ],
    related: ['method-equivalence', 'input-converter', 'rmsd-calculator'],
  },
  {
    slug: 'error-explainer',
    name: 'Error message explainer for all three programs',
    seoTitle: 'Gaussian, ORCA and Quantum ESPRESSO Error Messages Explained',
    description: 'Paste any output file and find out what went wrong: around sixty known error messages from Gaussian, ORCA and Quantum ESPRESSO, each with what it means and what to change.',
    group: 'workflow', icon: 'alert',
    lead: 'One place for all three programs. Paste the end of your output file and the tool works out which program it is, finds the messages it knows, and tells you what each one means and what to do next.',
    steps: ['Paste or upload the last part of your output file — a hundred lines is usually enough.', 'The program is detected and the known messages are matched automatically.', 'Read what went wrong and the fixes, in order of what to try first.', 'Search the full list by keyword if your message is not matched.'],
    faq: [
      {q: 'What does "Error termination" mean in Gaussian?', a: 'The job stopped early, and the link it stopped in says where. l502 is the SCF, l9999 is an optimisation that ran out of steps, l301 is a charge and multiplicity that do not fit, l101 is an input layout problem. Paste the log and the link is read for you.'},
      {q: 'Why did my SCF not converge?', a: 'Usually a poor starting guess, a small HOMO-LUMO gap (metals, radicals, transition metals), the wrong spin state, or a geometry with atoms too close. Each program has its own remedies and the tool lists them — ORCA\u2019s SlowConv, Gaussian\u2019s SCF=XQC, pw.x\u2019s mixing_beta.'},
      {q: 'My error is not in the list. What now?', a: 'Check the three that cause most failures: the charge and multiplicity, the units of the coordinates, and whether two atoms have ended up on top of each other. Then search the exact line in the program\u2019s own forum or mailing list archive.'},
      {q: 'Is my output file uploaded anywhere?', a: 'No. The file is read in your browser and the matching happens there. Nothing is sent to a server, which matters when your output holds unpublished structures.'},
    ],
    related: ['input-converter', 'method-equivalence', 'bond-angle-dihedral'],
  },
]

export const compchemToolBySlug: Record<string, CompchemTool> = Object.fromEntries(compchemTools.map((t) => [t.slug, t]))
