// Fails the build if admin, gallery, Recharts, MediaPipe or firebase-admin code ends up in
// the participant bundle (the entry chunk and everything it imports statically).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8'));
const MARKERS = [
  ['recharts', /recharts-wrapper/],
  ['admin dashboard', /Organiser dashboard|Not authorised/],
  ['gallery page', /THE TOY UNIVERSE/],
  ['firebase-admin', /firebase-admin|setCustomUserClaims/],
  ['MediaPipe vision', /ImageSegmenter|FaceLandmarker|HandLandmarker/],
];

const entry = Object.keys(manifest).find((k) => manifest[k].isEntry);
if (!entry) throw new Error('No entry chunk in the Vite manifest');
const seen = new Set();
const visit = (key) => {
  if (seen.has(key)) return;
  seen.add(key);
  for (const dep of manifest[key].imports ?? []) visit(dep);
};
visit(entry);

let failed = false;
for (const key of seen) {
  const file = manifest[key].file;
  const code = readFileSync(join(dist, file), 'utf8');
  for (const [name, re] of MARKERS) {
    if (re.test(code)) {
      console.error(`✗ ${name} found in participant chunk ${file}`);
      failed = true;
    }
  }
}
const lazy = Object.values(manifest).filter((c) => c.isDynamicEntry).map((c) => c.file);
if (failed) process.exit(1);
console.log(`✓ participant bundle clean (${seen.size} static chunk(s)); lazy chunks: ${lazy.length}`);
