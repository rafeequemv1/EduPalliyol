import { describe, it, expect } from 'vitest'

import { ENZYMES, BY_NAME, revcompIupac, siteRegex, expectedFrequency } from '../src/theme/tools/bio/enzymes.js'
import { cutSites, digest, surveyAll, overhangSignature, compatibleWith } from '../src/theme/tools/bio/digest.js'
import { align, BLOSUM62, alignmentBlocks, hamming } from '../src/theme/tools/bio/align.js'
import { USAGE, SYNONYMS, CODONS, cai, relativeAdaptiveness, optimise, gcStats, usageTable, longestRun } from '../src/theme/tools/bio/codon.js'
import { extinction, oligoMass, oligo, dilution, masterMix, NN_EXT, MONO_EXT } from '../src/theme/tools/bio/oligo.js'
import { parseFastaRecords, parseFastq, phred, errorProbability, guessOffset, fileStats, toFasta, toFastq, applyOps, fastaProblems } from '../src/theme/tools/bio/fastx.js'
import { designPrimers, primerStats, primerWarnings, worstDuplex, hairpin } from '../src/theme/tools/bio/primer.js'
import { translate, reverseComplement } from '../src/theme/tools/bio/seq.js'

/**
 * The second wave of bioinformatics tools, checked against things that are true outside this code:
 * the published restriction map of pUC19, brute-force optimal alignments, the Kazusa codon usage
 * tables, the standard oligo extinction coefficients and the FASTQ specification.
 */

/** pUC19 (GenBank L09137 / M77789), the cloning vector every molecular biology course uses. */
const PUC19 = `
TCGCGCGTTTCGGTGATGACGGTGAAAACCTCTGACACATGCAGCTCCCGGAGACGGTCACAGCTTGTCT
GTAAGCGGATGCCGGGAGCAGACAAGCCCGTCAGGGCGCGTCAGCGGGTGTTGGCGGGTGTCGGGGCTGG
CTTAACTATGCGGCATCAGAGCAGATTGTACTGAGAGTGCACCATATGCGGTGTGAAATACCGCACAGAT
GCGTAAGGAGAAAATACCGCATCAGGCGCCATTCGCCATTCAGGCTGCGCAACTGTTGGGAAGGGCGATC
GGTGCGGGCCTCTTCGCTATTACGCCAGCTGGCGAAAGGGGGATGTGCTGCAAGGCGATTAAGTTGGGTA
ACGCCAGGGTTTTCCCAGTCACGACGTTGTAAAACGACGGCCAGTGAATTCGAGCTCGGTACCCGGGGAT
CCTCTAGAGTCGACCTGCAGGCATGCAAGCTTGGCGTAATCATGGTCATAGCTGTTTCCTGTGTGAAATT
GTTATCCGCTCACAATTCCACACAACATACGAGCCGGAAGCATAAAGTGTAAAGCCTGGGGTGCCTAATG
AGTGAGCTAACTCACATTAATTGCGTTGCGCTCACTGCCCGCTTTCCAGTCGGGAAACCTGTCGTGCCAG
CTGCATTAATGAATCGGCCAACGCGCGGGGAGAGGCGGTTTGCGTATTGGGCGCTCTTCCGCTTCCTCGC
TCACTGACTCGCTGCGCTCGGTCGTTCGGCTGCGGCGAGCGGTATCAGCTCACTCAAAGGCGGTAATACG
GTTATCCACAGAATCAGGGGATAACGCAGGAAAGAACATGTGAGCAAAAGGCCAGCAAAAGGCCAGGAAC
CGTAAAAAGGCCGCGTTGCTGGCGTTTTTCCATAGGCTCCGCCCCCCTGACGAGCATCACAAAAATCGAC
GCTCAAGTCAGAGGTGGCGAAACCCGACAGGACTATAAAGATACCAGGCGTTTCCCCCTGGAAGCTCCCT
CGTGCGCTCTCCTGTTCCGACCCTGCCGCTTACCGGATACCTGTCCGCCTTTCTCCCTTCGGGAAGCGTG
GCGCTTTCTCATAGCTCACGCTGTAGGTATCTCAGTTCGGTGTAGGTCGTTCGCTCCAAGCTGGGCTGTG
TGCACGAACCCCCCGTTCAGCCCGACCGCTGCGCCTTATCCGGTAACTATCGTCTTGAGTCCAACCCGGT
AAGACACGACTTATCGCCACTGGCAGCAGCCACTGGTAACAGGATTAGCAGAGCGAGGTATGTAGGCGGT
GCTACAGAGTTCTTGAAGTGGTGGCCTAACTACGGCTACACTAGAAGAACAGTATTTGGTATCTGCGCTC
TGCTGAAGCCAGTTACCTTCGGAAAAAGAGTTGGTAGCTCTTGATCCGGCAAACAAACCACCGCTGGTAG
CGGTGGTTTTTTTGTTTGCAAGCAGCAGATTACGCGCAGAAAAAAAGGATCTCAAGAAGATCCTTTGATC
TTTTCTACGGGGTCTGACGCTCAGTGGAACGAAAACTCACGTTAAGGGATTTTGGTCATGAGATTATCAA
AAAGGATCTTCACCTAGATCCTTTTAAATTAAAAATGAAGTTTTAAATCAATCTAAAGTATATATGAGTA
AACTTGGTCTGACAGTTACCAATGCTTAATCAGTGAGGCACCTATCTCAGCGATCTGTCTATTTCGTTCA
TCCATAGTTGCCTGACTCCCCGTCGTGTAGATAACTACGATACGGGAGGGCTTACCATCTGGCCCCAGTG
CTGCAATGATACCGCGAGACCCACGCTCACCGGCTCCAGATTTATCAGCAATAAACCAGCCAGCCGGAAG
GGCCGAGCGCAGAAGTGGTCCTGCAACTTTATCCGCCTCCATCCAGTCTATTAATTGTTGCCGGGAAGCT
AGAGTAAGTAGTTCGCCAGTTAATAGTTTGCGCAACGTTGTTGCCATTGCTACAGGCATCGTGGTGTCAC
GCTCGTCGTTTGGTATGGCTTCATTCAGCTCCGGTTCCCAACGATCAAGGCGAGTTACATGATCCCCCAT
GTTGTGCAAAAAAGCGGTTAGCTCCTTCGGTCCTCCGATCGTTGTCAGAAGTAAGTTGGCCGCAGTGTTA
TCACTCATGGTTATGGCAGCACTGCATAATTCTCTTACTGTCATGCCATCCGTAAGATGCTTTTCTGTGA
CTGGTGAGTACTCAACCAAGTCATTCTGAGAATAGTGTATGCGGCGACCGAGTTGCTCTTGCCCGGCGTC
AATACGGGATAATACCGCGCCACATAGCAGAACTTTAAAAGTGCTCATCATTGGAAAACGTTCTTCGGGG
CGAAAACTCTCAAGGATCTTACCGCTGTTGAGATCCAGTTCGATGTAACCCACTCGTGCACCCAACTGAT
CTTCAGCATCTTTTACTTTCACCAGCGTTTCTGGGTGAGCAAAAACAGGAAGGCAAAATGCCGCAAAAAA
GGGAATAAGGGCGACACGGAAATGTTGAATACTCATACTCTTCCTTTTTCAATATTATTGAAGCATTTAT
CAGGGTTATTGTCTCATGAGCGGATACATATTTGAATGTATTTAGAAAAATAAACAAATAGGGGTTCCGC
GCACATTTCCCCGAAAAGTGCCACCTGACGTCTAAGAAACCATTATTATCATGACATTAACCTATAAAAA
TAGGCGTATCACGAGGCCCTTTCGTC
`.replace(/\s/g, '')

