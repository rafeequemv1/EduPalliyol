import {toolsHub, type QeTool} from '../theme/content/qe-tools';
import {toolCollections, toolSets, type ToolSetKey} from '../theme/content/tool-collections';
import type {JsonLd} from './seo';

/**
 * Structured data for the free tools: a tool page is a free `WebApplication` with its `HowTo`,
 * `FAQPage` and breadcrumbs; the hub is an `ItemList` of the tools. `url(path)` makes an absolute
 * URL on the school's canonical origin.
 */
export function toolJsonLd(set: ToolSetKey, tool: QeTool, schoolName: string, url: (path: string) => string): JsonLd {
  const S = toolSets[set];
  const promo = S.promo;
  const page = url(`${S.base}/${tool.slug}`);
  const org = {'@type': 'EducationalOrganization', name: schoolName, url: url('/')};
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${page}#app`,
        name: tool.name,
        url: page,
        description: tool.description,
        applicationCategory: 'EducationalApplication',
        applicationSubCategory: S.subCategory,
        operatingSystem: 'Any (runs in a web browser)',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        offers: {'@type': 'Offer', price: '0', priceCurrency: 'USD'},
        keywords: `${S.keywords}, ${tool.name}`,
        provider: org,
        about: {'@type': 'SoftwareApplication', name: S.about.name, url: S.about.url},
      },
      {
        '@type': 'HowTo',
        name: `How to use the ${tool.name}`,
        step: tool.steps.map((text, i) => ({'@type': 'HowToStep', position: i + 1, text})),
      },
      {
        '@type': 'FAQPage',
        mainEntity: tool.faq.map(f => ({'@type': 'Question', name: f.q, acceptedAnswer: {'@type': 'Answer', text: f.a}})),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Tools', item: url('/tools')},
          {'@type': 'ListItem', position: 2, name: S.name, item: url(S.base)},
          {'@type': 'ListItem', position: 3, name: tool.name, item: page},
        ],
      },
      ...(promo.course
        ? [{
            '@type': 'Course',
            name: promo.course.title,
            url: url(`/course/${promo.course.slug}`),
            description: promo.course.pitch,
            provider: org,
          }]
        : []),
    ],
  };
}

export function hubJsonLd(set: ToolSetKey | null, schoolName: string, url: (path: string) => string): JsonLd {
  const S = set ? toolSets[set] : null;
  const page = url(S ? S.base : '/tools');
  const collection = {
    '@type': 'CollectionPage',
    name: S ? S.title : toolsHub.title,
    description: S ? S.lead : toolsHub.lead,
    url: page,
    publisher: {'@type': 'EducationalOrganization', name: schoolName, url: url('/')},
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: S
        ? S.tools.map((t, i) => ({'@type': 'ListItem', position: i + 1, name: t.name, url: url(`${S.base}/${t.slug}`)}))
        : toolCollections.map((c, i) => ({'@type': 'ListItem', position: i + 1, name: `${c.name} tools`, url: url(c.href)})),
    },
  };
  // A hub that is still a guide (no tools yet): its learning path and its questions are the page's
  // content, so they are what search engines should see.
  if (!S?.guide) return {'@context': 'https://schema.org', ...collection};
  return {
    '@context': 'https://schema.org',
    '@graph': [
      collection,
      {
        '@type': 'HowTo',
        name: `How to get started with ${S.name.toLowerCase()}`,
        description: S.lead,
        step: S.guide.path.map((s, i) => ({'@type': 'HowToStep', position: i + 1, name: s.title, text: s.text})),
      },
      {
        '@type': 'FAQPage',
        mainEntity: S.guide.faq.map(f => ({'@type': 'Question', name: f.q, acceptedAnswer: {'@type': 'Answer', text: f.a}})),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Tools', item: url('/tools')},
          {'@type': 'ListItem', position: 2, name: S.name, item: page},
        ],
      },
    ],
  };
}
