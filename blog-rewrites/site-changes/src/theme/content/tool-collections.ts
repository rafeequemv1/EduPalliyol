// The free tool collections (/tools/<niche>/): one entry per niche, with its tools, page text and
// what its pages promote. The main /tools hub shows one minimal card per entry. Add a niche here
// when its tools exist (src/theme/tools/<niche>/, src/islands/<niche>/, src/pages/tools/<niche>/).
import {promo as qePromo, qeTools, qeToolBySlug, toolsHub, QE_BASE, type QeTool} from './qe-tools'
import {orcaHub, orcaPromo, orcaTools, orcaToolBySlug, ORCA_BASE} from './orca-tools'
import {gaussianHub, gaussianPromo, gaussianTools, gaussianToolBySlug, GAUSSIAN_BASE} from './gaussian-tools'
import {compchemHub, compchemPromo, compchemTools, compchemToolBySlug, COMPCHEM_BASE} from './compchem-tools'
import {bioHub, bioPromo, bioTools, bioToolBySlug, BIO_BASE} from './bioinformatics-tools'
import {guideHubs, type GuideHub, type HubGuide} from './guide-hubs'

export type ToolSetKey =
  | 'qe'
  | 'orca'
  | 'gaussian'
  | 'compchem'
  | 'molecular-docking'
  | 'molecular-dynamics'
  | 'bioinformatics'
  | 'data-analysis'
  | 'machine-learning'

export interface ToolSet {
  key: ToolSetKey
  base: string
  /** The program's name, for breadcrumbs and "All … tools". */
  name: string
  title: string
  seoTitle: string
  lead: string
  groups: Record<QeTool['group'], string>
  tools: QeTool[]
  bySlug: Record<string, QeTool>
  /** What its pages promote on the right; nothing (Gaussian) = the tools use the full width. */
  promo: {
    course?: {slug: string; title: string; cover: string; eyebrow: string; pitch: string; points: string[]; cta: string}
    advanced?: {slug: string; title: string; cover: string; cta: string}
    community?: {href: string; title: string; text: string; cta: string}
  }
  /** For structured data: the program the tools are for. */
  about: {name: string; url: string}
  keywords: string
  subCategory: string
  card: {text: string; icon: string}
  /**
   * A hub with no tools yet (bioinformatics, docking…) is a guide instead: where to start, the free
   * software to install, what we are building, and the questions beginners ask. Once its tools exist
   * they go in `tools` and the guide moves below them.
   */
  guide?: HubGuide
}

/** A guide hub (src/theme/content/guide-hubs.ts) as a tool set with no tools yet. */
const fromGuide = (key: ToolSetKey, h: GuideHub): ToolSet => ({
  key,
  base: h.base,
  name: h.name,
  title: h.title,
  seoTitle: h.seoTitle,
  lead: h.lead,
  groups: toolsHub.groups,
  tools: [],
  bySlug: {},
  promo: {},
  about: h.about,
  keywords: h.keywords,
  subCategory: h.subCategory,
  card: h.card,
  guide: h.guide,
})

