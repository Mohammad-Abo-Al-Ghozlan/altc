const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const active=html.replace(/<!--[\s\S]*?-->/g,'');
test('all local in-page links resolve, including the services menu',()=>{
 const ids=new Set([...active.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 const anchors=[...active.matchAll(/<a\b[^>]*\bhref="#([^"]+)"/g)].map(m=>m[1]);
 assert.ok(anchors.includes('services'));
 for(const id of anchors) assert.ok(ids.has(id),'missing anchor '+id);
});
test('service cards use existing project evidence and have localized names',()=>{
 const services=active.match(/<section id="services"[\s\S]*?<\/section>/)[0];
 assert.match(services,/aria-labelledby="services-heading"/);
 assert.equal([...services.matchAll(/class="service-overview-card"/g)].length,3);
 const keys=['service_concrete','service_water','service_asphalt','project1_description','project2_description','project4_description'];
 for (const key of keys) assert.match(services,new RegExp('data-translate="'+key+'"'));
 const start=html.indexOf('const translations = {'),end=html.indexOf('// Persist locale',start);
 const dictionaries=vm.runInNewContext(html.slice(start,end)+'\ntranslations;');
 for(const [locale,dict] of Object.entries(dictionaries))for(const key of keys){
  assert.equal(typeof dict[key],'string',locale+': '+key);assert.ok(dict[key].trim());
 }
});
