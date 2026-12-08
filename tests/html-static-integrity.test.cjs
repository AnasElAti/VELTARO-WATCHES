const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

for (const file of ['index.html', 'admin.html']) {
  test(`${file} inline JavaScript parses and HTML IDs are unique`, () => {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    const scripts = [...html.matchAll(/<script\\b([^>]*)>([\\s\\S]*?)<\\/script>/gi)];

    for (const [index, match] of scripts.entries()) {
      if (/application\\/ld\\+json/i.test(match[1])) continue;
      if (!match[2].trim()) continue;
      assert.doesNotThrow(
        () => new vm.Script(match[2], { filename: `${file}:inline-script-${index + 1}` }),
        `${file} inline script ${index + 1} must parse`
      );
    }

    const ids = [...html.matchAll(/\\bid=["']([^"']+)["']/gi)].map(match => match[1]);
    const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
    assert.deepEqual(duplicates, [], `${file} contains duplicate IDs: ${duplicates.join(', ')}`);
  });
}
