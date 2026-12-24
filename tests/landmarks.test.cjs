const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
test('localized keyboard skip target wraps the actual content and leaves the footer separate',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/<!--[\s\S]*?-->/g,'');
 assert.match(html,/<body>\s*<a class="skip-link" href="#main-content" data-translate="skip_main">/);
 assert.equal((html.match(/<main\b/g)||[]).length,1);
 const main=html.match(/<main id="main-content" tabindex="-1">([\s\S]*?)<\/main>/)[1];
 for(const id of ['hero','about-company','about','Work','services','stats','projects','contributers','contact'])assert.match(main,new RegExp('<section id="'+id+'"'));
 assert.match(html,/<nav class="navbar navbar-expand-lg navbar-dark" aria-label="Primary navigation">/);
 assert.equal((html.match(/skip_main:/g)||[]).length,4);
 assert.equal((html.match(/primary_navigation:/g)||[]).length,4);
});
