// The free tool hubs as topic hubs (hub and spoke, the owner, 2026-12-17). Each hub (/tools/<niche>)
// is the site's page for its topic: its tools (or its guide), the blog's guides on the topic, the
// Scidart Skills that teach it, an overview with the questions people ask, and the hubs next to it.
// Every spoke links back: each tool page lists the hub's guides and links to the hub, and each blog
// post a hub lists shows "Free tools for this topic" (src/theme/screens/BlogPost.jsx). Addresses stay
// as they are (/tools/<niche>/<tool>, /blog/<slug>): the links, not the folders, make the cluster.
import type {ToolSetKey} from './tool-collections'

/** The blog posts the hubs link to: title and one line, as the platform's blog has them (2026-12-17). */
export const POSTS: Record<string, {title: string; text: string}> = {
  "alphafold-visual-guide": {title: "AlphaFold Explained: A Visual, Step-by-Step Guide for Researchers", text: "What AlphaFold is, how to read pLDDT and PAE, and how to use AlphaFold DB, AlphaFold Server and the GitHub code, with screenshots and animations."},
  "best-free-tools-for-colorblind-accessible-scientific-figures-create-color-palettes-that-every-researcher-and-reviewer": {title: "Best Free Tools for Colorblind-Accessible Scientific Figures: Create Color Palettes That Every Researcher (and Reviewer) Can Read", text: "3 best free tools (Coolors, Adobe Color, ColorBrewer) to create colorblind-safe palettes for graphs, heatmaps & figures. Perfect for researchers, PhDs & scientists."},
  "best-graphpad-prism-alternatives-in-2026-10-powerful-tools-for-scientific-data-analysis-and-publication-ready-graphs": {title: "Best GraphPad Prism Alternatives in 2026: 10 Powerful Tools for Scientific Data Analysis and Publication Ready Graphs", text: ""},
  "chemsketch-alternative-7-free-chemical-drawing-tools-to-try-in-2026": {title: "ChemSketch Alternative: 7 Free Chemical Drawing Tools to Try in 2026", text: ""},
  "claude-for-science-the-ai-workbench-to-revolutionize-scientific-research": {title: "Claude for Science: The AI Workbench To Revolutionize Scientific Research", text: "Claude Science: Features, Benefits, Pricing, Use Cases, and Complete Guide"},
  "free-alternative-for-chemdraw": {title: "Free ChemDraw Alternative: MolDraw", text: "Moldraw is a free, open-source molecular drawing tool that lets you easily create, edit, and export chemical structures. A free alternative to chemdraw."},
  "introduction-to-uv-visible-spectroscopy": {title: "A Beginner’s Guide to UV-Visible Spectroscopy: Principles, Instrumentation, and Applications", text: "Discover the principles of UV-Vis spectroscopy, from electronic transitions to the Beer-Lambert Law. Explore key applications."},
  "moldraw-free-chemistry-tools-complete-guide": {title: "MolDraw Free Chemistry Tools, Complete Guide", text: "Free tools for chemistry students and researchers from moldraw.com"},
  "scispace-just-launched-a-dedicated-biomed-agent-a-deep-dive-into-the-new-ai-co-scientist": {title: "SciSpace Just Launched a Dedicated BioMed Agent: A Deep Dive into the New AI Co-Scientist", text: "SciSpace BioMed Agent is a specialized AI \"co-scientist\" built to automate complex biomedical research workflows."},
  "searching-for-a-molview-alternative-why-moldrawcom-is-the-perfect-companion": {title: "Searching for a MolView Alternative? Why MolDraw.com is the Perfect Companion", text: "MolDraw.com, a powerful chemical sketcher with advanced 2D/3D visualization, reaction mapping, and professional exports."},
  "the-2026-guide-to-ai-for-proteins-tools-trends-and-techniques": {title: "The 2026 Guide to AI for Proteins: Tools, Trends, and Techniques", text: "AI protein design, featuring commercial AlphaFold alternatives like Chai-1 and Boltz-2. Explore cutting-edge tools for de novo antibody generation, enzyme…"},
  "the-best-guis-for-quantum-espresso-a-complete-overview": {title: "The Best GUIs for Quantum Espresso: A Complete Overview", text: "Best GUIs for Quantum Espresso, including Burai, PWgui, VESTA, and XCrySDen. Learn how these visual tools simplify DFT input generation, structure building, and…"},
  "the-tiny-tech-revolution-a-beginners-guide-to-quantum-dots": {title: "The Tiny Tech Revolution: A Beginner’s Guide to Quantum Dots", text: "Explore how quantum dots, or \"artificial atoms,\" use quantum confinement to revolutionize displays, medicine, and energy. A guide to the tiny crystals shaping our…"},
  "understanding-the-types-of-gels-used-in-electrophoresis": {title: "Understanding the Types of Gels Used in Electrophoresis", text: "Gel Electrophoresis uses agarose and polyacrylamide gels to separate DNA, RNA, and proteins based on size and resolution for accurate lab results."},
  "unlocking-the-atomic-blueprint-a-beginners-guide-to-powder-xrd": {title: "A Beginner’s Guide to Powder X-ray Diffraction (XRD)", text: "Discover the power of Powder XRD! This beginner's guide explains how X-rays \"fingerprint\" crystalline materials to reveal their atomic structure, from Bragg's Law to…"},
  "whait-is-pseudopotentials-in-quantum-espresso-a-comprehensive-guide": {title: "What is Pseudopotentials in Quantum Espresso: A Comprehensive Guide", text: "Master pseudopotentials in Quantum Espresso. Learn about NC, USPP, and PAW types, naming conventions, and implementation tips for accurate DFT calculations."},
  "what-is-nmr-spectroscopy-your-ultimate-guide-to-the-molecular-fingerprint": {title: "What is NMR Spectroscopy? Your Ultimate Guide to the \"Molecular Fingerprint\"", text: "What is the main use of NMR? NMR is used to determine the 3D structure and purity of molecules. It allows scientists to see how atoms are connected without damaging…"},
  "why-ggplot2-is-your-key-to-mastering-bioinformatics-data-visualization": {title: "Why ggplot2 Is Your Key to Mastering Bioinformatics Data Visualization", text: "Learn about ggplot2 for creating beautiful graphs ad plots for your bioinformatics research."},
}