describe('the restriction enzyme table', () => {
  it('holds the enzymes everyone uses, with the right sites', () => {
    const known: [string, string, number][] = [
      ['EcoRI', 'GAATTC', 1], ['BamHI', 'GGATCC', 1], ['HindIII', 'AAGCTT', 1],
      ['PstI', 'CTGCAG', 5], ['SmaI', 'CCCGGG', 3], ['NotI', 'GCGGCCGC', 2],
      ['XhoI', 'CTCGAG', 1], ['SalI', 'GTCGAC', 1], ['KpnI', 'GGTACC', 5],
      ['NdeI', 'CATATG', 2], ['NcoI', 'CCATGG', 1], ['EcoRV', 'GATATC', 3],
      ['BsaI', 'GGTCTC', 7], ['SfiI', 'GGCCNNNNNGGCC', 8], ['HincII', 'GTYRAC', 3],
    ]
    for (const [name, site, cut] of known) {
      const e = BY_NAME[name.toLowerCase()]
      expect(e, name).toBeTruthy()
      expect(e.site, name).toBe(site)
      expect(e.cut5, name).toBe(cut)
    }
  })

  it('knows which end each enzyme leaves', () => {
    expect(BY_NAME.ecori.ends).toBe("5' overhang")
    expect(BY_NAME.psti.ends).toBe("3' overhang")
    expect(BY_NAME.smai.ends).toBe('blunt')
    expect(BY_NAME.ecorv.ends).toBe('blunt')
    // BsaI cuts outside its own site, which is what makes Golden Gate assembly work.
    expect(BY_NAME.bsai.outside).toBe(true)
    expect(BY_NAME.ecori.outside).toBe(false)
  })

  it('reverse complements IUPAC codes correctly', () => {
    expect(revcompIupac('GAATTC')).toBe('GAATTC')
    expect(revcompIupac('GGTCTC')).toBe('GAGACC')
    expect(revcompIupac('GTYRAC')).toBe('GTYRAC')
    expect(revcompIupac('ACNNNGT')).toBe('ACNNNGT')
    expect(revcompIupac('ATGC')).toBe('GCAT')
  })

  it('turns a site into a pattern that matches what it should', () => {
    expect(new RegExp(siteRegex('GTYRAC')).test('GTCAAC')).toBe(true)
    expect(new RegExp(siteRegex('GTYRAC')).test('GTTGAC')).toBe(true)
    // GTCGAC (a SalI site) is a HincII site too — Y can be C and R can be G.
    expect(new RegExp(siteRegex('GTYRAC')).test('GTCGAC')).toBe(true)
    // But Y is only C or T, so an A there is not a site.
    expect(new RegExp(siteRegex('GTYRAC')).test('GTAAAC')).toBe(false)
    expect(new RegExp(siteRegex('GGCCNNNNNGGCC')).test('GGCCTTTTTGGCC')).toBe(true)
  })

  it('expects a six-cutter once in 4096 bases', () => {
    expect(expectedFrequency('GAATTC')).toBe(4096)
    expect(expectedFrequency('GATC')).toBe(256)
    expect(expectedFrequency('GCGGCCGC')).toBe(65536)
    // Every ambiguous position halves (or quarters) the expected spacing.
    expect(expectedFrequency('GTYRAC')).toBe(1024)
  })

  it('knows which enzymes leave ends that can be ligated together', () => {
    expect(overhangSignature(BY_NAME.bamhi)).toBe('GATC')
    expect(overhangSignature(BY_NAME.bglii)).toBe('GATC')
    // BsaI's overhang is whatever four bases follow the site, so it has no fixed signature.
    expect(overhangSignature(BY_NAME.bsai)).toBe(null)
    const compatible = compatibleWith('BamHI')
    expect(compatible).toContain('BglII')
    expect(compatible).toContain('BclI')
    expect(compatible).not.toContain('EcoRI')
  })
})

