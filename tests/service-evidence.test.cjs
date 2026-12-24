const {test}=require('node:test');
const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('service cards open only existing project galleries with real hash fallbacks',()=>{
 const section=html.match(/<section id="services"[\s\S]*?<\/section>/)[0];
 const links=[...section.matchAll(/href="#project-gallery" data-gallery-project="([^"]+)"[^>]*data-translate="([^"]+)"/g)];
 assert.deepEqual(links.map(x=>x[1]),['neom','jeddah','water','asphalt']);
 assert.match(html,/id="project-gallery"/);
 const start=html.indexOf('const translations = {'),end=html.indexOf('// Persist locale',start);
 const languages=vm.runInNewContext(html.slice(start,end)+'\ntranslations;');
 for(const locale of ['en','ar','es','zh'])for(const [,key,translation] of links)assert.ok(languages[locale][translation],locale+' '+key);
 assert.match(html,/openMagnifiedGallery\(projectKey, link\)/);
});
