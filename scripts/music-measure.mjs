// Measures each song in content/music.yaml and writes two lines under its "src:" line:
//   duration: seconds (the Time column shows it before the song is played)
//   gain: decibels to turn the song down so loud songs match quiet ones (the player only ever turns down)
// Needs ffmpeg and ffprobe. Songs that already have both lines are skipped. Your files are never changed.
// Run:  node scripts/music-measure.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'content/music.yaml');
const TARGET = -19; // loudness (LUFS) every song is matched to, or left alone if it is already quieter

const lines = fs.readFileSync(file, 'utf8').split('\n');
const out = [];
let changed = 0;
for (let i = 0; i < lines.length; i++) {
  out.push(lines[i]);
  const m = lines[i].match(/^(\s+)src:\s*"?([^"\s]+\.(mp3|m4a|wav|ogg|flac))"?\s*$/i);
  if (!m) continue;
  // look at the rest of this track's block for existing lines
  let j = i + 1, hasDur = false, hasGain = false;
  while (j < lines.length && /^\s{4,}\S/.test(lines[j]) && !/^\s+-\s/.test(lines[j])) {
    if (/^\s+duration:/.test(lines[j])) hasDur = true;
    if (/^\s+gain:/.test(lines[j])) hasGain = true;
    j++;
  }
  if (hasDur && hasGain) continue;
  const p = path.join(root, 'static', m[2].replace(/^\/+/, '').replace(/^static\//, ''));
  if (!fs.existsSync(p)) { console.warn('missing file, skipped:', m[2]); continue; }
  if (!hasDur) {
    const d = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]).toString());
    out.push(`${m[1]}duration: ${Math.round(d * 10) / 10}`);
  }
  if (!hasGain) {
    let log = '';
    try { execFileSync('ffmpeg', ['-nostats', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] }); }
    catch (e) { log = String(e.stderr || ''); }
    if (!log) { try { log = execFileSync('ffmpeg', ['-nostats', '-i', p, '-af', 'ebur128', '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] }).toString(); } catch (e) { log = String(e.stderr || ''); } }
    const sum = log.split('Summary:')[1] || '';
    const lm = sum.match(/I:\s+(-?\d+(\.\d+)?) LUFS/);
    if (lm) out.push(`${m[1]}gain: ${Math.min(0, Math.round((TARGET - parseFloat(lm[1])) * 10) / 10)}`);
  }
  changed++;
}
fs.writeFileSync(file, out.join('\n'));
console.log(`measured ${changed} song(s)`);