/** Each hub's guides on the blog, most useful first. */
export const HUB_GUIDES: Record<ToolSetKey, string[]> = {
  "qe": ["whait-is-pseudopotentials-in-quantum-espresso-a-comprehensive-guide", "the-best-guis-for-quantum-espresso-a-complete-overview", "unlocking-the-atomic-blueprint-a-beginners-guide-to-powder-xrd", "the-tiny-tech-revolution-a-beginners-guide-to-quantum-dots"],
  "orca": ["what-is-nmr-spectroscopy-your-ultimate-guide-to-the-molecular-fingerprint", "introduction-to-uv-visible-spectroscopy", "free-alternative-for-chemdraw", "moldraw-free-chemistry-tools-complete-guide"],
  "gaussian": ["introduction-to-uv-visible-spectroscopy", "what-is-nmr-spectroscopy-your-ultimate-guide-to-the-molecular-fingerprint", "searching-for-a-molview-alternative-why-moldrawcom-is-the-perfect-companion", "chemsketch-alternative-7-free-chemical-drawing-tools-to-try-in-2026"],
  "molecular-docking": ["alphafold-visual-guide", "the-2026-guide-to-ai-for-proteins-tools-trends-and-techniques", "searching-for-a-molview-alternative-why-moldrawcom-is-the-perfect-companion", "free-alternative-for-chemdraw"],
  "molecular-dynamics": ["alphafold-visual-guide", "the-2026-guide-to-ai-for-proteins-tools-trends-and-techniques", "best-graphpad-prism-alternatives-in-2026-10-powerful-tools-for-scientific-data-analysis-and-publication-ready-graphs", "best-free-tools-for-colorblind-accessible-scientific-figures-create-color-palettes-that-every-researcher-and-reviewer"],
  "bioinformatics": ["why-ggplot2-is-your-key-to-mastering-bioinformatics-data-visualization", "alphafold-visual-guide", "the-2026-guide-to-ai-for-proteins-tools-trends-and-techniques", "understanding-the-types-of-gels-used-in-electrophoresis", "scispace-just-launched-a-dedicated-biomed-agent-a-deep-dive-into-the-new-ai-co-scientist"],
  "data-analysis": ["best-graphpad-prism-alternatives-in-2026-10-powerful-tools-for-scientific-data-analysis-and-publication-ready-graphs", "why-ggplot2-is-your-key-to-mastering-bioinformatics-data-visualization", "best-free-tools-for-colorblind-accessible-scientific-figures-create-color-palettes-that-every-researcher-and-reviewer"],
  "machine-learning": ["the-2026-guide-to-ai-for-proteins-tools-trends-and-techniques", "alphafold-visual-guide", "claude-for-science-the-ai-workbench-to-revolutionize-scientific-research", "scispace-just-launched-a-dedicated-biomed-agent-a-deep-dive-into-the-new-ai-co-scientist"],
  "compchem": ["the-best-guis-for-quantum-espresso-a-complete-overview", "free-alternative-for-chemdraw", "searching-for-a-molview-alternative-why-moldrawcom-is-the-perfect-companion", "chemsketch-alternative-7-free-chemical-drawing-tools-to-try-in-2026"],
}

