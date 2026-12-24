// Scidart Skills (/skills): the school's in-house catalogue of hands-on skills, one card each.
// It replaces the framed skills.scidart.com app (the owner, 2026-12-12).
//
// To add a skill, add one entry to `skills` below:
//   - an interactive simulation: build its lab first (src/pages/labs/<slug>.astro, listed in
//     src/theme/content/labs.ts) and point `href` at it;
//   - a course on this site: `kind: 'course'` and `href: '/course/<slug>'`;
//   - not ready yet: leave `href` out and the card shows "Coming soon".
// Its cover goes in public/skills/<slug>.svg (or .webp / .jpg), 16:9, about 640 x 360.
// A new area: add it to SKILL_AREAS; the hub's filter shows only areas that have a skill.

import {labBySlug} from './labs'

export type SkillArea = 'instrumentation' | 'materials' | 'chemistry' | 'computational' | 'analytical'
export type SkillKind = 'simulation' | 'course'

export const SKILL_AREAS: Record<SkillArea, string> = {
  instrumentation: 'Instrumentation',
  materials: 'Materials science',
  chemistry: 'Chemistry',
  computational: 'Computational',
  analytical: 'Analytical methods',
}

export const SKILL_KINDS: Record<SkillKind, {label: string; icon: string; cta: string}> = {
  simulation: {label: 'Interactive simulation', icon: 'play', cta: 'Start the simulation'},
  course: {label: 'Short course', icon: 'book', cta: 'Open the course'},
}

export interface Skill {
  slug: string
  title: string
  /** One or two lines for the card. */
  lead: string
  area: SkillArea
  kind: SkillKind
  level: string
  minutes: number
  /** What a learner can do after it (the card's chips). */
  outcomes: string[]
  /** The card's cover, a path on this site. */
  image: string
  /** Where the card goes; none: "Coming soon". */
  href?: string
}

export const skillsHub = {
  eyebrow: 'Scidart Skills',
  title: 'Learn research skills by doing them',
  seoTitle: 'Scidart Skills: Interactive Simulations for Scientists and Engineers',
  lead:
    'Short, hands-on skills built around interactive simulations: run the experiment, watch the science respond, and analyse realistic data, step by step. The first step of every skill is free; Scidart Skills opens them all.',
  how: [
    {icon: 'target', title: 'Predict', text: 'Commit to an answer before you see the data.'},
    {icon: 'play', title: 'Run it', text: 'Set up the experiment and watch the simulation respond.'},
    {icon: 'chart', title: 'Analyse', text: 'Work with data the way you would in your own lab.'},
    {icon: 'sparkle', title: 'Reflect', text: 'Explain what you saw, and see where real samples go wrong.'},
  ],
  listTitle: 'Browse skills',
  comingTitle: 'In development',
  comingText: 'Tell us which skill you want next, and we will build it with you.',
  privacy: 'Runs in your browser. The first step of every skill is free.',
}

/**
 * The subscription that opens every skill (the owner, 2026-12-13): the Scidart Skills membership
 * (SKILLS_MEMBERSHIP, src/lib/data/skills-access.ts). Its prices are the platform's, read by the page's
 * server; these are only the words around them.
 */
export const skillsPlan = {
  name: 'Scidart Skills',
  title: 'Unlock every skill',
  lead: 'One subscription opens every interactive skill, and each new one as it launches.',
  perks: ['Every step of every skill', 'New skills as they launch', 'Your progress kept in this browser', 'Cancel anytime'],
  monthly: 'Monthly',
  yearly: 'Yearly',
  saveNote: (pct: number) => `Save ${pct}%`,
  member: 'Included in your Scidart Skills membership',
  signIn: 'Already a member? Log in',
  soon: 'Subscriptions open soon.',
  firstFree: 'Step 1 is free',
}

// A simulation from the labs catalogue: its words stay in labs.ts, the cover here.
const fromLab = (slug: string): Skill => {
  const l = labBySlug[slug]!
  return {slug, title: l.title, lead: l.lead, area: l.area, kind: 'simulation', level: l.level, minutes: l.minutes, outcomes: l.skills, image: `/skills/${slug}.svg`, href: l.href}
}

