// Small helpers shared by pages and layouts: entry id -> URL, sorting, topics.
import type { CollectionEntry } from 'astro:content';
import { optionalSections } from './site';

export type DocEntry = CollectionEntry<'docs'>;

// Paths owned by files in src/pages. A collection entry at one of these is not routed.
const RESERVED_PATHS = new Set(['', '404', 'writing', 'projects', 'notes', ...optionalSections.map((s) => s.folder)]);

/** "writing/htb-cap" stays as it is; a stray "folder/index" becomes "folder". */
export function entryPath(id: string): string {
  return id
    .replace(/\\/g, '/')
    .replace(/\.md$/, '')
    .replace(/(^|\/)index$/, '')
    .replace(/^\/+|\/+$/g, '');
}

/** Site URL of an entry, always with a trailing slash. */
export function entryHref(id: string): string {
  const path = entryPath(id);
  return path ? `/${path}/` : '/';
}

export function isRoutable(entry: { id: string; data: Pick<DocEntry['data'], 'status'> }): boolean {
  return entry.data.status === 'published' && !RESERVED_PATHS.has(entryPath(entry.id));
}

/** Published entries in one folder. Newest first; undated entries follow, by order and then title. */
export function inSection(entries: DocEntry[], folder: string): DocEntry[] {
  return entries
    .filter((e) => isRoutable(e) && entryPath(e.id).startsWith(`${folder}/`))
    .sort((a, b) => {
      const da = a.data.date?.getTime() ?? -Infinity;
      const db = b.data.date?.getTime() ?? -Infinity;
      if (da !== db) return db - da;
      return a.data.order - b.data.order || a.data.title.localeCompare(b.data.title);
    });
}

/** "Dec 2025". Many entries are only known to the month, so the day is never shown. */
export function formatMonth(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** "2025-12", for the datetime attribute. */
export function isoMonth(date: Date): string {
  return date.toISOString().slice(0, 7);
}

// Topic filters on the Writing page, in the order they appear. `match` holds the
// category names that map to the topic, including the options used in Notion.
export const TOPICS = [
  { slug: 'detection', label: 'Detection', match: ['detection', 'detection engineering'] },
  { slug: 'web-and-api', label: 'Web and API', match: ['web and api', 'web & api security'] },
  { slug: 'active-directory', label: 'Active Directory', match: ['active directory'] },
  { slug: 'ai-security', label: 'AI security', match: ['ai security', 'ai / llm security', 'ai & llm security'] },
  { slug: 'fuzzing', label: 'Fuzzing', match: ['fuzzing', 'binary & firmware'] },
];

export function topicOf(entry: DocEntry) {
  const category = entry.data.category?.trim().toLowerCase();
  return TOPICS.find((topic) => category && topic.match.includes(category));
}
