// Branded explainer figures for the blog rewrites (flowcharts, step strips, maps).
// Usage: node render.js [name ...]  -> figures/<name>.png at 1600px wide (2x for sharpness).
const fs = require('fs');
const path = require('path');
const {chromium} = require('playwright');

const css = `
*{box-sizing:border-box;margin:0}
body{font-family:'Inter Display','Inter',system-ui,sans-serif;color:#0b2c4b;background:#eef4fc;
 background-image:radial-gradient(#0b2c4b12 2px,transparent 2px);background-size:32px 32px}
.fig{width:1600px;padding:64px 72px 84px;position:relative}
.fig:after{content:"";position:absolute;left:0;right:0;bottom:0;height:16px;background:#0b2c4b;box-shadow:0 -8px 0 #ff9d01}
.kick{display:inline-block;background:#ff9d01;color:#1f1300;font-weight:700;font-size:22px;letter-spacing:3px;text-transform:uppercase;padding:8px 20px;border-radius:999px}
h1{font-size:60px;font-weight:800;letter-spacing:-1px;margin:16px 0 8px;line-height:1.08}
.sub{font-size:26px;color:#3f74b5;margin-bottom:44px}
.brand{position:absolute;right:72px;top:70px;font-weight:800;font-size:24px;color:#0b2c4b}
.brand b{color:#ff9d01}
.box{background:#fff;border:4px solid #0b2c4b;border-radius:22px;padding:22px 28px;font-size:27px;line-height:1.3;box-shadow:8px 8px 0 #0b2c4b1f}
.box small{display:block;font-size:21px;color:#3f74b5;margin-top:6px}
.q{background:#dbe9fb}
.ok{background:#ffd699;border-color:#0b2c4b}
.num{display:inline-flex;width:46px;height:46px;border-radius:50%;background:#0b2c4b;color:#fff;font-weight:800;font-size:24px;align-items:center;justify-content:center;margin-right:14px;flex:none}
.row{display:flex;align-items:center;gap:22px}
.arrow{color:#0b2c4b;font-size:40px;font-weight:800;line-height:1}
.tag{font-size:20px;font-weight:800;letter-spacing:2px;text-transform:uppercase;padding:4px 12px;border-radius:8px;background:#0b2c4b;color:#fff}
.tag.no{background:#c41e24}
`;
const head = (kicker, title, sub) => `<span class="kick">${kicker}</span><div class="brand">Scidart <b>Academy</b></div><h1>${title}</h1><div class="sub">${sub}</div>`;

// A vertical decision flow: each step is a question; "yes" exits right to a result, "no" goes down.
function decision(kicker, title, sub, steps, last) {
  const rows = steps.map(([q, note, yes], i) => `
    <div class="row" style="margin-bottom:12px">
      <div class="box q" style="width:760px;display:flex;align-items:center"><span class="num">${i + 1}</span><div>${q}<small>${note}</small></div></div>
      <span class="tag">Yes</span><span class="arrow">→</span>
      <div class="box ok" style="flex:1">${yes}</div>
    </div>
    <div class="row" style="margin:0 0 12px 330px"><span class="arrow">↓</span><span class="tag no">No</span></div>`).join('');
  return `<div class="fig">${head(kicker, title, sub)}${rows}<div class="box ok" style="width:760px;display:flex;align-items:center"><span class="num">✓</span><div>${last}</div></div></div>`;
}

// A horizontal strip of numbered steps.
function steps(kicker, title, sub, items) {
  const cells = items.map(([t, s], i) => `<div class="box" style="flex:1;min-height:250px"><span class="num" style="margin-bottom:16px">${i + 1}</span><div style="font-weight:800;margin:14px 0 8px">${t}</div><small>${s}</small></div>`);
  return `<div class="fig">${head(kicker, title, sub)}<div class="row" style="align-items:stretch;gap:14px">${cells.join('<span class="arrow" style="align-self:center">→</span>')}</div></div>`;
}

