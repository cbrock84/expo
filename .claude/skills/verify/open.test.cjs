/*
  Tests for open.cjs. Needs Playwright with Chromium, like the script itself.

    node --test .claude/skills/verify/open.test.cjs
*/
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

// Serves each page body from its own folder and expects open.cjs to find "Hello" on it.
function open(pages) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'open-test-'));
  try {
    const targets = Object.entries(pages).map(([name, body]) => {
      fs.mkdirSync(path.join(dir, name));
      fs.writeFileSync(path.join(dir, name, 'index.html'), `<!doctype html>${body}`);
      return `${name}=${path.join(dir, name)}::Hello`;
    });
    const script = path.join(__dirname, 'open.cjs');
    return spawnSync(process.execPath, [script, path.join(dir, 'shots'), ...targets], {
      encoding: 'utf8',
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('fails a page that freezes after it paints', () => {
  const freeze = '<script>setTimeout(() => { for (;;); }, 1500);</script>';
  const { status, stdout } = open({ frozen: `<h1>Hello</h1>${freeze}` });
  assert.match(stdout, /^FAIL {2}frozen/m);
  assert.equal(status, 1);
});

test('finds visible text when an earlier match is hidden', () => {
  const { status, stdout } = open({ menu: '<p hidden>Hello</p><h1>Hello</h1>' });
  assert.match(stdout, /^ok {4}menu/m);
  assert.equal(status, 0);
});

test('fails a page with a malformed URL and still reports the others', () => {
  const { status, stdout } = open({
    malformed: '<h1>Hello</h1><img src="100%.png">',
    good: '<h1>Hello</h1>',
  });
  assert.match(stdout, /^FAIL {2}malformed/m);
  assert.match(stdout, /^ok {4}good/m);
  assert.equal(status, 1);
});
