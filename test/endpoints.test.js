'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_BASE_URL,
  contextLimitOf,
  isGroqUrl,
  isDeepSeekUrl,
  deepseekAsrUrl,
  speechUrl,
  fillEndpoints,
  endpoint,
  hasAnyApiKey,
} = require('../src/lib/endpoints');

describe('endpoints', () => {
  it('detects Groq and DeepSeek hosts', () => {
    assert.equal(isGroqUrl('https://api.groq.com/openai/v1'), true);
    assert.equal(isDeepSeekUrl('https://api.deepseek.com'), true);
    assert.equal(isGroqUrl('https://api.deepseek.com'), false);
    assert.equal(isDeepSeekUrl('https://api.groq.com/openai/v1'), false);
    assert.equal(isDeepSeekUrl(''), false);
  });

  it('builds DeepSeek ASR URL from any usual base', () => {
    assert.equal(deepseekAsrUrl('https://api.deepseek.com'), 'https://api.deepseek.com/v1/tools/asr');
    assert.equal(deepseekAsrUrl('https://api.deepseek.com/'), 'https://api.deepseek.com/v1/tools/asr');
    assert.equal(deepseekAsrUrl('https://api.deepseek.com/v1'), 'https://api.deepseek.com/v1/tools/asr');
    assert.equal(deepseekAsrUrl('https://api.deepseek.com/openai/v1'), 'https://api.deepseek.com/v1/tools/asr');
  });

  it('routes speech to ASR for DeepSeek and transcriptions otherwise', () => {
    assert.equal(
      speechUrl({ url: 'https://api.deepseek.com', deepseek: true }),
      'https://api.deepseek.com/v1/tools/asr'
    );
    assert.equal(
      speechUrl({ url: 'https://api.groq.com/openai/v1', deepseek: false }),
      'https://api.groq.com/openai/v1/audio/transcriptions'
    );
  });

  it('fills empty channels from the shared Groq URL and key', () => {
    const filled = fillEndpoints({ apiKey: 'gsk_x' });
    assert.equal(filled.speechBaseUrl, DEFAULT_BASE_URL);
    assert.equal(filled.textApiKey, 'gsk_x');
    assert.equal(filled.visionApiKey, 'gsk_x');
  });

  it('keeps an explicit DeepSeek speech URL and key', () => {
    const filled = fillEndpoints({
      apiKey: 'gsk_old',
      speechBaseUrl: 'https://api.deepseek.com',
      speechApiKey: 'sk-speech',
      textBaseUrl: 'https://api.deepseek.com',
      textApiKey: 'sk-text',
    });
    assert.equal(filled.speechBaseUrl, 'https://api.deepseek.com');
    assert.equal(filled.speechApiKey, 'sk-speech');
    const speech = endpoint(filled, 'speech');
    assert.equal(speech.deepseek, true);
    assert.equal(speech.groq, false);
    assert.equal(speechUrl(speech), 'https://api.deepseek.com/v1/tools/asr');
  });

  it('clamps context limits', () => {
    assert.equal(contextLimitOf({}), 16000);
    assert.equal(contextLimitOf({ contextLimit: 10 }), 500);
    assert.equal(contextLimitOf({ contextLimit: 9e9 }), 4000000);
    assert.equal(contextLimitOf({ contextLimit: '40000' }), 40000);
  });

  it('hasAnyApiKey looks at speech, text, or shared key', () => {
    assert.equal(hasAnyApiKey({}), false);
    assert.equal(hasAnyApiKey({ textApiKey: 'sk-1' }), true);
    assert.equal(hasAnyApiKey({ speechApiKey: 'sk-2' }), true);
    assert.equal(hasAnyApiKey({ apiKey: 'gsk' }), true);
    assert.equal(hasAnyApiKey({ textApiKey: '  ' }), false);
  });
});
