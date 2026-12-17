import { describe, it, expect } from 'vitest'
import {
  cleanSequence, parseFasta, guessKind, reverseComplement, composition,
  GENETIC_CODES, CODON_ORDER, translate, sixFrames, findOrfs,
  NN, tmNearestNeighbour, tmWallace, tmGc, isSelfComplementary, R_CAL,
  AA_MASS, WATER, KD, proteinParams, netCharge, isoelectricPoint,
  ssDnaMass, dsDnaMass, rnaMass, nucleicMass, quantity, fromOd260,
  relativeExpression, efficiencyFromSlope,
} from '../src/theme/tools/bio/seq.js'

/**
 * The bioinformatics engine, checked against values that exist outside this code: published amino
 * acid and nucleotide masses, the NCBI genetic codes, the hydropathy scale, the SantaLucia
 * nearest-neighbour parameters and the standard qPCR formulas.
 */

describe('sequence handling', () => {
  it('reads FASTA and strips numbers and spaces', () => {
    const r = cleanSequence('>my gene\n  1 ATG GTG cac\n 10 CTG\n')
    expect(r.seq).toBe('ATGGTGCACCTG')
    expect(r.name).toBe('my gene')
    expect(parseFasta('>a\nACGT\n>b\nTTTT\n').map((x) => x.seq)).toEqual(['ACGT', 'TTTT'])
  })

  it('reverse complements', () => {
    expect(reverseComplement('GATTACA')).toBe('TGTAATC')
    expect(reverseComplement('ACGT')).toBe('ACGT')
    const s = 'ATGCGATCGATCGTAGCTAGCNNRY'
    expect(reverseComplement(reverseComplement(s))).toBe(s)
    expect(reverseComplement('ACGU', true)).toBe('ACGU')
  })

  it('guesses what kind of sequence it has', () => {
    expect(guessKind('ATGCGTACGT')).toBe('dna')
    expect(guessKind('AUGCGUACGU')).toBe('rna')
    expect(guessKind('MVHLTPEEKSAVTALWGKVN')).toBe('protein')
  })

  it('counts bases and GC', () => {
    const c = composition('GGCCATAT')
    expect(c.gc).toBeCloseTo(0.5, 12)
    expect(c.g).toBe(2)
    expect(c.gcSkew).toBeCloseTo(0, 12)
    expect(composition('GGGG').gcSkew).toBeCloseTo(1, 12)
  })
})

describe('the genetic code', () => {
  it('has 64 codons and the right stops', () => {
    for (const code of Object.values(GENETIC_CODES)) {
      expect(Object.keys(code.table).length).toBe(64)
      expect(CODON_ORDER.length).toBe(64)
    }
    const std = GENETIC_CODES.standard.table
    expect(Object.keys(std).filter((c) => std[c] === '*').sort()).toEqual(['TAA', 'TAG', 'TGA'])
    expect(std.ATG).toBe('M')
    expect(Object.keys(std).filter((c) => std[c] === 'M')).toEqual(['ATG'])
    expect(Object.keys(std).filter((c) => std[c] === 'W')).toEqual(['TGG'])
  })

  it('has the degeneracies the standard code is known for', () => {
    const std = GENETIC_CODES.standard.table
    const n = (aa: string) => Object.keys(std).filter((c) => std[c] === aa).length
    expect([n('L'), n('S'), n('R')]).toEqual([6, 6, 6])
    expect([n('V'), n('P'), n('T'), n('A'), n('G')]).toEqual([4, 4, 4, 4, 4])
    expect(n('I')).toBe(3)
    expect([n('F'), n('Y'), n('H'), n('Q'), n('N'), n('K'), n('D'), n('E'), n('C')]).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 2])
  })

  it('translates the start of human beta-globin to MVHLTPEEK', () => {
    expect(translate('ATGGTGCACCTGACTCCTGAGGAGAAG')).toBe('MVHLTPEEK')
    expect(translate('AUGGUGCACCUGACUCCUGAGGAGAAG')).toBe('MVHLTPEEK')
  })

  it('uses the vertebrate mitochondrial code where it differs', () => {
    const mt = GENETIC_CODES.vertebrate_mitochondrial.table
    expect(mt.TGA).toBe('W')
    expect(mt.ATA).toBe('M')
    expect([mt.AGA, mt.AGG]).toEqual(['*', '*'])
    expect(translate('TGAATAAGA', { code: 'vertebrate_mitochondrial' })).toBe('WM*')
  })

  it('gives six frames, three each way', () => {
    const f = sixFrames('ATGGTGCACCTGACTCCTGAGGAGAAG')
    expect(f.length).toBe(6)
    expect(f[0].protein).toBe('MVHLTPEEK')
    expect(f.filter((x) => x.strand === '-').length).toBe(3)
  })

  it('finds an open reading frame on either strand', () => {
    const orf = 'ATG' + 'GCT'.repeat(40) + 'TAA'
    const fwd = findOrfs('CCCC' + orf + 'CCCC', { minAa: 10 })
    expect(fwd[0].aa).toBe(41)
    expect(fwd[0].strand).toBe('+')
    expect(fwd[0].protein.startsWith('MAAA')).toBe(true)
    expect(fwd[0].start).toBe(5)
    const rev = findOrfs('CCCC' + reverseComplement(orf) + 'CCCC', { minAa: 10 })
    expect(rev[0].strand).toBe('-')
    expect(rev[0].aa).toBe(41)
    expect(findOrfs('CCCC' + orf + 'CCCC', { minAa: 100 })).toEqual([])
  })
})

