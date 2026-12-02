'use strict';

(function (root) {
  const SOLUTION_MARK = '<<<SOLUTION>>>';

  function stripPartialMark(text) {
    const heads = [SOLUTION_MARK, `\n${SOLUTION_MARK}`];
    let cut = 0;
    for (const head of heads) {
      const max = Math.min(head.length - 1, text.length);
      for (let n = max; n >= 3; n--) {
        if (text.endsWith(head.slice(0, n))) {
          cut = Math.max(cut, n);
          break;
        }
      }
    }
    return cut ? text.slice(0, -cut) : text;
  }

  function splitAnswer(raw) {
    const text = String(raw || '');
    const at = text.indexOf(SOLUTION_MARK);
    if (at >= 0) {
      return {
        say: text.slice(0, at).trim(),
        solution: text.slice(at + SOLUTION_MARK.length).replace(/^\s*\n/, ''),
      };
    }
    return { say: stripPartialMark(text).trimEnd(), solution: '' };
  }

  const api = { SOLUTION_MARK, stripPartialMark, splitAnswer };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.SOLUTION_MARK = SOLUTION_MARK;
  root.stripPartialMark = stripPartialMark;
  root.splitAnswer = splitAnswer;
})(typeof globalThis !== 'undefined' ? globalThis : this);
