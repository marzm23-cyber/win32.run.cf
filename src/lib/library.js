// Reads the site library (static/json/library.json, made by the Notion sync, see content/LIBRARY.md).
// Returns null when the file is missing, empty or only sample data, so every caller can fall back to its own defaults.
let cached = null;

export function media_url(lib, src) {
  if (!src) return '';
  if (/^https?:\/\//i.test(src)) return src;
  const clean = src.replace(/^\/+/, '');
  return lib && lib.media_base ? lib.media_base.replace(/\/*$/, '/') + clean : '/' + clean;
}

export function load_library() {
  if (!cached) {
    cached = fetch('/json/library.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || data.sample === true) return null;
        // Rows carry sites: ["xp","win95"]. Keep the ones meant for this site (rows without the field are kept).
        const mine = (row) => !Array.isArray(row.sites) || row.sites.includes('xp');
        const words = {};
        for (const [place, list] of Object.entries(data.words || {})) words[place] = (list || []).filter(mine);
        const photos = (data.photos || []).filter(mine).map((p) => ({ ...p, url: media_url(data, p.src) }));
        return { ...data, photos, words, films: (data.films || []).filter(mine) };
      })
      .catch(() => null);
  }
  return cached;
}

// One word entry by its key (for example the About line with key "name"), or undefined.
export function word(lib, where, key) {
  return ((lib && lib.words && lib.words[where]) || []).find((w) => (w.key || '').toLowerCase() === key.toLowerCase());
}

export const wallpaper_photos = (lib) => (lib ? lib.photos.filter((p) => p.wallpaper) : []);
export const profile_photo = (lib) => (lib ? lib.photos.find((p) => p.profile) : undefined);
