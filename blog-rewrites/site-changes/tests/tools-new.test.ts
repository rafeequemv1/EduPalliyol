// The new parsers and engines behind the added tools.
import {describe, expect, it} from 'vitest'

import {parseScan, parseIrc, parseGaussianLog} from '../src/theme/tools/gaussian/lib.js'
import {frontierDescriptors, counterpoise} from '../src/theme/tools/shared/descriptors.js'
import {toQeInput, toOrcaInput, toGaussianInput, toXyz, toPsi4Input, toNwchemInput, writeFor, EQUIVALENCE} from '../src/theme/tools/shared/convert.js'
import {irCurve, uvCurve, curvePeaks, boltzmann} from '../src/theme/tools/orca/lib.js'
import {SAMPLE_WATER} from '../src/theme/tools/gaussian/samples.js'

const SCAN = `
 Summary of Optimized Potential Surface Scan
                           1         2         3         4         5
     Eigenvalues --   -76.38923  -76.39412  -76.39501  -76.39208  -76.38704
           R1         0.90000    0.95000    1.00000    1.05000    1.10000
           A1       104.52000  104.52000  104.52000  104.52000  104.52000
 ---------------------------------------------------------------------
 Normal termination of Gaussian 16
`

const IRC = `
 Summary of reaction path following:
 --------------------------------------------------------------------
     Point  Number of    Energy      Path Length
            Optim Steps   (Hartree)   (amu)^(1/2)-Bohr
 --------------------------------------------------------------------
      5          4    -230.112340     -1.00000
      3          4    -230.108900     -0.60000
      1          0    -230.100000      0.00000
      2          4    -230.107700      0.60000
      4          5    -230.114500      1.00000
 --------------------------------------------------------------------
 Normal termination of Gaussian 16
`

describe('relaxed scan parsing', () => {
  const s = parseScan(SCAN)!

  it('reads every point and its energy', () => {
    expect(s.points).toHaveLength(5)
    expect(s.points[2].energy).toBeCloseTo(-76.39501, 5)
  })

  it('reads the scanned coordinate and leaves the fixed one', () => {
    expect(s.scanned).toBe('R1')
    expect(s.points[0].coords.R1).toBeCloseTo(0.9, 5)
    expect(s.points[4].coords.A1).toBeCloseTo(104.52, 2)
  })

  it('puts the minimum at zero and measures the rise', () => {
    expect(Math.min(...s.points.map(p => p.relative))).toBe(0)
    // −76.38704 vs the −76.39501 minimum is 0.00797 Eh = 5.00 kcal/mol
    expect(s.barrier).toBeCloseTo(5.0, 1)
  })

  it('returns null when the log has no scan', () => {
    expect(parseScan('Normal termination of Gaussian 16')).toBeNull()
  })
})

describe('IRC parsing', () => {
  const r = parseIrc(IRC)!

  it('reads every point and sorts them along the path', () => {
    expect(r.points).toHaveLength(5)
    expect(r.points.map(p => p.path)).toEqual([-1, -0.6, 0, 0.6, 1])
  })

  it('finds the transition state at the top', () => {
    expect(r.ts.path).toBe(0)
    expect(r.ts.energy).toBeCloseTo(-230.1, 5)
  })

  it('counts the two directions', () => {
    expect(r.forward).toBe(2)
    expect(r.reverse).toBe(2)
  })

  it('measures both barriers from the transition state', () => {
    // -230.100000 − (−230.114500) = 0.0145 Eh = 9.10 kcal/mol forward
    expect(r.barrierForward).toBeCloseTo(9.1, 1)
    expect(r.barrierReverse).toBeCloseTo(7.7, 1)
  })

  it('returns null without an IRC table', () => {
    expect(parseIrc('nothing here')).toBeNull()
  })
})

