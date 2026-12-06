/**
 * Bundled practice collections. Drop a `<id>.collection.json` file in this
 * folder and it shows up in the sessions dialog; its contents are only
 * downloaded when someone adds it (each file becomes its own chunk, cached
 * offline by the PWA like the rest of the app).
 */
export interface CollectionInfo {
  id: string;
  title: string;
  /** Group the problems go into unless an item names its own */
  groupName: string;
  load: () => Promise<unknown>;
}

const loaders = import.meta.glob<unknown>('./*.collection.json', { import: 'default' });

/** Display names for known collections; others are derived from the file name. */
const TITLES: Record<string, string> = {
  'leetcode-75': 'LeetCode 75',
};

const prettify = (id: string) => id.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const COLLECTIONS: CollectionInfo[] = Object.entries(loaders)
  .map(([path, load]) => {
    const id = path.replace(/^\.\//, '').replace(/\.collection\.json$/, '');
    const title = TITLES[id] ?? prettify(id);
    return { id, title, groupName: title, load };
  })
  .sort((a, b) => a.title.localeCompare(b.title));
