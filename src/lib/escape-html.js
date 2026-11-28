'use strict';

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const api = { escapeHtml };
if (typeof module === 'object' && module.exports) module.exports = api;
else Object.assign(window, api);
