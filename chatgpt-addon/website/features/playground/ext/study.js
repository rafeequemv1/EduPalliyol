// Study tools: flashcard extraction and export, source (citation) checks, and
// the ready-made prompts used by the Study and Tools tabs.
(() => {
  'use strict';
  const EPG = window.EPG;

  const NOTES_MARK = '[Use only my notes]';
  const TEXT = {
    notesOnly: `${NOTES_MARK} Answer using ONLY the files, notes and text I have shared in this chat. If the answer is not in them, say "This is not in your notes" instead of using outside knowledge. Quote the part of my notes you used.`,
    flashcards: (n, topic) =>
      `Make ${n} flashcards ${topic ? `about ${topic}` : 'covering the most important ideas in this chat'}. Output ONLY lines in this exact format, one card after another, with no headings or extra text:\nQ: question\nA: answer`,
    quiz: (n) =>
      `Quiz me on what we covered in this chat with ${n} questions. Ask ONE question at a time (mix multiple-choice and short answer), wait for my reply, tell me if I am right and explain briefly, then ask the next. Give my score at the end.`,
    verify:
      'Review your previous answer carefully. List every factual claim it makes (numbers, dates, names, definitions, sources). For each, rate your confidence (high / medium / low), say why, and tell me exactly what I should check and where. Correct anything that was wrong.',
    summaryHandoff:
      'Write a handoff brief so I can continue this work in a new chat. Include: (1) the goal, (2) key facts, decisions and definitions so far, (3) any important code, formulas or text in full, (4) open questions and next steps. Be complete but concise; write it so a fresh assistant with no memory of this chat can pick up immediately.'
  };

  // ---------- flashcards ----------
  const stripMd = (s) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1').replace(/`([^`]+)`/g, '$1').trim();

  function parseFlashcards(md) {
    const cards = [];
    const lines = md.split('\n');

    // 1) Q:/A: (also Question/Answer, Front/Back, Term/Definition)
    const qRe = /^\s*(?:[-*]\s*|\d+[.)]\s*)?(?:\*\*)?(?:Q|Question|Front|Term)\s*\d*\s*[:：.](?:\*\*)?\s*(.*)$/i;
    const aRe = /^\s*(?:[-*]\s*)?(?:\*\*)?(?:A|Answer|Back|Definition)\s*\d*\s*[:：.](?:\*\*)?\s*(.*)$/i;
    let cur = null;
    let mode = null;
    for (const line of lines) {
      const q = line.match(qRe);
      const a = !q && line.match(aRe);
      if (q) {
        if (cur && cur.back) cards.push(cur);
        cur = { front: q[1], back: '' };
        mode = 'q';
      } else if (a && cur) {
        cur.back = a[1];
        mode = 'a';
      } else if (cur && line.trim() && !/^\s*(---|#)/.test(line)) {
        if (mode === 'a') cur.back += '\n' + line.trim();
        else if (mode === 'q') cur.front += '\n' + line.trim();
      } else if (!line.trim() && mode === 'a') {
        mode = 'gap';
      }
    }
    if (cur && cur.back) cards.push(cur);

    // 2) Markdown tables with two or more columns
    if (!cards.length) {
      const rows = lines.filter((l) => /^\s*\|.*\|\s*$/.test(l));
      const cells = rows.map((r) => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim()));
      cells.forEach((c, i) => {
        if (i === 0 || c.every((x) => /^:?-{2,}:?$/.test(x))) return; // header / separator
        if (c.length >= 2 && c[0] && c[1]) cards.push({ front: c[0], back: c.slice(1).filter(Boolean).join(' — ') });
      });
    }

    // 3) "- **Term** — definition" or "- Term: definition" bullet lists
    if (!cards.length) {
      const re = /^\s*(?:[-*]|\d+[.)])\s+(?:\*\*(.+?)\*\*|([^:—–]{2,60}?))\s*(?:[:—–]|\s-\s)\s*(.{3,})$/;
      for (const l of lines) {
        const m = l.match(re);
        if (m) cards.push({ front: m[1] || m[2], back: m[3] });
      }
    }

    const seen = new Set();
    return cards
      .map((c) => ({ front: stripMd(c.front), back: stripMd(c.back) }))
      .filter((c) => c.front && c.back && !seen.has(c.front + '|' + c.back) && seen.add(c.front + '|' + c.back));
  }

  const flat = (s) => s.replace(/\t/g, ' ');
  const exportCards = {
    anki(cards) {
      const esc = (s) => EPG.escapeHTML(flat(s)).replace(/\n/g, '<br>');
      return '#separator:tab\n#html:true\n#columns:Front\tBack\n' + cards.map((c) => `${esc(c.front)}\t${esc(c.back)}`).join('\n') + '\n';
    },
    quizlet(cards) {
      // Quizlet import: Tab between term and definition, new line between cards.
      return cards.map((c) => `${flat(c.front).replace(/\n/g, ' ')}\t${flat(c.back).replace(/\n/g, ' ')}`).join('\n');
    },
    csv(cards) {
      const q = (s) => `"${s.replace(/"/g, '""')}"`;
      return 'front,back\n' + cards.map((c) => `${q(c.front)},${q(c.back)}`).join('\n') + '\n';
    }
  };

  // ---------- citation check ----------
  const DOI_RE = /\b10\.\d{4,9}\/[^\s"'<>\]}]+/g;
  const count = (s, ch) => s.split(ch).length - 1;
  // Trim trailing punctuation and any ")" that closes a bracket outside the DOI.
  function cleanDoi(d) {
    d = d.replace(/[.,;:]+$/, '');
    while (d.endsWith(')') && count(d, '(') < count(d, ')')) d = d.slice(0, -1).replace(/[.,;:]+$/, '');
    return d;
  }

  function extractReferences(md) {
    const refs = [];
    const plain = md.replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1 $2');
    for (const raw of plain.split('\n')) {
      const line = raw.replace(/^\s*(?:[-*•]|\d+[.)]|\[\d+\])\s*/, '').replace(/\*\*/g, '').trim();
      const dois = (line.match(DOI_RE) || []).map(cleanDoi);
      const looksLikeRef =
        line.length >= 35 &&
        /\b(19|20)\d{2}[a-z]?\b/.test(line) &&
        /([A-Z][a-zA-Z'-]+,\s*(?:[A-Z]\.|[A-Z][a-z]+))|et al\.|journal|proceedings|press|vol\.|pp\.|doi|\*[^*]{8,}\*|_[^_]{8,}_|"[^"]{8,}"|“[^”]{8,}”/i.test(line);
      if (dois.length) dois.forEach((doi) => refs.push({ text: line, doi }));
      else if (looksLikeRef) refs.push({ text: line, doi: null });
    }
    const seen = new Set();
    return refs.filter((r) => {
      const k = r.doi || r.text;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).slice(0, 25);
  }

  const tokens = (s) => (s.toLowerCase().normalize('NFKD').match(/[a-z0-9]{3,}/g) || []);
  // Share of the found title's words that appear in the reference text.
  function titleMatch(refText, title) {
    const t = tokens(title);
    if (!t.length) return 0;
    const r = new Set(tokens(refText));
    return t.filter((w) => r.has(w)).length / t.length;
  }

  function bg(msg) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (res) => resolve(res || { ok: false, error: chrome.runtime.lastError?.message || 'No response' }));
      } catch (e) {
        resolve({ ok: false, error: 'Extension was updated — reload the page.' });
      }
    });
  }

  async function checkOne(ref) {
    if (ref.doi) {
      const r = await bg({ type: 'crossref-doi', doi: ref.doi });
      if (r.ok && r.data) {
        const title = r.data.title || '';
        const match = ref.text && ref.text.replace(DOI_RE, '').length > 30 ? titleMatch(ref.text, title) : 1;
        return {
          ...ref,
          status: match >= 0.5 ? 'found' : 'mismatch',
          title,
          year: r.data.year,
          link: `https://doi.org/${ref.doi}`,
          note: match >= 0.5 ? 'DOI exists and matches.' : 'DOI exists but points to a different paper.'
        };
      }
      if (r.ok && r.registered) {
        return { ...ref, status: 'found', link: `https://doi.org/${ref.doi}`, note: 'DOI is registered (not in Crossref). Open it to confirm.' };
      }
      if (!r.ok && r.error) return { ...ref, status: 'error', note: r.error };
      return { ...ref, status: 'missing', note: 'This DOI does not exist.' };
    }
    const r = await bg({ type: 'crossref-search', query: ref.text.slice(0, 300) });
    if (!r.ok) return { ...ref, status: 'error', note: r.error || 'Lookup failed.' };
    let best = null;
    for (const it of r.items || []) {
      const s = titleMatch(ref.text, it.title || '');
      if (!best || s > best.score) best = { ...it, score: s };
    }
    if (best && best.score >= 0.8) {
      return { ...ref, status: 'found', title: best.title, year: best.year, link: best.doi ? `https://doi.org/${best.doi}` : null, note: 'Found a matching publication.' };
    }
    if (best && best.score >= 0.5) {
      return { ...ref, status: 'partial', title: best.title, year: best.year, link: best.doi ? `https://doi.org/${best.doi}` : null, note: 'Only a close match found — check the details.' };
    }
    return { ...ref, status: 'missing', note: 'No matching publication found. It may be made up, or not indexed (books and websites often are not).' };
  }

  async function checkReferences(refs, onEach) {
    const out = [];
    for (const ref of refs) {
      const res = await checkOne(ref);
      out.push(res);
      onEach && onEach(res, out.length, refs.length);
    }
    return out;
  }

  EPG.study = { NOTES_MARK, TEXT, parseFlashcards, exportCards, extractReferences, checkReferences, titleMatch };
})();