describe('melting temperature', () => {
  it('keeps the published nearest-neighbour parameters', () => {
    // SantaLucia 1998, table 1. A pair and its reverse complement must carry the same values.
    expect(NN.AA).toEqual([-7.9, -22.2])
    expect(NN.CG).toEqual([-10.6, -27.2])
    expect(NN.GC).toEqual([-9.8, -24.4])
    const rc = (d: string) => reverseComplement(d)
    for (const d of Object.keys(NN)) expect(NN[d as keyof typeof NN]).toEqual(NN[rc(d) as keyof typeof NN])
  })

  it('matches a nearest-neighbour sum worked out independently', () => {
    const seq = 'GTCATGACCTGA'
    // Done here from the published table, not from the engine's loop.
    const table: Record<string, [number, number]> = {
      AA: [-7.9, -22.2], TT: [-7.9, -22.2], AT: [-7.2, -20.4], TA: [-7.2, -21.3],
      CA: [-8.5, -22.7], TG: [-8.5, -22.7], GT: [-8.4, -22.4], AC: [-8.4, -22.4],
      CT: [-7.8, -21.0], AG: [-7.8, -21.0], GA: [-8.2, -22.2], TC: [-8.2, -22.2],
      CG: [-10.6, -27.2], GC: [-9.8, -24.4], GG: [-8.0, -19.9], CC: [-8.0, -19.9],
    }
    let dH = 0
    let dS = 0
    for (let i = 0; i + 2 <= seq.length; i++) { const p = table[seq.slice(i, i + 2)]; dH += p[0]; dS += p[1] }
    // Initiation: G·C end 0.1 / −2.8, A·T end 2.3 / 4.1.
    dH += 0.1 + 2.3
    dS += -2.8 + 4.1
    const r: any = tmNearestNeighbour(seq, { primerNM: 500, naMM: 1000 })
    expect(r.dH).toBeCloseTo(dH, 10)
    expect(r.dS).toBeCloseTo(dS, 10)
    // At 1 M salt the salt term vanishes, so Tm is the plain two-state expression.
    const tm = (dH * 1000) / (dS + R_CAL * Math.log(500e-9 / 4)) - 273.15
    expect(r.tm1M).toBeCloseTo(tm, 8)
    expect(r.tm).toBeCloseTo(tm, 8)
  })

  it('lands where a primer design tool would put a normal 20-mer', () => {
    const r: any = tmNearestNeighbour('ACGTGACTTAGCCTAGGACT', { primerNM: 250, naMM: 50 })
    expect(r.gc).toBeCloseTo(0.5, 10)
    expect(r.tm).toBeGreaterThan(50)
    expect(r.tm).toBeLessThan(62)
  })

  it('rises with GC, with salt and with concentration', () => {
    const at: any = tmNearestNeighbour('ATATATATATATATATATAT', { naMM: 50 })
    const gc: any = tmNearestNeighbour('GCGCGCGCGCGCGCGCGCGC', { naMM: 50 })
    expect(gc.tm).toBeGreaterThan(at.tm + 20)
    const low: any = tmNearestNeighbour('ACGTGACTTAGCCTAGGACT', { naMM: 10 })
    const high: any = tmNearestNeighbour('ACGTGACTTAGCCTAGGACT', { naMM: 200 })
    expect(high.tm).toBeGreaterThan(low.tm)
    const dilute: any = tmNearestNeighbour('ACGTGACTTAGCCTAGGACT', { primerNM: 50 })
    const conc: any = tmNearestNeighbour('ACGTGACTTAGCCTAGGACT', { primerNM: 1000 })
    expect(conc.tm).toBeGreaterThan(dilute.tm)
    // Magnesium raises the effective sodium concentration, so it raises Tm.
    const mg: any = tmNearestNeighbour('ACGTGACTTAGCCTAGGACT', { naMM: 50, mgMM: 3, dntpMM: 0.8 })
    expect(mg.tm).toBeGreaterThan(low.tm)
  })

  it('knows a self-complementary oligo and corrects for it', () => {
    expect(isSelfComplementary('GAATTC')).toBe(true)
    expect(isSelfComplementary('GAATTA')).toBe(false)
    expect((tmNearestNeighbour('GAATTC') as any).selfComp).toBe(true)
  })

  it('reproduces the Wallace rule and the GC rule', () => {
    expect(tmWallace('ACGTGACTTAGCCTAGGACT')).toBe(2 * 10 + 4 * 10)
    expect(tmWallace('AAAATTTT')).toBe(16)
    // Chester and Marmur: 81.5 + 16.6 log[Na] + 41·GC − 500/N.
    const t = tmGc('GC'.repeat(50), 50) as number
    expect(t).toBeCloseTo(81.5 + 16.6 * Math.log10(0.05) + 41 * 1 - 500 / 100, 8)
  })
})

