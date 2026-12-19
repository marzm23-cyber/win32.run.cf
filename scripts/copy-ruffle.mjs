// Copies the self-hosted Flash emulator (Ruffle) from node_modules into static/ruffle.
// Runs before every build and dev start. The copy is not committed (it is ~30 MB).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const from = path.join(root, 'node_modules/@ruffle-rs/ruffle');
const to = path.join(root, 'static/ruffle');
if (!fs.existsSync(from)) {
  console.error('Ruffle is missing. Run "npm install" first.');
  process.exit(1);
}
fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
for (const f of fs.readdirSync(from)) {
  if (f.endsWith('.map') || f === 'package.json' || f === 'README.md') continue;
  fs.copyFileSync(path.join(from, f), path.join(to, f));
}
console.log('ruffle: copied to static/ruffle');
