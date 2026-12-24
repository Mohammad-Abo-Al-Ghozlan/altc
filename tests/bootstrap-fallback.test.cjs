const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('navigation disclosure requires both Bootstrap APIs and its stylesheet',()=>{
 const code=html.slice(html.indexOf('function enableBootstrapNavigation()'),html.indexOf('// Initialize the locale from an explicit URL'));
 function run(bootstrap,display){
  let enabled=false,appended=0,removed=0;
  const probe={setAttribute(){},remove(){removed++}};
  const ctx={window:{bootstrap,getComputedStyle:()=>({display})},document:{createElement:()=>probe,body:{appendChild(){appended++}},documentElement:{classList:{add(){enabled=true}}}}};
  vm.runInNewContext(code+'\nenableBootstrapNavigation();',ctx);
  return {enabled,appended,removed};
 }
 assert.deepEqual(run(null,'none'),{enabled:false,appended:0,removed:0});
 assert.deepEqual(run({Collapse:{},Dropdown:{}},'inline'),{enabled:false,appended:1,removed:1});
 assert.deepEqual(run({Collapse:{},Dropdown:{}},'none'),{enabled:true,appended:1,removed:1});
 assert.match(html,/html:not\(\.bootstrap-navigation-ready\) #navbarNav \{ display: block !important/);
});
