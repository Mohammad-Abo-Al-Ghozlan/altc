const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
test('every active translation attribute has a value in each supported locale',()=>{
  const start=html.indexOf('const translations = {');
  const end=html.indexOf('// Persist locale',start);
  assert.ok(start>=0 && end>start);
  const dictionaries=vm.runInNewContext(html.slice(start,end)+'\ntranslations;');
  assert.deepEqual(Object.keys(dictionaries).sort(),['ar','en','es','zh']);
  const active=html.replace(/<!--[\s\S]*?-->/g,'');
  const keys=new Set(Array.from(active.matchAll(/\bdata-translate="([^"]+)"/g),m=>m[1]));
  assert.ok(keys.size>100);
  for(const [locale,dictionary] of Object.entries(dictionaries)){
    for(const key of keys){
      assert.ok(Object.prototype.hasOwnProperty.call(dictionary,key),locale+': '+key);
      assert.equal(typeof dictionary[key],'string',locale+': '+key);
      assert.ok(dictionary[key].trim(),locale+': '+key);
    }
  }
});
