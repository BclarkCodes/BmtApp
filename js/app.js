/* Education for All Alliance: page behaviour.
   Classic script (no modules) so the page also works when opened from disk. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var clamp = function (n, lo, hi) { return Math.min(hi, Math.max(lo, n)); };
  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var root = document.documentElement;

  /* localStorage can throw (private mode, blocked cookies): never let it break the page. */
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  function announce(message) {
    var live = $('#sr-live');
    if (!live) return;
    live.textContent = '';
    window.setTimeout(function () { live.textContent = message; }, 40);
  }

  var toastTimer;
  function toast(message) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.hidden = true; }, 5000);
  }

  /* ---------------------------------------------------------------- language */

  var TRANSLATIONS = window.EFA_TRANSLATIONS || {};
  var selects = [$('#language-selector'), $('#mobile-language-selector')].filter(Boolean);

  function applyDictionary(dict) {
    $$('[data-translate]').forEach(function (el) {
      var text = dict[el.getAttribute('data-translate')];
      if (text) el.textContent = text;
    });
  }

  function translatePage(lang, announceFallback) {
    selects.forEach(function (s) { s.value = lang; });
    if (TRANSLATIONS[lang]) {
      var note = $('#toast');
      if (note) note.hidden = true;
      applyDictionary(TRANSLATIONS[lang]);
      root.lang = lang;
      store.set('preferred-language', lang);
    } else {
      /* Only English, Spanish and French are translated. For the rest, show English and
         keep lang="en" so screen readers do not read English text with the wrong voice. */
      applyDictionary(TRANSLATIONS.en || {});
      root.lang = 'en';
      if (announceFallback) toast('This language is a demo option. Showing English for now.');
    }
  }

  selects.forEach(function (s) {
    s.addEventListener('change', function (e) { translatePage(e.target.value, true); });
  });
  var savedLang = store.get('preferred-language');
  translatePage(savedLang && TRANSLATIONS[savedLang] ? savedLang : 'en', false);

  /* -------------------------------------------------------------- mobile menu */

  var menuBtn = $('#mobile-menu-button');
  var panel = $('#mobile-menu');
  function setMenu(open) {
    if (!menuBtn || !panel) return;
    panel.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn && panel) {
    menuBtn.addEventListener('click', function () { setMenu(panel.hidden); });
    $$('a', panel).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { setMenu(false); menuBtn.focus(); }
    });
    if (window.matchMedia) {
      window.matchMedia('(min-width: 82em)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
    }
  }

  /* Switch to the hamburger whenever the desktop nav would overflow (e.g. text scaled up to 24px). */
  function fitNav() {
    var nav = $('.nav');
    if (!nav) return;
    root.classList.remove('nav-compact');
    if (window.matchMedia && window.matchMedia('(min-width: 82em)').matches && nav.scrollWidth > nav.clientWidth + 1) {
      root.classList.add('nav-compact');
    }
  }
  window.addEventListener('resize', fitNav);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNav);
  fitNav();

  /* ------------------------------------------- nav highlight + scroll reveal */

  var sections = $$('main section[id]');
  var navLinks = $$('.nav__links a');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    sections.forEach(function (s) { spy.observe(s); });

    var reveal = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); obs.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal]').forEach(function (el) { reveal.observe(el); });
  } else {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------------------------------------------------------------- timeline */

  var timeline = $('.timeline');
  var steps = $$('.tl-step');
  function updateTimeline() {
    if (!timeline) return;
    if (reduceMotion.matches) {
      timeline.style.setProperty('--tl', '100%');
      steps.forEach(function (s) { s.classList.add('is-active'); });
      return;
    }
    var rect = timeline.getBoundingClientRect();
    var line = window.innerHeight * 0.6;
    timeline.style.setProperty('--tl', clamp(((line - rect.top) / rect.height) * 100, 0, 100) + '%');
    steps.forEach(function (s) { s.classList.toggle('is-active', s.getBoundingClientRect().top + 24 < line); });
  }
  if (timeline) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { updateTimeline(); ticking = false; });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateTimeline();
  }

  /* --------------------------------------------------------------- the demo */

  var totals = { progress: 0, badges: 0, streak: 0, points: 0 };

  function updateProgress(points) {
    totals.progress = Math.min(totals.progress + points, 100);
    totals.points += points;
    if (points > 0) { totals.badges += 1; totals.streak += 1; }
    $('#progress-bar').style.width = totals.progress + '%';
    $('#progress-track').setAttribute('aria-valuenow', String(totals.progress));
    $('#progress-percentage').textContent = Math.round(totals.progress) + '%';
    $('#badges-earned').textContent = totals.badges;
    $('#streak-count').textContent = totals.streak;
    $('#points-earned').textContent = totals.points;
  }

  function setFeedback(el, text, tone) {
    el.textContent = text;
    el.className = 'feedback' + (text ? ' is-' + tone : '');
  }

  /* 1. Adaptive math */
  var mathQuestion = $('#math-question');
  var mathOptions = $('#math-options');
  var mathFeedback = $('#math-feedback');
  var mathLevel = 1;
  var mathProblems = {
    0: { question: 'What is 3 + 2?', answer: 5, options: [4, 5, 6, 7] },
    1: { question: 'What is 5 + 7?', answer: 12, options: [12, 10, 11, 13] },
    2: { question: 'What is 15 - 6?', answer: 9, options: [8, 9, 10, 21] },
    3: { question: 'What is 4 × 6?', answer: 24, options: [10, 20, 24, 28] },
    4: { question: 'What is 35 ÷ 5?', answer: 7, options: [5, 6, 7, 8] }
  };

  function loadMathProblem(level) {
    var problem = mathProblems[level];
    mathQuestion.textContent = problem.question;
    mathOptions.innerHTML = '';
    problem.options.slice().sort(function () { return Math.random() - 0.5; }).forEach(function (opt) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice math-option';
      button.textContent = opt;
      button.addEventListener('click', function () { checkMathAnswer(button, opt, problem.answer); });
      mathOptions.appendChild(button);
    });
    setFeedback(mathFeedback, '', '');
  }

  function checkMathAnswer(button, selected, correct) {
    var buttons = $$('button', mathOptions);
    buttons.forEach(function (b) { b.disabled = true; });
    if (selected === correct) {
      button.classList.add('is-correct');
      setFeedback(mathFeedback, '🎉 Excellent! AI detects success and increases difficulty. +25 points!', 'good');
      mathLevel = Math.min(mathLevel + 1, 4);
      updateProgress(25);
    } else {
      button.classList.add('is-wrong');
      setFeedback(mathFeedback, 'AI detects struggle and provides an easier problem to build confidence. +5 points for trying!', 'warn');
      mathLevel = Math.max(mathLevel - 1, 0);
      updateProgress(5);
    }
    window.setTimeout(function () { loadMathProblem(mathLevel); }, 3000);
  }
  loadMathProblem(mathLevel);

  /* 2. Mood tracker */
  var moodButtons = $$('.mood');
  var moodFeedback = $('#mood-feedback');
  var moodResponses = {
    Happy: 'Wonderful! AI detects positive mood and maintains current learning pace. +15 points!',
    Okay: 'AI notes neutral mood and keeps activities engaging. +10 points!',
    Sad: 'AI detects sadness and suggests a 2-minute breathing exercise before continuing. +10 points for sharing!',
    Anxious: 'AI senses anxiety and automatically reduces lesson complexity. Here\'s a calming activity. +10 points!',
    Angry: 'AI detects frustration and suggests a quick movement break. Let\'s reset together. +10 points!'
  };
  moodButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      moodButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      setFeedback(moodFeedback, moodResponses[btn.dataset.mood], 'neutral');
      updateProgress(10);
    });
  });

  /* 3. Social skills */
  var socialOptions = $$('.social-option');
  var socialFeedback = $('#social-feedback');
  var socialResponses = {
    A: { text: 'AI provides gentle guidance: \'Let\'s think about how the new student might feel. Try a friendlier approach!\' +5 points', tone: 'warn', points: 5 },
    B: { text: '🌟 Perfect! AI celebrates your empathy and kindness. This builds social confidence! +30 points', tone: 'good', points: 30 },
    C: { text: 'Good thinking! AI notes you value advice, and also suggests being brave to help others. +15 points', tone: 'info', points: 15 }
  };
  var socialTimer;
  socialOptions.forEach(function (option) {
    option.addEventListener('click', function () {
      var response = socialResponses[option.textContent.trim().charAt(0)];
      setFeedback(socialFeedback, response.text, response.tone);
      updateProgress(response.points);
      socialOptions.forEach(function (b) { b.disabled = true; b.classList.remove('is-picked'); });
      option.classList.add('is-picked');
      window.clearTimeout(socialTimer);
      socialTimer = window.setTimeout(function () {
        socialOptions.forEach(function (b) { b.disabled = false; b.classList.remove('is-picked'); });
        setFeedback(socialFeedback, '', '');
      }, 4000);
    });
  });

  /* 4. Accessibility settings: these change the whole page, live. */
  var slider = $('#font-size-slider');
  var sizeOut = $('#font-size-value');
  var preview = $('#settings-preview');
  var contrastBtn = $('#contrast-toggle');
  var dysBtn = $('#dyslexia-toggle');
  var prefs = { size: 16, hc: false, dys: false };
  try { var saved = JSON.parse(store.get('efa-prefs') || '{}'); prefs.size = clamp(Number(saved.size) || 16, 12, 24); prefs.hc = !!saved.hc; prefs.dys = !!saved.dys; } catch (e) { /* ignore corrupt prefs */ }

  function savePrefs() { store.set('efa-prefs', JSON.stringify(prefs)); }
  function setSwitch(btn, on) {
    btn.setAttribute('aria-checked', String(on));
    $('.switch__state', btn.closest('.setting')).textContent = on ? 'On' : 'Off';
  }
  function applySize(px) {
    root.style.fontSize = px + 'px'; /* every size in the stylesheet is rem-based, so the whole page scales */
    fitNav();
    slider.value = px;
    sizeOut.textContent = px + ' px';
    slider.setAttribute('aria-valuetext', px + ' pixels');
  }
  function applyContrast(on) { root.classList.toggle('hc', on); setSwitch(contrastBtn, on); }
  function applyDyslexia(on) { root.classList.toggle('dys', on); setSwitch(dysBtn, on); }

  applySize(prefs.size); applyContrast(prefs.hc); applyDyslexia(prefs.dys);

  slider.addEventListener('input', function (e) {
    prefs.size = Number(e.target.value);
    applySize(prefs.size);
  });
  slider.addEventListener('change', function () { /* award points once per adjustment, not per pixel */
    savePrefs(); updateProgress(2); announce('Font size changed to ' + prefs.size + ' pixels');
  });
  contrastBtn.addEventListener('click', function () {
    prefs.hc = !prefs.hc; applyContrast(prefs.hc); savePrefs(); updateProgress(5);
    announce(prefs.hc ? 'High contrast mode enabled' : 'High contrast mode disabled');
  });
  dysBtn.addEventListener('click', function () {
    prefs.dys = !prefs.dys; applyDyslexia(prefs.dys); savePrefs(); updateProgress(5);
    announce(prefs.dys ? 'Dyslexia-friendly spacing enabled' : 'Dyslexia-friendly spacing disabled');
  });
  if (preview) preview.hidden = false;

  /* Buttons already activate on Enter/Space natively; no custom key handler needed. */

  /* Logo fallback: if the hosted logo ever fails to load, show an inline mark instead of a broken image. */
  var logo = $('.brand__logo');
  if (logo) {
    logo.addEventListener('error', function () {
      var fallback = document.createElement('span');
      fallback.className = 'brand__logo';
      fallback.setAttribute('role', 'img');
      fallback.setAttribute('aria-label', logo.alt);
      fallback.style.cssText = 'display:grid;place-items:center;background:linear-gradient(135deg,#1e3a8a,#0f766e);color:#fff;font:700 0.9rem var(--font-display);';
      fallback.textContent = 'EFA';
      logo.replaceWith(fallback);
    }, { once: true });
  }
})();
