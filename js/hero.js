/* Hero micro-demo: Emma's check-in card reacts to the mood she picks.
   Happy/Okay keep her learning; Sad/Anxious/Angry switch the status pill to a calm break with a 10-second reset. */
(function (EFA) {
  'use strict';
  var u = EFA.util;
  var hero = u.$('#hero-demo');
  if (!hero) return;

  var moods = u.$$('.hv-moods button', hero);
  var fill = u.$('#hv-bar-fill');
  var bar = fill && fill.parentElement;
  var activity = u.$('#hv-activity');
  var status = u.$('#hv-status');
  var statusText = u.$('#hv-status-text');
  var resetBtn = u.$('#hv-reset');
  var live = u.$('#hv-live');
  var progress = 48;
  var countdown = null;

  var RESPONSES = {
    happy:   { activity: 'Math games',     focus: true,  status: 'Ready to level up',     state: 'ready', nudge: 8, say: 'Happy. Math games are up next and progress moved forward.' },
    okay:    { activity: 'Reading quest',  focus: false, status: 'Steady pace today',     state: 'ready', nudge: 4, say: 'Okay. Keeping a steady pace with a reading quest.' },
    sad:     { activity: 'Calm corner',    focus: false, status: 'Calm break suggested', state: 'calm',  nudge: 0, say: 'Sad. A calm break is suggested before lessons continue.' },
    anxious: { activity: 'Calm corner',    focus: false, status: 'Calm break suggested', state: 'calm',  nudge: 0, say: 'Anxious. A calm break is suggested. You can start a 10 second reset.' },
    angry:   { activity: 'Movement break', focus: false, status: 'Calm break suggested', state: 'calm',  nudge: 0, say: 'Angry. A calm break is suggested. You can start a 10 second reset.' }
  };

  function say(text) { if (!live) return; live.textContent = ''; window.setTimeout(function () { live.textContent = text; }, 40); }

  function setProgress(n) {
    progress = u.clamp(n, 0, 100);
    fill.style.width = progress + '%';
    bar.setAttribute('aria-valuenow', String(progress));
  }

  function setStatus(state, text) {
    status.dataset.state = state;
    statusText.textContent = text;
    resetBtn.hidden = state !== 'calm';
  }

  function stopCountdown() { if (countdown) { window.clearInterval(countdown); countdown = null; } }

  function choose(btn) {
    stopCountdown();
    var r = RESPONSES[btn.dataset.mood];
    moods.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
    activity.textContent = r.activity;
    activity.classList.toggle('is-focus', r.focus);
    activity.classList.remove('flash'); void activity.offsetWidth; activity.classList.add('flash');
    setStatus(r.state, r.status);
    if (r.nudge) setProgress(progress + r.nudge);
    say(r.say);
  }

  function startReset() {
    stopCountdown();
    var left = 10;
    status.dataset.state = 'breathing';
    resetBtn.hidden = true;
    statusText.textContent = 'Breathe slowly… ' + left;
    say('10 second reset started. Breathe slowly.');
    countdown = window.setInterval(function () {
      left -= 1;
      if (left > 0) { statusText.textContent = 'Breathe slowly… ' + left; return; }
      stopCountdown();
      setStatus('ready', 'Ready when you are');
      activity.textContent = 'Math games';
      activity.classList.add('is-focus');
      setProgress(progress + 5);
      say('Reset complete. Ready when you are.');
    }, 1000);
  }

  moods.forEach(function (b) { b.addEventListener('click', function () { choose(b); }); });
  resetBtn.addEventListener('click', startReset);

  /* Gentle parallax on the floating pills, following the pointer. Off for reduced motion and touch. */
  var floats = u.$$('[data-tilt]', hero);
  var raf = null;
  hero.addEventListener('pointermove', function (e) {
    if (u.reducedMotion() || e.pointerType !== 'mouse') return;
    var rect = hero.getBoundingClientRect();
    var x = (e.clientX - rect.left) / rect.width - 0.5;
    var y = (e.clientY - rect.top) / rect.height - 0.5;
    if (raf) return;
    raf = window.requestAnimationFrame(function () {
      raf = null;
      floats.forEach(function (f) {
        var depth = Number(f.dataset.tilt);
        f.style.translate = (x * 14 * depth).toFixed(1) + 'px ' + (y * 10 * depth).toFixed(1) + 'px';
        f.style.rotate = (x * 3 * depth).toFixed(2) + 'deg';
      });
    });
  });
  hero.addEventListener('pointerleave', function () { floats.forEach(function (f) { f.style.translate = ''; f.style.rotate = ''; }); });
  u.motionQuery.addEventListener && u.motionQuery.addEventListener('change', function (e) {
    if (e.matches) floats.forEach(function (f) { f.style.translate = ''; f.style.rotate = ''; });
  });

  EFA.hero = { choose: function (mood) { var b = moods.filter(function (m) { return m.dataset.mood === mood; })[0]; if (b) choose(b); } };
})(window.EFA);
