const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('project gallery has stable text-based navigation, photo status, and all four localized UI strings',()=>{
 assert.match(html,/<label for="gallery-project-choice" data-translate="gallery_browse_label"/);
 assert.match(html,/id="gallery-project-open" aria-controls="magnified-gallery" aria-expanded="false"/);
 assert.match(html,/id="gallery-photo-status"[^>]*role="status"/);
 assert.match(html,/projectOpen\.addEventListener\('click', \(\) => openMagnifiedGallery\(projectChoice.value, projectOpen\)\)/);
 assert.match(html,/prevBtn.disabled = images.length < 2/);
 const start=html.indexOf('const translations = {'),end=html.indexOf('// Persist locale',start);
 const translations=vm.runInNewContext(html.slice(start,end)+'\ntranslations;');
 for(const locale of ['en','ar','es','zh']){
  for(const key of ['gallery_browse_label','gallery_view_photos','gallery_collection'])assert.ok(translations[locale][key],locale);
  assert.match(translations[locale].gallery_photo_count,/\{current\}/);
  assert.match(translations[locale].gallery_photo_count,/\{total\}/);
 }
});
