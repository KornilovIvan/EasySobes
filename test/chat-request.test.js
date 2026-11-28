'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_RETRY_MS,
  retryDelay,
  needsCodeRoom,
  maxTokensFor,
  reasoningOptions,
  providerOptions,
  missingKey,
  outputBudgetLeft,
  friendlyError,
  describeKeyFail,
  readAsk,
  parseGateReply,
} = require('../src/lib/chat-request');

describe('chat-request', () => {
  it('parses retry delay from Groq bodies', () => {
    assert.equal(retryDelay('Please try again in 13.02s'), 13420);
    assert.equal(retryDelay('try again in 0.2s'), 600);
    assert.equal(retryDelay('no hint'), DEFAULT_RETRY_MS);
    assert.equal(retryDelay('try again in 999s'), 25000);
  });

  it('needs extra tokens for code and screenshots, not for old tails', () => {
    assert.equal(needsCodeRoom('write a function that reverses a list'), true);
    assert.equal(needsCodeRoom('напишите функцию'), true);
    assert.equal(needsCodeRoom('What is TCP?'), false);
    assert.equal(needsCodeRoom([{ type: 'image_url', image_url: { url: 'data:' } }]), true);
    const old = `${'write a function now '.repeat(80)}${'x'.repeat(800)}What is TCP?`;
    assert.equal(needsCodeRoom(old), false);
  });

  it('sizes max_tokens for language and gpt-oss', () => {
    assert.equal(maxTokensFor({}, 'llama', false), 1600);
    assert.equal(maxTokensFor({ language: 'ru' }, 'llama', false), 2000);
    assert.equal(maxTokensFor({}, 'openai/gpt-oss-120b', false), 4100);
    assert.equal(maxTokensFor({ maxTokens: 80 }, 'x', true), 80);
  });

  it('sends Groq reasoning fields and disables DeepSeek thinking', () => {
    assert.deepEqual(reasoningOptions('openai/gpt-oss-120b', false), {
      reasoning_effort: 'low',
      include_reasoning: false,
    });
    assert.deepEqual(reasoningOptions('qwen/qwen3.8-27b', false), { reasoning_effort: 'none' });
    assert.deepEqual(providerOptions('m', { groq: false, url: 'https://api.deepseek.com' }, false), {
      thinking: { type: 'disabled' },
    });
    assert.deepEqual(providerOptions('m', { groq: false, url: 'https://api.openai.com/v1' }, false), {});
  });

  it('maps friendly errors and key failures', () => {
    assert.match(friendlyError(401, ''), /rejected/);
    assert.match(friendlyError(429, 'OTPM', true), /1,000/);
    assert.match(friendlyError(429, 'try again in 2s', false), /Rate limit/);
    assert.equal(friendlyError(400, '{"error":{"message":"nope"}}'), 'API error 400: nope');
    assert.match(describeKeyFail(401, ''), /not valid/);
    assert.match(describeKeyFail(403, '{"error":{"message":"Forbidden"}}'), /Forbidden/);
    assert.match(describeKeyFail(403, '<html>cloudflare</html>'), /Blocked/);
  });

  it('reads ask payloads and gate replies', () => {
    assert.equal(readAsk('hi'), 'hi');
    assert.equal(readAsk({ text: 'typed', id: 1 }), 'typed');
    assert.equal(readAsk(null), '');
    assert.equal(parseGateReply('ANSWER'), 'answer');
    assert.equal(parseGateReply('I think WAIT now'), 'wait');
    assert.equal(parseGateReply('maybe SKIP that'), 'skip');
    assert.equal(parseGateReply('nope'), 'answer');
  });

  it('shrinks OTPM leftover budget', () => {
    assert.equal(outputBudgetLeft('OTPM: Limit 1000, Used 600', 900), 380);
    assert.equal(outputBudgetLeft('no otpm', 900), 0);
    assert.equal(outputBudgetLeft('output tokens per minute Limit 1000, Used 900', 800), 0);
  });

  it('names missing keys', () => {
    assert.match(missingKey('speech'), /speech/);
    assert.match(missingKey('vision'), /image/);
  });
});
