'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { isNoise, classify, wantsCode, clip } = require('../src/lib/live-gate');

describe('live-gate', () => {
  it('drops empty and Whisper-style junk', () => {
    assert.equal(isNoise(''), true);
    assert.equal(isNoise('  thanks for watching.  '), true);
    assert.equal(isNoise('продолжение следует'), true);
    assert.equal(isNoise('Explain mutexes'), false);
  });

  it('answers questions and force-cuts; otherwise checks the gate', () => {
    assert.equal(classify('What is TCP?'), 'answer');
    assert.equal(classify('Что такое mutex?'), 'answer');
    assert.equal(classify('Walk me through a time you'), 'check');
    assert.equal(classify('Walk me through a time you', true), 'answer');
    assert.equal(classify('thanks'), 'drop');
  });

  it('spots coding asks', () => {
    assert.equal(wantsCode('напишите алгоритм'), true);
    assert.equal(wantsCode('implement a queue'), true);
    assert.equal(wantsCode('What is TCP?'), false);
  });

  it('clips long interviewer lines', () => {
    assert.equal(clip('short'), 'short');
    assert.equal(clip('x'.repeat(701)).endsWith('…'), true);
    assert.equal(clip('x'.repeat(701)).length, 701);
  });
});