describe('protein properties', () => {
  it('has the published amino acid masses', () => {
    // A free amino acid is its residue plus one water: glycine 75.07, alanine 89.09, and so on.
    const free = (aa: string) => AA_MASS[aa as keyof typeof AA_MASS] + WATER
    expect(free('G')).toBeCloseTo(75.07, 2)
    expect(free('A')).toBeCloseTo(89.09, 2)
    expect(free('V')).toBeCloseTo(117.15, 2)
    expect(free('K')).toBeCloseTo(146.19, 2)
    expect(free('R')).toBeCloseTo(174.20, 2)
    expect(free('W')).toBeCloseTo(204.23, 2)
    expect(free('Y')).toBeCloseTo(181.19, 2)
    expect(AA_MASS.L).toBe(AA_MASS.I)
  })

  it('weighs human ubiquitin correctly', () => {
    const ubiquitin = 'MQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIFAGKQLEDGRTLSDYNIQKESTLHLVLRLRGG'
    const p: any = proteinParams(ubiquitin)
    expect(p.length).toBe(76)
    expect(p.mass).toBeGreaterThan(8560)
    expect(p.mass).toBeLessThan(8570)
    // Ubiquitin has no tryptophan and one tyrosine, so its A280 comes from that single Tyr.
    expect(p.counts.W).toBeUndefined()
    expect(p.counts.Y).toBe(1)
    expect(p.extReduced).toBe(1490)
    // The published figures for ubiquitin: 8564.8 Da, theoretical pI 6.79, GRAVY -0.490.
    expect(p.mass).toBeCloseTo(8564.8, 1)
    expect(p.pI).toBeCloseTo(6.79, 2)
    expect(p.gravy).toBeCloseTo(-0.49, 2)
  })

  it('computes the extinction coefficient the way Gill and von Hippel do', () => {
    expect((proteinParams('W') as any).extReduced).toBe(5500)
    expect((proteinParams('Y') as any).extReduced).toBe(1490)
    expect((proteinParams('WWYY') as any).extReduced).toBe(2 * 5500 + 2 * 1490)
    const c: any = proteinParams('CCCCWY')
    expect(c.cystines).toBe(2)
    expect(c.extCystine).toBe(5500 + 1490 + 250)
  })

  it('puts GRAVY and the aliphatic index on their published scales', () => {
    expect((proteinParams('IIIIII') as any).gravy).toBeCloseTo(4.5, 10)
    expect((proteinParams('RRRRRR') as any).gravy).toBeCloseTo(-4.5, 10)
    const mix = 'ACDEFGHIKLMNPQRSTVWY'
    const expected = mix.split('').reduce((s, aa) => s + KD[aa as keyof typeof KD], 0) / 20
    expect((proteinParams(mix) as any).gravy).toBeCloseTo(expected, 10)
    expect((proteinParams('AAAA') as any).aliphatic).toBeCloseTo(100, 8)
    expect((proteinParams('VVVV') as any).aliphatic).toBeCloseTo(290, 8)
    expect((proteinParams('IIII') as any).aliphatic).toBeCloseTo(390, 8)
  })

  it('finds the pH where the net charge is zero, and orders acids and bases', () => {
    const acidic = isoelectricPoint('DDDDEEEE')
    const basic = isoelectricPoint('KKKKRRRR')
    expect(acidic).toBeLessThan(4.5)
    expect(basic).toBeGreaterThan(10.5)
    for (const s of ['DDDDEEEE', 'KKKKRRRR', 'MQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEG']) {
      expect(Math.abs(netCharge(s, isoelectricPoint(s)))).toBeLessThan(1e-6)
    }
    // Charge falls as pH rises.
    const s = 'MQIFVKTLTGKTITLEVEPSDTIENVKAK'
    expect(netCharge(s, 3)).toBeGreaterThan(netCharge(s, 7))
    expect(netCharge(s, 7)).toBeGreaterThan(netCharge(s, 11))
  })
})

