const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root,file),'utf8');

test('single-page website declares real canonical URL and standards-compliant sitemap', () => {
  const html = read('index.html');
  const sitemap = read('sitemap.xml');
  const canonical = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/g)];
  assert.equal(canonical.length,1);
  const url = new URL(canonical[0][1]);
  assert.equal(url.href,'https://atcc-ksa.com/');
  assert.doesNotMatch(html, /<xhtml:link\b/i);
  assert.doesNotMatch(html, /hreflang="[^"]+"[^>]*href="[^"]+\/ar\/?"/i);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  assert.deepEqual(locations,[url.href]);
  for (const loc of locations) {
    const page = new URL(loc);
    assert.equal(page.origin,url.origin);
    const rel = page.pathname === '/' ? 'index.html' : decodeURIComponent(page.pathname.slice(1));
    assert.ok(fs.statSync(path.join(root,rel)).isFile());
  }
  assert.ok(read('robots.txt').includes('Sitemap: '+new URL('sitemap.xml',url).href));
});
