// Reads the generated copy of content/site.yaml (made by scripts/build-content.mjs).
import data from './generated/site.json';

export const site = {
  url: (data.site.url || '').replace(/\/+$/, ''),
  title: data.site.title || 'Home',
  description: data.site.description || '',
  share_image: data.site.share_image || '',
  portfolio_url: data.site.portfolio_url || '',
};

const KINDS = ['folder', 'note', 'image', 'video', 'audio', 'flash', 'page', 'link', 'toy'];
export const kind_of = (item) => KINDS.find((k) => item[k] !== undefined);

export const folders = data.desktop.filter((i) => i.folder !== undefined && i.slug);
export const desktop_links = data.desktop.filter((i) => i.link !== undefined);
export const folder_by_slug = (slug) => folders.find((f) => f.slug === slug);

export const file_url = (src) => (!src ? '' : /^https?:\/\//i.test(src) ? src : '/' + src.replace(/^\/+/, ''));
export const abs_url = (path) => site.url + path;

// Flatten a folder into a list of { depth, kind, item } so a plain page can list it.
export function flatten(items, depth = 0) {
  const out = [];
  for (const item of items || []) {
    const kind = kind_of(item);
    out.push({ depth, kind, item, label: item[kind] });
    if (kind === 'folder') out.push(...flatten(item.items, depth + 1));
  }
  return out;
}
