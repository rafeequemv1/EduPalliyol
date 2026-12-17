import { describe, it, expect } from 'vitest'
import { parsePhonons, phononThermo, SAMPLE_PH } from '../src/theme/tools/qe/phonons.js'
import { thermochemistry } from '../src/theme/tools/shared/thermo.js'
import { parseOrcaOutput } from '../src/theme/tools/orca/lib.js'
import { SAMPLE_OPTFREQ } from '../src/theme/tools/orca/samples.js'

const thermo = thermochemistry as any
import { GAUSSIAN_ERRORS } from '../src/theme/tools/gaussian/errors.js'
import { ORCA_ERRORS } from '../src/theme/tools/orca/lib.js'

const R = 8.314462618
const CM_TO_JMOL = 11.9626565

describe('parsePhonons', () => {
  it('reads the frequencies out of a dynmat output', () => {
    const r = parsePhonons(SAMPLE_PH)
    expect(r.source).toBe('qe')
    expect(r.freqs).toHaveLength(9)
    expect(r.qPoints).toBe(1)
    expect(r.freqs[8].cm).toBeCloseTo(3810.397823, 4)
    expect(r.freqs[0].cm).toBeCloseTo(-5.37517, 4)
  })

  it('keeps THz and cm⁻¹ consistent', () => {
    const r = parsePhonons(SAMPLE_PH)
    for (const f of r.freqs) expect(f.cm / f.thz).toBeCloseTo(33.35641, 2)
  })

  it('reads a plain list of numbers', () => {
    const r = parsePhonons('1600\n3700\n3810')
    expect(r.source).toBe('list')
    expect(r.freqs.map((f) => f.cm)).toEqual([1600, 3700, 3810])
  })

  it('reads "i" as imaginary in a plain list', () => {
    const r = parsePhonons('500i 1600 3700')
    expect(r.freqs[0].cm).toBe(-500)
  })

  it('returns nothing for text that holds no frequencies', () => {
    expect(parsePhonons('Program PWSCF v.7.2 starts').freqs).toHaveLength(0)
  })

  it('counts the q points when the numbering restarts', () => {
    const two = SAMPLE_PH + SAMPLE_PH
    expect(parsePhonons(two).qPoints).toBe(2)
  })
})

describe('phononThermo', () => {
  it('gives the right zero-point energy for one mode', () => {
    const r = phononThermo([1000], 298.15)
    expect(r.zpe.J).toBeCloseTo(0.5 * 1000 * CM_TO_JMOL, 3)
  })

  it('leaves imaginary modes out and lists them', () => {
    const r = phononThermo([-50, 1000, 2000], 298.15)
    expect(r.nModes).toBe(2)
    expect(r.imaginary).toEqual([-50])
    expect(r.zpe.J).toBeCloseTo(0.5 * 3000 * CM_TO_JMOL, 3)
  })

  it('reduces to the zero-point energy at 0 K', () => {
    const r = phononThermo([1000, 1500], 0)
    expect(r.thermalEnergy.J).toBe(0)
    expect(r.entropy.J).toBe(0)
    expect(r.free.J).toBeCloseTo(r.zpe.J, 6)
  })

  it('approaches the classical limit at high temperature', () => {
    // Each mode contributes R to Cv when kT is far above hν.
    const r = phononThermo([100, 150], 5000)
    expect(r.heatCapacity.J / (2 * R)).toBeCloseTo(1, 3)
  })

  it('has a positive entropy that grows with temperature', () => {
    const a = phononThermo([200, 400, 800], 200)
    const b = phononThermo([200, 400, 800], 400)
    expect(a.entropy.J).toBeGreaterThan(0)
    expect(b.entropy.J).toBeGreaterThan(a.entropy.J)
  })

  it('lowers the free energy as the temperature rises', () => {
    const a = phononThermo([200, 400, 800], 100)
    const b = phononThermo([200, 400, 800], 600)
    expect(b.free.J).toBeLessThan(a.free.J)
  })

  it('matches the Einstein-model entropy worked out by hand', () => {
    // One 500 cm⁻¹ mode at 300 K. Θ = 500 × 1.4387769 = 719.388 K, u = Θ/T.
    const theta = 500 * 1.4387768775039338
    const u = theta / 300
    const S = R * (u / (Math.exp(u) - 1) - Math.log(1 - Math.exp(-u)))
    expect(phononThermo([500], 300).entropy.J).toBeCloseTo(S, 8)
  })

  it('agrees with the molecular thermochemistry engine, which was written separately', () => {
    const freqs = [1578.85, 3711.07, 3810.4]
    const a = phononThermo(freqs, 298.15)
    const b = thermo({ freqs, T: 298.15, mass: 18.0106, moments: [0.6, 1.2, 1.8], atoms: null })
    expect(a.entropy.J).toBeCloseTo(b.entropy.vibrational.J, 6)
    expect(Math.abs(a.zpe.J - b.zpe.J) / b.zpe.J).toBeLessThan(1e-7)
  })

  it('weights modes when weights are given', () => {
    const plain = phononThermo([1000, 1000], 298.15)
    const weighted = phononThermo([1000], 298.15, [2])
    expect(weighted.zpe.J).toBeCloseTo(plain.zpe.J, 6)
    expect(weighted.entropy.J).toBeCloseTo(plain.entropy.J, 6)
  })

  it('converts the free energy between units consistently', () => {
    const r = phononThermo([1200, 1600], 298.15)
    expect(r.free.kJ * 1000).toBeCloseTo(r.free.J, 6)
    expect(r.free.eV).toBeCloseTo(r.free.J / 96485.33212, 10)
  })
})