/** The hubs next to each one, linked at the foot of its page. */
export const HUB_RELATED: Record<ToolSetKey, ToolSetKey[]> = {
  qe: ['orca', 'gaussian', 'compchem'],
  orca: ['gaussian', 'qe', 'compchem'],
  gaussian: ['orca', 'qe', 'compchem'],
  compchem: ['gaussian', 'orca', 'qe'],
  'molecular-docking': ['molecular-dynamics', 'bioinformatics', 'gaussian'],
  'molecular-dynamics': ['molecular-docking', 'bioinformatics', 'data-analysis'],
  bioinformatics: ['data-analysis', 'machine-learning', 'molecular-docking'],
  'data-analysis': ['bioinformatics', 'machine-learning', 'molecular-dynamics'],
  'machine-learning': ['data-analysis', 'bioinformatics', 'qe'],
}

/** Scidart Skills (src/theme/content/skills.ts) that teach each hub's topic, by slug. */
export const HUB_SKILLS: Partial<Record<ToolSetKey, string[]>> = {
  qe: ['band-structure', 'powder-xrd', 'intro-to-nanomaterials'],
  orca: ['molecular-orbitals', 'nmr-spectroscopy', 'ir-spectroscopy', 'uv-vis-spectroscopy'],
  gaussian: ['molecular-orbitals', 'ir-spectroscopy', 'uv-vis-spectroscopy', 'nmr-spectroscopy'],
  'molecular-docking': ['molecular-docking'],
  bioinformatics: ['gel-electrophoresis', 'molecular-docking'],
  compchem: ['molecular-orbitals', 'band-structure'],
}

/**
 * The overview a hub with tools shows under them: what the program is, and the questions people ask
 * about it (also its FAQPage). The guide hubs have theirs in their guide (src/theme/content/guide-hubs.ts).
 */
