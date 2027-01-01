// Runs after `expo export -p web` to make dist/ ready for GitHub Pages.
//
// - Loads coi-serviceworker.js first thing in the page (see that file for why),
//   and stamps this build into it, so installed apps drop the previous build's
//   offline copy.
// - Links the web app manifest and home-screen icons, so the site can be
//   installed as an app on phones and desktops.
// - Copies index.html to 404.html, so a deep link such as /bean?id=... still
//   opens the app: Pages serves 404.html for any path it has no file for.
//
// Deploying from GitHub Actions skips Jekyll, so Expo's _expo/ folder is served
// as it is and no .nojekyll file is needed.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(import.meta.dirname, '..', 'dist');
const base = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');
const index = join(dist, 'index.html');
const worker = join(dist, 'coi-serviceworker.js');

for (const file of ['coi-serviceworker.js', 'manifest.webmanifest', 'icons/icon-512.png']) {
  if (!existsSync(join(dist, file))) {
    throw new Error(`dist/${file} is missing: was public/ copied by the export?`);
  }
}

let html = readFileSync(index, 'utf8');
const head = [
  `<script src="${base}/coi-serviceworker.js"></script>`,
  `<link rel="manifest" href="${base}/manifest.webmanifest" />`,
  `<link rel="apple-touch-icon" href="${base}/icons/apple-touch-icon.png" />`,
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-title" content="Coffee Bean" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
].filter((tag) => !html.includes(tag));
if (head.length) html = html.replace('<head>', `<head>\n    ${head.join('\n    ')}`);
writeFileSync(index, html);

// The build's fingerprint: index.html names every bundle by its content hash.
const build = createHash('sha256').update(html).digest('hex').slice(0, 12);
writeFileSync(worker, readFileSync(worker, 'utf8').replace("'__BUILD__'", `'${build}'`));

copyFileSync(index, join(dist, '404.html'));
console.log(`Prepared dist/ for GitHub Pages at "${base || '/'}" (build ${build})`);
