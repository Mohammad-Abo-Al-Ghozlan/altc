const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace(/<!--[\s\S]*?-->/g,'');
test('inactive 3D renderer and its unused remote dependencies are not initialized',()=>{
  assert.doesNotMatch(html, /id="three-container"|\bTHREE\.|initThreeJS\(|showScene\(/);
  assert.doesNotMatch(html, /<script\b[^>]*src="[^"]*(?:three\.js|three@|OrbitControls|GLTFLoader)/i);
});
test('active decorative particles and project navigation are retained',()=>{
  assert.match(html, /id="particles-container"/);
  assert.match(html, /function createParticles\(\)/);
  assert.match(html, /createParticles\(\);/);
  assert.match(html, /\.querySelectorAll\("\.project-slide"\)/);
  assert.match(html, /prevBtn\.addEventListener\("click"/);
  assert.match(html, /nextBtn\.addEventListener\("click"/);
});