export const HUB_OVERVIEW: Partial<Record<ToolSetKey, {title: string; intro: string[]; faq: {q: string; a: string}[]}>> = {
  qe: {
    title: 'About Quantum ESPRESSO',
    intro: [
      'Quantum ESPRESSO is a free, open-source suite for density functional theory (DFT) calculations with plane waves and pseudopotentials. Its main program, pw.x, computes the electronic structure of crystals, surfaces and molecules; ph.x, pp.x, projwfc.x and bands.x add phonons, densities, projected DOS and band structures.',
      'Most of the work is not the physics but the plumbing: writing a correct input, choosing pseudopotentials and cutoffs, converging k-points, and reading long output files. The tools above handle that part in your browser, so you can spend your time on the science.',
    ],
    faq: [
      {q: 'Is Quantum ESPRESSO free?', a: 'Yes. Quantum ESPRESSO is open source under the GNU GPL and free for academic and commercial use. It runs on Linux, macOS (through a package manager or a build from source) and Windows through WSL.'},
      {q: 'What can Quantum ESPRESSO calculate?', a: 'Ground-state energies and forces, structural relaxation, band structures, density of states and projected DOS, magnetic moments, phonons and vibrational spectra, elastic properties, and with extra codes optical spectra and excited states. It is used mostly for crystals, surfaces, 2D materials and defects.'},
      {q: 'How do I choose ecutwfc and k-points?', a: 'Converge them, do not guess. Raise ecutwfc in steps (for example 30 to 80 Ry) until the total energy changes by less than about 1 meV per atom, starting from the value your pseudopotential recommends; then do the same with the k-point grid. Use the converged values for every calculation you compare.'},
      {q: 'Which pseudopotentials should I use?', a: 'For most work, a tested library such as SSSP (efficiency or precision) or PseudoDojo. Use the same functional as your calculation (PBE pseudopotentials with PBE), and set ecutwfc and ecutrho to what the library recommends for the elements in your system.'},
    ],
  },
  orca: {
    title: 'About ORCA',
    intro: [
      'ORCA is a quantum chemistry program for molecules: DFT, Hartree-Fock, MP2 and coupled cluster (including the efficient DLPNO-CCSD(T)), with geometry optimisation, frequencies, and IR, Raman, UV-Vis, NMR and EPR spectra. It is free for academic use, which has made it the default for many chemistry groups.',
      'An ORCA job is a short input file — a "!" line with the method, basis set and job type, then the charge, multiplicity and coordinates — and a long output. The tools above write the input, check charge and multiplicity, and pull energies and spectra out of the output for you.',
    ],
    faq: [
      {q: 'Is ORCA free?', a: 'ORCA is free for academic, non-commercial use after registering on the ORCA forum, where you download it. Commercial use needs a licence from FAccTs. It runs on Linux, macOS and Windows.'},
      {q: 'Which method and basis set should I start with?', a: 'For geometries and frequencies of organic molecules, a dispersion-corrected hybrid or meta-GGA such as B3LYP-D3(BJ) or r2SCAN-3c with a def2-SVP or def2-TZVP basis is a sound start. For accurate energies, a single-point DLPNO-CCSD(T) with def2-TZVP or larger on the optimised geometry is the usual next step.'},
      {q: 'How is ORCA different from Gaussian?', a: 'Both do molecular quantum chemistry. ORCA is free for academics and strong in DLPNO coupled cluster, spectroscopy and transition-metal chemistry; Gaussian is commercial, has a long history and a very wide set of established methods. Input formats differ, so a job has to be rewritten to move between them.'},
      {q: 'How do I run ORCA in parallel?', a: 'Add %pal nprocs N end (or ! PALN) to the input and launch ORCA with its full path, so it can start its MPI processes. Set %maxcore to the memory per core in MB, leaving some headroom below what the node has.'},
    ],
  },
  gaussian: {
    title: 'About Gaussian',
    intro: [
      'Gaussian is a commercial quantum chemistry program, and one of the most cited in chemistry. It runs DFT, Hartree-Fock, MP2, coupled cluster and semi-empirical methods for molecules, with optimisations, transition-state searches, frequencies and thermochemistry, solvation models and spectra.',
      'A Gaussian job is a .gjf or .com file — the Link 0 lines (%mem, %nprocshared, %chk), the route line beginning with #, a title, the charge and multiplicity, and the coordinates — and a .log file out. The tools above build those inputs, read the log files and explain the errors.',
    ],
    faq: [
      {q: 'Is Gaussian free?', a: 'No. Gaussian is commercial software licensed by Gaussian, Inc., usually through a site licence at a university. GaussView, the graphical interface, is licensed separately. If you have no licence, ORCA is a free alternative for academic use.'},
      {q: 'What does "Normal termination" mean?', a: 'It means the job finished without an error. It does not mean the result is right: check that an optimisation converged, that a minimum has no imaginary frequencies and a transition state exactly one, and that the SCF energies look sensible.'},
      {q: 'How do I fix an imaginary frequency?', a: 'An imaginary frequency in what should be a minimum means the geometry sits on a saddle point. Displace the atoms along the imaginary mode, re-optimise with tighter criteria (opt=tight, int=ultrafine), and run the frequency job again on the new geometry with the same method and basis set.'},
      {q: 'Should I use .gjf or .com files?', a: 'Either: they are the same input format. GaussView saves .gjf by default and command-line users often use .com. Gaussian reads both the same way.'},
    ],
  },
  compchem: {
    title: 'About computational chemistry',
    intro: [
      'Most research groups do not use one program. A geometry is optimised in one code, an accurate energy computed in another, and a periodic model built in a third. The work in between — converting a structure into the next program\u2019s input, finding the keyword that does the same thing there, measuring what changed, correcting basis set superposition error — is the same whichever codes you use.',
      'These tools sit between Gaussian, ORCA and Quantum ESPRESSO rather than inside any of them. Each runs entirely in your browser, so an unpublished structure never leaves your computer.',
    ],
    faq: [
      {q: 'Can I compare an energy from Gaussian with one from ORCA?', a: 'Not directly, even with the same functional and basis set. Default grids, convergence thresholds and some functional definitions differ: Gaussian\u2019s B3LYP uses the VWN3 local functional where most other programs use VWN5. Run every structure in a comparison through the same program, and say which one in the paper.'},
      {q: 'Which program should I use?', a: 'For molecules, ORCA (free for academics) or Gaussian. For crystals, surfaces and anything periodic, Quantum ESPRESSO or another plane-wave code. For a molecule that must also be modelled as a solid, run both and compare carefully — the tools here write the inputs for either.'},
      {q: 'How do I move a structure between programs?', a: 'The coordinates are the same; the file around them is not. The input converter reads an XYZ, a Gaussian input, an ORCA input or an ORCA output and writes a complete input for whichever program you pick, with the charge, multiplicity and resources in the right places.'},
      {q: 'What should I always check before trusting a calculation?', a: 'That the charge and multiplicity are possible, that the geometry converged, that a minimum has no imaginary frequencies and a transition state exactly one, and that the basis set is big enough for what you are measuring — weak interactions above all, where basis set superposition error can be half the binding energy.'},
    ],
  },
}

