/* i18n: live language switching for the header, hero, nav and CTAs (no reload).
   English, Spanish and French are translated; other menu options fall back to English with a notice. */
(function (EFA) {
  'use strict';
  var u = EFA.util;
  var DICT = window.EFA_TRANSLATIONS || {};
  var selects = [u.$('#language-selector'), u.$('#mobile-language-selector')].filter(Boolean);

  function apply(dict) {
    u.$$('[data-translate]').forEach(function (el) {
      var text = dict[el.getAttribute('data-translate')];
      if (text) el.textContent = text;
    });
  }

  function setLanguage(lang, userInitiated) {
    selects.forEach(function (s) { s.value = lang; });
    if (DICT[lang]) {
      u.hideToast();
      apply(DICT[lang]);
      u.root.lang = lang;
      u.storage.set('preferred-language', lang);
      if (userInitiated) u.announce('Language changed');
    } else {
      /* Keep lang="en" so screen readers don't read English text with the wrong voice. */
      apply(DICT.en || {});
      u.root.lang = 'en';
      if (userInitiated) u.toast('This language is a demo option. Showing English for now.');
    }
    document.dispatchEvent(new CustomEvent('efa:language', { detail: { lang: u.root.lang } }));
  }

  selects.forEach(function (s) { s.addEventListener('change', function (e) { setLanguage(e.target.value, true); }); });
  var saved = u.storage.get('preferred-language');
  setLanguage(saved && DICT[saved] ? saved : 'en', false);

  EFA.i18n = { setLanguage: setLanguage };
})(window.EFA);
