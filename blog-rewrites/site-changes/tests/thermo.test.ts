// The shared thermochemistry and geometry engines, checked against values that do not come from us:
// the standard entropies of the NIST-JANAF tables, spectroscopic constants, and textbook geometry.
import {describe, expect, it} from 'vitest'

import {thermochemistry, translational, rotational, vibrational, standardStateCorrection, quasiRrhoEntropy, raiseLowFrequencies} from '../src/theme/tools/shared/thermo.js'

const thermo = thermochemistry as any
import {inertia, kabsch, angle, dihedral, distance, bonds, centreOfMass} from '../src/theme/tools/shared/geom.js'

const atom = (el: string, x: number, y: number, z: number) => ({el, x, y, z})

// Experimental geometries (Å, degrees) and fundamental frequencies (cm⁻¹), from NIST CCCBDB.
const WATER = [atom('O', 0, 0, 0.1173), atom('H', 0, 0.7572, -0.4692), atom('H', 0, -0.7572, -0.4692)]
const WATER_FREQS = [1595, 3657, 3756]
const N2 = [atom('N', 0, 0, 0), atom('N', 0, 0, 1.0977)]
const CO2 = [atom('C', 0, 0, 0), atom('O', 0, 0, 1.16), atom('O', 0, 0, -1.16)]
const CO2_FREQS = [667, 667, 1333, 2349]
const NH3 = [atom('N', 0, 0, 0.1127), atom('H', 0, 0.9377, -0.263), atom('H', 0.8121, -0.4689, -0.263), atom('H', -0.8121, -0.4689, -0.263)]
const NH3_FREQS = [950, 1627, 1627, 3337, 3444, 3444]
const METHANE = (() => {
  const d = 1.087 / Math.sqrt(3)
  return [atom('C', 0, 0, 0), atom('H', d, d, d), atom('H', d, -d, -d), atom('H', -d, d, -d), atom('H', -d, -d, d)]
})()
const METHANE_FREQS = [1306, 1306, 1306, 1534, 1534, 2917, 3019, 3019, 3019]

const BAR = 100000

describe('RRHO entropy against the NIST-JANAF tables (298.15 K, 1 bar)', () => {
  // S° in J/(mol·K). JANAF values; RRHO with experimental constants reproduces them closely because
  // the translational and rotational parts dominate and are exact for an ideal gas.
  const cases: [string, any[], number[], number, number, number][] = [
    ['H2O', WATER, WATER_FREQS, 2, 1, 188.83],
    ['N2', N2, [2358.6], 2, 1, 191.61],
    ['CO2', CO2, CO2_FREQS, 2, 1, 213.79],
    ['NH3', NH3, NH3_FREQS, 3, 1, 192.77],
    ['CH4', METHANE, METHANE_FREQS, 12, 1, 186.25],
  ]
  for (const [name, atoms, freqs, sigma, mult, reference] of cases) {
    it(`${name}: S° ≈ ${reference} J/(mol·K)`, () => {
      const r = thermo({atoms, freqs, sigma, mult, T: 298.15, pressure: BAR})
      expect(r.entropy.total.J).toBeGreaterThan(reference - 0.6)
      expect(r.entropy.total.J).toBeLessThan(reference + 0.6)
    })
  }
})

