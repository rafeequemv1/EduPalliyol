// The words of the powder XRD lab: its steps, glossary, questions and samples. The screens only lay
// them out, so a teacher can change the wording here without touching the simulation.

export const LAB = {
  slug: 'powder-xrd',
  title: 'Identify an unknown crystal with powder X-ray diffraction',
  shortTitle: 'Powder X-ray diffraction',
  seoTitle: 'Powder XRD Interactive Lab: Bragg\'s Law, Indexing and Phase ID',
  description:
    "A hands-on course in seven short chapters: crystals, X-ray waves, Bragg's law and crystal planes with 3D demos, then run a virtual diffractometer, index the peaks and identify three mystery samples.",
  minutes: 68,
  level: 'Undergraduate to PhD',
}

export type StepId = 'context' | 'bragg' | 'planes' | 'prediction' | 'protocol' | 'results' | 'reflection' | 'summary'

export const STEPS: {id: StepId; label: string; title: string}[] = [
  {id: 'context', label: 'Context', title: 'Why powder X-ray diffraction?'},
  {id: 'bragg', label: "Bragg's law", title: 'When do scattered X-rays add up?'},
  {id: 'planes', label: 'Crystal planes', title: 'Planes, Miller indices and missing peaks'},
  {id: 'prediction', label: 'Prediction', title: 'Predict before you measure'},
  {id: 'protocol', label: 'Protocol', title: 'Prepare the samples and run the scans'},
  {id: 'results', label: 'Results', title: 'Index the peaks and name the samples'},
  {id: 'reflection', label: 'Reflection', title: 'What the pattern also tells you'},
  {id: 'summary', label: 'Summary', title: 'What you can now do'},
]

/** The three mystery samples, by the material each really is (physics.ts MATERIALS). */
export const SAMPLES = [
  {id: 'A', material: 'cu', label: 'Sample A', story: 'A reddish metal powder scraped from an old electrode.', challenge: false},
  {id: 'B', material: 'si', label: 'Sample B', story: 'Grey, brittle flakes from a broken solar-cell wafer.', challenge: true},
  {id: 'C', material: 'kcl', label: 'Sample C', story: 'Colourless cubic crystals left after evaporating a fertiliser solution.', challenge: true},
] as const

export type SampleId = (typeof SAMPLES)[number]['id']

export const GLOSSARY: {term: string; text: string}[] = [
  {term: "Bragg's law", text: 'nλ = 2d sin θ. X-rays scattered by parallel planes of atoms add up only when the extra path between neighbouring planes, 2d sin θ, is a whole number of wavelengths.'},
  {term: 'd-spacing', text: 'The distance between neighbouring parallel planes of atoms, in ångströms (1 Å = 0.1 nm). For a cubic crystal, d = a / √(h² + k² + l²).'},
  {term: 'Miller indices (hkl)', text: 'Three whole numbers naming a family of planes: the plane cuts the cell axes at a/h, b/k and c/l. (200) planes are half as far apart as (100) planes.'},
  {term: 'Lattice parameter', text: 'The edge length a of the cubic unit cell. Indexing a pattern gives it to about 0.001 Å.'},
  {term: '2θ', text: 'The angle between the incoming beam and the detector, twice the Bragg angle θ. Diffractometers scan and report 2θ.'},
  {term: 'Structure factor F(hkl)', text: 'The sum of the waves scattered by every atom in the cell, each with its phase 2π(hx + ky + lz). The peak intensity is proportional to |F|².'},
  {term: 'Systematic absence', text: 'A reflection Bragg allows but the cell forbids: atoms half-way between the planes scatter exactly out of phase and cancel it. Absences reveal the lattice type.'},
  {term: 'Atomic scattering factor f', text: 'How strongly one atom scatters X-rays. It starts at the atom\'s number of electrons and falls with angle, so high-angle peaks are weaker.'},
  {term: 'Kα1 and Kα2', text: 'The two close wavelengths a copper tube emits. Each peak is really a pair, Kα2 half as strong; they separate clearly at high angle.'},
  {term: 'Lorentz-polarization factor', text: 'A geometric and polarization correction that makes low-angle peaks stronger. It is part of every calculated pattern.'},
  {term: 'Indexing', text: 'Giving each peak its (hkl). For cubic crystals the ratios of sin²θ follow the ladder of allowed h² + k² + l² values, which fixes the lattice type.'},
  {term: 'Phase identification', text: 'Matching a measured pattern to reference patterns (ICDD PDF, COD) to say which crystalline compounds a sample contains.'},
  {term: 'Crystallite size', text: 'The size of the coherently diffracting domains, which can be smaller than the particle. Small crystallites give broad peaks.'},
  {term: 'Scherrer equation', text: 'τ = Kλ / (β cos θ), with β the peak width (FWHM, in radians) after removing the instrument\'s own width, and K ≈ 0.9. Reliable from about 2 to 100 nm.'},
  {term: 'Sample displacement', text: 'A sample surface above or below the goniometer\'s focus shifts every peak, by Δ2θ = −2s cos θ / R. The most common cause of wrong lattice parameters.'},
  {term: 'Bragg–Brentano geometry', text: 'The usual laboratory set-up: a flat powder sample at the centre, the tube and detector moving on a circle so the beam always focuses on the detector.'},
]

