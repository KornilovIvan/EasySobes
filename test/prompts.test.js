'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { systemPrompt, LANGUAGE_PROMPTS } = require('../src/prompts');

describe('prompts', () => {
  it('includes the language block and SOLUTION rule', () => {
    const p = systemPrompt({ language: 'ru' });
    assert.match(p, /LANGUAGE OF THE CONVERSATION/);
    assert.match(p, /<<<SOLUTION>>>/);
    assert.match(p, /Cyrillic/);
    assert.doesNotMatch(p, /LANGUAGE_PROMPTS/);
  });

  it('falls back to auto for unknown languages', () => {
    const auto = systemPrompt({ language: 'auto' });
    const unknown = systemPrompt({ language: 'xx' });
    const empty = systemPrompt({});
    assert.equal(unknown, auto);
    assert.equal(empty, auto);
    assert.match(auto, /SAME language/);
  });

  it('has every UI language', () => {
    for (const key of ['auto', 'en', 'ru', 'hi', 'hinglish']) {
      assert.ok(LANGUAGE_PROMPTS[key]);
      assert.match(systemPrompt({ language: key }), /LANGUAGE OF THE CONVERSATION/);
    }
  });
});
