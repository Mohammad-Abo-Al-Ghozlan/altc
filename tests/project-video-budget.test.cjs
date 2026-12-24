const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
test('five existing project videos defer source activation, unload offscreen, and respect motion and visibility',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').replace(/<!--[\s\S]*?-->/g,'');
 const videos=Array.from(html.matchAll(/<video\b[^>]*data-project-src="([^"]+)"[^>]*>/g),m=>m[0]);
 assert.equal(videos.length,5);
 for(const video of videos)assert.doesNotMatch(video,/\s(?:src|autoplay)=/);
 assert.match(html,/const active = index === currentSlide && projectReelVisible && !document.hidden && !reduce/);
 assert.match(html,/video.removeAttribute\("src"\);\s*video.load\(\)/);
 assert.match(html,/document.addEventListener\("visibilitychange", refreshProjectVideo\)/);
});
