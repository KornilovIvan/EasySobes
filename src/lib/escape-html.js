'use strict';

(function (root) {
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  const api = { escapeHtml };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.escapeHtml = escapeHtml;
})(typeof globalThis !== 'undefined' ? globalThis : this);
