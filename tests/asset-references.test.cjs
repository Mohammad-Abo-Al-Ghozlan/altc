const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

function hasExactFile(relative) {
  let current = root;
  for (const segment of relative.split('/')) {
    if (!segment || segment === '.' || segment === '..') return false;
    if (!fs.existsSync(current) || !fs.statSync(current).isDirectory()) return false;
    if (!fs.readdirSync(current).includes(segment)) return false;
    current = path.join(current, segment);
  }
  return fs.statSync(current).isFile();
}

const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
for (const file of ['index.html', 'landing-page.html']) {
  test(`${file}: referenced repository assets exist with exact case`, () => {
    const html = read(file);
    const refs = new Set(Array.from(html.matchAll(/['"]((?:assets)\/[^'"]+?\.(?:png|jpe?g|webp|gif|svg|ico|mp4|mov|pdf|glb|webm))['"]/gi), m => decodeURI(m[1])));
    assert.ok(refs.size > 0);
    for (const ref of refs) assert.ok(hasExactFile(ref), `${file}: missing asset ${ref}`);
  });
}

test('landing page offers the real profile directly without fictional language downloads', () => {
  const html = read('landing-page.html');
  assert.match(html, /<a\b[^>]*href="assets\/Afkar_Al_Tatweer_Profile\.pdf"[^>]*\bdownload\b/);
  assert.doesNotMatch(html, /Afkar_Al_Tatweer_Profile-(?:en|ar)\.pdf/);
  assert.match(html, /<source\b[^>]*src="assets\/bg-home-en\+ar\.mp4"[^>]*type="video\/mp4"/);
});