describe('digesting pUC19', () => {
  it('is the published 2686 bp sequence', () => {
    expect(PUC19.length).toBe(2686)
    expect(/^[ACGT]+$/.test(PUC19)).toBe(true)
  })

  it('finds the whole multiple cloning site, in the published order', () => {
    // pUC19's polylinker, 5' to 3': EcoRI, SacI, KpnI, XmaI/SmaI, BamHI, XbaI, SalI, PstI, SphI,
    // HindIII — and every one of them cuts exactly once in the whole plasmid.
    const mcs = ['EcoRI', 'SacI', 'KpnI', 'Acc65I', 'XmaI', 'SmaI', 'BamHI', 'XbaI', 'SalI', 'AccI', 'HincII', 'PstI', 'SphI', 'HindIII']
    const at: Record<string, number> = {}
    for (const name of mcs) {
      const sites = cutSites(PUC19, BY_NAME[name.toLowerCase()], { circular: true })
      expect(sites.length, name).toBe(1)
      at[name] = sites[0].top
    }
    const order = ['EcoRI', 'SacI', 'Acc65I', 'KpnI', 'XmaI', 'SmaI', 'BamHI', 'XbaI', 'SalI', 'AccI', 'HincII', 'PstI', 'SphI', 'HindIII']
    for (let i = 1; i < order.length; i++) {
      expect(at[order[i]], `${order[i]} after ${order[i - 1]}`).toBeGreaterThanOrEqual(at[order[i - 1]])
    }
    expect(at.EcoRI).toBe(396)
    expect(at.HindIII).toBe(447)
  })

  it('reproduces the digests people use to check a pUC19 prep', () => {
    // EcoRI + HindIII drops the polylinker out: a 51 bp fragment and the rest of the plasmid.
    const both = digest(PUC19, ['EcoRI', 'HindIII'], { circular: true })
    expect(both.bands).toEqual([2635, 51])
    // PvuII cuts pUC19 twice, giving the textbook 322 and 2364 bp bands.
    const pvuii = digest(PUC19, ['PvuII'], { circular: true })
    expect(pvuii.bands).toEqual([2364, 322])
    // Every digest accounts for the whole plasmid.
    for (const d of [both, pvuii]) {
      expect(d.fragments.reduce((s, f) => s + f.length, 0)).toBe(2686)
    }
  })

  it('places the unique sites outside the polylinker where they are published', () => {
    const once = (name: string) => cutSites(PUC19, BY_NAME[name.toLowerCase()], { circular: true })
    expect(once('ScaI').length).toBe(1)   // in the ampicillin resistance gene
    expect(once('AatII').length).toBe(1)
    expect(once('NdeI').length).toBe(1)
    expect(once('AflIII').length).toBe(1)
    expect(once('PvuI').length).toBe(2)
    expect(once('ScaI')[0].top).toBe(2179)
    expect(once('NdeI')[0].top).toBe(184)
  })

  it('agrees that the standard non-cutters do not cut', () => {
    for (const name of ['NotI', 'XhoI', 'BglII', 'NcoI', 'SpeI', 'ApaI', 'ClaI', 'MluI', 'SacII', 'EagI', 'AgeI', 'AscI', 'PmeI', 'BspEI']) {
      const sites = cutSites(PUC19, BY_NAME[name.toLowerCase()], { circular: true })
      expect(sites.length, name).toBe(0)
    }
  })

  it('cuts where the enzyme says it does, leaving the right overhang', () => {
    const [site] = cutSites(PUC19, BY_NAME.ecori, { circular: true })
    expect(PUC19.slice(site.start, site.start + 6)).toBe('GAATTC')
    expect(site.top).toBe(site.start + 1)        // G^AATTC
    expect(site.bottom).toBe(site.start + 5)     // a four-base 5' overhang
    const cut = digest(PUC19, ['EcoRI'], { circular: true }).cuts[0]
    expect(cut.ends.kind).toBe("5' overhang")
    expect(cut.ends.seq).toBe('AATT')
    const pst = digest(PUC19, ['PstI'], { circular: true }).cuts[0]
    expect(pst.ends.kind).toBe("3' overhang")
    expect(pst.ends.seq).toBe('TGCA')
    expect(digest(PUC19, ['SmaI'], { circular: true }).cuts[0].ends.kind).toBe('blunt')
  })

  it('counts fragments the way a circle and a line differ', () => {
    const circular = digest(PUC19, ['PvuII'], { circular: true })
    const linear = digest(PUC19, ['PvuII'], { circular: false })
    expect(circular.cuts.length).toBe(2)
    expect(circular.fragments.length).toBe(2)       // n cuts, n fragments
    expect(linear.fragments.length).toBe(3)         // n cuts, n + 1 fragments
    expect(linear.fragments.reduce((s, f) => s + f.length, 0)).toBe(2686)
  })

  it('surveys every enzyme at once', () => {
    const s = surveyAll(PUC19, { circular: true })
    expect(s.rows.length).toBeGreaterThan(500)
    expect(s.length).toBe(2686)
    expect(s.unique.map((r) => r.name)).toContain('EcoRI')
    expect(s.nonCutters.map((r) => r.name)).toContain('NotI')
    expect(s.cutters.every((r) => r.count > 0)).toBe(true)
    // A four-cutter cuts a 2686 bp plasmid far more often than an eight-cutter.
    const alu = s.rows.find((r) => r.name === 'AluI')!
    const noti = s.rows.find((r) => r.name === 'NotI')!
    expect(alu.count).toBeGreaterThan(noti.count)
  })

  it('finds a site on either strand when the enzyme is not palindromic', () => {
    // BsaI: GGTCTC one way, GAGACC the other, and both are real sites.
    const seq = 'AAAAGGTCTCAAAAAAAAAAGAGACCAAAA'
    const sites = cutSites(seq, BY_NAME.bsai)
    expect(sites.length).toBe(2)
    expect(sites.map((s) => s.strand).sort()).toEqual([-1, 1])
  })

  it('finds a site that straddles the join of a circle', () => {
    // The plasmid is rotated so that GAATTC is split across the origin.
    const rotated = PUC19.slice(398) + PUC19.slice(0, 398)
    expect(cutSites(rotated, BY_NAME.ecori, { circular: true }).length).toBe(1)
    expect(cutSites(rotated, BY_NAME.ecori, { circular: false }).length).toBe(0)
  })
})

