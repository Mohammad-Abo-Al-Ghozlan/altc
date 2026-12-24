const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8').replace(/<!--[\s\S]*?-->/g,'');
for(const file of ['index.html','landing-page.html']){
 const html=read(file);
 assert.equal((html.match(/<meta\s+name=["']viewport["']/gi)||[]).length,1, file+' viewport');
 assert.equal((html.match(/<\/html\s*>/gi)||[]).length,1,file+' closing html');
 assert.match(html,/<meta\s+name=["']description["']/i);
 assert(!html.includes('path/to/font-awesome/css/font-awesome.min.css'));
}
const landing=read('landing-page.html');
assert.match(landing,/<a[^>]*href="https:\/\/altc-tawny\.vercel\.app\/"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
console.log('Document integrity: single viewport and closing HTML, description, no placeholder stylesheet, safe landing CTA PASS');
