/* Navigation & scroll: mobile menu, self-fitting nav, Scrollspy with a sliding pill,
   staggered scroll-reveal, and the scroll-linked "Day with Emma" timeline. */
(function (EFA) {
  'use strict';
  var u = EFA.util;
  var root = u.root;

  /* ------------------------------------------------------------ mobile menu */
  var menuBtn = u.$('#mobile-menu-button');
  var panel = u.$('#mobile-menu');
  function setMenu(open) {
    if (!menuBtn || !panel) return;
    panel.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (menuBtn && panel) {
    menuBtn.addEventListener('click', function () { setMenu(panel.hidden); });
    u.$$('a', panel).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { setMenu(false); menuBtn.focus(); }
    });
    if (window.matchMedia) window.matchMedia('(min-width: 82em)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* Fall back to the hamburger whenever the desktop nav would overflow (large text, long translations). */
  function fitNav() {
    var nav = u.$('.nav');
    if (!nav) return;
    root.classList.remove('nav-compact');
    if (window.matchMedia && window.matchMedia('(min-width: 82em)').matches && nav.scrollWidth > nav.clientWidth + 1) {
      root.classList.add('nav-compact');
    }
    Scrollspy.place();
  }

  /* -------------------------------------------------------------- Scrollspy
     IntersectionObserver tells us when sections cross the viewport; the active section is the
     last one whose top has passed a line 35% down the screen. A single pill slides to that link. */
  var Scrollspy = (function () {
    var list = u.$('.nav__links');
    var links = u.$$('.nav__links a');
    var sections = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var pill = null;
    var activeId = null;

    if (list) {
      pill = document.createElement('span');
      pill.className = 'nav__pill';
      pill.setAttribute('aria-hidden', 'true');
      list.insertBefore(pill, list.firstChild);
      list.classList.add('has-pill');
    }

    function pickActive() {
      var line = window.innerHeight * 0.35;
      var current = sections[0];
      sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s; });
      /* At the very bottom the last short section may never reach the line. */
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = sections[sections.length - 1];
      return current && current.id;
    }

    function setActive(id) {
      if (id === activeId) return;
      activeId = id;
      links.forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
      u.$$('.mobile-panel a.mlink').forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
      place();
    }

    function place() {
      if (!pill || !list) return;
      var a = links.filter(function (l) { return l.getAttribute('aria-current'); })[0];
      if (!a || !list.offsetParent) { pill.style.opacity = '0'; return; }
      pill.style.opacity = '1';
      pill.style.width = a.offsetWidth + 'px';
      pill.style.height = a.offsetHeight + 'px';
      pill.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
    }

    var ticking = false;
    function update() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { ticking = false; setActive(pickActive()); });
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(update, { threshold: [0, 0.25, 0.5, 0.75, 1] });
      sections.forEach(function (s) { io.observe(s); });
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', function () { place(); update(); });
    document.addEventListener('efa:language', function () { window.requestAnimationFrame(fitNav); });
    document.addEventListener('efa:fontsize', function () { window.requestAnimationFrame(fitNav); });
    update();
    return { place: place, update: update };
  })();

  window.addEventListener('resize', fitNav);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNav);
  fitNav();

  /* ------------------------------------------------- staggered scroll reveal
     Cards in a group get increasing delays; only opacity and transform animate (GPU-friendly). */
  function stagger(selector, step) {
    u.$$(selector).forEach(function (group) {
      u.$$(':scope > [data-reveal]', group).forEach(function (el, i) { el.style.setProperty('--d', (i * step).toFixed(2) + 's'); });
    });
  }
  stagger('.bento', 0.09);
  stagger('.timeline ol, .timeline ul', 0.12);
  stagger('.team-grid, .people', 0.08);

  if ('IntersectionObserver' in window) {
    var reveal = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    u.$$('[data-reveal]').forEach(function (el) { reveal.observe(el); });
  } else {
    u.$$('[data-reveal]').forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* --------------------------------------------------------------- timeline */
  var timeline = u.$('.timeline');
  var steps = u.$$('.tl-step');
  function updateTimeline() {
    if (!timeline) return;
    if (u.reducedMotion()) {
      timeline.style.setProperty('--tl', '100%');
      steps.forEach(function (s) { s.classList.add('is-active'); });
      return;
    }
    var rect = timeline.getBoundingClientRect();
    var line = window.innerHeight * 0.6;
    timeline.style.setProperty('--tl', u.clamp(((line - rect.top) / rect.height) * 100, 0, 100) + '%');
    steps.forEach(function (s) { s.classList.toggle('is-active', s.getBoundingClientRect().top + 24 < line); });
  }
  if (timeline) {
    var tlTicking = false;
    var onScroll = function () {
      if (tlTicking) return;
      tlTicking = true;
      window.requestAnimationFrame(function () { updateTimeline(); tlTicking = false; });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateTimeline();
  }

  /* --------------------------------------------- logo fallback (hosted image) */
  var logo = u.$('.brand__logo');
  if (logo && logo.tagName === 'IMG') {
    logo.addEventListener('error', function () {
      var fallback = document.createElement('span');
      fallback.className = 'brand__logo';
      fallback.setAttribute('role', 'img');
      fallback.setAttribute('aria-label', logo.alt);
      fallback.style.cssText = 'display:grid;place-items:center;background:linear-gradient(135deg,#1e3a8a,#134e4a);color:#fff;font:700 0.9rem var(--font-display);';
      fallback.textContent = 'EFA';
      logo.replaceWith(fallback);
    }, { once: true });
  }

  EFA.nav = { fitNav: fitNav, scrollspy: Scrollspy, setMenu: setMenu };
})(window.EFA);