describe('the pieces', () => {
  it('counts the right number of vibrational modes', () => {
    expect(thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2}).expectedModes).toBe(3)
    expect(thermo({atoms: CO2, freqs: CO2_FREQS, sigma: 2}).expectedModes).toBe(4)
    expect(thermo({atoms: METHANE, freqs: METHANE_FREQS, sigma: 12}).expectedModes).toBe(9)
  })

  it('sees that N2 and CO2 are linear and water is not', () => {
    expect(inertia(N2).linear).toBe(true)
    expect(inertia(CO2).linear).toBe(true)
    expect(inertia(WATER).linear).toBe(false)
    expect(inertia(METHANE).linear).toBe(false)
  })

  it('gets N2 rotational constant B right (1.9982 cm⁻¹ experimentally)', () => {
    const b = inertia(N2).cm.at(-1)!
    expect(b).toBeGreaterThan(1.97)
    expect(b).toBeLessThan(2.03)
  })

  it('ZPE of water from its fundamentals is 12.88 kcal/mol', () => {
    // ½ Σ ν̃ = ½ × 9008 cm⁻¹ = 4504 cm⁻¹ = 12.878 kcal/mol
    const r = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2})
    expect(r.zpe.kcal).toBeCloseTo(4504 / 349.7550881, 2)
  })

  it('translational entropy follows Sackur–Tetrode', () => {
    // Argon, 298.15 K, 1 bar: S° = 154.85 J/(mol·K), all translational.
    const t = translational(39.948, 298.15, BAR)
    expect(t.S).toBeGreaterThan(154.3)
    expect(t.S).toBeLessThan(155.4)
  })

  it('an atom has no rotational or vibrational entropy', () => {
    const r = thermo({atoms: [atom('Ar', 0, 0, 0)], freqs: [], T: 298.15, pressure: BAR})
    expect(r.entropy.rotational.J).toBe(0)
    expect(r.entropy.vibrational.J).toBe(0)
    expect(r.entropy.total.J).toBeCloseTo(154.85, 0)
    expect(r.atom).toBe(true)
  })

  it('a doublet gains R ln 2 of electronic entropy', () => {
    const a = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2, mult: 1})
    const b = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2, mult: 2})
    expect(b.entropy.total.J - a.entropy.total.J).toBeCloseTo(8.314462618 * Math.log(2), 6)
  })

  it('halving sigma raises the entropy by R ln 2', () => {
    const a = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2})
    const b = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 1})
    expect(b.entropy.total.J - a.entropy.total.J).toBeCloseTo(8.314462618 * Math.log(2), 6)
  })

  it('G = H − TS, and H = U + RT', () => {
    const r = thermo({atoms: NH3, freqs: NH3_FREQS, sigma: 3, T: 350})
    expect(r.enthalpyCorrection.J).toBeCloseTo(r.thermalEnergy.J + 8.314462618 * 350, 6)
    expect(r.gibbsCorrection.J).toBeCloseTo(r.enthalpyCorrection.J - r.TS.J, 6)
  })

  it('adds the electronic energy when given one', () => {
    const r = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2, energy: -76.4089533})
    expect(r.G).toBeCloseTo(-76.4089533 + r.gibbsCorrection.hartree, 10)
    expect(r.H! - r.G!).toBeCloseTo(r.TS.hartree, 10)
  })

  it('entropy rises with temperature and falls with pressure', () => {
    const base = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2, T: 298.15})
    expect(thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2, T: 400}).entropy.total.J).toBeGreaterThan(base.entropy.total.J)
    // Ten times the pressure costs R ln 10.
    const high = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2, pressure: 1013250})
    expect(base.entropy.total.J - high.entropy.total.J).toBeCloseTo(8.314462618 * Math.log(10), 6)
  })

  it('drops imaginary frequencies and reports them', () => {
    const r = thermo({atoms: WATER, freqs: [-450, 1595, 3657, 3756], sigma: 2})
    expect(r.imaginary).toEqual([-450])
    expect(r.nFreqs).toBe(3)
  })

  it('applies a scaling factor to the frequencies', () => {
    const a = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2, scale: 1})
    const b = thermo({atoms: WATER, freqs: WATER_FREQS, sigma: 2, scale: 0.98})
    expect(b.zpe.kcal).toBeCloseTo(a.zpe.kcal * 0.98, 6)
  })
})

describe('low-frequency corrections', () => {
  const freqs = [15, 40, 95, 300, 1200, 3000]

  it('quasi-RRHO lowers the entropy of very low modes', () => {
    const harmonic = vibrational(freqs, 298.15).S
    const q = quasiRrhoEntropy(freqs, 298.15, 100)
    expect(q).toBeLessThan(harmonic)
    // The damping only touches the low modes: the difference is a few J/(mol·K), not tens.
    expect(harmonic - q).toBeGreaterThan(2)
    expect(harmonic - q).toBeLessThan(40)
  })

  it('quasi-RRHO leaves stiff modes alone', () => {
    const stiff = [1200, 1500, 3000]
    expect(quasiRrhoEntropy(stiff, 298.15, 100)).toBeCloseTo(vibrational(stiff, 298.15).S, 3)
  })

  it("Truhlar's fix raises only the modes below the cutoff", () => {
    expect(raiseLowFrequencies(freqs, 100)).toEqual([100, 100, 100, 300, 1200, 3000])
  })

  it('the three treatments agree for a stiff molecule', () => {
    const opts = {atoms: WATER, freqs: WATER_FREQS, sigma: 2}
    const a = thermo({...opts, treatment: 'rrho'}).gibbsCorrection.kcal
    const b = thermo({...opts, treatment: 'qrrho'}).gibbsCorrection.kcal
    const c = thermo({...opts, treatment: 'truhlar'}).gibbsCorrection.kcal
    expect(Math.abs(a - b)).toBeLessThan(0.01)
    expect(Math.abs(a - c)).toBeLessThan(0.01)
  })
})

