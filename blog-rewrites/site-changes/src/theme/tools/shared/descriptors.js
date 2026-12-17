// Conceptual-DFT descriptors from the frontier orbitals, and the counterpoise (BSSE) correction for
// an interaction energy. Shared by the Gaussian and ORCA tools.

export const HARTREE_EV = 27.211386245988
export const HARTREE_KCAL = 627.5094740631
export const EV_KCAL = 23.060547830619026

/**
 * Koopmans' descriptors from HOMO and LUMO energies in eV.
 *
 *   gap η_gap = ε_LUMO − ε_HOMO      IP ≈ −ε_HOMO       EA ≈ −ε_LUMO
 *   chemical potential μ = (ε_HOMO + ε_LUMO)/2         electronegativity χ = −μ
 *   hardness η = (ε_LUMO − ε_HOMO)/2                   softness S = 1/(2η)
 *   electrophilicity ω = μ²/(2η)                       ΔN_max = −μ/η
 *
 * Everything in eV (ω too, as it is usually reported). Returns null when the gap is not positive,
 * because the derived quantities are then meaningless.
 */
export function frontierDescriptors(homoEv, lumoEv) {
  if (!isFinite(homoEv) || !isFinite(lumoEv)) return null
  const gap = lumoEv - homoEv
  const mu = (homoEv + lumoEv) / 2
  const eta = gap / 2
  const ok = eta > 1e-6
  return {
    homo: homoEv, lumo: lumoEv, gap,
    gapNm: gap > 0 ? 1239.84198 / gap : null,
    ip: -homoEv, ea: -lumoEv,
    chemicalPotential: mu,
    electronegativity: -mu,
    hardness: eta,
    softness: ok ? 1 / (2 * eta) : null,
    electrophilicity: ok ? (mu * mu) / (2 * eta) : null,
    maxElectronTransfer: ok ? -mu / eta : null,
    nucleophilicity: null, // needs a reference molecule; left to the page's text
  }
}

/** Hartree → eV for a list of orbital energies, keeping nulls. */
export const toEv = (list) => list.map((x) => (x == null ? null : x * HARTREE_EV))

/**
 * The counterpoise correction (Boys–Bernardi) for a dimer A···B.
 *
 *   E_int(raw) = E_AB − E_A(opt) − E_B(opt)
 *   BSSE       = [E_A(ghost) − E_A(own basis)] + [E_B(ghost) − E_B(own basis)]  (both at dimer geometry)
 *   E_int(CP)  = E_int(raw) − BSSE
 *   deformation = [E_A(dimer geom) − E_A(opt)] + [E_B(dimer geom) − E_B(opt)]
 *
 * Energies in Hartree; `monomerOptimised` may be left out, and then the deformation is not reported
 * and E_int is measured from the monomers at the dimer geometry. Returns kcal/mol as well.
 *
 * @param {{dimer: number|null, aGhost: number|null, bGhost: number|null, aOwn: number|null,
 *          bOwn: number|null, aOpt?: number|null, bOpt?: number|null}} energies
 */
export function counterpoise({ dimer, aGhost, bGhost, aOwn, bOwn, aOpt = null, bOpt = null }) {
  const need = { dimer, aGhost, bGhost, aOwn, bOwn }
  // Number(null) is 0, so a missing energy has to be checked for null before isFinite.
  const given = (x) => x != null && x !== '' && isFinite(x)
  for (const [k, v] of Object.entries(need)) if (!given(v)) throw new Error(`Missing energy: ${k}.`)
  const bsse = (aGhost - aOwn) + (bGhost - bOwn)
  const haveOpt = given(aOpt) && given(bOpt)
  const refA = haveOpt ? aOpt : aOwn
  const refB = haveOpt ? bOpt : bOwn
  const raw = dimer - refA - refB
  const corrected = raw - bsse
  const deformation = haveOpt ? (aOwn - aOpt) + (bOwn - bOpt) : null
  const kcal = (x) => (x == null ? null : x * HARTREE_KCAL)
  return {
    bsse, raw, corrected, deformation,
    bsseKcal: kcal(bsse), rawKcal: kcal(raw), correctedKcal: kcal(corrected), deformationKcal: kcal(deformation),
    /** How much of the raw interaction was basis-set superposition. */
    bssePercent: raw !== 0 ? Math.abs((bsse / raw) * 100) : null,
    usedOptimisedMonomers: haveOpt,
  }
}

/** A descriptor's units and a one-line meaning, for the results table. */
export const DESCRIPTOR_NOTES = {
  gap: ['eV', 'HOMO–LUMO gap. Large means hard, stable and less reactive; small means easily excited.'],
  ip: ['eV', 'Ionisation potential by Koopmans\u2019 theorem (−ε_HOMO). How hard it is to take an electron away.'],
  ea: ['eV', 'Electron affinity by Koopmans\u2019 theorem (−ε_LUMO). How readily it accepts an electron.'],
  electronegativity: ['eV', 'Mulliken electronegativity χ = −μ: the pull on electrons.'],
  chemicalPotential: ['eV', 'Chemical potential μ: electrons flow from high μ to low μ.'],
  hardness: ['eV', 'Chemical hardness η: resistance to changing its electron cloud.'],
  softness: ['eV⁻¹', 'Global softness S = 1/2η: the opposite of hardness.'],
  electrophilicity: ['eV', 'Electrophilicity index ω: how much energy it gains by accepting electrons.'],
  maxElectronTransfer: ['e', 'ΔN_max = −μ/η: the charge it would take from a perfect donor.'],
}
