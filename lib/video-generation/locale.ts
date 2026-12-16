'use strict';
// The one locale spelling this slice accepts wherever a language is named: two or three letters,
// optionally followed by a hyphen and a two-to-eight character subtag (`es`, `en`, `pt-BR`, `zh-Hans`).

const LOCALE_PATTERN = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;

function isLocale(value) {
  return typeof value === 'string' && value.trim() === value && LOCALE_PATTERN.test(value);
}

module.exports = {
  LOCALE_PATTERN,
  isLocale,
};
