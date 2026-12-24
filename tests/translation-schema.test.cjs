const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const body=html.slice(html.indexOf('const translations = {'),html.indexOf('// Persist locale'));
const dictionaries=vm.runInNewContext(body+'\ntranslations;');
test('locale dictionaries have exactly one declared value per effective translation key',()=>{
 const sections=[...body.matchAll(/^  (en|ar|es|zh):\s*\{\n([\s\S]*?)^  \}/gm)];
 assert.equal(sections.length,4);
 for(const [,locale,content] of sections){
  const keys=[...content.matchAll(/^    (?:"([^"]+)"|([A-Za-z_][\w]*)):\s*/gm)].map(m=>m[1]||m[2]);
  const seen=new Set();
  for(const key of keys){
   assert.ok(!seen.has(key),locale+': duplicate key '+key);
   seen.add(key);
   assert.equal(typeof dictionaries[locale][key],'string',locale+': non-text value '+key);
   assert.ok(dictionaries[locale][key].trim(),locale+': blank value '+key);
  }
  assert.deepEqual([...seen].sort(),Object.keys(dictionaries[locale]).sort(),locale+': declaration coverage');
 }
});