describe('conceptual-DFT descriptors', () => {
  // Benzene-like: HOMO −6.9 eV, LUMO −0.5 eV.
  const d = frontierDescriptors(-6.9, -0.5)!

  it('gets the gap, IP and EA', () => {
    expect(d.gap).toBeCloseTo(6.4, 10)
    expect(d.ip).toBeCloseTo(6.9, 10)
    expect(d.ea).toBeCloseTo(0.5, 10)
  })

  it('gets μ, χ and η', () => {
    expect(d.chemicalPotential).toBeCloseTo(-3.7, 10)
    expect(d.electronegativity).toBeCloseTo(3.7, 10)
    expect(d.hardness).toBeCloseTo(3.2, 10)
    expect(d.softness).toBeCloseTo(1 / 6.4, 10)
  })

  it('gets ω = μ²/2η and ΔN', () => {
    expect(d.electrophilicity).toBeCloseTo((3.7 * 3.7) / 6.4, 10)
    expect(d.maxElectronTransfer).toBeCloseTo(3.7 / 3.2, 10)
  })

  it('converts the gap to a wavelength', () => {
    expect(d.gapNm).toBeCloseTo(1239.84198 / 6.4, 6)
  })

  it('refuses nonsense input', () => {
    expect(frontierDescriptors(NaN, -1)).toBeNull()
  })

  it('leaves the derived values out when the gap is zero', () => {
    const z = frontierDescriptors(-5, -5)!
    expect(z.softness).toBeNull()
    expect(z.electrophilicity).toBeNull()
  })
})

describe('counterpoise (BSSE)', () => {
  // A water dimer, in Hartree.
  const E = {dimer: -152.8309070, aGhost: -76.4140000, bGhost: -76.4135000, aOwn: -76.4120000, bOwn: -76.4118000, aOpt: -76.4125000, bOpt: -76.4125000}
  const r = counterpoise(E)

  it('gets the BSSE from the ghost-basis energies', () => {
    // (−76.414 + 76.412) + (−76.4135 + 76.4118) = −0.0037 Eh
    expect(r.bsse).toBeCloseTo(-0.0037, 7)
    expect(r.bsseKcal).toBeCloseTo(-2.32, 2)
  })

  it('corrects the interaction energy by removing the BSSE', () => {
    expect(r.corrected).toBeCloseTo(r.raw - r.bsse, 12)
    // A counterpoise correction always makes binding weaker, never stronger.
    expect(r.correctedKcal!).toBeGreaterThan(r.rawKcal!)
  })

  it('measures the deformation when optimised monomers are given', () => {
    expect(r.usedOptimisedMonomers).toBe(true)
    expect(r.deformation).toBeCloseTo(0.0012, 7)
  })

  it('works without optimised monomers', () => {
    const {aOpt, bOpt, ...rest} = E
    const p = counterpoise(rest)
    expect(p.usedOptimisedMonomers).toBe(false)
    expect(p.deformation).toBeNull()
    expect(p.bsse).toBeCloseTo(r.bsse, 12)
  })

  it('says which energy is missing', () => {
    expect(() => counterpoise({...E, aGhost: NaN})).toThrow(/aGhost/)
  })
})

describe('writing inputs for other programs', () => {
  const atoms = [{el: 'O', x: 0, y: 0, z: 0.1173}, {el: 'H', x: 0, y: 0.7572, z: -0.4692}, {el: 'H', x: 0, y: -0.7572, z: -0.4692}]

  it('writes a Gaussian input with its blank lines', () => {
    const g = toGaussianInput(atoms, {charge: 0, mult: 1})
    expect(g).toMatch(/%NProcShared=8/)
    expect(g).toMatch(/^#P /m)
    expect(g).toMatch(/^0 1$/m)
    expect(g.split('\n').filter(l => l.trim() === '').length).toBeGreaterThanOrEqual(3)
    expect(g.endsWith('\n\n')).toBe(true)
  })

  it('writes an ORCA input that closes its geometry block', () => {
    const o = toOrcaInput(atoms, {charge: -1, mult: 2})
    expect(o).toMatch(/^! /m)
    expect(o).toMatch(/\* xyz -1 2/)
    expect(o.trim().endsWith('*')).toBe(true)
  })

  it('adds the ! to ORCA keywords when it is missing', () => {
    expect(toOrcaInput(atoms, {keywords: 'PBE0 def2-SVP'})).toMatch(/^! PBE0 def2-SVP$/m)
  })

  it('puts the molecule in a box for pw.x and centres it', () => {
    const q = toQeInput(atoms, {vacuum: 8})
    expect(q).toMatch(/ibrav = 1/)
    expect(q).toMatch(/K_POINTS gamma/)
    expect(q).toMatch(/assume_isolated = 'martyna-tuckerman'/)
    const a = +/a = ([\d.]+)/.exec(q)![1]
    expect(a).toBeGreaterThanOrEqual(16) // 1.51 Å span + 2 × 8
    const pos = [...q.matchAll(/^(O|H)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)$/gm)]
    expect(pos).toHaveLength(3)
    for (const p of pos) for (const c of [2, 3, 4]) {
      expect(+p[c]).toBeGreaterThan(0)
      expect(+p[c]).toBeLessThan(a)
    }
  })

  it('keeps the geometry unchanged through every writer', () => {
    for (const prog of ['gaussian', 'orca', 'xyz', 'nwchem', 'psi4']) {
      const text = writeFor(prog, atoms)
      const found = [...text.matchAll(/^\s*(O|H)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s*$/gm)]
      expect(found.length, prog).toBe(3)
      expect(+found[1][3], prog).toBeCloseTo(0.7572, 4)
    }
  })

  it('writes an XYZ with the atom count first', () => {
    expect(toXyz(atoms).split('\n')[0]).toBe('3')
  })

  it('writes Psi4 and NWChem with the charge and multiplicity', () => {
    expect(toPsi4Input(atoms, {charge: 1, mult: 2})).toMatch(/^1 2$/m)
    expect(toNwchemInput(atoms, {charge: 1, mult: 2})).toMatch(/charge 1/)
    expect(toNwchemInput(atoms, {mult: 3})).toMatch(/mult 3/)
  })
})

