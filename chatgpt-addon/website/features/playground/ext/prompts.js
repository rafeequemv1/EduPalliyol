// Starter prompt library (students and teachers) and the {{variable}} filler.
(() => {
  'use strict';
  const EPG = window.EPG;

  const P = (title, category, body) => ({ id: EPG.uid(), title, category, body });

  const SEED = [
    P('Explain simply', 'Learn',
      'Explain {{topic}} to a Class {{class}} student in simple words. Use one everyday example from life in India, then ask me 3 short questions to check I understood.'),
    P('Explain in Malayalam', 'Learn',
      'Explain {{topic}} in simple Malayalam (മലയാളം) for a school student. Keep important technical words in English inside brackets. End with a 3-line summary.'),
    P('Socratic tutor', 'Learn',
      'Be my Socratic tutor for {{topic}}. Do not give me the final answer. Ask me one question at a time, wait for my reply, and give a small hint only when I am stuck.'),
    P('Chapter to notes', 'Revise',
      'Turn the following into revision notes: headings, short bullet points, key terms in bold, and a "likely exam questions" list at the end. Use only the text I give you.\n\n{{text}}'),
    P('Make flashcards', 'Revise',
      'Make {{count}} flashcards about {{topic}}. Output ONLY lines in this exact format, one card per pair, nothing else:\nQ: question\nA: answer'),
    P('Quiz me', 'Revise',
      'Quiz me on {{topic}} with {{count}} multiple-choice questions. Ask ONE question at a time with options A–D, wait for my answer, tell me if I was right and why, then ask the next one. Give my score at the end.'),
    P('Model exam answer', 'Exam',
      'Write a model answer for this {{marks}}-mark question as expected in a {{board}} exam:\n\n{{question}}\n\nThen list the key points an examiner would look for when awarding marks.'),
    P('Check my answer', 'Exam',
      'Here is my answer to the question "{{question}}". Point out mistakes and missing points, and suggest how to improve it — but do not rewrite it for me.\n\nMy answer:\n{{answer}}'),
    P('Study plan', 'Plan',
      'Make a day-by-day study plan for {{subject}}. My exam is in {{days}} days and I can study {{hours}} hours a day. Include revision days and short practice tests. Show it as a table.'),
    P('Find real sources', 'Research',
      'List 5 reliable sources about {{topic}} that really exist. For each give author, year, title, where it was published and a DOI or URL. If you are not sure a source exists, say so instead of guessing.'),
    Object.assign(P('Essay builder', 'Write',
      'Give me a clear outline for an essay on {{topic}} for Class {{class}}: introduction, three main points and a conclusion.\n---\nNow write the introduction, in about 80 words.\n---\nWrite the three main paragraphs, one for each point, with an example in each.\n---\nWrite a short conclusion, then list 3 things I should check before submitting.'), { chain: true }),
    P('Lesson plan', 'Teach',
      'Create a {{minutes}}-minute lesson plan on {{topic}} for Class {{class}}. Include learning objectives, a starter activity, main teaching, a group activity, a quick check for understanding and homework.'),
    P('Worksheet', 'Teach',
      'Create a printable worksheet on {{topic}} for Class {{class}}: 5 fill-in-the-blanks, 5 short-answer questions and 2 thinking questions. Put the answer key at the very end.'),
    P('Explain to parents', 'Teach',
      'Explain {{topic}} to a parent with no science background in under 150 words, and suggest one simple way they can help their child practise at home.')
  ];

  const VAR_RE = /\{\{\s*([^}:]+?)\s*(?::\s*([^}]*))?\}\}/g;

  EPG.prompts = {
    async list() {
      let p = await EPG.store.get('prompts');
      if (!Array.isArray(p)) {
        p = SEED;
        await EPG.store.set('prompts', p);
      }
      return p;
    },
    seed: () => SEED.map((x) => ({ ...x, id: EPG.uid() })),
    // [{name, def}] in the order they first appear
    vars(body) {
      const out = [];
      const seen = new Set();
      for (const m of body.matchAll(VAR_RE)) {
        const name = m[1].trim();
        if (!seen.has(name)) { seen.add(name); out.push({ name, def: (m[2] || '').trim() }); }
      }
      return out;
    },
    // Parts of a chain: separated by lines containing only ---
    steps(body) {
      return body.split(/^\s*---\s*$/m).map((x) => x.trim()).filter(Boolean);
    },
    fill(body, values) {
      return body.replace(VAR_RE, (_, name) => values[name.trim()] ?? '');
    }
  };
})();