export const skills: Skill[] = [
  fromLab('powder-xrd'),
  fromLab('cyclic-voltammetry'),
  fromLab('molecular-orbitals'),
  fromLab('band-structure'),
  fromLab('beer-lambert'),
  fromLab('nanoparticle-growth'),
  // From the earlier skills.scidart.com (the owner, 2026-12-13): coming soon, mostly instruments.
  ...([
    ['nmr-spectroscopy', 'NMR spectroscopy: from nuclear spins to structure', 'Align spins in a 3D spectrometer, watch the FID form and read a spectrum back to a molecule.', 'Beginner to intermediate', 135, ['Chemical shift', 'Spin coupling', 'Spectrum interpretation']],
    ['mass-spectrometry', 'Mass spectrometry: ionisation and fragmentation', 'Ionise a sample, tune a quadrupole mass filter and read the fragments that identify a molecule.', 'Beginner friendly', 150, ['Electron ionisation', 'Quadrupole filtering', 'Fragmentation patterns']],
    ['hplc-chromatography', 'HPLC: high-performance liquid chromatography', 'Walk through the instrument stack, watch molecules separate on the column and run a separation.', 'Intermediate', 75, ['Column chemistry', 'Retention time', 'Peak resolution']],
    ['ir-spectroscopy', 'Infrared spectroscopy and FTIR analysis', 'See how a Michelson interferometer works, then assign functional groups with ATR-FTIR.', 'Beginner to advanced', 150, ['Selection rules', 'Interferometry', 'Functional groups']],
    ['raman-spectroscopy', 'Raman spectroscopy and micro-Raman imaging', 'Scatter light off a sample, read its vibrational fingerprint and map a surface with micro-Raman.', 'Beginner to advanced', 150, ['Inelastic scattering', 'Material fingerprints', 'Raman mapping']],
    ['uv-vis-spectroscopy', 'UV-Vis spectroscopy: absorption and concentration', 'Follow light through a dual-beam spectrophotometer and measure concentration with Beer-Lambert.', 'Beginner friendly', 45, ['Monochromators', 'Cuvettes', 'Beer-Lambert law']],
    ['xps-spectroscopy', 'X-ray photoelectron spectroscopy (XPS)', 'Operate a UHV spectrometer, read core-level binding energies and their chemical shifts.', 'Intermediate to advanced', 90, ['Photoemission', 'Binding energy', 'Chemical shifts']],
    ['single-crystal-xrd', 'Single-crystal X-ray diffraction', 'Mount a crystal on a goniometer, collect a diffraction pattern and solve its 3D structure.', 'Intermediate to advanced', 90, ['Goniometry', 'Reciprocal space', 'Structure solution']],
    ['atomic-force-microscopy', 'Atomic force microscopy (AFM)', 'Align the laser, bring the tip down and image a surface at the nanoscale, then run force curves.', 'Beginner friendly', 75, ['Tip and cantilever', 'Imaging modes', 'Force spectroscopy']],
    ['electron-microscopy', 'Electron microscopy: SEM and TEM', 'Explore the column, compare scanning and transmission imaging, and analyse real samples.', 'Intermediate', 80, ['Electron optics', 'SEM vs TEM', 'Image analysis']],
    ['fluorescence-microscopy', 'Fluorescence microscopy and live-cell imaging', 'Pick fluorophores and filter cubes, compare widefield and confocal, and image stained cells.', 'Beginner friendly', 45, ['Fluorophores', 'Filter cubes', 'Confocal imaging']],
    ['gel-electrophoresis', 'Gel electrophoresis and molecular sizing', 'Run agarose and SDS-PAGE gels, calibrate with a ladder and size DNA and protein bands.', 'Beginner to advanced', 150, ['Agarose and SDS-PAGE', 'Ladders', 'Band sizing']],
    ['spin-coating', 'Spin coating: thin-film deposition', 'Deposit, spin up, spin off and evaporate: see how speed and viscosity set film thickness.', 'Beginner', 45, ['Process stages', 'Film thickness', 'Defects']],
    ['microfluidics-lab-on-chip', 'Microfluidics and single-cell lab-on-a-chip', 'Make a PDMS chip, generate picolitre droplets and sort single cells at high speed.', 'Advanced', 270, ['Soft lithography', 'Droplet generation', 'Cell sorting']],
  ] as const).map(([slug, title, lead, level, minutes, outcomes]): Skill => ({slug, title, lead, area: 'instrumentation', kind: 'simulation', level, minutes, outcomes: [...outcomes], image: `/skills/${slug}.svg`})),
  {slug: 'molecular-docking', title: 'Molecular docking for drug design', lead: 'Explore protein structures and binding pockets, then dock a drug into its target.', area: 'computational', kind: 'simulation', level: 'Beginner', minutes: 60, outcomes: ['Binding pockets', 'Docking scores', 'Drug-target complexes'], image: '/skills/molecular-docking.svg'},
  {slug: 'intro-to-nanomaterials', title: 'Introduction to nanomaterials', lead: 'From 0D dots to 3D networks: quantum confinement, synthesis routes and how each is characterised.', area: 'materials', kind: 'simulation', level: 'Beginner to intermediate', minutes: 90, outcomes: ['0D to 3D', 'Quantum confinement', 'Characterisation'], image: '/skills/intro-to-nanomaterials.svg'},
]

/**
 * Where a skill that is not built yet sends people. The `/skills` hub was folded into the course
 * catalogue on 24 Dec 2026 (the owner), so that there is one place to learn and one kind of thing
 * to enrol in; this file is kept because the tool hubs and the dashboard still read its catalogue.
 * The full list, as it stood that day, is written out in blog-rewrites/SKILL-TOPICS.md.
 */
export const SKILLS_PATH = '/courses'
