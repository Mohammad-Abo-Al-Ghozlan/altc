const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('function normalizeLanguage(lang)');
const end=html.indexOf('// Simple translation function',start);
assert.ok(start>=0 && end>start);
const source=html.slice(start,end);
const make=(storage)=>{const window={};Object.defineProperty(window,'localStorage',{get:()=>storage()});const ctx=vm.createContext({window,translations:{en:{},ar:{},es:{},zh:{}}});vm.runInContext(source,ctx);return ctx;};
test('initialization accepts known locales and defaults safely',()=>{
  for(const value of ['en','ar','es','zh','',null,'toString','__proto__','ru']){
    const ctx=make(()=>({getItem:()=>value}));
    assert.equal(ctx.readPreferredLanguage(),['en','ar','es','zh'].includes(value)?value:'en');
  }
});
test('storage denied at property access or operation does not interrupt locale switching',()=>{
  const denied=()=>{throw new Error('storage denied')};
  for(const ctx of [make(denied),make(()=>({getItem:denied,setItem:denied}))]){
    assert.equal(ctx.readPreferredLanguage(),'en');
    assert.doesNotThrow(()=>ctx.persistLanguage('ar'));
  }
});
test('writes only supported locales and initializes the page through the helper',()=>{
  const writes=[];
  const ctx=make(()=>({setItem:(...args)=>writes.push(args)}));
  ctx.persistLanguage('ar');ctx.persistLanguage('__proto__');
  assert.deepEqual(writes,[['preferred-language','ar'],['preferred-language','en']]);
  assert.match(html,/const savedLang = readPreferredLanguage\(\);\s*setLanguage\(savedLang\)/);
  assert.match(html,/function setLanguage\(lang\)\s*\{\s*lang = normalizeLanguage\(lang\)/);
});