describe('pairwise alignment', () => {
  it('uses the real BLOSUM62 matrix', () => {
    expect(BLOSUM62.W.W).toBe(11)
    expect(BLOSUM62.C.C).toBe(9)
    expect(BLOSUM62.H.H).toBe(8)
    expect(BLOSUM62.P.P).toBe(7)
    expect(BLOSUM62.R.K).toBe(2)
    expect(BLOSUM62.D.E).toBe(2)
    expect(BLOSUM62.F.Y).toBe(3)
    expect(BLOSUM62.I.V).toBe(3)
    expect(BLOSUM62.W.C).toBe(-2)
    // A substitution matrix has to be symmetric.
    for (const a of Object.keys(BLOSUM62)) {
      for (const b of Object.keys(BLOSUM62)) expect(BLOSUM62[a][b], a + b).toBe(BLOSUM62[b][a])
    }
  })

  it('returns the best score any alignment could reach, checked by brute force', () => {
    // An independent, deliberately slow enumeration of every alignment of two short sequences.
    const brute = (a: string, b: string) => {
      const memo = new Map<string, number>()
      const go = (i: number, j: number, last: number): number => {
        if (i === a.length && j === b.length) return 0
        const key = `${i},${j},${last}`
        const hit = memo.get(key)
        if (hit !== undefined) return hit
        let best = -Infinity
        if (i < a.length && j < b.length) best = Math.max(best, (a[i] === b[j] ? 2 : -3) + go(i + 1, j + 1, 0))
        if (i < a.length) best = Math.max(best, -(last === 1 ? 0 : 5) - 2 + go(i + 1, j, 1))
        if (j < b.length) best = Math.max(best, -(last === 2 ? 0 : 5) - 2 + go(i, j + 1, 2))
        memo.set(key, best)
        return best
      }
      return go(0, 0, 0)
    }
    let rng = 12345
    const rand = () => (rng = (rng * 1103515245 + 12345) % 2147483648) / 2147483648
    const seq = (n: number) => Array.from({ length: n }, () => 'ACGT'[Math.floor(rand() * 4)]).join('')
    for (let t = 0; t < 60; t++) {
      const a = seq(1 + Math.floor(rand() * 7))
      const b = seq(1 + Math.floor(rand() * 7))
      expect(align(a, b, { mode: 'global' }).score, `${a} vs ${b}`).toBe(brute(a, b))
    }
  })

  it('never loses or invents a base in the traceback', () => {
    let rng = 999
    const rand = () => (rng = (rng * 1103515245 + 12345) % 2147483648) / 2147483648
    const seq = (n: number) => Array.from({ length: n }, () => 'ACGT'[Math.floor(rand() * 4)]).join('')
    for (let t = 0; t < 40; t++) {
      const a = seq(2 + Math.floor(rand() * 14))
      const b = seq(2 + Math.floor(rand() * 14))
      const r = align(a, b, { mode: 'global' })
      expect(r.alignedA.replace(/-/g, '')).toBe(a)
      expect(r.alignedB.replace(/-/g, '')).toBe(b)
      expect(r.alignedA.length).toBe(r.alignedB.length)
      const l = align(a, b, { mode: 'local' })
      expect(a).toContain(l.alignedA.replace(/-/g, ''))
      expect(b).toContain(l.alignedB.replace(/-/g, ''))
    }
  })

  it('scores identical sequences perfectly and gaps honestly', () => {
    const same = align('ACGTACGTAC', 'ACGTACGTAC')
    expect(same.score).toBe(20)
    expect(same.identity).toBe(1)
    expect(same.gaps).toBe(0)
    const gapped = align('ACGTACGT', 'ACGTCGT')
    expect(gapped.gaps).toBe(1)
    expect(gapped.alignedA.length).toBe(8)
    // A local alignment can never beat a global one on the same pair and the same scoring.
    const a = 'TTTTACGTACGTTTTT', b = 'GGGGACGTACGTGGGG'
    expect(align(a, b, { mode: 'local' }).score).toBeGreaterThanOrEqual(align(a, b, { mode: 'global' }).score)
  })

  it('finds the shared middle of two otherwise unrelated sequences', () => {
    const r = align('CCCCCCCCATGGTGCACCTGACTCCTCCCCCCCC', 'GGGGGGGGATGGTGCACCTGACTCCTGGGGGGGG', { mode: 'local' })
    expect(r.alignedA.replace(/-/g, '')).toBe('ATGGTGCACCTGACTCCT')
    expect(r.identity).toBe(1)
  })

  it('reads protein alignments with the similarity row', () => {
    const r = align('MVHLTPEEKSAVTALWGKV', 'MVHLTPEEKTAVNALWGKV', { kind: 'protein' })
    expect(r.length).toBe(19)
    expect(r.identities).toBe(17)
    expect(r.similars).toBeGreaterThanOrEqual(17)
    expect(r.midline).toContain('|')
    expect(alignmentBlocks(r, 10).length).toBe(2)
  })

  it('counts a Hamming distance', () => {
    expect(hamming('GATTACA', 'GATTACA')).toBe(0)
    expect(hamming('GAGCCTACTAACGGGAT', 'CATCGTAATGACGGCCT')).toBe(7)
  })
})

