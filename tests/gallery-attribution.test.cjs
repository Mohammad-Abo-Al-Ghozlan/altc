const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const galleries = vm.runInNewContext(html.match(/const projectGalleries = (\{[\s\S]*?\n\s*\});/)[1].replace(/^\{/, '({') + ')');
const start = html.indexOf('const translations = {');
const end = html.indexOf('// Persist locale', start);
const dictionaries = vm.runInNewContext(html.slice(start,end) + '\ntranslations;');
const prefix = {
  asphalt:'assets/Asphalt work Substation Yanbu04-BSB-ESF-IWP 380/',
  neom:'assets/faced mock-up The line  Neom project- Concrete work/',
  jeddah:'assets/STRUCTURE CONCRETE WORKS FOR JEDDAH  CENTERAL STADIUM AND SURROUNDING VILLAGES/',
  asphaltDetail:'assets/Asphalt work Substation Yanbu04-BSB-ESF-IWP 380/',
  water:'assets/Water and sewage networks works/',
  asphaltPhase2:'assets/Asphalt work Substation Yanbu04-BSB-ESF-IWP 380 part2/'
};

test('gallery previews and all their displayed assets match the assigned project', () => {
  const previews = [...html.matchAll(/<img\b[^>]*src="([^"]+)"[^>]*data-project="([^"]+)"/g)];
  assert.equal(previews.length, Object.keys(prefix).length);
  for (const [, src, key] of previews) {
    assert.ok(prefix[key], key);
    assert.ok(src.startsWith(prefix[key]), key);
    assert.ok(galleries[key].includes(src), `${key}: preview absent from gallery`);
    for (const asset of galleries[key]) assert.ok(asset.startsWith(prefix[key]), `${key}: ${asset}`);
  }
  assert.equal(galleries.jeddah.length, 1, 'retain only the previously displayed Jeddah-specific image');
});

test('localized gallery captions match project categories without overwritten translations', () => {
  const start = html.indexOf('function getProjectTitles()');
  const end = html.indexOf('// Add click event to orbit gallery images',start);
  const fn = html.slice(start,end);
  for (const [locale,trans] of Object.entries(dictionaries)) {
    const captions = vm.runInNewContext(fn+'\ngetProjectTitles()', {getCurrentLanguage:()=>locale,translations:dictionaries});
    assert.equal(captions.asphalt,trans.project4_description);
    assert.equal(captions.asphaltDetail,trans.project4_description);
    assert.equal(captions.asphaltPhase2,trans.project4_description);
    assert.equal(captions.neom,trans.project1_description);
    assert.equal(captions.jeddah,trans.project3_description);
    assert.equal(captions.water,trans.project2_description);
    assert.notEqual(captions.water,captions.asphalt);
    assert.notEqual(captions.jeddah,captions.asphalt);
    for (const key of Object.keys(prefix)) assert.ok(captions[key] && captions[key]!=='Default title', locale+': '+key);
  }
  assert.match(dictionaries.zh.project2_description,/供水和污水/);
  assert.match(dictionaries.zh.project4_description,/沥青/);
});
