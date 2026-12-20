// Turns rows exported from the Notion archive tables into static/apps/steam-plant/data.json.
// Usage: node scripts/archive-sync.mjs rows.json [out.json]
// rows.json = { "records": [ ...Notion rows ], "timeline": [ ...Notion rows ] } with the Notion column names.
// Plain-English errors on purpose. Rows with "Show on site" unticked are skipped.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [, , inFile, outArg] = process.argv;
if (!inFile) { console.error('Give me the rows file: node scripts/archive-sync.mjs rows.json'); process.exit(1); }
const out = outArg ? path.resolve(outArg) : path.join(root, 'static/apps/steam-plant/data.json');
const input = JSON.parse(fs.readFileSync(path.resolve(inFile), 'utf8'));
const errors = [];
const yes = (v) => v === true || v === '__YES__';
const text = (v) => String(v ?? '').trim();

const CLASS = { 'Public domain': ['public', 'Link'], 'CC licensed': ['cc', 'Link'], 'Ask before use': ['ask', 'Ask before use'], 'Link only': ['link', 'Link only'] };
const STATUS = { Fact: 'fact', Inference: 'inference', Conflict: 'conflict' };

const records = [];
(input.records || []).filter((r) => yes(r['Show on site'])).forEach((r, i) => {
  const name = text(r.Title) || `row ${i + 1}`;
  const c = CLASS[text(r['Rights class'])];
  if (!text(r.Title)) errors.push(`An archive row has no Title.`);
  if (!/^https?:\/\//i.test(text(r.Link))) errors.push(`"${name}": add the holder page in Link (it must start with https://).`);
  if (!text(r['Rights label'])) errors.push(`"${name}": add the Rights label (the licence or statement printed on the holder page).`);
  if (!c) errors.push(`"${name}": pick a Rights class (Public domain, CC licensed, Ask before use or Link only).`);
  records.push({
    id: 'r' + (i + 1), title: text(r.Title), holder: text(r.Holder), rights_label: text(r['Rights label']),
    rights_class: c ? c[0] : 'ask', use: c ? c[1] : 'Ask before use', url: text(r.Link), note: text(r.Note),
    kind: text(r.Kind).toLowerCase() || 'image', ...(yes(r['People may appear']) ? { people_possible: true } : {}),
  });
});

const timeline = (input.timeline || []).filter((t) => yes(t['Show on site']))
  .sort((a, b) => (Number(a.Order) || 0) - (Number(b.Order) || 0))
  .map((t) => {
    if (!text(t.What)) errors.push('A timeline row has no What.');
    if (!text(t.Source)) errors.push(`Timeline "${text(t.What)}": add a Source.`);
    if (!STATUS[text(t.Status)]) errors.push(`Timeline "${text(t.What)}": pick Fact, Inference or Conflict.`);
    return { when: text(t.When), what: text(t.What), status: STATUS[text(t.Status)] || 'inference', source: text(t.Source) };
  });

if (errors.length) {
  console.error('\nThe archive rows have problems. Fix these in Notion, then sync again:\n');
  errors.forEach((e) => console.error('  - ' + e));
  process.exit(1);
}
const data = { sample: false, counts: { records: records.length, sets: records.filter((r) => r.kind === 'set').length }, records, timeline };
fs.writeFileSync(out, JSON.stringify(data, null, 2) + '\n');
console.log(`archive: wrote ${records.length} records and ${timeline.length} timeline rows to ${path.relative(root, out)}`);
