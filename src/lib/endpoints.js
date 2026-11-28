'use strict';

const DEFAULT_BASE_URL = 'https://api.groq.com/openai/v1';
const DEFAULT_CONTEXT_LIMIT = 16000;

function contextLimitOf(settings) {
  const n = Math.round(Number(settings && settings.contextLimit));
  if (!Number.isFinite(n)) return DEFAULT_CONTEXT_LIMIT;
  return Math.min(4000000, Math.max(500, n));
}

function isGroqUrl(url) {
  return /api\.groq\.com/i.test(String(url || ''));
}

function isDeepSeekUrl(url) {
  return /api\.deepseek\.com/i.test(String(url || ''));
}

function deepseekAsrUrl(url) {
  const base = String(url || '')
    .replace(/\/$/, '')
    .replace(/\/openai\/v1$/i, '')
    .replace(/\/v1$/i, '');
  return `${base}/v1/tools/asr`;
}

function speechUrl(ep) {
  const url = String((ep && ep.url) || '').replace(/\/$/, '');
  if (ep && ep.deepseek) return deepseekAsrUrl(url);
  return `${url}/audio/transcriptions`;
}

function fillEndpoints(merged, defaults = {}) {
  const url = String(merged.baseUrl || defaults.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, '');
  const key = String(merged.apiKey || '');
  for (const kind of ['speech', 'text', 'vision']) {
    const urlKey = `${kind}BaseUrl`;
    const keyKey = `${kind}ApiKey`;
    if (!String(merged[urlKey] || '').trim()) merged[urlKey] = url;
    if (!String(merged[keyKey] || '').trim()) merged[keyKey] = key;
    merged[urlKey] = String(merged[urlKey]).replace(/\/$/, '');
  }
  return merged;
}

function endpoint(settings, kind) {
  const url = String((settings && settings[`${kind}BaseUrl`]) || '').replace(/\/$/, '');
  const key = String((settings && settings[`${kind}ApiKey`]) || '');
  return { url, key, groq: isGroqUrl(url), deepseek: isDeepSeekUrl(url) };
}

function hasAnyApiKey(settings) {
  const s = settings || {};
  return !!(String(s.textApiKey || '').trim() || String(s.speechApiKey || '').trim() || String(s.apiKey || '').trim());
}

module.exports = {
  DEFAULT_BASE_URL,
  DEFAULT_CONTEXT_LIMIT,
  contextLimitOf,
  isGroqUrl,
  isDeepSeekUrl,
  deepseekAsrUrl,
  speechUrl,
  fillEndpoints,
  endpoint,
  hasAnyApiKey,
};