describe('codon usage and optimisation', () => {
  it('carries usage tables whose frequencies add up', () => {
    expect(Object.keys(USAGE).length).toBeGreaterThanOrEqual(8)
    for (const host of Object.values(USAGE)) {
      for (const [aa, codons] of Object.entries(SYNONYMS)) {
        const sum = codons.reduce((s, c) => s + host.freq[c], 0)
        expect(sum, `${host.key} ${aa}`).toBeCloseTo(1, 1)
      }
      expect(Object.keys(host.freq).length).toBe(64)
    }
    expect(CODONS.length).toBe(64)
  })

  it('matches the codon preferences these organisms are known for', () => {
    // E. coli leans hard on CTG for leucine and barely uses AGA and AGG for arginine — the classic
    // rare codons that stall expression of a eukaryotic gene.
    expect(USAGE.e_coli.freq.CTG).toBeCloseTo(0.5, 2)
    expect(USAGE.e_coli.freq.AGA).toBeLessThan(0.06)
    expect(USAGE.e_coli.freq.AGG).toBeLessThan(0.06)
    // Yeast is the other way round: AGA is its favourite arginine codon.
    expect(USAGE.s_cerevisiae.freq.AGA).toBeGreaterThan(0.4)
    // Human stop codon usage, TGA most common.
    expect(USAGE.h_sapiens.freq.TGA).toBeCloseTo(0.47, 2)
    expect(USAGE.h_sapiens.freq.TAA).toBeCloseTo(0.30, 2)
    expect(USAGE.h_sapiens.freq.TAG).toBeCloseTo(0.24, 2)
  })

  it('gives the best codon a relative adaptiveness of 1', () => {
    const w = relativeAdaptiveness('e_coli')
    expect(w.CTG).toBe(1)
    expect(w.ATG).toBe(1)
    expect(w.TGG).toBe(1)
    expect(w.AGG).toBeLessThan(0.1)
    for (const [, codons] of Object.entries(SYNONYMS)) {
      expect(Math.max(...codons.map((c) => w[c]))).toBeCloseTo(1, 10)
    }
  })

  it('computes CAI the way Sharp and Li define it', () => {
    // A sequence of nothing but each amino acid's favourite codon scores exactly 1.
    const best = optimise('MVHLTPEEKSAVTALWGK*', { host: 'e_coli', strategy: 'best', avoid: [] })
    expect(cai(best.dna, 'e_coli')).toBeCloseTo(1, 10)
    // The same sequence read against a different organism scores lower.
    expect(cai(best.dna, 's_cerevisiae')).toBeLessThan(0.8)
    // Worked by hand: two codons, w(CTG) = 1 and w(AGG) for E. coli, geometric mean of the two.
    const w = relativeAdaptiveness('e_coli')
    expect(cai('CTGAGG', 'e_coli')).toBeCloseTo(Math.sqrt(w.CTG * w.AGG), 10)
  })

  it('writes a coding sequence that translates back to the protein it was given', () => {
    const protein = 'MVHLTPEEKSAVTALWGKVNVDEVGGEALGRLLVVYPWTQRFFESFGDLSTPDAVMGNPKVKAHGKKVLGAFSDGLAHLDNLKGTFATLSELHCDKLHVDPENFRLLGNVLVCVLAHHFGKEFTPPVQAAYQKVVAGVANALAHKYH*'
    for (const host of ['e_coli', 'h_sapiens', 's_cerevisiae']) {
      for (const strategy of ['best', 'balanced', 'sampled']) {
        const r = optimise(protein, { host, strategy })
        expect(translate(r.dna), `${host} ${strategy}`).toBe(protein)
        expect(r.dna.length).toBe(protein.length * 3)
      }
    }
  })

  it('designs out the restriction sites it is asked to avoid', () => {
    const protein = 'MVHLTPEEKSAVTALWGKVNVDEVGGEALGRLLVVYPWTQRFFESFGDLSTPDAVMGNPKVKAHGKKVLGAFSDGLAHLDNLKGTFATLSELHCDKLHVDPENFRLLGNVLVCVLAHHFGKEFTPPVQAAYQKVVAGVANALAHKYH*'
    const avoid = ['EcoRI', 'BamHI', 'HindIII', 'NdeI', 'XhoI', 'NcoI', 'SalI', 'BsaI']
    for (const strategy of ['best', 'balanced', 'sampled']) {
      const r = optimise(protein, { host: 'e_coli', strategy, avoid })
      expect(translate(r.dna)).toBe(protein)
      expect(r.remainingSites, strategy).toHaveLength(0)
      for (const name of avoid) {
        const site = BY_NAME[name.toLowerCase()].site
        expect(r.dna.includes(site), `${strategy} ${name}`).toBe(false)
        expect(r.dna.includes(revcompIupac(site)), `${strategy} ${name} other strand`).toBe(false)
      }
    }
  })

  it('keeps rare codons out and long runs short', () => {
    const protein = 'RRRRRRRRRRIIIIIIIIII'
    const r = optimise(protein, { host: 'e_coli', strategy: 'balanced', avoidRuns: 5 })
    expect(translate(r.dna)).toBe(protein)
    expect(r.dna.includes('AGG')).toBe(false)   // E. coli's rarest arginine codon
    expect(r.dna.includes('ATA')).toBe(false)   // and its rarest isoleucine codon
    expect(longestRun(r.dna)).toBeLessThan(6)
  })

  it('reads the same sequence back as a usage table', () => {
    const dna = 'ATGGTGCACCTGACTCCTGAGGAGAAG'
    const rows = usageTable(dna, 'e_coli')
    const used = rows.filter((r) => r.count > 0)
    expect(used.reduce((s, r) => s + r.count, 0)).toBe(9)
    expect(rows.find((r) => r.codon === 'ATG')!.count).toBe(1)
    expect(rows.find((r) => r.codon === 'CTG')!.count).toBe(1)
    const stats = gcStats(dna)
    expect(stats.length).toBe(27)
    expect(stats.gc).toBeCloseTo(15 / 27, 10)
  })
})