export const CONTEXT = {
  lead:
    'Every crystalline material has a fingerprint: the angles at which it diffracts X-rays. Powder X-ray diffraction (XRD) reads that fingerprint. It is usually the first measurement after a synthesis, because it answers the questions every chemist and materials scientist asks: did I make what I think I made, is it pure, and how big are the crystals?',
  uses: [
    {icon: 'search', title: 'Identify phases', text: 'Confirm a new compound, spot an impurity, follow a reaction in situ.'},
    {icon: 'grid', title: 'Measure the lattice', text: 'Lattice parameters to 0.001 Å reveal doping, strain and solid solutions.'},
    {icon: 'target', title: 'Size the crystals', text: 'Peak widths give the crystallite size of nanoparticles and thin films.'},
  ],
  youWill: [
    "Find the angle where waves scattered by two planes add up, and see why real peaks are so sharp",
    'Rotate crystal cells in 3D and discover why some planes give no peak at all',
    'Prepare three powders, choose a source and run the diffractometer',
    'Index each pattern, work out the lattice parameter and identify the mystery samples',
    'Estimate crystallite size, and learn what makes real data go wrong',
  ],
  before: 'You need: what a wave and its wavelength are, and basic trigonometry. Everything else is explained as you go; tap the Glossary any time.',
}

export const PREDICTIONS = [
  {
    id: 'p1',
    question: 'Copper is face-centred cubic with a = 3.615 Å. With Cu Kα X-rays (λ = 1.5406 Å), at what 2θ does its first peak appear?',
    hint: 'The first allowed FCC reflection is (111): d = a / √3. Then use 2θ = 2 asin(λ / 2d).',
    options: [
      {id: 'a', text: '24.6°, from the (100) planes'},
      {id: 'b', text: '43.3°, from the (111) planes'},
      {id: 'c', text: '50.4°, from the (200) planes'},
      {id: 'd', text: '28.4°, from the (111) planes'},
    ],
    correct: 'b',
    explain:
      'd(111) = 3.615 / √3 = 2.087 Å, so sin θ = 1.5406 / (2 × 2.087) = 0.369, θ = 21.65°, 2θ = 43.3°. (100) would be at 24.6°, but FCC forbids it. 28.4° is silicon\'s (111): a bigger cell puts peaks at lower angles.',
  },
  {
    id: 'p2',
    question: 'Which of these peaks will be missing from the copper pattern?',
    hint: 'FCC: a peak appears only when h, k and l are all odd or all even.',
    options: [
      {id: 'a', text: '(111)'},
      {id: 'b', text: '(200)'},
      {id: 'c', text: '(210)'},
      {id: 'd', text: '(220)'},
    ],
    correct: 'c',
    explain: '(210) mixes even and odd indices, so the face-centring atoms cancel it exactly. (111) is all odd; (200) and (220) are all even.',
  },
  {
    id: 'p3',
    question: 'If you switched from a copper tube to a molybdenum tube (λ = 0.709 Å), what happens to the peaks?',
    hint: 'Bragg: sin θ = λ / 2d. The planes do not change; the wavelength does.',
    options: [
      {id: 'a', text: 'They move to higher 2θ and spread out'},
      {id: 'b', text: 'They move to lower 2θ and crowd together'},
      {id: 'c', text: 'They stay where they are but get stronger'},
      {id: 'd', text: 'Some peaks vanish, because molybdenum forbids them'},
    ],
    correct: 'b',
    explain:
      'A shorter wavelength needs a smaller angle for the same d, so the whole pattern is compressed to low 2θ. Which peaks exist depends only on the crystal, never on the tube. You can try both sources in the Protocol.',
  },
]

