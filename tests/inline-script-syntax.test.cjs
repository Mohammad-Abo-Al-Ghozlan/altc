const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const file of ['index.html', 'landing-page.html']) {
  test(`${file}: inline JavaScript compiles and structured data is valid JSON`, () => {
    const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
      .replace(/<!--[\s\S]*?-->/g, '');
    let count = 0;
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
      const [, attrs, source] = match;
      if (/\bsrc\s*=/i.test(attrs)) continue;
      const type = attrs.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1];
      if (type === 'application/ld+json') {
        assert.doesNotThrow(() => JSON.parse(source), 'invalid JSON-LD');
      } else if (!type || /^(text|application)\/(java|ecma)script$/i.test(type)) {
        assert.doesNotThrow(() => new vm.Script(source, { filename: file + ':inline-' + (count + 1) }));
      } else {
        assert.fail('Unhandled inline script type: ' + type);
      }
      count++;
    }
    assert.ok(count > 0, 'no inline scripts checked');
  });
}
