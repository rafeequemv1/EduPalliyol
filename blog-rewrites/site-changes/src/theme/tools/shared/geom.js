// Geometry shared by the tools of every program: centre of mass, the inertia tensor and its
// principal moments (needed for rotational thermochemistry), whether a molecule is linear, Kabsch
// alignment and RMSD, and bond, angle and dihedral measurement. Coordinates are in Å, masses in amu.
import { BY_SYMBOL } from '../qe/elements.js'

export const AMU = 1.66053906660e-27 // kg
export const ANG = 1e-10 // m

export const massOf = (el) => BY_SYMBOL[el]?.mass || 0
export const totalMass = (atoms) => atoms.reduce((s, a) => s + massOf(a.el), 0)
const v3 = (a) => [a.x, a.y, a.z]

/** The centre of mass (Å). */
export function centreOfMass(atoms) {
  const M = totalMass(atoms)
  if (!M) return [0, 0, 0]
  return atoms.reduce((c, a) => { const m = massOf(a.el); return [c[0] + m * a.x, c[1] + m * a.y, c[2] + m * a.z] }, [0, 0, 0]).map((x) => x / M)
}

/** The atoms moved so the centre of mass is at the origin. */
export function centred(atoms) {
  const c = centreOfMass(atoms)
  return atoms.map((a) => ({ ...a, x: a.x - c[0], y: a.y - c[1], z: a.z - c[2] }))
}

/** The inertia tensor about the centre of mass, in amu Å². */
export function inertiaTensor(atoms) {
  const at = centred(atoms)
  let xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0
  for (const a of at) {
    const m = massOf(a.el)
    xx += m * (a.y * a.y + a.z * a.z)
    yy += m * (a.x * a.x + a.z * a.z)
    zz += m * (a.x * a.x + a.y * a.y)
    xy -= m * a.x * a.y
    xz -= m * a.x * a.z
    yz -= m * a.y * a.z
  }
  return [[xx, xy, xz], [xy, yy, yz], [xz, yz, zz]]
}

/**
 * The eigenvalues and eigenvectors of a symmetric 3×3 matrix by Jacobi rotation, eigenvalues
 * ascending. Returns { values, vectors } with vectors[i] belonging to values[i].
 */
export function eigenSym3(matrix) {
  const a = matrix.map((r) => r.slice())
  let v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  for (let sweep = 0; sweep < 100; sweep++) {
    const off = Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2])
    if (off < 1e-14) break
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-18) continue
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q])
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
      const c = 1 / Math.sqrt(t * t + 1), s = t * c
      const rot = (m) => {
        for (let k = 0; k < 3; k++) { const mkp = m[k][p], mkq = m[k][q]; m[k][p] = c * mkp - s * mkq; m[k][q] = s * mkp + c * mkq }
      }
      rot(a)
      // a is symmetric: apply the rotation on the rows too.
      for (let k = 0; k < 3; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk }
      rot(v)
    }
  }
  const idx = [0, 1, 2].sort((i, j) => a[i][i] - a[j][j])
  return { values: idx.map((i) => a[i][i]), vectors: idx.map((i) => [v[0][i], v[1][i], v[2][i]]) }
}

/**
 * The principal moments of inertia (amu Å², ascending), whether the molecule is linear, and the
 * rotational constants in GHz and cm⁻¹. One atom gives moments of 0 and `atom: true`.
 */
export function inertia(atoms) {
  if (atoms.length === 1) return { moments: [0, 0, 0], linear: false, atom: true, ghz: [], cm: [] }
  const { values } = eigenSym3(inertiaTensor(atoms))
  const moments = values.map((x) => (Math.abs(x) < 1e-8 ? 0 : x))
  // Linear: the smallest moment vanishes and the other two are equal.
  const linear = atoms.length === 2 || (moments[0] < 1e-3 * Math.max(moments[2], 1e-12) && Math.abs(moments[1] - moments[2]) < 1e-4 * Math.max(moments[2], 1e-12))
  // B = h / (8π² I); with I in amu Å², B = 505379.0094 MHz / I, i.e. 505.3790094 GHz / I.
  const ghz = moments.map((i) => (i > 1e-8 ? 505.3790094 / i : null)).filter((x) => x != null)
  return { moments, linear, atom: false, ghz, cm: ghz.map((g) => g / 29.9792458) }
}

// ---------------------------------------------------------------- measurement

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

/** The angle a–b–c in degrees (b is the vertex). */
export function angle(a, b, c) {
  const u = [a.x - b.x, a.y - b.y, a.z - b.z], w = [c.x - b.x, c.y - b.y, c.z - b.z]
  const nu = Math.hypot(...u), nw = Math.hypot(...w)
  if (!nu || !nw) return NaN
  const cos = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (nu * nw)
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI
}

/** The dihedral a–b–c–d in degrees, −180 to 180 (the IUPAC sign). */
export function dihedral(a, b, c, d) {
  const sub = (p, q) => [p.x - q.x, p.y - q.y, p.z - q.z]
  const cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
  const dot = (u, w) => u[0] * w[0] + u[1] * w[1] + u[2] * w[2]
  const b1 = sub(b, a), b2 = sub(c, b), b3 = sub(d, c)
  const n1 = cross(b1, b2), n2 = cross(b2, b3)
  const m = cross(n1, b2.map((x) => x / Math.hypot(...b2)))
  const x = dot(n1, n2), y = dot(m, n2)
  return (Math.atan2(y, x) * 180) / Math.PI
}

