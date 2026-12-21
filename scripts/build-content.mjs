// Builds static/json/hard_drive.json (the desktop) from content/site.yaml.
// Run automatically before `vite build` / `vite dev`. Plain-English errors on purpose.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import YAML from 'yaml';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MAX_BYTES = 20 * 1024 * 1024;
const NOW = 1676799354180; // fixed so the output doesn't change between builds
const DESKTOP = 'nt1QdU9Sws26H26UNQZcQU';
const errors = [];
const fail = (msg) => errors.push(msg);

const site = YAML.parse(fs.readFileSync(process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'content/site.yaml'), 'utf8'));
const drive = JSON.parse(fs.readFileSync(path.join(root, 'content/system_drive.json'), 'utf8'));
const entries = Array.isArray(site) ? site : site.desktop || [];

const idFor = (key) => 'c' + crypto.createHash('sha1').update(key).digest('hex').slice(0, 21);
const slugs = new Set();
const noteFiles = [];

function isUrl(s) { return /^https?:\/\//i.test(s); }

// Reads width and height from a local JPEG or PNG so the plain pages can reserve space (no page jump while loading).
function imageSize(file) {
  try {
    const b = fs.readFileSync(file);
    if (b[0] === 0x89 && b[1] === 0x50) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch {}
  return null;
}

function localUrl(src, where) {
  // src is "files/x.jpg" (inside static/) or a full https:// address
  if (!src) { fail(`${where}: this item has no "src". Add a path like files/photo.jpg or a full https:// link.`); return ''; }
  if (isUrl(src)) return src;
  const clean = src.replace(/^\/+/, '');
  const full = path.join(root, 'static', clean);
  if (!fs.existsSync(full)) {
    fail(`${where}: I can't find the file "${src}". Put it in the static folder (for example static/${clean}) or fix the spelling.`);
    return '/' + clean;
  }
  const size = fs.statSync(full).size;
  if (size > MAX_BYTES) fail(`${where}: "${src}" is ${(size / 1048576).toFixed(1)} MB. Files over 20 MB can't go on the site. Upload it to Cloudflare R2 and paste its https:// link as src instead (see content/README.md).`);
  return '/' + clean;
}
function sizeOf(url) {
  if (isUrl(url)) return 0;
  const full = path.join(root, 'static', url);
  return fs.existsSync(full) ? fs.statSync(full).size : 0;
}
function iconOf(item, fallback, where) {
  if (!item.icon) return fallback;
  if (/^\/?icons\//.test(item.icon)) {
    const clean = item.icon.replace(/^\/+/, '');
    if (!fs.existsSync(path.join(root, 'static', clean))) fail(`${where}: the icon "${item.icon}" doesn't exist. Put the picture in static/icons/ or remove the icon line.`);
    return '/' + clean;
  }
  return item.icon.startsWith('/') ? item.icon : '/' + item.icon;
}
const extOf = (name) => { const m = /(\.[A-Za-z0-9]+)$/.exec(name); return m ? m[1].toLowerCase() : ''; };

function add(obj, parent) {
  drive[obj.id] = { sort_option: 0, sort_order: 0, date_created: NOW, date_modified: NOW, children: [], ...obj, parent };
  drive[parent].children.push(obj.id);
}

const KINDS = ['folder', 'note', 'image', 'video', 'audio', 'flash', 'page', 'link', 'toy'];
const defaults = {
  note: ['.txt', '/images/xp/icons/TXT.png'],
  image: [null, null], video: [null, null], audio: [null, null],
  flash: ['.swf', '/images/xp/icons/SWF.png'],
  page: ['.html', '/images/xp/icons/URL.png'],
};

function build(item, parentId, trail, top) {
  const kind = KINDS.find((k) => item[k] !== undefined);
  const label = item[kind];
  const where = `${trail} > ${label ?? '(unnamed item)'}`;
  if (!kind) { fail(`${trail}: an item needs one of these words at the start: ${KINDS.join(', ')}.`); return; }
  if (typeof label !== 'string' || !label.trim()) { fail(`${trail}: a "${kind}" item needs a name after the colon.`); return; }
  const id = idFor(`${parentId}/${kind}/${label}`);
  if (drive[id]) { fail(`${where}: there are two items named "${label}" in the same place. Give one a different name.`); return; }

  if (kind === 'folder') {
    if (top) {
      if (!item.slug) fail(`${where}: this top-level folder needs a "slug" (a short web-safe name like steam-plant-archive).`);
      else if (!/^[a-z0-9-]+$/.test(item.slug)) fail(`${where}: the slug "${item.slug}" can only use lowercase letters, numbers and dashes.`);
      else if (slugs.has(item.slug)) fail(`${where}: the slug "${item.slug}" is used twice. Every folder needs its own.`);
      else slugs.add(item.slug);
    }
    add({ id, type: 'folder', name: label, basename: label, ext: '', slug: top ? item.slug : undefined, summary: item.summary,
      canonical: item.canonical, icon: iconOf(item, undefined, where) }, parentId);
    for (const child of item.items || []) build(child, id, `${trail} > ${label}`, false);
    return;
  }
  if (kind === 'link') {
    if (!item.url || !isUrl(item.url)) fail(`${where}: a link needs a "url" that starts with https://`);
    add({ id, type: 'file', name: label + '.lnk', basename: label, ext: '.lnk', storage_type: 'fake', size: 1,
      link_url: item.url, executable: false, icon: iconOf(item, '/images/xp/icons/InternetShortcut.png', where) }, parentId);
    return;
  }
  if (kind === 'toy') {
    if (!item.url || !isUrl(item.url)) fail(`${where}: a toy needs a "url" that starts with https://`);
    add({ id, type: 'file', name: label + '.exe', basename: label, ext: '.exe', storage_type: 'fake', size: 1, executable: true,
      url: './programs/webapp.svelte',
      icon: iconOf(item, '/images/xp/icons/ApplicationWindow.png', where),
      webapp: { url: item.url, name: label, icon: iconOf(item, '/images/xp/icons/ApplicationWindow.png', where), background: item.background || '#000000' } }, parentId);
    return;
  }
  if (kind === 'note') {
    const fileName = label.includes('.') ? label : label + '.txt';
    const rel = `generated/notes/${id}.txt`;
    noteFiles.push([rel, String(item.text ?? '')]);
    add({ id, type: 'file', name: fileName, basename: fileName.replace(/\.[^.]+$/, ''), ext: extOf(fileName) || '.txt', storage_type: 'remote',
      url: '/' + rel, size: String(item.text ?? '').length, icon: iconOf(item, undefined, where) }, parentId);
    return;
  }
  // image, video, audio, flash, page
  const url = localUrl(item.src, where);
  const ext = extOf(label) || extOf(url.split('?')[0]) || (defaults[kind] || [''])[0];
  const name = extOf(label) ? label : label + ext;
  const obj = { id, type: 'file', name, basename: name.replace(/\.[^.]+$/, ''), ext, storage_type: 'remote', url, size: sizeOf(url) || 1,
    icon: iconOf(item, undefined, where) };
  if (item.poster) obj.poster = localUrl(item.poster, where + ' (poster)');
  if (item.alt) obj.alt = item.alt;
  if (kind === 'image' && !isUrl(item.src || '')) { const d = imageSize(path.join(root, 'static', url.replace(/^\/+/, '').split('?')[0])); if (d) { item.width = d.width; item.height = d.height; } }
  add(obj, parentId);
}

for (const item of entries) build(item, DESKTOP, 'Desktop', true);

let musicOut = null;
let wmpOut = null;
// ---- Music library: content/music.yaml -> static/apps/itunes-player/tracks.js (the player reads that file) ----
const musicFile = path.join(root, 'content/music.yaml');
if (fs.existsSync(musicFile)) {
  const music = YAML.parse(fs.readFileSync(musicFile, 'utf8')) || {};
  const albums = music.albums || [];
  const tracks = music.tracks || [];
  const albumIds = new Set();
  const trackIds = new Set();
  for (const a of albums) {
    const w = `music.yaml, album "${a.name || a.id || '?'}"`;
    if (!a.id) fail(`${w}: missing "id".`);
    else if (albumIds.has(a.id)) fail(`${w}: the id "${a.id}" is used twice.`);
    albumIds.add(a.id);
    if (!a.name) fail(`${w}: missing "name".`);
    if (!a.artist) fail(`${w}: missing "artist".`);
    if (a.art) localUrl(a.art, w);
  }
  for (const t of tracks) {
    const w = `music.yaml, track "${t.title || t.id || '?'}"`;
    if (!t.id) fail(`${w}: missing "id".`);
    else if (trackIds.has(t.id)) fail(`${w}: the id "${t.id}" is used twice.`);
    trackIds.add(t.id);
    if (!t.title) fail(`${w}: missing "title".`);
    if (!albumIds.has(t.album)) fail(`${w}: its album "${t.album}" isn't in the albums list.`);
    if (!t.rights || !String(t.rights).trim()) fail(`${w}: add a "rights" line saying who made it and why you can share it here (for example: "Mine, recorded 2019" or "Used with permission from X").`);
    if (t.src) localUrl(t.src, w);
  }
  const web = (u) => (isUrl(u) ? u : '/' + u.replace(/^\/+/, ''));
  const lib = {
    albums: albums.map((a) => ({ ...a, art: a.art ? web(a.art) : undefined })),
    tracks: tracks.map(({ rights, ...t }) => ({ ...t, src: t.src ? web(t.src) : '' })),
    playlists: music.playlists || [],
  };
  const albumById = Object.fromEntries(lib.albums.map((a) => [a.id, a]));
  const wmpTracks = lib.tracks.filter((t) => t.src).map((t) => ({ title: t.title, artist: albumById[t.album]?.artist || '', album: albumById[t.album]?.name || '', src: t.src, art: albumById[t.album]?.art || '', video: t.video === true || /\.(mp4|m4v|webm|mov)$/i.test(t.src) }));
  wmpOut = '/* GENERATED from content/music.yaml by scripts/build-content.mjs. Do not edit by hand: use /admin or music.yaml. */\nwindow.PLAYER_TRACKS = ' + JSON.stringify(wmpTracks, null, 2) + ';\n';
  musicOut = '/* GENERATED from content/music.yaml by scripts/build-content.mjs. Do not edit by hand: use /admin or music.yaml. */\nwindow.PLAYER_LIBRARY = ' + JSON.stringify(lib, null, 2) + ';\n';
}

if (errors.length) {
  console.error('\nThe site content has problems. Fix these in content/site.yaml or content/music.yaml, then build again:\n');
  for (const e of errors) console.error('  - ' + e);
  console.error('');
  process.exit(1);
}

fs.rmSync(path.join(root, 'static/generated'), { recursive: true, force: true });
for (const [rel, text] of noteFiles) {
  const full = path.join(root, 'static', rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, text);
}
if (musicOut) fs.writeFileSync(path.join(root, 'static/apps/itunes-player/tracks.js'), musicOut);
if (wmpOut) fs.writeFileSync(path.join(root, 'static/apps/wmp-player/tracks.js'), wmpOut);
// The admin page edits YAML in the browser; give it the same YAML reader the build uses (already installed, nothing new).
fs.rmSync(path.join(root, 'static/admin/yaml'), { recursive: true, force: true });
fs.cpSync(path.join(root, 'node_modules/yaml/browser/dist'), path.join(root, 'static/admin/yaml'), { recursive: true });
fs.writeFileSync(path.join(root, 'static/json/hard_drive.json'), JSON.stringify(drive, null, 2));
// The same content as plain data, for the search-engine pages (/work, sitemap, tags).
fs.mkdirSync(path.join(root, 'src/lib/generated'), { recursive: true });
fs.writeFileSync(path.join(root, 'src/lib/generated/site.json'), JSON.stringify({ site: Array.isArray(site) ? {} : site.site || {}, desktop: entries }, null, 2));
console.log(`content: built ${Object.keys(drive).length} items from content/site.yaml`);
