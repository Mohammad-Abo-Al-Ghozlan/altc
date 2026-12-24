const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('enquiry draft is local-only, validates whitespace, and copies only after an explicit click',async()=>{
 const code=html.slice(html.indexOf('function setupContactDraft()'),html.indexOf('// Initialize the locale from an explicit URL'));
 const makeField=value=>({value,custom:'',setCustomValidity(v){this.custom=v},addEventListener(){}});
 const fields={'contact-name':makeField(' Sample '),'contact-email':makeField('sample@example.test'),'contact-message':makeField('  Synthetic enquiry  ')};
 let click,submit,copy='',writes=0;
 const form={addEventListener(k,fn){submit=fn},reportValidity(){return Object.values(fields).every(f=>!f.custom)}};
 const button={hidden:true,addEventListener(k,fn){click=fn}}, status={};
 const strings={contact_name:'Name',contact_email:'Email',contact_message:'Message',contact_draft_required:'Required',contact_draft_copied:'Copied. No message sent.',contact_draft_failed:'Unavailable'};
 const ctx={document:{querySelector:()=>form,getElementById:id=>({'contact-copy-draft':button,'contact-draft-status':status,...fields})[id],documentElement:{lang:'en'}},navigator:{clipboard:{writeText:async text=>{copy=text;writes++}}},translations:{en:strings},normalizeLanguage:()=> 'en'};
 vm.runInNewContext(code+'\nsetupContactDraft()',ctx);
 assert.equal(button.hidden,false);assert.equal(writes,0);
 let prevented=false;submit({preventDefault(){prevented=true}});assert(prevented);assert.equal(writes,0);
 await click();assert.equal(writes,1);assert.equal(copy,'Name: Sample\nEmail: sample@example.test\nMessage: Synthetic enquiry');assert.equal(status.textContent,strings.contact_draft_copied);
 fields['contact-message'].value='   ';await click();assert.equal(writes,1);assert.equal(fields['contact-message'].custom,'Required');
 assert.doesNotMatch(code,/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage)\b/);
});