describe('oligonucleotide arithmetic', () => {
  it('uses the standard nearest-neighbour extinction coefficients', () => {
    expect(extinction('A')).toBe(MONO_EXT.A)
    expect(extinction('AA')).toBe(NN_EXT.AA)
    // e = sum of the dinucleotides minus the interior single bases.
    expect(extinction('ACGT')).toBe(NN_EXT.AC + NN_EXT.CG + NN_EXT.GT - MONO_EXT.C - MONO_EXT.G)
    expect(extinction('ACGT')).toBe(40300)
    // A longer oligo absorbs more, and a GC-rich one absorbs less than an AT-rich one of the
    // same length, which is why A260 overestimates GC-rich oligos if you use the 33 ng/µL rule.
    expect(extinction('AAAAAAAAAA')).toBeGreaterThan(extinction('GGGGGGGGGG'))
    expect(extinction('ACGTACGTAC')).toBeGreaterThan(extinction('ACGTA'))
  })

  it('weighs an oligo the way a supplier does', () => {
    // A 17-mer M13 primer: about 5.2 kDa, and a µg per OD260 in the usual 25-35 range.
    const o = oligo('GTAAAACGACGGCCAGT', { nmol: 25 })!
    expect(o.length).toBe(17)
    expect(o.mw).toBeGreaterThan(5100)
    expect(o.mw).toBeLessThan(5300)
    expect(o.fromA260.ugPerOd).toBeGreaterThan(25)
    expect(o.fromA260.ugPerOd).toBeLessThan(35)
    expect(o.ug).toBeCloseTo((25 * o.mw) / 1000, 8)
  })

  it('resuspends and dilutes by the arithmetic people do on paper', () => {
    // 25 nmol at 100 µM needs 250 µL: µM = nmol × 1000 / µL.
    const o = oligo('GTAAAACGACGGCCAGT', { nmol: 25, stockUm: 100, workingUm: 10, workingUl: 100 })!
    expect(o.stockUl).toBeCloseTo(250, 10)
    // 10 µM in 100 µL from a 100 µM stock is 10 µL of stock and 90 µL of water.
    expect(o.takeUl).toBeCloseTo(10, 10)
    expect(o.dilutentUl).toBeCloseTo(90, 10)
    const d = dilution({ c1: 100, c2: 10, v2: 100 })!
    expect(d.v1).toBeCloseTo(10, 10)
    expect(d.solvedFor).toBe('v1')
    expect(dilution({ c1: 100, v1: 5, v2: 50 })!.c2).toBeCloseTo(10, 10)
  })

  it('reads an A260 back to a concentration through Beer-Lambert', () => {
    const seq = 'GTAAAACGACGGCCAGT'
    const o = oligo(seq, { a260: 0.5, dilution: 50 })!
    const expected = (0.5 * 50) / extinction(seq)
    expect(o.fromA260.um).toBeCloseTo(expected * 1e6, 8)
    expect(o.fromA260.ngPerUl).toBeCloseTo(expected * o.mw * 1000, 6)
  })

  it('scales a master mix with the extra you always need', () => {
    const mix = masterMix([{ name: 'Buffer', perReaction: 5 }, { name: 'dNTP', perReaction: 1 }], 10, 10)
    expect(mix.perReaction).toBe(6)
    expect(mix.factor).toBeCloseTo(11, 10)
    expect(mix.rows[0].total).toBeCloseTo(55, 10)
    expect(mix.total).toBeCloseTo(66, 10)
  })
})

