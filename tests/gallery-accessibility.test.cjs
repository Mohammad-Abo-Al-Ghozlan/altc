const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
test('gallery previews and thumbnails are keyboard operable and have state and labels',()=>{
 const buttons=[...html.matchAll(/<button type="button" class="orbit-project"[^>]*aria-controls="magnified-gallery" aria-expanded="false">/g)];
 assert.equal(buttons.length,6);
 assert.match(html,/<div id="magnified-gallery" role="region" aria-labelledby="magnified-project-title"/);
 assert.match(html,/id="magnified-project-title" tabindex="-1"/);
 assert.match(html,/button\.className = 'gallery-thumbnail'/);
 assert.match(html,/button\.setAttribute\('aria-pressed'/);
 assert.match(html,/galleryOpener\.focus\(\)/);
 assert.match(html,/magnifiedGallery\.contains\(document\.activeElement\)/);
 assert.match(html,/magnifiedTitle\.focus\(\{ preventScroll: true \}\)/);
});
