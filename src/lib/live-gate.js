'use strict';

(function (root) {
  const HALLUCINATION =
    /^(thank you|thanks( for watching)?|bye|♪+|субтитры.*|редактор субтитров.*|продолжение следует|धन्यवाद|शुक्रिया|dhanyavaad|shukriya)[.!?।…\s]*$/i;
  const NOISE =
    /^(thank you|thanks( for watching)?|you|bye|okay|ok|ок|uh+|um+|hmm+|\.+|♪+|धन्यवाद|शुक्रिया|dhanyavaad|shukriya|ji|haan|спасибо( за просмотр)?|субтитры.*|редактор субтитров.*|продолжение следует|угу|ага|эм+|мм+)[.!?।…\s]*$/i;

  function isNoise(t) {
    const s = String(t || '').trim();
    if (!s) return true;
    if (HALLUCINATION.test(s)) return true;
    return NOISE.test(s);
  }

  function classify(transcript, force) {
    const text = String(transcript || '').trim();
    if (!text || isNoise(text)) return 'drop';
    if (force) return 'answer';
    if (/[?؟]["»”)]?\s*$/.test(text)) return 'answer';
    return 'check';
  }

  function wantsCode(line) {
    return /напиш|реализу|исправ|спроектир|алгоритм|implement|debug|\bwrite\b|\bfix\b|complete the|design a system/i.test(
      String(line || '')
    );
  }

  function clip(text, max = 700) {
    const s = String(text || '');
    return s.length > max ? `${s.slice(0, max)}…` : s;
  }

  const api = { HALLUCINATION, NOISE, isNoise, classify, wantsCode, clip };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.HALLUCINATION = HALLUCINATION;
  root.NOISE = NOISE;
  root.isNoise = isNoise;
  root.classify = classify;
  root.wantsCode = wantsCode;
  root.clip = clip;
})(typeof globalThis !== 'undefined' ? globalThis : this);