/**
 * Each hub's address, name and one line, for the blog post's box: kept here, small, so a blog page
 * doesn't load every tool's text (tests/hub-links.test.ts checks they match tool-collections.ts).
 */
export const HUB_CARDS: Record<ToolSetKey, {base: string; name: string; text: string}> = {
  qe: {base: '/tools/quantumespresso', name: 'Quantum ESPRESSO', text: 'Free DFT tools: input generator, pseudopotentials, k-points, error fixes, band, DOS and EOS plots.'},
  orca: {base: '/tools/orca', name: 'ORCA', text: 'Free ORCA tools: inputs, methods and basis sets, output analysis, IR, UV-Vis and NMR spectra.'},
  gaussian: {base: '/tools/gaussian', name: 'Gaussian', text: 'Free Gaussian tools: .gjf inputs, GenECP, log analysis, imaginary frequencies and thermochemistry.'},
  'molecular-docking': {base: '/tools/molecular-docking', name: 'Molecular docking', text: 'Start docking with AutoDock Vina: the free software, receptor and ligand preparation, grid boxes and scores.'},
  'molecular-dynamics': {base: '/tools/molecular-dynamics', name: 'Molecular dynamics', text: 'Start MD with GROMACS: system setup, .mdp files, equilibration and trajectory analysis.'},
  bioinformatics: {base: '/tools/bioinformatics', name: 'Bioinformatics', text: 'Sequences, alignments, BLAST and structures: where to start and the free tools to use.'},
  'data-analysis': {base: '/tools/data-analysis', name: 'Research data analysis', text: 'Statistics and publication-ready plots for lab data, with free alternatives to paid software.'},
  'machine-learning': {base: '/tools/machine-learning', name: 'Machine learning for science', text: 'Machine learning for scientists: where to start, the free libraries and what to watch for.'},
  compchem: {base: '/tools/computational-chemistry', name: 'Computational chemistry', text: 'Convert inputs between Gaussian, ORCA and Quantum ESPRESSO, translate keywords, measure geometries, RMSD and BSSE.'},
}

