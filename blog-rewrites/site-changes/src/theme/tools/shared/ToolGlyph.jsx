// One small drawn mark per tool, so a card says at a glance what the tool does: a spectrum has
// peaks, a scan has a curve with points, an error has a warning triangle. All one stroke weight on
// a 24 grid, in currentColor, so each hub's accent colours them (tools.css, .qt-gal-item).
const G = {
  /* building and converting */
  input: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /><path d="M9.5 13.5l2.5 1.8-2.5 1.8" /></>,
  convert: <><rect x="2.5" y="3.5" width="8" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="8" height="7" rx="1.5" /><path d="M17.5 10.5V7h-4M13.5 5.6l-1.6 1.4 1.6 1.4" /><path d="M6.5 13.5V17h4M10.5 18.4l1.6-1.4-1.6-1.4" /></>,
  molecule: <><circle cx="6" cy="17" r="2.4" /><circle cx="12" cy="6.5" r="2.4" /><circle cx="18.5" cy="15" r="2.4" /><path d="M7.4 15l3.4-6.3M13.6 8.3l3.6 4.9M8.4 17.3l7.7-.6" /></>,
  cell: <><path d="M4 7.5l8-4 8 4v9l-8 4-8-4z" /><path d="M4 7.5l8 4 8-4M12 11.5v9" /></>,
  grid: <><circle cx="5.5" cy="5.5" r="1.1" /><circle cx="12" cy="5.5" r="1.1" /><circle cx="18.5" cy="5.5" r="1.1" /><circle cx="5.5" cy="12" r="1.1" /><circle cx="12" cy="12" r="1.1" /><circle cx="18.5" cy="12" r="1.1" /><circle cx="5.5" cy="18.5" r="1.1" /><circle cx="12" cy="18.5" r="1.1" /><circle cx="18.5" cy="18.5" r="1.1" /></>,
  element: <><rect x="4" y="3.5" width="16" height="17" rx="2" /><path d="M7.5 7.5h3" /><path d="M8 17l4-7 4 7" /></>,
  basis: <><circle cx="12" cy="12" r="1.6" /><path d="M12 6.2a5.8 5.8 0 010 11.6" /><path d="M12 3.2a8.8 8.8 0 010 17.6" strokeDasharray="2.5 2.5" /></>,
  path: <><path d="M3.5 18.5l4-9 4.5 5 4-8 4.5 6.5" /><circle cx="3.5" cy="18.5" r="1.3" /><circle cx="12" cy="14.5" r="1.3" /><circle cx="20.5" cy="13" r="1.3" /></>,

  /* reading output */
  report: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /><path d="M9 12h6M9 16h4" /></>,
  alert: <><path d="M12 4.2L21 19.5H3z" /><path d="M12 10v4.2M12 17.1h.01" /></>,
  units: <><rect x="2.5" y="4.5" width="8" height="6" rx="2" /><rect x="13.5" y="13.5" width="8" height="6" rx="2" /><path d="M8 14.5H4.2M5.6 13l-1.6 1.5 1.6 1.5" /><path d="M16 9.5h3.8M18.4 8l1.6 1.5-1.6 1.5" /></>,
  converge: <><path d="M3.5 20.5V3.5M3.5 20.5h17" /><path d="M20.5 9h-16" strokeDasharray="2.5 2.5" /><path d="M6 17.5l2.5-6 2.5 3.5 2.5-2.6 2.5 1.6 2.5-.7" /></>,

  /* spectra and curves */
  spectrum: <><path d="M3.5 19.5h17" /><path d="M7 19.5v-6M11.5 19.5V6.5M16 19.5v-9" /><path d="M5.5 19.5v-3M9.2 19.5v-4M13.8 19.5v-5M18.3 19.5v-2.5" /></>,
  wave: <><path d="M3.5 19.5h17" /><path d="M4 16.5c3.5 0 3-9 7-9s3.5 9 7 9" /></>,
  nmr: <><path d="M3.5 19.5h17M6 19.5v2M12 19.5v2M18 19.5v2" /><path d="M9 19.5v-4M14.5 19.5V5.5" /></>,
  dos: <><path d="M3.5 19.5h17" /><path d="M4 19.5c3 0 3.5-11 8-11s5 11 8 11z" /></>,
  bands: <><path d="M4 3.5v16h16" /><path d="M5 8c3 6 7 6 9.5 1.5S19 6 20 7" /><path d="M5 16.5c3-4 6.5-3.5 9 .5s5 1.5 6 .5" /></>,
  eos: <><path d="M3.5 19.5h17M4.5 20.5V4" /><path d="M6 6c2.5 10 9.5 10 13 1" /><circle cx="8" cy="11.5" r="1.2" /><circle cx="12" cy="14.3" r="1.2" /><circle cx="16.5" cy="11.6" r="1.2" /></>,
  scan: <><path d="M3.5 19.5h17M4.5 20.5V4" /><path d="M6 15c2-8 5.5 2 8-4.5s3.5 2 4.5 3.5" /><circle cx="9.3" cy="11.2" r="1.1" /><circle cx="14.5" cy="12" r="1.1" /></>,
  irc: <><path d="M3.5 19.5h17M4.5 20.5V4" /><path d="M6 17c3 0 2.5-10 6.5-10s3 7 5.5 7" /><circle cx="12.5" cy="7" r="1.3" /></>,
  reaction: <><path d="M3.5 19.5h17M4.5 20.5V4" /><path d="M6 14.5h2.5c2 0 1-8 3.5-8s1.5 11 3.5 11H19" /><path d="M12 4.5v-.01" /></>,
  populations: <><path d="M3.5 19.5h17" /><path d="M7 19.5V7M12 19.5v-6.5M17 19.5v-3" strokeWidth="2.6" /></>,

  /* energies, orbitals and thermodynamics */
  orbitals: <><path d="M5 8.5h6M13 8.5h6M5 16h6M13 16h6" /><path d="M7 15.2v-2.6M9 15.2v-2.6" /><path d="M12 6.2v4M12 18.4v-4" strokeDasharray="2 2" /></>,
  charge: <><circle cx="8" cy="12" r="4.5" /><circle cx="17" cy="12" r="3.5" strokeDasharray="2.5 2.5" /><path d="M6 12h4M8 10v4" /><path d="M15.4 12h3.2" /></>,
  thermo: <><path d="M10 14.5V6a2 2 0 014 0v8.5a4 4 0 11-4 0z" /><path d="M12 11v5.5" /></>,
  energy: <><path d="M3.5 15.5l8.5-4 8.5 4-8.5 4z" /><path d="M12 8.5V2.5M9.5 5L12 2.5 14.5 5" /></>,
  phonon: <><circle cx="4.5" cy="12" r="2" /><circle cx="19.5" cy="12" r="2" /><path d="M6.8 12c.8-3 1.8 3 2.6 0s1.8 3 2.6 0 1.8 3 2.6 0 1.4 1.5 2.1 0" /></>,
  modes: <><circle cx="12" cy="12" r="2.6" /><path d="M6.5 12H3M4.6 10.2L2.8 12l1.8 1.8" /><path d="M17.5 12H21M19.4 10.2L21.2 12l-1.8 1.8" /></>,
  imaginary: <><path d="M3.5 10.5h17" /><path d="M7 10.5V5M12 10.5V7" /><path d="M16.5 10.5v8" strokeDasharray="2.5 2" /></>,

  /* geometry and comparison */
  ruler: <><path d="M5 19.5L5 6M5 19.5h14" /><path d="M5 6l12 9" /><path d="M11.4 19.5A7.6 7.6 0 0010.1 15" /></>,
  overlay: <><path d="M4 16l4.5-8 4.5 8z" /><path d="M11 16l4.5-8 4.5 8z" strokeDasharray="2.5 2.5" /></>,
  ghost: <><circle cx="9" cy="12" r="5" /><circle cx="15" cy="12" r="5" strokeDasharray="2.5 2.5" /></>,
  translate: <><path d="M6.5 4.5h-3v15h3M17.5 4.5h3v15h-3" /><path d="M8.5 10h7M13.6 8.3l1.9 1.7-1.9 1.7" /><path d="M15.5 15h-7M10.4 13.3L8.5 15l1.9 1.7" /></>,
  advisor: <><circle cx="12" cy="12" r="8.5" /><path d="M15.5 8.5l-2.2 5.3-5.3 2.2 2.2-5.3z" /></>,
  script: <><rect x="2.5" y="4.5" width="19" height="15" rx="2" /><path d="M2.5 8.5h19" /><path d="M6.5 12.5l2 2-2 2M11 16.5h4" /></>,

  /* bioinformatics */
  revcomp: <><path d="M3.5 8.5h14M14.5 5.5l3 3-3 3" /><path d="M20.5 15.5h-14M9.5 12.5l-3 3 3 3" /></>,
  codon: <><rect x="2.5" y="8" width="4" height="8" rx="1" /><rect x="7.5" y="8" width="4" height="8" rx="1" /><path d="M13.5 12h3M15.2 10l2 2-2 2" /><circle cx="20" cy="12" r="1.8" /></>,
  basepair: <><path d="M4.5 4.5v15M19.5 4.5v15" /><path d="M4.5 8h15M4.5 12h15M4.5 16h15" /></>,
  protein: <><path d="M4 6c4 0 4 12 8 12s4-12 8-12" /><circle cx="4" cy="6" r="1.5" /><circle cx="20" cy="6" r="1.5" /></>,
  primer: <><path d="M10 14.2V5.5a2 2 0 014 0v8.7" /><circle cx="12" cy="17.3" r="3.2" /><path d="M16.5 7h3.5M16.5 10h2" /></>,
  qpcr: <><path d="M3.5 19.5h17" /><path d="M4.5 18c4.5 0 5-10 8.5-10s3.5 2 7 2.5" /><path d="M3.5 11h2.5M8.5 11h2.5M13.5 11h2.5M18.5 11h2" /></>,
  tube: <><path d="M8.5 3.5h7" /><path d="M9.8 3.5v11.3a2.2 2.2 0 002.2 3 2.2 2.2 0 002.2-3V3.5" /><path d="M9.9 12.5h4.2" /></>,
  scissors: <><circle cx="6" cy="18" r="2.5" /><circle cx="6" cy="6" r="2.5" /><path d="M8 7.5L20 18M8 16.5L20 6" /></>,
  primerpair: <><path d="M3.5 8.5h17" /><path d="M3.5 15.5h17" /><path d="M5 8.5v-2M9 8.5v-2M13 8.5v-2" /><path d="M19 15.5v2M15 15.5v2M11 15.5v2" /></>,
  alignment: <><path d="M3.5 6.5h17M3.5 12h11M3.5 17.5h17" /><path d="M16.5 12h1.5M20 12h.5" /></>,
  codonopt: <><path d="M3.5 7.5h6M3.5 12h6M3.5 16.5h6" /><path d="M14.5 7.5h6M14.5 12h6M14.5 16.5h6" /><path d="M10.5 12l2.5-2.5M10.5 12l2.5 2.5" /></>,
  droplet: <><path d="M12 3.5s6 6.8 6 10.4A6 6 0 016 13.9C6 10.3 12 3.5 12 3.5z" /><path d="M9 14.2a3 3 0 003 3" /></>,
  fastafile: <><path d="M5.5 3.5h9l5 5v12h-14z" /><path d="M14.5 3.5v5h5" /><path d="M8 12.5h8M8 16h5" /></>,

  /* the guide hubs */
  dock: <><path d="M3.5 12a5 5 0 015-5h2v10h-2a5 5 0 01-5-5z" /><path d="M13.5 9.5l3-2 4 2.5-4 2.5z" /><path d="M16.5 14.5l4-2" /></>,
  md: <><path d="M3.5 17.5c3-7 6-7 8.5-3.5s5.5 3 8.5-4.5" /><circle cx="7" cy="12.2" r="1.3" /><circle cx="12" cy="14" r="1.3" /><circle cx="17.5" cy="11.5" r="1.3" /></>,
  dna: <><path d="M7 3c0 6 10 6 10 12M17 3c0 6-10 6-10 12M7 21c0-2 10-2 10-6" /><path d="M8.2 7h7.6M7.6 11h8.8M9 15.5h6" /></>,
  chart: <><path d="M3.5 19.5h17" /><path d="M6.5 19.5v-6M11 19.5V7M15.5 19.5v-9M20 19.5V4.5" /></>,
  brain: <><circle cx="6" cy="7" r="2" /><circle cx="6" cy="17" r="2" /><circle cx="13" cy="12" r="2" /><circle cx="19.5" cy="12" r="2" /><path d="M7.7 8.2l3.6 2.5M7.7 15.8l3.6-2.5M15 12h2.5" /></>,
}

export default function ToolGlyph({ name, size = 20 }) {
  return (
    <svg className="qt-glyph" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {G[name] || G.molecule}
    </svg>
  )
}
