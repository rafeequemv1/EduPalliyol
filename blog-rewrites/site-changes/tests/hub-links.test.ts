import {describe, expect, it} from 'vitest';

import {HUB_CARDS, HUB_GUIDES, HUB_OVERVIEW, HUB_RELATED, HUB_SKILLS, HUB_TOP, MAIN_HUB, MAIN_HUB_POSTS, POSTS, hubsForPost, TOPIC_HUBS, topicHubForPost} from '../src/theme/content/hub-links';
import {skills} from '../src/theme/content/skills';
import {toolSets, type ToolSetKey} from '../src/theme/content/tool-collections';

/** The free tool hubs as topic hubs (src/theme/content/hub-links.ts): every link goes somewhere real. */
describe('tool hubs: hub and spoke', () => {
  const keys = Object.keys(toolSets) as ToolSetKey[];

  it('every hub has blog guides, each one a known post', () => {
    for (const k of keys) {
      expect(HUB_GUIDES[k]?.length, k).toBeGreaterThan(0);
      for (const slug of HUB_GUIDES[k]) expect(POSTS[slug], `${k}: ${slug}`).toBeTruthy();
    }
  });

  it('related hubs and skills exist, and a hub never lists itself', () => {
    const skillSlugs = new Set(skills.map(s => s.slug));
    for (const k of keys) {
      expect(HUB_RELATED[k]?.length, k).toBeGreaterThan(0);
      for (const r of HUB_RELATED[k]) {
        expect(toolSets[r], `${k} → ${r}`).toBeTruthy();
        expect(r).not.toBe(k);
      }
      for (const s of HUB_SKILLS[k] ?? []) expect(skillSlugs.has(s), `${k}: ${s}`).toBe(true);
    }
  });

  it("the blog box's hub cards match the hubs", () => {
    for (const k of keys) {
      expect(HUB_CARDS[k].base).toBe(toolSets[k].base);
      expect(HUB_CARDS[k].name).toBe(toolSets[k].name);
    }
  });

  it('hubs with tools have an overview with questions', () => {
    // A hub that kept its guide (bioinformatics: tools were added under it) shows the guide's own
    // intro and questions instead, so only a hub with tools and no guide needs an overview here.
    for (const k of keys.filter(k => toolSets[k].tools.length && !toolSets[k].guide)) expect(HUB_OVERVIEW[k]?.faq.length, k).toBeGreaterThan(2);
    for (const k of keys.filter(k => toolSets[k].guide)) expect(toolSets[k].guide?.faq.length, k).toBeGreaterThan(2);
  });

  it("the blog box's tool links point at tools the hub really has", () => {
    for (const k of keys) {
      const top = HUB_TOP[k] ?? [];
      // A hub with tools names three; a guide hub has none to name.
      expect(top.length, k).toBe(toolSets[k].tools.length ? 3 : 0);
      for (const t of top) {
        expect(toolSets[k].bySlug[t.slug], `${k}: ${t.slug}`).toBeTruthy();
        expect(t.name.length, `${k}: ${t.slug}`).toBeGreaterThan(0);
      }
      expect(new Set(top.map(t => t.slug)).size, k).toBe(top.length);
    }
  });

  it('a topic hub names real posts, once each, and answers for them', () => {
    const seen = new Set<string>();
    for (const hub of TOPIC_HUBS) {
      expect(hub.base.startsWith('/'), hub.base).toBe(true);
      expect(hub.name.length, hub.base).toBeGreaterThan(0);
      expect(hub.text.length, hub.base).toBeGreaterThan(40);
      expect(hub.posts.length, hub.base).toBeGreaterThan(0);
      for (const slug of hub.posts) {
        // A post belongs to one topic hub, so the box never shows two of them.
        expect(seen.has(slug), slug).toBe(false);
        seen.add(slug);
        expect(topicHubForPost(slug)?.base, slug).toBe(hub.base);
      }
    }
  });

  it('a post with no topic hub gets none', () => {
    expect(topicHubForPost('the-best-guis-for-quantum-espresso-a-complete-overview')).toBeUndefined();
  });

  it('the main hub card is for posts no niche hub lists', () => {
    expect(MAIN_HUB.base).toBe('/tools');
    expect(MAIN_HUB_POSTS.length).toBeGreaterThan(0);
    for (const slug of MAIN_HUB_POSTS) expect(hubsForPost(slug), slug).toEqual([]);
  });

  it('a post links back to every hub that lists it', () => {
    expect(hubsForPost('alphafold-visual-guide')).toEqual(expect.arrayContaining(['molecular-docking', 'bioinformatics', 'machine-learning']));
    expect(hubsForPost('no-such-post')).toEqual([]);
  });
});
