// Open-source AI skills for scientific research (/aiforscience/open-source, one page each at
// /aiforscience/open-source/<slug>): open-source Agent Skills, folders with a SKILL.md that an AI
// agent loads when a task needs it. It lived at /aiskill until 22 Dec 2026, which now redirects.
//
// The owner's rules (2026-12-21):
//   - FULLY OPEN SOURCE only: the skill's own licence is open source, the software it drives is
//     open source, and it needs no paid service, paid API, commercial database or vendor product.
//     Nothing from a company's paid platform.
//   - No skills are listed yet: the owner picks each one. Until then the hub says they are coming and
//     stays out of search results (src/pages/aiforscience/open-source/index.astro).
//
// To add a skill: one entry in `aiSkills`, every fact read from the skill's own SKILL.md and source
// repository (set `checked` to that day). Its page appears under /aiforscience/open-source/ and the
// hub lists it.

export const AI_SKILLS_PATH = '/aiforscience/open-source'

export const aiSkillsPage = {
  kicker: 'Scidart · AI for Science',
  title: 'Open-source AI skills for scientific research',
  seoTitle: 'Open-Source AI Skills for Scientific Research',
  lead:
    'Free, open-source Agent Skills that teach an AI assistant to use real research software properly, each one explained by researchers: what it does, what it needs, how to install it and where it stops.',
  what: [
    {n: '1', title: 'A skill is a folder', text: 'A SKILL.md with instructions, plus scripts and references, for one job: "design qPCR primers", "find differentially expressed genes".'},
    {n: '2', title: 'The agent loads it when needed', text: 'Agents that support the open Agent Skills standard read a skill only when a task calls for it, so you can install many.'},
    {n: '3', title: 'You stay the scientist', text: 'A skill makes the assistant use the right tool the right way. Check its methods and numbers as you would a new lab member’s.'},
  ],
  rule: 'Everything listed here will be open source and work without any paid service, paid API or vendor account.',
  coming: {
    title: 'The first skills are being reviewed',
    text: 'We are reading candidate skills line by line, checking their licences and testing them on real research tasks. Each one will get its own page with an example prompt, requirements and limits.',
  },
}

export const AI_SKILL_AREAS = {
  chemistry: 'Chemistry',
  materials: 'Materials science',
  biology: 'Genomics and bioinformatics',
  simulation: 'Simulation',
  data: 'Data and figures',
  literature: 'Literature',
} as const

export type AiSkillArea = keyof typeof AI_SKILL_AREAS

export interface AiSkill {
  slug: string
  name: string
  area: AiSkillArea
  /** One line for the card. */
  card: string
  /** Two or three sentences: what it is, who it is for. */
  summary: string
  /** What the skill covers, from its SKILL.md. */
  covers: string[]
  /** A prompt to give the agent once the skill is installed. */
  example: string
  /** Where the skill lives, and the command that installs it (from its README). */
  source: {by: string; repo: string; url: string; install: string}
  /** The open-source software it drives, with its install line from the SKILL.md. */
  software: {name: string; url: string; install: string}
  /** The licence in the skill's SKILL.md. */
  licence: string
  /** What else it needs; never a paid service. */
  needs: string
  /** Where it stops, in plain words. */
  limits: string
  /** The Scidart page to learn or practise the science. */
  related: {label: string; href: string}
  /** When its facts were checked against its SKILL.md, e.g. '21 December 2026'. */
  checked: string
}

/** The skills on the hub, in order. None yet: the owner picks them. */
export const aiSkills: AiSkill[] = []

export const aiSkillBySlug: Record<string, AiSkill> = Object.fromEntries(aiSkills.map((s) => [s.slug, s]))

export const aiSkillHref = (s: AiSkill) => `${AI_SKILLS_PATH}/${s.slug}`
