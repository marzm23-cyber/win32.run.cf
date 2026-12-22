// Turns rows exported from the three Notion library tables into static/json/library.json.
// Usage: node scripts/library-sync.mjs rows.json [out.json]
// rows.json = { "photos": [...], "films": [...], "words": [...] } with the Notion column names.
// Each photo/film row needs a "src" (a path under static/ or an https link): the sync step that
// downloads Notion files and uploads them to the chosen host fills that in before this runs.
// Rows with "Show on site" unticked are skipped. "Private note" is never written out.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [, , inFile, outArg] = process.argv;
if (!inFile) { console.error('Give me the rows file: node scripts/library-sync.mjs rows.json'); process.exit(1); }
const out = outArg ? path.resolve(outArg) : path.join(root, 'static/json/library.json');
const input = JSON.parse(fs.readFileSync(path.resolve(inFile), 'utf8'));
const errors = [];
const yes = (v) => v === true || v === '__YES__';
const text = (v) => String(v ?? '').trim();
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const okSrc = (s) => /^https?:\/\//i.test(s) || (!s.startsWith('/') && !s.includes('..'));
const byOrder = (a, b) => (a.order ?? 1e9) - (b.order ?? 1e9) || a.title.localeCompare(b.title);

const photos = (input.photos || []).filter((r) => yes(r['Show on site'])).map((r, i) => {
  const name = text(r.Title) || `photo row ${i + 1}`;
  if (!text(r.Title)) errors.push(`A photo row has no Title.`);
  if (!text(r.src)) errors.push(`"${name}": drop the picture into the Photo column.`);
  else if (!okSrc(text(r.src))) errors.push(`"${name}": the picture link is not valid.`);
  const p = { id: 'p' + (i + 1), series: text(r.Series), title: text(r.Title), year: num(r.Year), caption: text(r.Caption),
    alt: text(r['Alt text']), order: num(r.Order), src: text(r.src),
    wallpaper: yes(r.Wallpaper), profile: yes(r['Profile picture']), favorite: yes(r.Favorite) };
  if (num(r.width) && num(r.height)) { p.width = num(r.width); p.height = num(r.height); }
  return p;
}).sort(byOrder);

const names = [...new Set(photos.map((p) => p.series).filter(Boolean))];
const series = names.map((name) => {
  const ps = photos.filter((p) => p.series === name);
  return { name, order: Math.min(...ps.map((p) => p.order ?? 1e9)), count: ps.length, cover: ps[0].id };
}).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));

const films = (input.films || []).filter((r) => yes(r['Show on site'])).map((r, i) => {
  const name = text(r.Title) || `film row ${i + 1}`;
  if (!text(r.Title)) errors.push('A film row has no Title.');
  if (!text(r.src)) errors.push(`"${name}": add the film file or a Film link.`);
  else if (!okSrc(text(r.src))) errors.push(`"${name}": the film link is not valid.`);
  return { id: 'f' + (i + 1), title: text(r.Title), year: num(r.Year), description: text(r.Description), order: num(r.Order),
    src: text(r.src), poster: text(r.poster), length: text(r.Length) };
}).sort(byOrder);

const PLACES = ['Messenger', 'About', 'Links', 'Burn a Disc', 'Shared Folder', 'Desktop', 'Startup'];
const words = Object.fromEntries(PLACES.map((p) => [p, []]));
(input.words || []).filter((r) => yes(r['Show on site'])).forEach((r) => {
  const where = text(r.Where);
  if (!PLACES.includes(where)) { errors.push(`"${text(r.Key)}": pick a Where (${PLACES.join(', ')}).`); return; }
  if (text(r.Link) && !/^https?:\/\//i.test(text(r.Link))) errors.push(`"${text(r.Key)}": the Link must start with https://`);
  words[where].push({ key: text(r.Key), text: text(r.Text), link: text(r.Link), order: num(r.Order) });
});
PLACES.forEach((p) => words[p].sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9)));

if (errors.length) {
  console.error('\nThe library rows have problems. Fix these in Notion, then sync again:\n');
  errors.forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
const data = { version: 1, sample: false, media_base: text(input.media_base), photos, series, films, words };
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(data, null, 2) + '\n');
console.log(`library: wrote ${photos.length} photos in ${series.length} series, ${films.length} films, ${PLACES.reduce((n, p) => n + words[p].length, 0)} word rows to ${path.relative(root, out)}`);