describe('the method equivalence table', () => {
  it('gives all three programs for every row', () => {
    for (const g of EQUIVALENCE) for (const r of g.rows) {
      expect(r.what, r.what).toBeTruthy()
      expect(r.gaussian, r.what).toBeTruthy()
      expect(r.orca, r.what).toBeTruthy()
      expect(r.qe, r.what).toBeTruthy()
    }
  })

  it('warns about the two traps that matter', () => {
    const all = EQUIVALENCE.flatMap(g => g.rows)
    expect(all.find(r => r.what === 'B3LYP')!.note).toMatch(/VWN/)
    expect(all.find(r => r.what === 'Memory')!.note).toMatch(/total/)
  })
})

describe('spectra from Gaussian frequencies', () => {
  const log = parseGaussianLog(SAMPLE_WATER)

  it('reads modes with IR intensities out of a real-shaped log', () => {
    expect(log.freqs.length).toBeGreaterThan(0)
    expect(log.freqs.every((f: any) => typeof f.freq === 'number')).toBe(true)
  })

  it('broadens them into a curve whose peaks sit on the modes', () => {
    const peaks = [{freq: 1600, int: 70}, {freq: 3700, int: 10}]
    const curve = irCurve(peaks, {fwhm: 20, from: 400, to: 4000, step: 2})
    const found = curvePeaks(curve).map(p => p[0])
    expect(found.some(x => Math.abs(x - 1600) <= 2)).toBe(true)
    expect(found.some(x => Math.abs(x - 3700) <= 2)).toBe(true)
  })

  it('scales the frequencies when asked', () => {
    const curve = irCurve([{freq: 1000, int: 100}], {fwhm: 10, from: 900, to: 1100, step: 1, scale: 0.96})
    const top = curve.reduce((a, b) => (b[1] > a[1] ? b : a))
    expect(top[0]).toBeCloseTo(960, 0)
  })

  it('puts a UV-Vis band at the right wavelength', () => {
    const states = [{cm: 1e7 / 300, ev: 4.13, nm: 300, f: 0.5, label: 'S1'}]
    const curve = uvCurve(states, {sigmaEV: 0.2, fromNm: 200, toNm: 450, step: 1})
    const top = curve.reduce((a, b) => (b[1] > a[1] ? b : a))
    expect(Math.abs(top[0] - 300)).toBeLessThan(8)
  })

  it('gives a dark state no intensity', () => {
    const curve = uvCurve([{cm: 1e7 / 300, ev: 4.13, nm: 300, f: 0, label: 'dark'}], {fromNm: 250, toNm: 350, step: 5})
    expect(Math.max(...curve.map(p => p[1]))).toBe(0)
  })
})

describe('Boltzmann populations', () => {
  it('splits two equal conformers in half', () => {
    expect(boltzmann([0, 0])).toEqual([0.5, 0.5])
  })

  it('gives a 1.36 kcal/mol gap about a 10:1 ratio at room temperature', () => {
    const p = boltzmann([0, 1.3642], 298.15)
    expect(p[0] / p[1]).toBeCloseTo(10, 1)
  })

  it('sums to one and ignores a constant offset', () => {
    const a = boltzmann([0, 0.5, 1.2, 3])
    const b = boltzmann([-100, -99.5, -98.8, -97])
    expect(a.reduce((x: number, y: number) => x + y, 0)).toBeCloseTo(1, 12)
    a.forEach((x: number, i: number) => expect(x).toBeCloseTo(b[i], 12))
  })
})
