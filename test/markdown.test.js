'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { renderMarkdown, renderInline } = require('../src/lib/markdown');

describe('markdown', () => {
  it('escapes raw HTML in prose', () => {
    assert.match(renderInline('<img src=x onerror=alert(1)>'), /&lt;img/);
    assert.doesNotMatch(renderMarkdown('hello <b>x</b>'), /<b>x<\/b>/);
  });

  it('renders lists, headings, code fences', () => {
    const html = renderMarkdown('# Hi\n\n- one\n- two\n\n```js\nconst x = 1\n```\n');
    assert.match(html, /class="h h1"/);
    assert.match(html, /<ul><li>/);
    assert.match(html, /code-wrap/);
    assert.match(html, /code-lang/);
  });

  it('turns links into underlined text, not hrefs', () => {
    const html = renderInline('[click](javascript:alert(1))');
    assert.match(html, /<u>click<\/u>/);
    assert.doesNotMatch(html, /javascript:/);
  });

  it('keeps an unclosed fence as code while streaming', () => {
    const html = renderMarkdown('before\n```python\nprint(1)');
    assert.match(html, /code-wrap/);
    assert.match(html, /print/);
  });
});
