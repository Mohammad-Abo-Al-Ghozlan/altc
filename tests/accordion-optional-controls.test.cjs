const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const start=html.indexOf('        class AccordionSlider'),end=html.indexOf('        document.addEventListener("DOMContentLoaded"',start);
const source=html.slice(start,end);
test('accordion works without the commented-out optional arrows',()=>{
 const slides=Array.from({length:4},()=>({active:false,handler:null,classList:{remove(){},add(){}},addEventListener(name,handler){this.handler=handler;}}));
 slides.forEach(slide=>{slide.classList={remove:()=>slide.active=false,add:()=>slide.active=true}});
 const document={querySelectorAll:()=>slides,querySelector:()=>null,addEventListener(){assert.fail('global key listener') }};
 assert.doesNotThrow(()=>vm.runInNewContext(source+'\nnew AccordionSlider()', {document}));
 slides[1].handler();assert.equal(slides[1].active,true);
 slides[1].handler();assert.equal(slides[1].active,false);
});