// A grid of labelled groups (a map of options).
function grid(kicker, title, sub, groups, cols = 3) {
  const cells = groups.map(([t, items, hl]) => `<div class="box${hl ? ' ok' : ''}"><div style="font-weight:800;font-size:30px;margin-bottom:10px">${t}</div><small style="font-size:23px;color:#0b2c4b;line-height:1.5">${items}</small></div>`);
  return `<div class="fig">${head(kicker, title, sub)}<div style="display:grid;grid-template-columns:repeat(${cols},1fr);gap:22px">${cells.join('')}</div></div>`;
}

const figures = {
  'find-free-paper-flowchart': decision('Flowchart', 'How to get any research paper free, legally', 'Work down the list: most papers are found by step 3.', [
    ['Is there a free version?', 'Paste the DOI into Unpaywall or Open Access Button', 'Download the legal free copy'],
    ['Is an author copy online?', 'Google Scholar → click “All versions”', 'Download the author’s PDF'],
    ['Is there a preprint?', 'arXiv, bioRxiv, medRxiv, ChemRxiv, SSRN', 'Read the preprint; cite the published version'],
    ['Can your library get it?', 'Library search or interlibrary loan', 'Request it, often within a day or two'],
  ], 'Email the author or request it on ResearchGate: most researchers gladly share their paper'),
  'paper-sources-map': grid('At a glance', 'Where free research papers live', 'The 40 sites in this guide, by type.', [
    ['Search engines', 'Ocean of Papers · Google Scholar · Semantic Scholar · CORE · BASE · Internet Archive Scholar · The Lens', true],
    ['Find-a-free-copy tools', 'Unpaywall · Open Access Button · PaperPanda', true],
    ['Preprint servers', 'arXiv · bioRxiv · medRxiv · ChemRxiv · PsyArXiv · OSF Preprints · SSRN'],
    ['Repositories', 'Zenodo · HAL · Digital Commons · PubMed Central · Europe PMC'],
    ['Open-access journals', 'DOAJ · PLOS · SpringerOpen · MDPI · Frontiers · Nature Communications · Wiley OA'],
    ['Theses, networks and regional', 'OATD · DART-Europe · EBSCO Open Dissertations · ResearchGate · Academia.edu · ScienceOpen · OpenAIRE · ERIC · SciELO · Redalyc · Research4Life'],
  ]),
  'illustration-course-path': grid('Which route?', 'Choose your scientific illustration path', 'Start from your goal, not the course.', [
    ['I want better figures for my own research', 'Online course, days to weeks<br>Illustrator or Inkscape for 2D, Blender for 3D<br>→ Figures, graphical abstracts, posters, journal covers', true],
    ['I want to illustrate part-time or switch careers', 'Certificate, months to a year<br>e.g. RISD, CSU Monterey Bay<br>→ Portfolio, freelance clients'],
    ['I want to be a professional medical illustrator', 'Accredited master’s, 1–2 years<br>e.g. Johns Hopkins, Toronto, Dundee<br>→ Publishing, pharma, museums, education'],
  ]),
  'chemdraw-tool-choice': grid('Quick pick', 'Which free ChemDraw alternative?', 'Match the tool to the job.', [
    ['Quick 2D drawings, reactions, 3D view, file conversion', 'MolDraw: browser, nothing to install', true],
    ['3D building and molecular modelling', 'Avogadro: free desktop app'],
    ['Adding an editor to your own website or app', 'Ketcher: open-source web editor'],
    ['Chemically aware drawing at work', 'Marvin (Chemaxon): check licence'],
    ['Simple 2D drawing on an older PC', 'JChemPaint: free Java app'],
    ['Full commercial feature set', 'ChemDraw: paid, trial available'],
  ]),
  'free-figure-workflow': steps('Workflow', 'Make a BioRender-style figure for free', 'Six steps, all with free tools.', [
    ['Sketch the story', 'One message, left to right'],
    ['Collect icons', 'NIH BioART, Servier, Bioicons, SciDraw, Sciicons'],
    ['Build it', 'Inkscape, Google Slides or PowerPoint'],
    ['Style it', 'One line weight, a colourblind-safe palette'],
    ['Credit sources', 'A short line in the figure legend'],
    ['Export', 'SVG or PDF; PNG at 300 dpi+'],
  ]),
  'scispace-workflow': steps('Beginner workflow', 'Using SciSpace for a literature review', 'From a question to a checked reference list.', [
    ['Ask a question', 'Plain-English search across papers'],
    ['Chat with the PDF', 'Methods, findings, limitations'],
    ['Build a table', 'Compare 5–20 key papers'],
    ['Export references', 'Zotero or your reference manager'],
    ['Check the originals', 'Read before you cite'],
  ]),
  'crystallization-method-choice': decision('Flowchart', 'Which crystallization method should you use?', 'Answer the questions in order: the first “yes” is your method.', [
    ['Does solubility rise steeply with temperature?', 'e.g. most organic solids in ethanol or water', 'Cooling crystallization<small>Dissolve hot, cool slowly</small>'],
    ['Is solubility flat with temperature, and the solvent easy to remove?', 'e.g. sodium chloride in water', 'Evaporative crystallization<small>Remove solvent until supersaturated</small>'],
    ['Is there a miscible solvent the product won’t dissolve in?', 'e.g. water added to an API in ethanol', 'Antisolvent crystallization<small>Add it slowly; seed to avoid oiling out</small>'],
    ['Is the product formed by a reaction in solution?', 'e.g. a salt precipitating as it forms', 'Reactive crystallization<small>Control mixing and addition rate</small>'],
  ], 'Need single crystals for X-ray diffraction? Use slow evaporation, vapor diffusion or slow cooling'),
  'ocean-of-papers-steps': steps('Step by step', 'Find and download papers with Ocean of Papers', 'Free, in your browser, with legal open-access PDFs.', [
    ['Search', 'OpenAlex, PubMed and arXiv together'],
    ['Filter', '“PDF only”, year range, most cited'],
    ['Check', 'Read the abstract before you download'],
    ['Select and export', 'Citations to Word in one click'],
    ['Map it', '“View map” shows how papers connect'],
  ]),
  'electrophoresis-gel-choice': decision('Flowchart', 'Which electrophoresis gel should you use?', 'Start with your sample and the size you need to resolve.', [
    ['Is it DNA or RNA longer than about 100 bp?', 'PCR products, restriction digests, plasmids, genomic DNA', 'Agarose gel<small>0.7–1% for 1–10 kb, 1.5–2% for 0.1–3 kb</small>'],
    ['Is it small DNA or RNA (5–500 bp), or do you need single-base resolution?', 'Oligos, sequencing, SNP and microRNA work', 'Polyacrylamide gel (PAGE)<small>Denaturing (urea) for RNA and single strands</small>'],
    ['Is it protein, sized by molecular weight?', 'Purity checks, western blots', 'SDS-PAGE<small>10–12% for most proteins; a gradient gel for wide ranges</small>'],
    ['Must the protein stay folded or in its complex?', 'Enzyme activity, protein–protein complexes', 'Native PAGE'],
  ], 'Hundreds of proteins in one sample? Use 2D PAGE: isoelectric focusing, then SDS-PAGE'),
  'moldraw-tools-map': grid('Tool map', 'MolDraw’s free chemistry tools, by job', 'All in the browser, no account needed.', [
    ['Draw and view', 'Structure editor · reaction drawer · 2D to 3D · Lewis structures · protein viewer', true],
    ['Convert identifiers', 'SMILES ↔ MOL, SDF, PDB, PDBQT · InChI and InChIKey · IUPAC names · CAS and PubChem CID'],
    ['Find a structure', 'Name to structure · formula to structure · CAS number to structure · XYZ / Gaussian to 2D'],
    ['Formula and mass', 'Molecular weight · exact mass · mass spectrum predictor · grams to moles'],
    ['Lab calculators', 'Molarity · dilution · solution prep · equation balancer · limiting reagent · yield · pH and pKa'],
    ['Medicinal chemistry and teaching', 'Lipinski · druglikeness · LogP · TPSA · periodic table · TLC diagrams · course'],
  ]),
  'molview-vs-moldraw': grid('Quick pick', 'MolView or MolDraw?', 'Use each for what it does best; both run in the browser.', [
    ['Look up a known molecule and explore it in 3D', 'MolView: search databases, 3D models, crystal structures and spectra'],
    ['Draw structures and reactions for reports, papers and slides', 'MolDraw: Ketcher editor, reaction arrows, stereo labels, clean-up', true],
    ['Export files for other software', 'MolDraw: MOL, SDF, SMILES, InChI, SVG, PNG and more', true],
  ]),
  'safe-download-checks': steps('Checklist', 'Five checks before you download a paper', 'Takes ten seconds; keeps your computer and your login safe.', [
    ['Trusted source', 'Publisher, PubMed Central, a university repository or a preprint server'],
    ['Check the address', 'https, and the site name spelled correctly'],
    ['A paper is a PDF', 'Never an .exe, .apk, .zip, app or “downloader”'],
    ['Guard your login', 'University password only on your library’s own page'],
    ['Save it', 'Into Zotero, with the DOI, so you never search twice'],
  ]),
  'ai-writing-workflow': steps('Workflow', 'Which AI tool at each stage of a paper', 'Let AI help you find, read and polish; you write and check.', [
    ['Find papers', 'Semantic Scholar · Consensus'],
    ['Read and summarise', 'SciSpace · Claude or ChatGPT'],
    ['Map the field', 'Research Rabbit · Litmaps'],
    ['Check citations', 'Scite · Zotero'],
    ['Polish the English', 'Paperpal · Writefull · Grammarly'],
    ['Check and disclose', 'Verify every reference; follow the journal’s AI policy'],
  ]),
  'litmaps-or-research-rabbit': grid('Quick pick', 'Litmaps or Research Rabbit?', 'Many researchers use both: explore in one, present in the other.', [
    ['You want a clear map of the key papers', 'Litmaps: papers plotted by date and citations, curated results', true],
    ['You need it free and want to explore widely', 'Research Rabbit: free core features, wide paper and author networks', true],
    ['You want alerts for new papers', 'Both: Litmaps monitoring, Research Rabbit email digests'],
    ['You live in Zotero', 'Research Rabbit: two-way sync with Zotero collections'],
    ['You present to a supervisor or team', 'Litmaps: clean, shareable maps'],
    ['You need free PDFs too', 'Add Ocean of Papers or Unpaywall'],
  ]),
  'illustration-career-steps': steps('Career path', 'How to become a scientific illustrator', 'Five steps; most people take one to two years alongside study or work.', [
    ['Know one science', 'Biology, chemistry, anatomy or materials'],
    ['Learn the tools', 'Illustrator for 2D, Blender for 3D'],
    ['Build a portfolio', '10–15 strong pieces in your niche'],
    ['Get first clients', 'Your lab, colleagues, then referrals'],
    ['Specialise', 'Medical, animation, pharma or research figures'],
  ]),
  'free-3d-model-sources': grid('Where to look', 'Free 3D models and science visuals', 'Check every item’s licence: CC0 is free to use; CC BY needs a credit.', [
    ['3D model libraries', 'NIH 3D · Smithsonian Open Access (CC0) · Sketchfab (filter for CC) · OpenScienceArt (.blend)', true],
    ['Molecular structures', 'RCSB PDB (proteins, DNA) · import into Blender with Molecular Nodes', true],
    ['2D icon libraries', 'NIH BioArt · Servier Medical Art (CC BY) · Bioicons · SciDraw · OpenScienceArt (SVG)'],
    ['Lighting and materials', 'Poly Haven: CC0 HDRIs, textures and models for Blender'],
    ['Photos and diagrams', 'Wikimedia Commons: licence varies per file'],
    ['Make it yourself', 'Blender (free) for 3D · Inkscape (free) for 2D'],
  ]),
};

(async () => {
  const want = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 1600, height: 900}, deviceScaleFactor: 1});
  for (const [name, html] of Object.entries(figures)) {
    if (want.length && !want.includes(name)) continue;
    await page.setContent(`<html><head><style>${css}</style></head><body>${html}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    const el = await page.$('.fig');
    await el.screenshot({path: path.join(__dirname, `${name}.png`)});
    console.log('ok', name);
  }
  await browser.close();
})();
