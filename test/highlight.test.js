'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { highlightCode, paintSource, codeSpec } = require('../src/lib/highlight');

describe('highlight', () => {
  it('maps aliases and keywords', () => {
    assert.equal(codeSpec('py').triples, true);
    assert.equal(codeSpec('js').template, true);
    assert.ok(codeSpec('go').keywords.has('func'));
    assert.ok(highlightCode('func main()', 'go').includes('syn-kw'));
  });

  it('escapes HTML in code and comments', () => {
    const html = highlightCode('x = "<script>" // a<b', 'python');
    assert.doesNotMatch(html, /<script>/);
    assert.match(html, /&lt;script&gt;/);
  });

  it('paints fences in the notes editor', () => {
    const src = paintSource('# Title\n```go\nfunc Hi() {}\n```\n');
    assert.match(src, /syn-fence/);
    assert.match(src, /syn-kw/);
    assert.match(src, /# Title/);
  });
});