export const REFLECTIONS = [
  {
    id: 'r1',
    question: 'Silicon has the face-centred cubic lattice, yet its pattern has no (200) peak. Why?',
    options: [
      {id: 'a', text: 'The (200) planes are too far apart to diffract'},
      {id: 'b', text: "Silicon's two-atom basis puts atoms a quarter of the way along, which cancels (200) exactly"},
      {id: 'c', text: 'The peak is there but hidden under (111)'},
      {id: 'd', text: 'Silicon is not really crystalline'},
    ],
    correct: 'b',
    explain:
      'The diamond structure is FCC with a second atom at (¼, ¼, ¼). For (200) its wave is shifted by 2π × 2 × ¼ = π, so it cancels the first atom\'s wave. That is why silicon shows (111), (220), (311), (400) and no (200) or (222). Absences like this are how you tell diamond from plain FCC.',
  },
  {
    id: 'r2',
    question: 'Sample C indexes neatly as simple cubic with a = 3.15 Å, but no simple cubic material in the database fits. What is going on?',
    options: [
      {id: 'a', text: 'It is a new, unknown compound'},
      {id: 'b', text: 'The instrument is miscalibrated by a factor of two'},
      {id: 'c', text: 'It is rock salt KCl: K⁺ and Cl⁻ both have 18 electrons, so the odd peaks vanish and the cell looks half as big'},
      {id: 'd', text: 'The crystals are too small to show the other peaks'},
    ],
    correct: 'c',
    explain:
      'In rock salt the all-odd peaks scale with fK − fCl. With equal electron counts they almost cancel, leaving only the all-even ones, which index as a simple cubic cell of a/2 = 3.15 Å. Doubling it gives 6.29 Å, sylvite. Real indexing software warns about this pseudo-symmetry; now you know why.',
  },
  {
    id: 'r3',
    question: "Every peak of your copper sample sits about 0.1° lower than the reference, more at low angle than at high. What's the most likely cause?",
    options: [
      {id: 'a', text: 'The sample surface sits above the focusing circle'},
      {id: 'b', text: 'The crystallites are very small'},
      {id: 'c', text: 'The copper contains a lot of oxygen'},
      {id: 'd', text: 'The X-ray tube is too old'},
    ],
    correct: 'a',
    explain:
      'A sample displaced by s shifts peaks by Δ2θ = −2s cos θ / R: biggest at low angle, as you saw. A real change of lattice parameter shifts peaks by an amount that grows with tan θ instead. Mix in a standard (silicon, LaB₆) or level the sample carefully, as in the Protocol.',
  },
]

export const PROTOCOL = {
  grind: {
    title: 'Grind each sample to a fine powder',
    why: 'Thousands of randomly oriented crystallites put some in the right orientation for every (hkl). Coarse grains give spotty, wrong intensities.',
    action: 'Grind in an agate mortar for 5 minutes',
  },
  mount: {
    title: 'Load the holder and level the surface',
    why: 'The surface must sit exactly on the goniometer axis. A surface 0.1 mm too high shifts every peak.',
    good: 'Level it with a glass slide, flush with the rim',
    bad: 'Press it down with a finger, slightly heaped',
    badNote: 'The surface now sits about 0.15 mm high. Watch what that does to your lattice parameter later.',
  },
  source: {
    title: 'Choose the X-ray source',
    why: 'Copper is the laboratory standard. Molybdenum reaches more peaks but crowds them together; cobalt helps with iron-rich samples, which fluoresce under copper.',
  },
  scan: {
    title: 'Set the scan',
    why: 'A wider range catches more peaks for indexing; a smaller step and longer counting give sharper, less noisy data but take longer.',
  },
}

export const SUMMARY = {
  takeaways: [
    "Peaks appear only where 2d sin θ is a whole number of wavelengths, and many planes make them sharp.",
    'Each peak belongs to a family of planes (hkl); for cubic crystals d = a / √(h² + k² + l²).',
    'Systematic absences fingerprint the lattice: BCC needs h + k + l even, FCC needs all odd or all even, diamond also removes (200) and (222).',
    'Indexing the sin²θ ladder gives the lattice parameter; matching it to references names the phase.',
    'Peak widths give crystallite size, peak shifts can be sample height, and similar atoms can hide peaks.',
  ],
  equations: [
    {name: "Bragg's law", eq: 'nλ = 2d sin θ'},
    {name: 'Cubic d-spacing', eq: 'd = a / √(h² + k² + l²)'},
    {name: 'Indexing ladder', eq: 'sin²θ = (λ² / 4a²)(h² + k² + l²)'},
    {name: 'Scherrer', eq: 'τ = Kλ / (β cos θ)'},
  ],
  next: [
    {href: '/course/beginners-guide-to-materials-modeling-using-quantum-espresso', title: 'Model these crystals with DFT', text: 'Our Quantum ESPRESSO course: from a crystal structure to its energy, bands and density of states.'},
    {href: '/tools/quantumespresso/ibrav-explorer', title: 'Explore Bravais lattices', text: 'A free tool: every lattice type, its vectors and its cell.'},
    {href: '/courses', title: 'More courses', text: 'Cyclic voltammetry, molecular orbitals, band structures and more are on the way.'},
  ],
}
