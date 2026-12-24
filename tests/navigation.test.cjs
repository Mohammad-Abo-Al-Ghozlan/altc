const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function element() {const classes=new Set(), handlers={}, attrs={}; return {handlers,attrs,focusCount:0,focus(){this.focusCount++},contains:()=>false,addEventListener(k,fn){(handlers[k]??=[]).push(fn)},dispatch(k,e={}){for(const fn of handlers[k]??[])fn(e)},getAttribute(k){return attrs[k]??null},setAttribute(k,v){attrs[k]=v},classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k),toggle(k,v){v?classes.add(k):classes.delete(k)}}};}
const path = require('node:path');
const get = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const a=get('index.html'), handler=a.slice(a.indexOf('// Navbar collapse handler'),a.indexOf('</script>',a.indexOf('// Navbar collapse handler')));
const toggle=element(),collapse=element(),item=element(),lang=element(),d=element(); let hideCount=0;
d.getElementById=()=>collapse;d.querySelector=()=>toggle;d.querySelectorAll=s=>s==='.lang-select'?[lang]:[item];
const bootstrap={Collapse:{getOrCreateInstance(el,opts){assert.equal(opts.toggle,false);return {hide(){hideCount++;el.classList.remove('show')}}}}};
vm.runInNewContext(handler,{document:d,window:{bootstrap},bootstrap}); d.dispatch('DOMContentLoaded');
collapse.classList.add('show');d.dispatch('keydown',{key:'Escape'});assert.equal(hideCount,1);assert.equal(toggle.focusCount,1);
collapse.classList.add('show');item.dispatch('click');assert.equal(hideCount,2);
collapse.classList.add('show');lang.dispatch('click');assert.equal(hideCount,3);
assert(!handler.includes('setLanguage(lang)'));assert.match(a,/aria-controls="navbarNav"\s+aria-expanded="false"\s+aria-label="Toggle navigation"/);
for(const label of ['Toggle navigation','فتح أو إغلاق قائمة التنقل','Abrir o cerrar el menú de navegación','打开或关闭导航菜单']) assert(a.includes(label));
console.log('ALTC: Bootstrap API interaction (mock), Escape, link/language close, duplicate language callback removal, ARIA markup and language labels PASS');
