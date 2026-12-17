// Free bioinformatics tools (/tools/bioinformatics/): the everyday sequence and bench calculations —
// reverse complement, translation and ORFs, GC and composition, protein parameters, primer Tm,
// qPCR 2^-ddCt and DNA quantity. The tools themselves: src/theme/tools/bio/.
import type {QeTool} from './qe-tools'

export type BioTool = QeTool

export const BIO_BASE = '/tools/bioinformatics'

export const bioHub = {
  title: 'Free bioinformatics tools',
  seoTitle: 'Free Bioinformatics Tools – Reverse Complement, Translation, Tm',
  lead: 'Seven sequence and bench calculators that run entirely in your browser: reverse complement, DNA to protein translation and ORF finding, GC content and composition, protein molecular weight and pI, primer melting temperature, qPCR 2^\u2212\u0394\u0394Ct, and DNA quantity from mass, moles or A260.',
  groups: {
    build: 'Work with sequences',
    analyze: 'Measure and predict',
    workflow: 'Plan the experiment',
  },
}

/** Nothing promoted beside these pages yet. */
export const bioPromo = {}

export const bioTools: BioTool[] = [
  {
    slug: 'reverse-complement',
    name: 'Reverse complement tool',
    seoTitle: 'Reverse Complement Tool – DNA and RNA, Online and Free',
    description: 'Paste DNA or RNA and get the reverse complement, complement or reverse, with ambiguity codes handled and FASTA in and out.',
    group: 'build', icon: 'list',
    lead: 'The reverse complement is the sequence of the other strand, read 5\u2032 to 3\u2032. Paste a sequence or a FASTA file and get it back instantly, along with the plain complement and the reverse, ready to copy.',
    steps: ['Paste your sequence, or upload a FASTA file. Numbers, spaces and line breaks are ignored.', 'Choose DNA or RNA \u2014 RNA gives U where DNA gives T.', 'Read the reverse complement, and the complement and reverse below it if you need them.', 'Copy the result, or download it as FASTA with the header kept.'],
    faq: [
      {q: 'What is the reverse complement of a DNA sequence?', a: 'It is the sequence of the opposite strand written in the normal 5\u2032 to 3\u2032 direction. You swap each base for its partner (A\u2194T, G\u2194C) and then read the result backwards. The reverse complement of 5\u2032-GATTACA-3\u2032 is 5\u2032-TGTAATC-3\u2032.'},
      {q: 'Why do I need the reverse complement?', a: 'Because a reverse primer, an antisense probe, an siRNA guide strand and a gene annotated on the minus strand are all written as the reverse complement of the strand you are looking at. Ordering the complement without reversing it is one of the most common wet-lab mistakes.'},
      {q: 'Does it handle ambiguity codes?', a: 'Yes. All IUPAC codes are complemented correctly \u2014 R\u2194Y, K\u2194M, B\u2194V, D\u2194H, and S, W and N map to themselves. Lower case stays lower case, so masked regions survive the conversion.'},
      {q: 'What about RNA?', a: 'Choose RNA and U is used instead of T. If you paste RNA and choose DNA, the U is read back as T, so you can move between the two freely.'},
      {q: 'Is my sequence uploaded anywhere?', a: 'No. The whole calculation runs in your browser in JavaScript. Nothing you paste or upload leaves your computer, which matters if you work with unpublished or patient-derived sequence.'},
    ],
    related: ['dna-to-protein-translator', 'gc-content-calculator', 'primer-tm-calculator'],
  },
  {
    slug: 'dna-to-protein-translator',
    name: 'DNA to protein translator and ORF finder',
    seoTitle: 'DNA to Protein Translation and ORF Finder – Six Frames, Free',
    description: 'Translate DNA or RNA in any frame or all six, find open reading frames, and switch between the standard, bacterial and mitochondrial genetic codes.',
    group: 'build', icon: 'text',
    lead: 'Translate a coding sequence, check all six frames to find the right one, or scan for open reading frames above a length you choose. Three genetic codes, one- or three-letter output, and the nucleotide sequence of every ORF.',
    steps: ['Paste DNA or RNA, or upload a FASTA file.', 'Pick a reading frame, or choose six-frame translation to see them all at once.', 'Choose the genetic code \u2014 standard, bacterial, or vertebrate mitochondrial.', 'Switch to the ORF finder to list every open reading frame, with its strand, position, length and protein.'],
    faq: [
      {q: 'How do I translate DNA to protein?', a: 'Read the sequence in groups of three from a chosen start point, and look each codon up in the genetic code. Frame 1 starts at the first base, frame 2 at the second, frame 3 at the third, and frames \u22121 to \u22123 do the same on the reverse complement. Paste the sequence here and all six are done for you.'},
      {q: 'What is an open reading frame?', a: 'A stretch that starts at a start codon (usually ATG) and runs to the next in-frame stop codon without hitting one in between. A long ORF in a genome is evidence of a protein-coding gene; a short one often happens by chance, which is why a minimum length of 100 codons or so is normally applied.'},
      {q: 'Which genetic code should I use?', a: 'The standard code for nuclear genes in almost every organism. The bacterial code if you are working in bacteria and need GTG and TTG counted as starts. The vertebrate mitochondrial code for mitochondrial genes, where TGA codes for tryptophan instead of stopping, ATA is methionine, and AGA and AGG are stops \u2014 use the wrong one there and your protein ends far too early.'},
      {q: 'Why does my translation have a stop codon in the middle?', a: 'Almost always the wrong frame or the wrong strand. Run the six-frame translation: the correct one is usually the only frame with a long uninterrupted stretch. If every frame is broken, check for a sequencing indel, or for a genomic sequence that still contains introns.'},
      {q: 'What does the asterisk mean?', a: 'An asterisk marks a stop codon. An X means a codon that could not be read \u2014 usually an N or another ambiguity code in the sequence.'},
    ],
    related: ['reverse-complement', 'protein-properties-calculator', 'gc-content-calculator'],
  },
  {
    slug: 'gc-content-calculator',
    name: 'GC content and sequence statistics',
    seoTitle: 'GC Content Calculator – Base Composition and GC Skew, Free',
    description: 'Base composition, GC and AT content, GC in a sliding window, GC skew, molecular weight and codon usage for any DNA or RNA sequence.',
    group: 'analyze', icon: 'chart',
    lead: 'Everything you normally want to know about a sequence at a glance: how long it is, what it is made of, where the GC-rich regions are, and \u2014 if it is a coding sequence \u2014 which codons it uses.',
    steps: ['Paste a sequence or upload a FASTA file with one or many records.', 'Read the length, base counts, GC and AT percentages and molecular weight.', 'Set a window size to see GC content plotted along the sequence.', 'Open the codon usage table if your sequence is a coding region.'],
    faq: [
      {q: 'How do you calculate GC content?', a: 'GC content is the number of G and C bases divided by the total number of unambiguous bases, as a percentage. Ambiguity codes such as N are excluded from the denominator here, which is the usual convention \u2014 counting them would quietly lower every value.'},
      {q: 'What is a normal GC content?', a: 'It depends entirely on the organism. Human genomic DNA averages around 41 %, E. coli about 50 %, Plasmodium falciparum below 20 %, and some actinobacteria above 70 %. Within one genome, coding regions and CpG islands are usually GC-richer than the surrounding sequence.'},
      {q: 'Why does GC content matter for PCR?', a: 'GC pairs have three hydrogen bonds to AT\u2019s two, so GC-rich templates melt at a higher temperature and are harder to denature and amplify. Above roughly 65 % GC, expect secondary structure, and consider DMSO or betaine and a higher denaturation temperature.'},
      {q: 'What is GC skew?', a: 'GC skew is (G \u2212 C) / (G + C) measured in a sliding window. In bacterial genomes it flips sign at the replication origin and again at the terminus, because the leading and lagging strands accumulate different mutational biases, so it is used to locate oriC.'},
      {q: 'What is the molecular weight of my sequence?', a: 'The tool gives the single-stranded and double-stranded weights from the actual base composition, using the standard monophosphate nucleotide masses. For a rough check, double-stranded DNA is about 650 Da per base pair.'},
    ],
    related: ['reverse-complement', 'primer-tm-calculator', 'dna-quantity-converter'],
  },
  {
    slug: 'protein-properties-calculator',
    name: 'Protein molecular weight and pI calculator',
    seoTitle: 'Protein Molecular Weight, pI and Extinction Coefficient Calculator',
    description: 'Molecular weight, theoretical pI, extinction coefficient at 280 nm, amino acid composition, GRAVY, instability and aliphatic index from a protein sequence.',
    group: 'analyze', icon: 'layers',
    lead: 'Paste a protein sequence and get the numbers you need before you express, purify or quantify it: mass, isoelectric point, the A280 that corresponds to 1 mg/mL, composition, charge at any pH and the standard hydropathy indices.',
    steps: ['Paste a protein sequence in one-letter code, or a FASTA record.', 'Read the molecular weight, theoretical pI and extinction coefficients.', 'Use the A280 figure to turn your spectrophotometer reading into mg/mL.', 'Check the composition, net charge at your buffer pH and the GRAVY and aliphatic indices.'],
    faq: [
      {q: 'How is the theoretical pI calculated?', a: 'By finding the pH at which the summed charge of every ionisable group is zero, using the Bjellqvist pK values that ExPASy ProtParam uses. It is a sequence-only estimate: it ignores folding, buried residues, bound ligands and post-translational modifications, so a measured pI can differ by a few tenths of a unit.'},
      {q: 'What is the extinction coefficient used for?', a: 'To turn an absorbance at 280 nm into a concentration. The value is 5500 M\u207b\u00b9cm\u207b\u00b9 per tryptophan, 1490 per tyrosine and 125 per cystine, so a protein with no Trp and no Tyr cannot be quantified by A280 at all \u2014 use a Bradford or BCA assay instead.'},
      {q: 'Why does the tool give two extinction coefficients?', a: 'One assumes every pair of cysteines forms a disulfide (cystine), the other assumes all cysteines are reduced. Use the reduced value for a protein purified with DTT or TCEP, and the cystine value for a secreted or oxidised protein.'},
      {q: 'What does GRAVY mean?', a: 'The grand average of hydropathy: the mean Kyte\u2013Doolittle value over every residue. Positive is hydrophobic, negative hydrophilic. Most soluble globular proteins fall between \u22120.5 and 0; a strongly positive GRAVY suggests a membrane protein or a candidate for inclusion bodies.'},
      {q: 'Is the molecular weight average or monoisotopic?', a: 'The weight shown is the average mass, which is what you compare against an SDS-PAGE gel or an ESI deconvolution. It assumes a free N- and C-terminus and no modifications, so add the mass of any tag, signal peptide or glycan yourself.'},
    ],
    related: ['dna-to-protein-translator', 'gc-content-calculator', 'dna-quantity-converter'],
  },
  {
    slug: 'primer-tm-calculator',
    name: 'Primer melting temperature calculator',
    seoTitle: 'Primer Tm Calculator – Nearest-Neighbour, Salt Corrected, Free',
    description: 'Melting temperature for PCR primers by the nearest-neighbour method with salt and magnesium correction, plus GC clamp, self-dimer and hairpin checks and a suggested annealing temperature.',
    group: 'workflow', icon: 'target',
    lead: 'The Tm that matters is the one that includes your actual salt, magnesium and primer concentrations. This calculator uses the SantaLucia nearest-neighbour thermodynamics with the standard corrections, and flags the design problems that waste a PCR.',
    steps: ['Paste one primer, or a forward and reverse pair.', 'Enter your primer concentration and the salt, magnesium and dNTP concentrations of your buffer.', 'Read the Tm, GC content, GC clamp and the suggested annealing temperature.', 'Check the warnings \u2014 Tm mismatch between the pair, runs of one base, self-dimers and hairpins.'],
    faq: [
      {q: 'How is primer Tm calculated?', a: 'By the nearest-neighbour method: each of the ten dinucleotide steps contributes a known \u0394H and \u0394S, these are summed with initiation terms, the entropy is corrected for salt, and Tm = \u0394H / (\u0394S + R\u00b7ln(C\u209c/4)) \u2212 273.15. This gives a far better value than the old 2(A+T) + 4(G+C) rule, which this tool also shows for comparison.'},
      {q: 'What annealing temperature should I use?', a: 'A common starting point is the lower primer Tm minus about 5 \u00b0C. If you get non-specific bands, raise it; if you get nothing, lower it or run a gradient. With a hot-start polymerase and a high-fidelity buffer, follow the manufacturer\u2019s rule instead, since several of them define Tm differently.'},
      {q: 'Why is my calculated Tm different from another website?', a: 'Because the salt correction, the primer concentration and the thermodynamic table differ between calculators. The important thing is to use one method consistently for both primers in a pair. This tool states the method and every concentration it used, so the number is reproducible.'},
      {q: 'Does magnesium affect Tm?', a: 'Strongly, and leaving it out is the usual reason a calculated Tm is several degrees too low. Divalent magnesium stabilises the duplex far more than sodium does. The tool converts your Mg\u00b2\u207a and dNTP concentrations into an equivalent monovalent concentration before applying the salt correction.'},
      {q: 'What makes a good PCR primer?', a: '18\u201324 bases, 40\u201360 % GC, a Tm between about 55 and 65 \u00b0C, a G or C at the 3\u2032 end, no run of four or more identical bases, no strong self-dimer or hairpin, and a forward and reverse Tm within about 2 \u00b0C of each other. The tool checks each of these.'},
    ],
    related: ['reverse-complement', 'gc-content-calculator', 'delta-delta-ct-calculator'],
  },
  {
    slug: 'delta-delta-ct-calculator',
    name: 'qPCR 2^\u2212\u0394\u0394Ct calculator',
    seoTitle: 'qPCR \u0394\u0394Ct Calculator – Relative Gene Expression, Free',
    description: 'Relative gene expression from qPCR Ct values by the Livak 2^\u2212\u0394\u0394Ct method or the Pfaffl efficiency-corrected method, with replicate averaging and error bars.',
    group: 'workflow', icon: 'chart',
    lead: 'Enter the Ct values for your target and reference genes in the treated and control samples, and get the fold change, log2 fold change and the spread across replicates \u2014 by Livak\u2019s method, or Pfaffl\u2019s if your efficiencies are not 100 %.',
    steps: ['Enter the Ct replicates for the target gene and the reference gene, in both the sample and the control.', 'Choose 2^\u2212\u0394\u0394Ct, or Pfaffl if you have measured amplification efficiencies.', 'Read \u0394Ct, \u0394\u0394Ct, the fold change and the log2 fold change.', 'Use the standard-curve box to turn a slope into an efficiency before you decide which method to use.'],
    faq: [
      {q: 'How does the 2^\u2212\u0394\u0394Ct method work?', a: 'Subtract the reference gene Ct from the target Ct in each sample to get \u0394Ct, subtract the control\u2019s \u0394Ct from the treated sample\u2019s \u0394Ct to get \u0394\u0394Ct, then raise 2 to the power of minus that. A \u0394\u0394Ct of \u22122 means four-fold up; +1 means two-fold down.'},
      {q: 'When should I use the Pfaffl method instead?', a: 'When the target and reference genes do not amplify with the same efficiency. Livak\u2019s method assumes both are close to 100 % and doubling every cycle; if your standard curves say 85 % and 102 %, that assumption inflates or deflates the fold change, and Pfaffl\u2019s formula uses the measured efficiencies instead.'},
      {q: 'How do I calculate amplification efficiency?', a: 'Run a dilution series, plot Ct against the log of the template amount, and take the slope. Efficiency = (10^(\u22121/slope) \u2212 1) \u00d7 100 %. A slope of \u22123.32 is exactly 100 %. Anything between about 90 and 110 % is acceptable; outside that, redesign the primers.'},
      {q: 'Which reference gene should I use?', a: 'One that genuinely does not change under your treatment \u2014 which is an empirical question, not a default. GAPDH and \u03b2-actin are common but are regulated in many conditions. Validating two or three reference genes and using their geometric mean is the standard that reviewers now expect.'},
      {q: 'How do I report the error?', a: 'Average the Ct replicates, propagate their standard deviations through the \u0394Ct and \u0394\u0394Ct steps, and present the result as a range from 2^\u2212(\u0394\u0394Ct + SD) to 2^\u2212(\u0394\u0394Ct \u2212 SD). The tool does this for you. Because the fold change is exponential, that range is asymmetric \u2014 do not report a single \u00b1 value.'},
    ],
    related: ['primer-tm-calculator', 'dna-quantity-converter', 'gc-content-calculator'],
  },
  {
    slug: 'dna-quantity-converter',
    name: 'DNA and RNA quantity converter',
    seoTitle: 'DNA Quantity Converter – ng to pmol, Copy Number and A260',
    description: 'Convert between mass, moles, copy number and concentration for DNA and RNA, from a length or a sequence, and read concentration and purity from A260, A280 and A230.',
    group: 'workflow', icon: 'coin',
    lead: 'The conversions you reach for when setting up a ligation, a qPCR standard curve or a sequencing library: ng to pmol, pmol to copies, molarity from ng/\u00b5L, and ng/\u00b5L from a nanodrop reading, with the 260/280 and 260/230 ratios interpreted.',
    steps: ['Choose double-stranded DNA, single-stranded DNA or RNA.', 'Give the length in bases or base pairs, or paste the actual sequence for an exact molecular weight.', 'Enter a mass, a number of moles or a concentration \u2014 the rest are filled in.', 'Use the A260 panel to convert a spectrophotometer reading into ng/\u00b5L and check the purity ratios.'],
    faq: [
      {q: 'How do I convert ng to pmol of DNA?', a: 'pmol = (ng \u00d7 1000) / molecular weight in g/mol. For double-stranded DNA the molecular weight is about 650 g/mol per base pair, so 1 \u00b5g of a 1 kb fragment is roughly 1.5 pmol. Paste the sequence instead of a length and the exact weight is used.'},
      {q: 'How many copies are in my sample?', a: 'Copies = moles \u00d7 6.022 \u00d7 10\u00b2\u00b3. The tool reports copies and copies per microlitre, which is what you need to make a qPCR standard curve from a plasmid or a gBlock.'},
      {q: 'What does an A260 of 1 mean?', a: 'In a 1 cm path length, an A260 of 1.0 is about 50 ng/\u00b5L for double-stranded DNA, 33 ng/\u00b5L for single-stranded DNA or oligos, and 40 ng/\u00b5L for RNA. Multiply by your dilution factor. Note that short oligos are better quantified from their own calculated extinction coefficient than from the 33 ng/\u00b5L rule.'},
      {q: 'What should the 260/280 ratio be?', a: 'About 1.8 for clean DNA and 2.0 for clean RNA. A low ratio points to protein or phenol carry-over. The 260/230 ratio should be 2.0\u20132.2; a low value points to guanidine salts, phenol or carbohydrate, and is the usual reason a sample fails in a downstream enzymatic reaction despite a good 260/280.'},
      {q: 'How much insert do I need for a ligation?', a: 'A 3:1 insert-to-vector molar ratio is the usual starting point. Convert both to pmol here first: equal masses of a 5 kb vector and a 500 bp insert are a 1:10 molar ratio, not 1:1, which is why mass-based ligations so often fail.'},
    ],
    related: ['gc-content-calculator', 'delta-delta-ct-calculator', 'protein-properties-calculator'],
  },
]

export const bioToolBySlug: Record<string, BioTool> = Object.fromEntries(bioTools.map((t) => [t.slug, t]))