describe('nucleic acid mass and amount', () => {
  it('uses the supplier formulas for single strands', () => {
    expect(ssDnaMass('A')).toBeCloseTo(313.21 - 61.96, 8)
    expect(ssDnaMass('ACGT')).toBeCloseTo(313.21 + 289.18 + 329.21 + 304.20 - 61.96, 8)
    expect(rnaMass('ACGU')).toBeCloseTo(329.21 + 305.18 + 345.21 + 306.17 + 159.0, 8)
    // A double strand is both single strands.
    expect(dsDnaMass('ACGT')).toBeCloseTo(2 * ssDnaMass('ACGT'), 8)
  })

  it('agrees with the usual per-base-pair constant to within two per cent', () => {
    let seq = ''
    for (let i = 0; i < 250; i++) seq += 'ACGT'
    const exact = dsDnaMass(seq)
    const rule = 607.4 * 1000 + 157.9
    expect(Math.abs(exact - rule) / rule).toBeLessThan(0.02)
  })

  it('converts mass, moles and copies', () => {
    // One microgram of a 1 kb double-stranded fragment is about 1.5 pmol.
    const mw = nucleicMass({ length: 1000, kind: 'dsDNA' }).mw
    expect(mw).toBe(650000)
    const q: any = quantity({ mw, ng: 1000 })
    expect(q.pmol).toBeCloseTo(1000 * 1000 / 650000, 10)
    expect(q.pmol).toBeGreaterThan(1.4)
    expect(q.pmol).toBeLessThan(1.6)
    expect(q.copies).toBeCloseTo((1000 * 1e-9 / 650000) * 6.02214076e23, 2)
    expect(q.fmol).toBeCloseTo(q.pmol * 1000, 6)
    // Going back the other way returns the same mass.
    expect((quantity({ mw, pmol: q.pmol }) as any).ng).toBeCloseTo(1000, 8)
    expect(q.nM).toBeNull()
    expect((quantity({ mw, ng: 1000, volumeUl: 50 }) as any).ngPerUl).toBeCloseTo(20, 10)
  })

  it('reads an A260 by the standard conventions', () => {
    expect(fromOd260({ a260: 1, kind: 'dsDNA' }).ngPerUl).toBe(50)
    expect(fromOd260({ a260: 1, kind: 'ssDNA' }).ngPerUl).toBe(33)
    expect(fromOd260({ a260: 1, kind: 'RNA' }).ngPerUl).toBe(40)
    expect(fromOd260({ a260: 0.5, kind: 'dsDNA', dilution: 100 }).ngPerUl).toBe(2500)
  })
})

describe('qPCR', () => {
  it('computes 2^-ddCt the way Livak and Schmittgen define it', () => {
    const r: any = relativeExpression({
      targetSample: [25], refSample: [20], targetControl: [27], refControl: [20],
    })
    expect(r.dCtSample).toBeCloseTo(5, 12)
    expect(r.dCtControl).toBeCloseTo(7, 12)
    expect(r.ddCt).toBeCloseTo(-2, 12)
    expect(r.fold).toBeCloseTo(4, 12)
    expect(r.log2).toBeCloseTo(2, 12)
    expect(r.direction).toBe('up')
    // A sample identical to the control is unchanged.
    const same: any = relativeExpression({ targetSample: [22], refSample: [18], targetControl: [22], refControl: [18] })
    expect(same.fold).toBeCloseTo(1, 12)
    expect(same.direction).toBe('unchanged')
  })

  it('reduces to 2^-ddCt when both efficiencies are 100 per cent', () => {
    const r: any = relativeExpression({
      targetSample: [25, 25.2, 24.8], refSample: [20, 20.1, 19.9],
      targetControl: [27, 27.1, 26.9], refControl: [20, 20, 20],
      eTarget: 100, eRef: 100,
    })
    expect(r.pfaffl).toBeCloseTo(r.fold, 10)
    expect(r.sdDdct).toBeGreaterThan(0)
    expect(r.range[0]).toBeLessThan(r.fold)
    expect(r.range[1]).toBeGreaterThan(r.fold)
  })

  it('turns a standard curve slope into an efficiency', () => {
    // The textbook perfect slope, −3.32, is 100% efficiency.
    expect(efficiencyFromSlope(-3.32)).toBeCloseTo(100, 0)
    expect(efficiencyFromSlope(-3.58)!).toBeLessThan(95)
    expect(efficiencyFromSlope(-3.1)!).toBeGreaterThan(105)
    expect(efficiencyFromSlope(0)).toBeNull()
  })
})
