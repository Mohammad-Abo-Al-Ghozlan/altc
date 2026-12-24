const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('function isSupportedLanguage(lang)');
const end=html.indexOf('// A shared URL controls the language',start);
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
  assert.match(html,/const initialLanguage = languageFromLocation\(window.location.href, window.history.state\)/);
  assert.match(html,/function setLanguage\(lang\)\s*\{\s*lang = normalizeLanguage\(lang\)/);
});

test('URL locale wins over history and storage and preserves the current section',()=>{
  const endHelpers=html.indexOf('function updateLanguageLinks()');
  const helpers=html.slice(html.indexOf('function languageFromLocation('),endHelpers);
  const ctx=make(()=>({getItem:()=> 'ar'}));
  ctx.URL=URL;vm.runInContext(helpers,ctx);
  assert.equal(ctx.languageFromLocation('https://example.test/?lang=es#services',{altcLocale:'zh'}),'es');
  assert.equal(ctx.languageFromLocation('https://example.test/?lang=__proto__',{altcLocale:'zh'}),'zh');
  assert.equal(ctx.languageFromLocation('https://example.test/#hero',null),'ar');
  assert.equal(ctx.urlForLanguage('zh','https://example.test/?ref=demo&lang=ar#services'),'https://example.test/?ref=demo&lang=zh#services');
  assert.equal(ctx.urlForLanguage('constructor','https://example.test/#hero'),'https://example.test/?lang=en#hero');
});
