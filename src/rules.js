(function (root) {
  'use strict';
  const api = {};
  root.RR = root.RR || {};
  root.RR.rules = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