/** Covalent radii (Å, Cordero 2008) for deciding what is bonded. */
const RCOV = {
  H: 0.31, He: 0.28, Li: 1.28, Be: 0.96, B: 0.84, C: 0.76, N: 0.71, O: 0.66, F: 0.57, Ne: 0.58,
  Na: 1.66, Mg: 1.41, Al: 1.21, Si: 1.11, P: 1.07, S: 1.05, Cl: 1.02, Ar: 1.06, K: 2.03, Ca: 1.76,
  Sc: 1.7, Ti: 1.6, V: 1.53, Cr: 1.39, Mn: 1.5, Fe: 1.42, Co: 1.38, Ni: 1.24, Cu: 1.32, Zn: 1.22,
  Ga: 1.22, Ge: 1.2, As: 1.19, Se: 1.2, Br: 1.2, Kr: 1.16, Rb: 2.2, Sr: 1.95, Y: 1.9, Zr: 1.75,
  Nb: 1.64, Mo: 1.54, Tc: 1.47, Ru: 1.46, Rh: 1.42, Pd: 1.39, Ag: 1.45, Cd: 1.44, In: 1.42, Sn: 1.39,
  Sb: 1.39, Te: 1.38, I: 1.39, Xe: 1.4, Cs: 2.44, Ba: 2.15, Pt: 1.36, Au: 1.36, Hg: 1.32, Pb: 1.46,
}
export const covalent = (el) => RCOV[el] ?? 1.5

/** Bonds as [i, j, length], when the distance is under (r_i + r_j) × tolerance. */
export function bonds(atoms, tolerance = 1.2) {
  const out = []
  for (let i = 0; i < atoms.length; i++) {
    for (let j = i + 1; j < atoms.length; j++) {
      const d = distance(atoms[i], atoms[j])
      if (d < (covalent(atoms[i].el) + covalent(atoms[j].el)) * tolerance && d > 0.3) out.push([i, j, d])
    }
  }
  return out
}

// ---------------------------------------------------------------- alignment

/**
 * Kabsch: the rotation that best fits `moving` onto `fixed` (both centred first), and the RMSD.
 * `weights` defaults to 1 per atom; pass masses for a mass-weighted RMSD. The two must have the
 * same number of atoms, in the same order.
 */
export function kabsch(fixed, moving, /** @type {number[] | null} */ weights = null) {
  const n = fixed.length
  if (n !== moving.length) throw new Error(`The two structures have different numbers of atoms (${fixed.length} and ${moving.length}). RMSD needs the same atoms in the same order.`)
  if (!n) throw new Error('No atoms to align.')
  const w = weights || fixed.map(() => 1)
  const W = w.reduce((a, b) => a + b, 0)
  const cen = (at) => {
    const c = at.reduce((s, a, i) => [s[0] + w[i] * a.x, s[1] + w[i] * a.y, s[2] + w[i] * a.z], [0, 0, 0]).map((x) => x / W)
    return at.map((a) => [a.x - c[0], a.y - c[1], a.z - c[2]])
  }
  const P = cen(moving), Q = cen(fixed)
  // H = Pᵀ W Q, then R from the SVD of H. Here: R = (HᵀH)^(-1/2) Hᵀ via the eigenvectors of HᵀH.
  const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) H[i][j] += w[k] * P[k][i] * Q[k][j]
  const HtH = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) HtH[i][j] += H[k][i] * H[k][j]
  const { values, vectors } = eigenSym3(HtH)
  // V: the eigenvectors of HᵀH (columns), singular values √λ, U = H V Σ⁻¹.
  const sig = values.map((x) => Math.sqrt(Math.max(x, 0)))
  const V = vectors
  const U = [0, 1, 2].map((a) => {
    if (sig[a] < 1e-9) return null
    const u = [0, 0, 0]
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) u[i] += H[i][j] * V[a][j]
    return u.map((x) => x / sig[a])
  })
  // Fill a missing direction with the cross product, so U stays a proper basis.
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  for (let a = 0; a < 3; a++) if (!U[a]) { const [b, c] = [0, 1, 2].filter((i) => i !== a); U[a] = cross(U[b] || [1, 0, 0], U[c] || [0, 1, 0]) }
  // Maximising Σ (R p)·q over rotations gives R = V Uᵀ, i.e. R[i][j] = Σ_a V_a[i] U_a[j]. The term
  // of the smallest singular value is flipped when R would otherwise mirror the structure.
  const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  const build = (flip) => {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      R[i][j] = [0, 1, 2].reduce((s, a) => s + (flip && a === 0 ? -1 : 1) * V[a][i] * U[a][j], 0)
    }
  }
  build(false)
  const det = R[0][0] * (R[1][1] * R[2][2] - R[1][2] * R[2][1]) - R[0][1] * (R[1][0] * R[2][2] - R[1][2] * R[2][0]) + R[0][2] * (R[1][0] * R[2][1] - R[1][1] * R[2][0])
  if (det < 0) build(true)
  const rotated = P.map((p) => [0, 1, 2].map((i) => R[i][0] * p[0] + R[i][1] * p[1] + R[i][2] * p[2]))
  let s = 0
  const per = rotated.map((p, k) => {
    const d2 = (p[0] - Q[k][0]) ** 2 + (p[1] - Q[k][1]) ** 2 + (p[2] - Q[k][2]) ** 2
    s += w[k] * d2
    return Math.sqrt(d2)
  })
  return {
    rmsd: Math.sqrt(s / W),
    perAtom: per,
    maxDeviation: Math.max(...per),
    worst: per.indexOf(Math.max(...per)),
    rotation: R,
    aligned: rotated.map((p, k) => ({ el: moving[k].el, x: p[0], y: p[1], z: p[2] })),
    reference: Q.map((p, k) => ({ el: fixed[k].el, x: p[0], y: p[1], z: p[2] })),
  }
}

/** True when the two lists hold the same elements in the same order. */
export const sameOrder = (a, b) => a.length === b.length && a.every((x, i) => x.el === b[i].el)
