// Site-wide constants.

export const site = {
  title: 'Aashray Tuladhar',
  handle: 'aashray@uc',
  tagline: 'Detection engineering and offensive security',
  headline: 'Cybersecurity student at the University of Cincinnati, class of 2027.',
  description:
    'Security writing and projects by Aashray Tuladhar: detection engineering, offensive security, application security, and AI security. Open to full-time roles starting Summer 2027.',
  repo: 'https://github.com/aashraymt/aashraymt.github.io',
};

export const profileLinks = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/aashray-tuladhar/' },
  { label: 'GitHub', href: 'https://github.com/aashraymt' },
  { label: 'Hack The Box', href: 'https://app.hackthebox.com/profile/1772828' },
];

export const primaryNav = [
  { label: 'Writing', href: '/writing/' },
  { label: 'Projects', href: '/projects/' },
  { label: 'About', href: '/about/' },
];

// Sections that stay invisible until they have a page. Put the first Markdown
// file in src/content/docs/<folder>/ and the menu link and list page appear.
export const optionalSections = [
  {
    folder: 'research',
    label: 'Research',
    title: 'Research and disclosure',
    description: 'Public advisories and CVEs, with who wrote the fix.',
  },
  { folder: 'open-source', label: 'Open source', title: 'Open source', description: 'Contributions to public projects.' },
  { folder: 'talks', label: 'Talks', title: 'Talks', description: 'Talks and workshops, with slides where I have them.' },
];