describe('FASTA and FASTQ handling', () => {
  const fasta = '>seq1 first\nACGTACGTAC\nGGGG\n>seq2 second\nTTTTNNNN\n>seq1 again\nAC\n'

  it('parses records, ids and descriptions', () => {
    const rs = parseFastaRecords(fasta)
    expect(rs.length).toBe(3)
    expect(rs[0].id).toBe('seq1')
    expect(rs[0].description).toBe('first')
    expect(rs[0].seq).toBe('ACGTACGTACGGGG')
    expect(rs[1].seq).toBe('TTTTNNNN')
    // A bare sequence with no header is still read.
    expect(parseFastaRecords('ACGT\nACGT')[0].seq).toBe('ACGTACGT')
  })

  it('reports the problems a file has', () => {
    const problems = fastaProblems(parseFastaRecords(fasta))
    expect(problems.some((p) => /id appears again/.test(p.text))).toBe(true)
    expect(fastaProblems(parseFastaRecords('>a\nACGT')).length).toBe(0)
  })

  it('summarises a file the way a read report does', () => {
    const rs = parseFastaRecords('>a\n' + 'A'.repeat(100) + '\n>b\n' + 'GC'.repeat(100) + '\n>c\n' + 'ACGT'.repeat(25))
    const st = fileStats(rs)
    expect(st.records).toBe(3)
    expect(st.bases).toBe(100 + 200 + 100)
    expect(st.min).toBe(100)
    expect(st.max).toBe(200)
    expect(st.mean).toBeCloseTo(400 / 3, 8)
    expect(st.median).toBe(100)
    // N50: the length at which half the bases sit in reads at least that long.
    expect(st.n50).toBe(200)
    expect(st.gc).toBeCloseTo((0 + 200 + 50) / 400, 8)
  })

  it('decodes Phred quality exactly as the FASTQ specification says', () => {
    expect(phred('!')[0]).toBe(0)
    expect(phred('I')[0]).toBe(40)
    expect(phred('5')[0]).toBe(20)
    expect(phred('?')[0]).toBe(30)
    expect(errorProbability(0)).toBeCloseTo(1, 10)
    expect(errorProbability(10)).toBeCloseTo(0.1, 10)
    expect(errorProbability(20)).toBeCloseTo(0.01, 10)
    expect(errorProbability(30)).toBeCloseTo(0.001, 10)
    expect(guessOffset(['IIII!!!!']).offset).toBe(33)
    expect(guessOffset(['hhhhhhhh']).offset).toBe(64)
  })

  it('parses FASTQ and notices a truncated record', () => {
    const good = '@r1 run\nACGTACGT\n+\nIIIIIIII\n@r2\nACGT\n+\n!!!!\n'
    const { records, problems } = parseFastq(good)
    expect(records.length).toBe(2)
    expect(problems.length).toBe(0)
    expect(records[0].id).toBe('r1')
    expect(records[0].seq).toBe('ACGTACGT')
    const broken = parseFastq('@r1\nACGTACGT\n+\nIII\n')
    expect(broken.problems.length).toBe(1)
    expect(broken.problems[0].text).toMatch(/quality line/)
    const st = fileStats(records, { quality: true, offset: 33 })
    expect(st.quality!.meanQ).toBeCloseTo((40 * 8 + 0 * 4) / 12, 8)
    expect(st.quality!.q30).toBeCloseTo(8 / 12, 8)
    expect(st.quality!.perPosition.length).toBe(8)
  })

  it('filters, de-duplicates and renames without touching the sequences', () => {
    const rs = parseFastaRecords(fasta)
    expect(applyOps(rs, { dedupeById: true }).length).toBe(2)
    expect(applyOps(rs, { minLength: 9 }).map((r) => r.id)).toEqual(['seq1'])
    expect(applyOps(rs, { idsKeep: 'seq2' }).map((r) => r.id)).toEqual(['seq2'])
    expect(applyOps(rs, { idsDrop: 'seq2' }).length).toBe(2)
    const renamed = applyOps(rs, { rename: 'contig_{n}' })
    expect(renamed.map((r) => r.id)).toEqual(['contig_1', 'contig_2', 'contig_3'])
    expect(renamed.map((r) => r.seq)).toEqual(rs.map((r) => r.seq))
    expect(applyOps(rs, { sortBy: 'length' })[0].id).toBe('seq1')
  })

  it('writes FASTA and FASTQ back out so they parse to the same thing', () => {
    const rs = parseFastaRecords(fasta)
    const round = parseFastaRecords(toFasta(rs, { width: 7 }))
    expect(round.map((r) => r.seq)).toEqual(rs.map((r) => r.seq))
    expect(toFasta(rs, { width: 7 }).split('\n')[1].length).toBe(7)
    const fq = parseFastq('@r1\nACGTACGT\n+\nIIIIIIII\n').records
    expect(parseFastq(toFastq(fq)).records[0]).toEqual(fq[0])
  })
})