describe('standard-state correction', () => {
  it('is RT ln(24.46) = 1.89 kcal/mol at 298.15 K', () => {
    expect(standardStateCorrection(298.15)).toBeCloseTo(1.89, 2)
  })
})

describe('geometry', () => {
  it('measures the water bond length and angle', () => {
    expect(distance(WATER[0], WATER[1])).toBeCloseTo(0.9572, 2)
    expect(angle(WATER[1], WATER[0], WATER[2])).toBeCloseTo(104.52, 1)
  })

  it('measures a dihedral, with its sign', () => {
    // A 90° twist about the central bond.
    const a = atom('C', 1, 0, 0), b = atom('C', 0, 0, 0), c = atom('C', 0, 0, 1.5), d = atom('C', 0, 1, 1.5)
    expect(Math.abs(dihedral(a, b, c, d))).toBeCloseTo(90, 6)
    const mirrored = atom('C', 0, -1, 1.5)
    expect(dihedral(a, b, c, d)).toBeCloseTo(-dihedral(a, b, c, mirrored), 6)
  })

  it('finds the bonds of methane and no more', () => {
    expect(bonds(METHANE)).toHaveLength(4)
  })

  it('puts the centre of mass of water near the oxygen', () => {
    const c = centreOfMass(WATER)
    expect(Math.abs(c[0])).toBeLessThan(1e-9)
    expect(Math.abs(c[1])).toBeLessThan(1e-9)
    expect(c[2]).toBeGreaterThan(0.0)
    expect(c[2]).toBeLessThan(0.12)
  })
})

describe('Kabsch RMSD', () => {
  const rotate = (atoms: any[], deg: number) => {
    const t = (deg * Math.PI) / 180
    return atoms.map(a => ({el: a.el, x: a.x * Math.cos(t) - a.y * Math.sin(t), y: a.x * Math.sin(t) + a.y * Math.cos(t), z: a.z}))
  }

  it('is zero for the same structure rotated and translated', () => {
    const moved = rotate(WATER, 37).map(a => ({...a, x: a.x + 5, y: a.y - 3, z: a.z + 1.2}))
    expect(kabsch(WATER, moved).rmsd).toBeLessThan(1e-8)
  })

  it('is zero for a structure translated only', () => {
    const moved = WATER.map(a => ({...a, x: a.x + 10}))
    expect(kabsch(WATER, moved).rmsd).toBeLessThan(1e-9)
  })

  it('finds the displacement when one atom moves', () => {
    // Methane, with one hydrogen pushed out: that atom should be the worst fitted.
    const moved = METHANE.map((a, i) => (i === 1 ? {...a, x: a.x + 0.3} : a))
    const r = kabsch(METHANE, moved)
    expect(r.rmsd).toBeGreaterThan(0.05)
    expect(r.rmsd).toBeLessThan(0.3)
    expect(r.worst).toBe(1)
    expect(r.maxDeviation).toBeGreaterThan(r.rmsd)
    expect(r.perAtom).toHaveLength(5)
  })

  it('does not mirror a structure to fit it', () => {
    // A reflection is not a rotation: the RMSD must stay large.
    const mirrored = METHANE.map(a => ({...a, z: -a.z}))
    const direct = kabsch(METHANE, mirrored).rmsd
    expect(direct).toBeGreaterThan(0.5)
  })

  it('refuses two structures of different sizes', () => {
    expect(() => kabsch(WATER, METHANE)).toThrow(/different numbers of atoms/)
  })

  it('weights by mass when asked', () => {
    // Only a hydrogen moves, so weighting by mass plays its error down.
    const moved = WATER.map((a, i) => (i === 1 ? {...a, z: a.z + 0.2} : a))
    const plain = kabsch(WATER, moved).rmsd
    const weighted = kabsch(WATER, moved, WATER.map(a => (a.el === 'O' ? 15.999 : 1.008))).rmsd
    expect(weighted).toBeLessThan(plain)
    expect(weighted).toBeGreaterThan(0)
  })
})
