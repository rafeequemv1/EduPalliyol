// SAMPLE DATA — replace when the API endpoint exists.
// Halvera's sample content, isolated here so a real endpoint can replace it in one place
// (docs/agent/site-api.md "Sample data"). Pages never compute prices from it: prices are display strings.

// The school's settings. In EzyCourse these come from the admin; every feature is switched on here.

export const school = {
  name: 'Scidart Academy',
  tagline: 'Upskilling platform for scientists and engineers.',
  // The logo shown while Settings › General has none (the header and footer).
  logo: 'https://ezycourse-2-public-files-pull-zone.b-cdn.net/01a21f1e-b1e6-7a21-8f12-47cda48d8598/images/cc6a2aec234e3881bf7bedb12fa7c994.png',
  email: 'scidartacademy@gmail.com',
  phone: '',
  address: 'Calicut, Kerala, India',
  timezone: 'India time (IST)',
  // The course watch page's layout (the platform has no per-course setting for it): 'end' puts the
  // course content beside the lesson on the inline-end side (the default); 'start' puts it first, as
  // a rail, with the lesson's title above the player.
  watchLayout: 'end',
  // Where "talk to us" buttons go: the school's real appointments (coaching, office hours).
  consultation: { label: 'See coaching sessions', href: '/all-products?type=appointment' },
  features: {
    memberships: true,
    blog: true,
    appointments: true,
    languages: true,
  },
  languages: [
    { code: 'en', label: 'English' },
    { code: 'ar', label: 'العربية' },
    { code: 'bn', label: 'বাংলা' },
  ],
}

// The site's menu: the header's links, and the community's too (the platform's community pages on
// this host read it from /site-menu.json): AGENTS.md "The site menu".
// Scidart (the owner, 2026-12-12): Events and Communities are in the footer only; Skills is the
// in-house catalogue (/skills); Resources opens a dropdown in this site's header (`children`, drawn by
// SchoolHeader). The menu the platform reads stays flat (`siteMenu` keeps only label and href), so
// the community's copy of the menu shows Resources as a link to the blog.
export const nav = [
  { label: 'Home', href: '/' },
  { label: 'Courses', href: '/courses' },
  { label: 'Skills', href: '/skills' },
  {
    label: 'Resources',
    href: '/blog',
    children: [
      { label: 'Blog', href: '/blog' },
      { label: 'Video library', href: '/video-library' },
      { label: 'Audio library', href: '/audio-library' },
      // AI for Science (22 Dec 2026): the hub, src/pages/aiforscience/index.astro. Its open-source
      // skills and repositories are a section of it, /aiforscience/open-source.
      { label: 'AI for Science', href: '/aiforscience' },
      // The certificate checker (certificates.scidart.com) framed under the header: src/pages/certificates.astro.
      { label: 'Certificates', href: '/certificates' },
    ],
  },
  { label: 'Gallery', href: '/gallery' },
]

// Scidart: the footer's columns. Every main hub of the site is one click away from any page
// (the owner, 2026-12-17): what to learn, the free resources, the hubs, the company pages, and the
// account column.
export const footerColumns = [
  {
    title: 'Learn',
    links: [
      { label: 'Courses', href: '/courses' },
      { label: 'Skills', href: '/skills' },
      { label: 'Memberships', href: '/memberships' },
      { label: 'Events', href: '/events' },
      { label: 'Communities', href: '/communities' },
      { label: 'Certificates', href: '/certificates' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Video Library', href: '/video-library' },
      { label: 'Podcasts', href: '/audio-library' },
      { label: 'AI for Science', href: '/aiforscience' },
      { label: 'Gallery', href: '/gallery' },
      { label: 'Projects', href: '/academia-projects' },
      { label: 'Knowledge Base', href: '/knowledgebase' },
      { label: 'FAQs', href: '/#sd-faq' },
    ],
  },
  // The general hubs (the owner, 2026-12-17): one link per hub, and each hub page lists its own
  // topics (the /tools hub shows every tool hub, src/theme/content/tool-collections.ts; the blog
  // its posts). Add a hub here when a new one exists.
  {
    title: 'Hubs',
    links: [
      { label: 'Tools hub', href: '/tools' },
      { label: 'Blog hub', href: '/blog' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', href: '/about-us' },
      { label: 'Contact Us', href: '/contact-us' },
      { label: 'Terms of Use', href: '/terms-of-use' },
      { label: 'Privacy Policy', href: '/privacy-policy' },
      { label: 'Refund Policy', href: '/refund-policy' },
    ],
  },
  // The account column (`account: true`): a visitor's sign-in links; a signed-in person sees
  // `footerAccountLinks` and Log out instead (SchoolFooter, QA #1320). Kept although scidart.com's
  // footer has none: learners need Dashboard and Log out here.
  {
    title: 'Account',
    account: true,
    links: [
      { label: 'Log in', href: '/login' },
      { label: 'Create an account', href: '/signup' },
    ],
  },

]

// The footer's extras on www.scidart.com: its round logo, the Google reviews badge, the
// registration badges.
export const footerExtras = {
  logo: 'https://ezycourse-2-public-files-pull-zone.b-cdn.net/01a21f1e-b1e6-7a21-8f12-47cda48d8598/images/28aef3b763e2226df1577cd1de0b5a2e.png',
  reviews: {
    src: 'https://ezycourse.b-cdn.net/2858/cmgw61p1h0wmjq88za4owchox.png',
    alt: 'Scidart Academy reviews on Google',
    href: 'https://www.google.com/search?q=Scidart+Academy+Reviews',
  },
  badges: [
    { src: 'https://ezycourse.b-cdn.net/2858/cmgvgm4qv0fqys69nh2k74v1q.png', alt: 'D-U-N-S Registered' },
    { src: 'https://ezycourse.b-cdn.net/2858/cmgvgngpz0fpxr98zbcq4ccsc.jpg', alt: 'MSME, Ministry of MSME, Govt. of India' },
  ],
}

// The account column for a signed-in person (QA #1320), before Log out.
export const footerAccountLinks = [
  { label: 'Dashboard', href: '/student/dashboard' },
  { label: 'Settings', href: '/student/dashboard/settings' },
]

export const legal = [
  { label: 'Terms of use', href: '/terms-of-use' },
  { label: 'Privacy policy', href: '/privacy-policy' },
  { label: 'Refund policy', href: '/refund-policy' },
]

// The footer's social links when the school's settings could not be read (`socialOf`): `{ label, href }`,
// an https link to the school's own page (any other is dropped). Empty: no links, never the networks' homepages (QA #1726).
export const social = [
  { label: 'X', href: 'https://x.com/ScidartAcademy' },
  { label: 'Facebook', href: 'https://www.facebook.com/SCIDARTACADEMY' },
  { label: 'LinkedIn', href: 'https://in.linkedin.com/company/scidartacademy' },
]