/**
 * The tools a reader of the topic wants first, linked straight from the blog post's box: the hub
 * card alone makes them choose twice. Names are short because the card above says which program it
 * is (tests/hub-links.test.ts checks each slug is really one of that hub's tools). A guide hub has
 * no tools yet, so it has no entry.
 */
export const HUB_TOP: Partial<Record<ToolSetKey, {slug: string; name: string}[]>> = {
  qe: [
    {slug: 'input-generator', name: 'Input file generator'},
    {slug: 'pseudopotential-finder', name: 'Pseudopotential finder'},
    {slug: 'error-explainer', name: 'Error explainer'},
  ],
  orca: [
    {slug: 'input-generator', name: 'Input file generator'},
    {slug: 'output-analyzer', name: 'Output analyzer'},
    {slug: 'method-basis-set-advisor', name: 'Method and basis set advisor'},
  ],
  gaussian: [
    {slug: 'input-generator', name: 'Input file generator'},
    {slug: 'log-file-analyzer', name: 'Log file analyzer'},
    {slug: 'error-termination-explainer', name: 'Error termination explainer'},
  ],
  compchem: [
    {slug: 'input-converter', name: 'Input file converter'},
    {slug: 'method-equivalence', name: 'Keyword translator'},
    {slug: 'rmsd-calculator', name: 'RMSD calculator'},
  ],
  bioinformatics: [
    {slug: 'sequence-alignment', name: 'Sequence alignment'},
    {slug: 'primer-designer', name: 'PCR primer designer'},
    {slug: 'restriction-enzyme-digest', name: 'Restriction enzyme digest'},
  ],
}

/**
 * The main hub (/tools), for a post about research tools in general: no one niche fits it, but a
 * reader who came for a list of free tools should find ours.
 */
export const MAIN_HUB = {
  base: '/tools',
  name: 'Free research tools',
  text: 'Every free tool on Scidart: computational chemistry, bioinformatics and the lab. No sign-up, and nothing you type leaves your browser.',
}

/** The posts that get the main hub's card, having no niche hub of their own. */
export const MAIN_HUB_POSTS: string[] = [
  '56-best-research-tools-every-researcher-should-know-in-2026',
  'free-tools-for-science-researchers-published-by-scidart-academy',
]

/**
 * A hub that is not a tool set, for posts whose subject has one: today only AI for Science, which
 * gathers guides, open-source reviews and (in time) tools of its own. The first entry whose `posts`
 * hold the slug wins, and it is shown beside any tool hub the post already has — an AI post about
 * proteins wants both. Keep a post in one entry.
 */
export const TOPIC_HUBS: {base: string; name: string; text: string; posts: string[]}[] = [
  {
    base: '/aiforscience',
    name: 'AI for Science',
    text: 'AI in research, read honestly: visual guides, open-source skills and repositories, and what each one cannot do.',
    posts: [
      'alphafold-visual-guide',
      'the-2026-guide-to-ai-for-proteins-tools-trends-and-techniques',
      'claude-for-science-the-ai-workbench-to-revolutionize-scientific-research',
      'scispace-for-beginners-simplify-research-with-ai-tools-in-2025',
      'scispace-just-launched-a-dedicated-biomed-agent-a-deep-dive-into-the-new-ai-co-scientist',
      '10-best-ai-tools-for-writing-research-papers-in-2025',
      '12-top-free-ai-powered-tools-to-simplify-your-literature-review-in-2025',
      'comprehensive-comparison-of-paperpal-and-jenni-ai-for-academic-writing-in-2025',
    ],
  },
]

/** The topic hub for a post, if one claims it. */
export function topicHubForPost(slug: string) {
  return TOPIC_HUBS.find((h) => h.posts.includes(slug))
}

/** The hubs whose guides include this blog post (for the post's "Free tools for this topic" box). */
export function hubsForPost(slug: string): ToolSetKey[] {
  return (Object.keys(HUB_GUIDES) as ToolSetKey[]).filter((k) => HUB_GUIDES[k].includes(slug))
}
