const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const form=html.match(/<form class="form">[\s\S]*?<\/form>/)[0];
for(const field of ['name','email','message']){
 const id='contact-'+field;
 assert.equal((form.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.match(form,new RegExp('<label[^>]*for="'+id+'"[^>]*data-translate="contact_'+field+'"'));
 assert.match(form,new RegExp('<(?:input|textarea)[^>]*id="'+id+'"[^>]*required[^>]*>'));
}
assert.match(form,/<input[^>]*id="contact-name"[^>]*autocomplete="name"/);
assert.match(form,/<input[^>]*id="contact-email"[^>]*type="email"[^>]*autocomplete="email"/);
assert.match(form,/<button type="button" id="contact-copy-draft"[^>]*data-translate="contact_copy_draft"/);
assert.doesNotMatch(form,/<button[^>]*type="submit"/);
assert.match(form,/id="contact-draft-note"/);
assert(!form.includes('action='));
console.log('ALTC contact form: translated labels linked to distinct field IDs, autocomplete and explicit submit type PASS');