export const toolSets: Record<ToolSetKey, ToolSet> = {
  qe: {
    key: 'qe',
    base: QE_BASE,
    name: 'Quantum ESPRESSO',
    title: 'Free Quantum ESPRESSO tools',
    seoTitle: 'Free Quantum ESPRESSO Tools for DFT Researchers',
    lead: toolsHub.qeLead,
    groups: toolsHub.groups,
    tools: qeTools,
    bySlug: qeToolBySlug,
    promo: qePromo,
    about: {name: 'Quantum ESPRESSO', url: 'https://www.quantum-espresso.org/'},
    keywords: 'Quantum ESPRESSO, pw.x, DFT',
    subCategory: 'Computational materials science',
    card: {text: 'DFT inputs, pseudopotentials, k-points, error fixes, and band, DOS and EOS plots.', icon: 'layers'},
  },
  orca: {
    key: 'orca',
    base: ORCA_BASE,
    name: 'ORCA',
    title: orcaHub.title,
    seoTitle: orcaHub.seoTitle,
    lead: orcaHub.lead,
    groups: orcaHub.groups,
    tools: orcaTools,
    bySlug: orcaToolBySlug,
    promo: orcaPromo,
    about: {name: 'ORCA', url: 'https://www.faccts.de/orca/'},
    keywords: 'ORCA, quantum chemistry, DFT',
    subCategory: 'Computational chemistry',
    card: {text: 'Inputs, methods and basis sets, output analysis, IR, UV-Vis and NMR spectra, energies and error fixes.', icon: 'target'},
  },
  gaussian: {
    key: 'gaussian',
    base: GAUSSIAN_BASE,
    name: 'Gaussian',
    title: gaussianHub.title,
    seoTitle: gaussianHub.seoTitle,
    lead: gaussianHub.lead,
    groups: gaussianHub.groups,
    tools: gaussianTools,
    bySlug: gaussianToolBySlug,
    promo: gaussianPromo,
    about: {name: 'Gaussian', url: 'https://gaussian.com/'},
    keywords: 'Gaussian 16, Gaussian 09, quantum chemistry, DFT',
    subCategory: 'Computational chemistry',
    card: {text: '.gjf inputs, GenECP, log analysis, imaginary frequencies, Gibbs free energies and error-termination fixes.', icon: 'file'},
  },
  compchem: {
    key: 'compchem',
    base: COMPCHEM_BASE,
    name: 'Computational chemistry',
    title: compchemHub.title,
    seoTitle: compchemHub.seoTitle,
    lead: compchemHub.lead,
    groups: compchemHub.groups,
    tools: compchemTools,
    bySlug: compchemToolBySlug,
    promo: compchemPromo,
    about: {name: 'Computational chemistry', url: 'https://en.wikipedia.org/wiki/Computational_chemistry'},
    keywords: 'computational chemistry, Gaussian, ORCA, Quantum ESPRESSO, input conversion',
    subCategory: 'Computational chemistry',
    card: {text: 'Convert inputs between programs, translate keywords, measure geometries, RMSD, BSSE and error messages.', icon: 'grid'},
  },
  'molecular-docking': fromGuide('molecular-docking', guideHubs['molecular-docking']),
  'molecular-dynamics': fromGuide('molecular-dynamics', guideHubs['molecular-dynamics']),
  bioinformatics: {
    key: 'bioinformatics',
    base: BIO_BASE,
    name: guideHubs.bioinformatics.name,
    title: bioHub.title,
    seoTitle: bioHub.seoTitle,
    lead: bioHub.lead,
    groups: bioHub.groups,
    tools: bioTools,
    bySlug: bioToolBySlug,
    promo: bioPromo,
    about: guideHubs.bioinformatics.about,
    keywords: 'bioinformatics, reverse complement, DNA translation, GC content, primer Tm, qPCR',
    subCategory: guideHubs.bioinformatics.subCategory,
    card: {text: 'Reverse complement, translation and ORFs, GC content, protein pI, primer Tm, qPCR and DNA quantity.', icon: 'list'},
    guide: guideHubs.bioinformatics.guide,
  },
  'data-analysis': fromGuide('data-analysis', guideHubs['data-analysis']),
  'machine-learning': fromGuide('machine-learning', guideHubs['machine-learning']),
}

/** The niches on the main /tools hub, one minimal card each. */
export const toolCollections = Object.values(toolSets).map((s) => ({
  key: s.key,
  href: s.base,
  name: s.name,
  text: s.card.text,
  icon: s.card.icon,
  count: s.tools.length,
  /** A hub with no tools yet says so, rather than "0 free tools". */
  foot: s.tools.length ? `${s.tools.length} free tools` : 'Guide — tools coming',
}))