describe('the combined error list', () => {
  const all = [...GAUSSIAN_ERRORS, ...ORCA_ERRORS]

  it('has a usable regular expression and at least one fix on every entry', () => {
    for (const e of all) {
      expect(e.re instanceof RegExp, `${e.id} has no regex`).toBe(true)
      expect(e.title.length).toBeGreaterThan(5)
      expect(e.why.length).toBeGreaterThan(20)
      expect(Array.isArray(e.fix) && e.fix.length > 0, `${e.id} has no fixes`).toBe(true)
    }
  })

  it('has no repeated ids inside a program', () => {
    const g = GAUSSIAN_ERRORS.map((e) => e.id)
    const o = ORCA_ERRORS.map((e) => e.id)
    expect(new Set(g).size).toBe(g.length)
    expect(new Set(o).size).toBe(o.length)
  })

  it('finds the SCF failure in a Gaussian log', () => {
    const log = ' Convergence failure -- run terminated.\n Error termination via Lnk1e in /opt/g16/l502.exe'
    expect(GAUSSIAN_ERRORS.some((e) => e.re.test(log))).toBe(true)
  })

  it('finds the SCF failure in an ORCA output', () => {
    expect(ORCA_ERRORS.some((e) => e.re.test('SCF NOT CONVERGED AFTER 125 CYCLES'))).toBe(true)
  })
})

describe('the ORCA thermochemistry tool against ORCA itself', () => {
  // The sample output carries ORCA's own thermochemistry block, so the engine can be checked
  // against the program it is meant to reproduce.
  const r: any = parseOrcaOutput(SAMPLE_OPTFREQ)
  const freqs = r.freqs.map((f: any) => f.cm).filter((x: number) => x !== 0)
  const run = (sigma: number) =>
    thermo({ atoms: r.geometry, freqs, T: r.thermo.T, sigma, mult: r.mult || 1, energy: r.thermo.Eel })

  it('reads the geometry, the frequencies and the printed thermochemistry', () => {
    expect(r.geometry).toHaveLength(3)
    expect(freqs).toHaveLength(3)
    expect(r.thermo.G).toBeCloseTo(-76.31726189, 8)
  })

  it('reproduces the Gibbs free energy to within 0.01 kcal/mol with the right symmetry number', () => {
    const diff = (run(2).G - r.thermo.G) * 627.5094740631
    expect(Math.abs(diff)).toBeLessThan(0.01)
  })

  it('reproduces the enthalpy and the zero-point energy', () => {
    const t = run(2)
    expect(Math.abs((t.H - r.thermo.H) * 627.5094740631)).toBeLessThan(0.01)
    expect(Math.abs((t.zpe.hartree - r.thermo.zpe) * 627.5094740631)).toBeLessThan(0.01)
  })

  it('differs by exactly RT·ln(2) when the symmetry number is wrong', () => {
    const diff = (run(1).G - run(2).G) * 627.5094740631
    expect(diff).toBeCloseTo(-(0.0019872036 * 298.15 * Math.log(2)), 3)
  })
})
