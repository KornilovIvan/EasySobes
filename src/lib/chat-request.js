'use strict';

const DEFAULT_RETRY_MS = 12000;

function retryDelay(body) {
  const m = /try again in ([\d.]+)\s*s/i.exec(String(body || ''));
  return m ? Math.min(25000, Math.ceil(parseFloat(m[1]) * 1000) + 400) : DEFAULT_RETRY_MS;
}

function needsCodeRoom(userContent) {
  if (Array.isArray(userContent) && userContent.some((part) => part && part.type === 'image_url')) return true;
  const text = typeof userContent === 'string'
    ? userContent
    : Array.isArray(userContent)
      ? userContent.map((part) => (part && part.type === 'text' ? part.text : '')).join('\n')
      : '';
  const tail = text.slice(-800);
  return /\b(write|implement|debug)\b.{0,48}\b(function|class|method|program|algorithm|solution|code)\b|\b(leetcode|coding (problem|task|question)|system design)\b|\bdesign( a| the)? (system|service|architecture)\b|напиш\p{L}{0,6}\s+(код|функц|класс|программ|алгоритм)|реализуй|реализуйте|исправ\p{L}{0,4}\s+код|спроектир/iu.test(
    tail
  );
}

function maxTokensFor(settings, model, roomy) {
  const n = Number(settings && settings.maxTokens);
  if (Number.isFinite(n) && n >= 50) return Math.round(n);
  let budget = roomy ? 5000 : 1600;
  if (settings && (settings.language === 'hi' || settings.language === 'ru' || settings.language === 'auto')) {
    budget = Math.max(budget, 2000);
  }
  if (/gpt-oss/i.test(String(model || ''))) budget += 2500;
  return budget;
}

function reasoningOptions(model, roomy) {
  const id = String(model || '');
  if (/gpt-oss/i.test(id)) return { reasoning_effort: 'low', include_reasoning: false };
  if (/qwen/i.test(id)) return { reasoning_effort: roomy ? 'low' : 'none' };
  return {};
}

function providerOptions(model, ep, roomy) {
  if (ep && ep.groq) return reasoningOptions(model, roomy);
  if (ep && /api\.deepseek\.com/i.test(ep.url)) return { thinking: { type: 'disabled' } };
  return {};
}

const CHANNEL_NAME = { speech: 'speech', text: 'text', vision: 'image' };
function missingKey(kind) {
  return `Add the ${CHANNEL_NAME[kind] || kind} API key in Settings (⚙).`;
}

function outputBudgetLeft(body, current) {
  if (!/output tokens per minute|OTPM/i.test(String(body || ''))) return 0;
  const limit = Number((/Limit (\d+)/i.exec(body) || [])[1]);
  const used = Number((/Used (\d+)/i.exec(body) || [])[1]) || 0;
  if (!limit) return 0;
  const room = Math.min(limit - used - 20, current - 1);
  return room >= 200 ? room : 0;
}

function friendlyError(status, body, groq = true) {
  const text = String(body || '');
  if (status === 429) {
    if (!groq) {
      const wait = retryDelay(text);
      return (
        'Rate limit reached. ' +
        (wait ? `Wait about ${Math.ceil(wait / 1000)} seconds and try again.` : 'Wait a minute and try again.')
      );
    }
    if (/output tokens per minute|OTPM/i.test(text)) {
      return 'Groq free limit reached (1,000 answer tokens per minute). Wait about a minute and try again.';
    }
    if (/request too large/i.test(text)) {
      return 'That question is too big for the Groq free tier. Shorten your background text in ⚙ and try again.';
    }
    const wait = retryDelay(text);
    return (
      'Groq free limit reached (8,000 input tokens per minute). ' +
      (wait ? `Wait about ${Math.ceil(wait / 1000)} seconds and try again. ` : 'Wait a minute and try again. ') +
      'Screen questions cost the most, so use them less often, or shorten your background text in ⚙.'
    );
  }
  if (status === 401) return 'That API key was rejected. Check the key for this request in ⚙ Settings.';
  if (status === 413) return 'That request was too large. Try a smaller screenshot or a shorter background text.';
  try {
    const msg = JSON.parse(text)?.error?.message;
    if (msg) return `API error ${status}: ${msg}`;
  } catch {}
  return `API error ${status}: ${text.slice(0, 300)}`;
}

function describeKeyFail(status, body) {
  const text = String(body || '').slice(0, 500);
  let apiMsg = '';
  try {
    const parsed = JSON.parse(text);
    apiMsg = String((parsed.error && parsed.error.message) || parsed.message || '').trim();
  } catch {}
  const blockedPage = /<!doctype|<html|cloudflare|attention required|you have been blocked|just a moment/i.test(
    text
  );
  if (status === 401) {
    return apiMsg
      ? `Key rejected (401): ${apiMsg}`
      : 'Key rejected (401 — this key is not valid for that URL)';
  }
  if (status === 403 && blockedPage) {
    return 'Blocked (403 page) — this host refused the client, not the key.';
  }
  if (status === 403 && apiMsg) return `Key rejected (403): ${apiMsg}`;
  if (status === 403) return 'Key rejected (403)';
  return apiMsg ? `Server said ${status}: ${apiMsg}` : `Server said ${status}`;
}

function readAsk(payload) {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) return String(payload.text || '');
  return String(payload || '');
}

function parseGateReply(reply) {
  const m = /\b(ANSWER|WAIT|SKIP)\b/i.exec(String(reply || ''));
  return m ? m[1].toLowerCase() : 'answer';
}

module.exports = {
  DEFAULT_RETRY_MS,
  retryDelay,
  needsCodeRoom,
  maxTokensFor,
  reasoningOptions,
  providerOptions,
  CHANNEL_NAME,
  missingKey,
  outputBudgetLeft,
  friendlyError,
  describeKeyFail,
  readAsk,
  parseGateReply,
};