describe('primer design', () => {
  it('measures how two sequences stick together', () => {
    // A self-complementary site pairs with itself all the way along.
    expect(worstDuplex('GAATTC', 'GAATTC').dg).toBeLessThan(-3)
    // Ten A's and ten T's bind; ten A's and ten A's do not.
    expect(worstDuplex('AAAAAAAAAA', 'TTTTTTTTTT').dg).toBeLessThan(-6)
    expect(worstDuplex('AAAAAAAAAA', 'AAAAAAAAAA').dg).toBe(0)
    // A GC-rich primer dimerises far more strongly than a mixed one.
    expect(primerStats('GCGCGCGCGCGCGCGCGCGC').selfDimer)
      .toBeLessThan(primerStats('AGGCATGCAAGCTTGGCGTAATC').selfDimer)
  })

  it('finds a hairpin where there is one and not where there is not', () => {
    expect(hairpin('GCGCGCAAAAGCGCGC').stem).toBeGreaterThanOrEqual(4)
    expect(hairpin('GCGCGCAAAAGCGCGC').dg).toBeLessThan(0)
    expect(hairpin('AAAAAAAAAAAAAAAA').at).toBe(-1)
  })

  it('reads a primer the way a design checklist does', () => {
    const p = primerStats('AGGCATGCAAGCTTGGCGTAATC')
    expect(p.length).toBe(23)
    expect(p.gc).toBeCloseTo(12 / 23, 8)
    expect(p.tm).toBeGreaterThan(55)
    expect(p.tm).toBeLessThan(66)
    expect(p.endsInGC).toBe(true)
    expect(primerWarnings(p).length).toBe(0)
    // A bad primer earns its warnings.
    const bad = primerStats('AAAAATTTTTAAAAATTTTT')
    const w = primerWarnings(bad)
    expect(w.some((x) => /Tm/.test(x))).toBe(true)
    expect(w.some((x) => /GC/.test(x))).toBe(true)
    expect(w.some((x) => /run of/.test(x))).toBe(true)
  })

  it('designs pairs that really sit on the template', () => {
    const r = designPrimers(PUC19, { start: 400, end: 900 })
    expect(r.pairs.length).toBeGreaterThan(0)
    for (const p of r.pairs) {
      // The forward primer is a piece of the template; the reverse is the other strand.
      expect(PUC19.includes(p.forward.seq)).toBe(true)
      expect(PUC19.includes(reverseComplement(p.reverse.seq))).toBe(true)
      // The amplicon runs from one to the other, and its length is the two coordinates apart.
      const amplicon = PUC19.slice(p.from - 1, p.to)
      expect(amplicon.startsWith(p.forward.seq)).toBe(true)
      expect(amplicon.endsWith(reverseComplement(p.reverse.seq))).toBe(true)
      expect(p.productLength).toBe(amplicon.length)
      expect(p.product).toBe(amplicon)
      // The pair is matched, and the annealing temperature follows the cooler primer.
      expect(p.deltaTm).toBeLessThan(5)
      expect(p.annealing).toBeCloseTo(Math.min(p.forward.tm, p.reverse.tm) - 5, 8)
      expect(p.forward.tm).toBeGreaterThan(50)
      expect(p.reverse.tm).toBeGreaterThan(50)
      expect(p.forward.length).toBeGreaterThanOrEqual(18)
      expect(p.forward.length).toBeLessThanOrEqual(25)
    }
  })

  it('puts the tail you ask for on the ordered sequence, and nowhere else', () => {
    const r = designPrimers(PUC19, { start: 400, end: 700, fwdTail: 'AAAGAATTC', revTail: 'AAAGGATCC' })
    const p = r.pairs[0]
    expect(p.fwdOrder).toBe('AAAGAATTC' + p.forward.seq)
    expect(p.revOrder).toBe('AAAGGATCC' + p.reverse.seq)
    // The tail is not part of what binds the template, so it is left out of the Tm.
    expect(PUC19.includes(p.forward.seq)).toBe(true)
  })

  it('refuses a template that is too short instead of guessing', () => {
    const r = designPrimers('ACGTACGT')
    expect(r.pairs.length).toBe(0)
    expect(r.error).toBeTruthy()
  })
})
