/* Accessibility Controller: font size, dyslexia-friendly spacing and high contrast (persisted in
   localStorage, with Reset defaults), plus Read Page Aloud using the browser's speechSynthesis. */
(function (EFA) {
  'use strict';
  var u = EFA.util;
  var root = u.root;
  var KEY = 'efa-prefs';
  var DEFAULTS = { size: 16, hc: false, dys: false };

  var slider = u.$('#font-size-slider');
  var sizeOut = u.$('#font-size-value');
  var contrastBtn = u.$('#contrast-toggle');
  var dysBtn = u.$('#dyslexia-toggle');
  var resetBtn = u.$('#prefs-reset');
  if (!slider) return;

  /* ------------------------------------------------------------ preferences */
  function load() {
    var saved = u.storage.getJSON(KEY, {}) || {};
    return {
      size: u.clamp(Number(saved.size) || DEFAULTS.size, 12, 24),
      hc: !!saved.hc,
      dys: !!saved.dys
    };
  }
  var prefs = load();
  function save() { u.storage.set(KEY, JSON.stringify(prefs)); }

  function setSwitch(btn, on) {
    btn.setAttribute('aria-checked', String(on));
    u.$('.switch__state', btn.closest('.setting')).textContent = on ? 'On' : 'Off';
  }
  function applySize(px) {
    root.style.fontSize = px === DEFAULTS.size ? '' : px + 'px'; /* every size in the CSS is rem-based */
    slider.value = px;
    sizeOut.textContent = px + ' px';
    slider.setAttribute('aria-valuetext', px + ' pixels');
    document.dispatchEvent(new CustomEvent('efa:fontsize', { detail: { px: px } }));
  }
  function applyContrast(on) { root.classList.toggle('hc', on); setSwitch(contrastBtn, on); }
  function applyDyslexia(on) { root.classList.toggle('dys', on); setSwitch(dysBtn, on); }
  function applyAll() { applySize(prefs.size); applyContrast(prefs.hc); applyDyslexia(prefs.dys); }
  applyAll();

  slider.addEventListener('input', function (e) { prefs.size = Number(e.target.value); applySize(prefs.size); });
  slider.addEventListener('change', function () { /* points once per adjustment, not per pixel */
    save(); EFA.State.addPoints(2); u.announce('Font size ' + prefs.size + ' pixels');
  });
  contrastBtn.addEventListener('click', function () {
    prefs.hc = !prefs.hc; applyContrast(prefs.hc); save(); EFA.State.addPoints(5);
    u.announce(prefs.hc ? 'High contrast mode on' : 'High contrast mode off');
  });
  dysBtn.addEventListener('click', function () {
    prefs.dys = !prefs.dys; applyDyslexia(prefs.dys); save(); EFA.State.addPoints(5);
    u.announce(prefs.dys ? 'Dyslexia-friendly spacing on' : 'Dyslexia-friendly spacing off');
  });
  resetBtn.addEventListener('click', function () {
    prefs = { size: DEFAULTS.size, hc: DEFAULTS.hc, dys: DEFAULTS.dys };
    u.storage.remove(KEY);
    applyAll();
    Speech.stop();
    u.announce('Accessibility settings reset to defaults');
    u.toast('Settings reset to defaults', 3000);
  });

  /* ------------------------------------------------------- Read Page Aloud
     Reads main content block by block, highlighting and scrolling to each block as it is spoken. */
  var Speech = (function () {
    var synth = window.speechSynthesis;
    var playBtn = u.$('#tts-play');
    var stopBtn = u.$('#tts-stop');
    var status = u.$('#tts-status');
    var DEFAULT_STATUS = status.textContent;
    var blocks = [];
    var index = 0;
    var session = 0;        /* bumps on every stop, so late 'end' events from cancelled speech are ignored */
    var speaking = false;
    var current = null;

    if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') {
      playBtn.disabled = true;
      status.textContent = 'Read aloud is not supported in this browser';
      return { stop: function () {} };
    }

    function collect() {
      var SKIP = '.tablet, .hero-visual, .sr-only, [hidden], [aria-hidden="true"]';
      var all = u.$$('main h1, main h2, main h3, main h4, main p, main li').filter(function (el) {
        return !el.closest(SKIP) && el.offsetParent !== null && el.textContent.trim();
      });
      /* Keep only outermost blocks so nothing is read twice. */
      return all.filter(function (el) { return !all.some(function (other) { return other !== el && other.contains(el); }); });
    }

    function voiceFor(lang) {
      var voices = synth.getVoices();
      return voices.filter(function (v) { return v.lang && v.lang.toLowerCase().indexOf(lang) === 0; })[0] || null;
    }

    function highlight(el) {
      if (current) current.classList.remove('is-reading');
      current = el;
      if (!el) return;
      el.classList.add('is-reading');
      el.scrollIntoView({ block: 'center', behavior: u.reducedMotion() ? 'auto' : 'smooth' });
    }

    function sectionName(el) {
      var s = el.closest('section[aria-labelledby]');
      var h = s && document.getElementById(s.getAttribute('aria-labelledby'));
      return h ? h.textContent.replace(/\s+/g, ' ').trim() : 'page';
    }

    function speakNext(token) {
      if (token !== session) return;
      if (index >= blocks.length) { stop(); status.textContent = 'Finished reading the page'; return; }
      var el = blocks[index];
      var utter = new SpeechSynthesisUtterance(el.innerText.replace(/\s+/g, ' ').trim());
      utter.lang = root.lang || 'en';
      var v = voiceFor(utter.lang);
      if (v) utter.voice = v;
      utter.rate = 1;
      utter.onend = function () { index += 1; speakNext(token); };
      utter.onerror = function (e) { if (e.error !== 'interrupted' && e.error !== 'canceled') { index += 1; speakNext(token); } };
      highlight(el);
      status.textContent = 'Reading ' + (index + 1) + ' of ' + blocks.length + ': ' + sectionName(el);
      synth.speak(utter);
    }

    function play() {
      if (speaking) return;
      synth.cancel();
      blocks = collect();
      index = 0;
      speaking = true;
      session += 1;
      playBtn.disabled = true;
      stopBtn.disabled = false;
      playBtn.setAttribute('aria-pressed', 'true');
      stopBtn.focus({ preventScroll: true });
      var token = session;
      window.setTimeout(function () { speakNext(token); }, 60); /* Chrome drops speak() called right after cancel() */
    }

    function stop() {
      var wasSpeaking = speaking;
      session += 1;
      speaking = false;
      synth.cancel();
      highlight(null);
      playBtn.disabled = false;
      stopBtn.disabled = true;
      playBtn.setAttribute('aria-pressed', 'false');
      status.textContent = DEFAULT_STATUS;
      if (wasSpeaking && document.activeElement === document.body) playBtn.focus({ preventScroll: true });
    }

    playBtn.setAttribute('aria-pressed', 'false');
    playBtn.addEventListener('click', play);
    stopBtn.addEventListener('click', function () { stop(); playBtn.focus({ preventScroll: true }); u.announce('Stopped reading'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && speaking) stop(); });
    window.addEventListener('pagehide', stop);
    document.addEventListener('efa:language', function () { if (speaking) stop(); });
    if (synth.addEventListener) synth.addEventListener('voiceschanged', function () { /* voices load lazily in Chrome */ });
    return { play: play, stop: stop, get speaking() { return speaking; } };
  })();

  EFA.a11y = { reset: function () { resetBtn.click(); }, speech: Speech, prefs: function () { return Object.assign({}, prefs); } };
})(window.EFA);
