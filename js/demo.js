/* Interactive demo: the stats bar (a view of State), the Adaptive Engine UI,
   the mood tracker with a guided breathing exercise, and the social-skills scenario. */
(function (EFA) {
  'use strict';
  var u = EFA.util;
  var State = EFA.State;
  if (!u.$('#demo')) return;

  var BADGES = {
    'math-champion': 'Math Champion',
    'mindful-moment': 'Mindful Moment',
    'kind-heart': 'Kind Heart'
  };

  function setFeedback(el, text, tone) {
    el.textContent = text;
    el.className = 'feedback' + (text ? ' is-' + tone : '');
  }

  function award(id) {
    if (!State.unlock(id)) return false;
    u.toast('🏅 Badge unlocked: ' + BADGES[id], 4000);
    return true;
  }

  /* ================================================================ Stats view
     Subscribes to State; counters tween, the badge shelf unlocks items. */
  (function statsView() {
    var bar = u.$('#progress-bar');
    var track = u.$('#progress-track');
    var pct = u.$('#progress-percentage');
    var points = u.$('#points-earned');
    var streak = u.$('#streak-count');
    var badges = u.$('#badges-earned');

    State.subscribe(function (s, change) {
      bar.style.width = s.progress + '%';
      track.setAttribute('aria-valuenow', String(s.progress));
      u.animateNumber(pct, s.progress, { suffix: '%' });
      u.animateNumber(points, s.points);
      u.animateNumber(streak, s.streak);
      u.animateNumber(badges, Object.keys(s.badges).length);
      u.$$('.badge-item').forEach(function (item) {
        var on = !!s.badges[item.dataset.badge];
        item.dataset.locked = String(!on);
        u.$('.badge-state', item).textContent = on ? 'unlocked' : 'locked';
        if (change.badge === item.dataset.badge) {
          item.classList.remove('celebrate'); void item.offsetWidth; item.classList.add('celebrate');
        }
      });
      if (change.badge === 'math-champion') {
        var heroBadge = u.$('.hv-float--badge');
        if (heroBadge) heroBadge.classList.add('is-earned');
      }
    });
  })();

  /* ============================================================ Adaptive math */
  (function adaptiveMath() {
    var engine = EFA.engine.createEngine({ startTier: 1 });
    var question = u.$('#math-question');
    var options = u.$('#math-options');
    var feedback = u.$('#math-feedback');
    var adapt = u.$('#math-adapt');
    var adaptText = u.$('#math-adapt-text');
    var scaffoldEl = u.$('#math-scaffold');
    var hint = u.$('#math-scaffold-hint');
    var nextBtn = u.$('#math-next');
    var tiers = u.$$('#math-tiers li');
    var scaffoldNext = false;

    function showTier(t) {
      tiers.forEach(function (li) {
        if (Number(li.dataset.tier) === t) li.setAttribute('aria-current', 'step');
        else li.removeAttribute('aria-current');
      });
    }

    /* Draw the engine's scaffold as dots: one box per group, crossed-out dots for subtraction. */
    function drawScaffold(sc) {
      scaffoldEl.innerHTML = '';
      var total = sc.groups.reduce(function (a, b) { return a + b; }, 0);
      var crossFrom = total - sc.crossed;
      var n = 0;
      sc.groups.forEach(function (count) {
        var g = document.createElement('span');
        g.className = 'scaffold__group';
        for (var i = 0; i < count; i++, n++) {
          var dot = document.createElement('i');
          if (n >= crossFrom) dot.className = 'is-crossed';
          dot.style.setProperty('--i', n);
          g.appendChild(dot);
        }
        scaffoldEl.appendChild(g);
      });
      var label = sc.groups.length + (sc.groups.length === 1 ? ' group' : ' groups') + ' of dots, ' + sc.groups.join(' and ') + (sc.crossed ? ', with ' + sc.crossed + ' crossed out' : '');
      scaffoldEl.setAttribute('aria-label', 'Picture: ' + label);
      hint.textContent = sc.hint;
    }

    function load() {
      var q = engine.next();
      showTier(q.tier);
      question.textContent = q.text;
      options.innerHTML = '';
      q.options.forEach(function (opt) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'choice math-option';
        b.textContent = opt;
        b.addEventListener('click', function () { check(b, opt); });
        options.appendChild(b);
      });
      setFeedback(feedback, '', '');
      nextBtn.hidden = true;
      if (scaffoldNext) {
        /* The follow-up after a miss comes with its own picture. */
        adaptText.textContent = q.tier === 0 ? 'Here is an Easy question, with dots to help you count.' : 'Here is an easier question at ' + q.tierName + ' level, with dots to help you count.';
        drawScaffold(EFA.engine.scaffold(q.question));
        adapt.hidden = false;
        scaffoldNext = false;
      } else {
        adapt.hidden = true;
      }
    }

    function check(button, value) {
      var r = engine.answer(value);
      u.$$('button', options).forEach(function (b) {
        b.disabled = true;
        if (Number(b.textContent) === r.correctAnswer) b.classList.add('is-correct');
      });
      State.addPoints(r.points);
      State.streak(r.correct);
      showTier(r.to); /* the stepper moves as soon as the engine adapts */

      if (r.correct) {
        var msg = '🎉 Correct! +' + r.points + ' points.';
        if (r.adapted === 'up') msg += ' AI levels you up to ' + r.toName + '.';
        else msg += ' You are at the top level. Keep it going!';
        if (r.unlocked && award(r.unlocked)) msg += ' You unlocked the Math Champion badge!';
        setFeedback(feedback, msg, 'good');
        adapt.hidden = true;
      } else {
        button.classList.add('is-wrong');
        setFeedback(feedback, 'Not quite: ' + engine.current.text.replace('What is ', '').replace('?', '') + ' = ' + r.correctAnswer + '. +' + r.points + ' points for trying. See the AI adaptation below.', 'warn');
        adaptText.textContent = r.adapted === 'down'
          ? 'I noticed this one was tricky, so I am stepping down from ' + r.fromName + ' to ' + r.toName + ' and adding a picture.'
          : 'I am keeping things at ' + r.toName + ' and adding a picture so the next one feels easier.';
        drawScaffold(r.scaffold);
        adapt.hidden = false;
        scaffoldNext = true;
      }
      nextBtn.hidden = false;
      nextBtn.focus({ preventScroll: true }); /* focus would otherwise be lost on a disabled button */
    }

    nextBtn.addEventListener('click', function () {
      load();
      var first = u.$('button', options);
      if (first) first.focus({ preventScroll: true });
    });
    load();
  })();

  /* =========================================================== Breathing coach
     Inhale 4s, hold 4s, exhale 4s, three rounds. Cues are announced once per phase, not every second. */
  var Breathing = (function () {
    var box = u.$('#breathing');
    var circle = u.$('#breathe-circle');
    var count = u.$('#breathe-count');
    var cue = u.$('#breathe-cue');
    var round = u.$('#breathe-round');
    var startBtn = u.$('#breathe-start');
    var doneBtn = u.$('#breathe-done');
    var skipBtn = u.$('#breathe-skip');
    var PHASES = [{ name: 'Inhale', cls: 'is-in' }, { name: 'Hold', cls: 'is-hold' }, { name: 'Exhale', cls: 'is-out' }];
    var SECONDS = 4, ROUNDS = 3;
    var timer = null;
    var onFinish = function () {};

    function reset() {
      window.clearInterval(timer); timer = null;
      circle.className = 'breathe__circle';
      count.textContent = '';
      cue.textContent = 'Press Start when you are ready.';
      round.textContent = ROUNDS + ' slow breaths, about ' + (ROUNDS * PHASES.length * SECONDS) + ' seconds';
      startBtn.hidden = false; startBtn.textContent = 'Start';
      doneBtn.hidden = true;
    }

    function open(finish) { onFinish = finish || function () {}; reset(); box.hidden = false; }
    function close() { reset(); box.hidden = true; }

    function start() {
      var phase = 0, r = 1, left = SECONDS;
      startBtn.hidden = true;
      doneBtn.hidden = false;
      function enter() {
        var p = PHASES[phase];
        circle.className = 'breathe__circle ' + p.cls;
        cue.textContent = p.name + (p.name === 'Inhale' ? ' slowly through your nose' : p.name === 'Hold' ? ' gently' : ' slowly through your mouth');
        round.textContent = 'Breath ' + r + ' of ' + ROUNDS;
        count.textContent = left;
      }
      enter();
      doneBtn.focus({ preventScroll: true });
      timer = window.setInterval(function () {
        left -= 1;
        if (left > 0) { count.textContent = left; return; }
        left = SECONDS;
        phase += 1;
        if (phase === PHASES.length) { phase = 0; r += 1; }
        if (r > ROUNDS) { finish(true); return; }
        enter();
      }, 1000);
    }

    function finish(completed) {
      window.clearInterval(timer); timer = null;
      circle.className = 'breathe__circle is-done';
      count.textContent = '✓';
      cue.textContent = completed ? 'Nice work. You finished all three breaths.' : 'Well done for taking a moment.';
      doneBtn.hidden = true;
      startBtn.hidden = false; startBtn.textContent = 'Breathe again';
      onFinish(completed);
    }

    startBtn.addEventListener('click', function () { reset(); start(); });
    doneBtn.addEventListener('click', function () { finish(false); });
    skipBtn.addEventListener('click', function () {
      close();
      setFeedback(u.$('#mood-feedback'), 'That is okay. The breathing exercise is here whenever you need it.', 'neutral');
      var picked = u.$('#mood-tracker [aria-pressed="true"]');
      if (picked) picked.focus({ preventScroll: true });
    });

    return { open: open, close: close };
  })();

  /* ============================================================ Mood tracker */
  (function moodTracker() {
    var buttons = u.$$('#mood-tracker .mood');
    var feedback = u.$('#mood-feedback');
    var CALM = { Sad: true, Anxious: true, Angry: true };
    var RESPONSES = {
      Happy: 'Wonderful! AI detects a positive mood and keeps your learning pace. +10 points!',
      Okay: 'AI notes a neutral mood and keeps activities engaging. +10 points!',
      Sad: 'Thank you for sharing. AI suggests a short breathing exercise before continuing. +10 points.',
      Anxious: 'AI senses worry and lowers lesson complexity. Try the calming breath below. +10 points.',
      Angry: 'AI detects frustration and suggests a reset. Let\'s breathe together below. +10 points.'
    };
    var last = null;

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mood = btn.dataset.mood;
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        setFeedback(feedback, RESPONSES[mood], CALM[mood] ? 'info' : 'good');
        if (mood !== last) State.addPoints(10); /* re-pressing the same mood is not farmed for points */
        last = mood;
        if (CALM[mood]) {
          Breathing.open(function () {
            State.addPoints(15);
            if (award('mindful-moment')) setFeedback(feedback, '🌿 You earned the Mindful Moment badge. +15 points.', 'good');
            else setFeedback(feedback, '🌿 Another mindful moment. +15 points.', 'good');
          });
        } else {
          Breathing.close();
        }
      });
    });
  })();

  /* ============================================================ Social skills */
  (function socialSkills() {
    var options = u.$$('.social-option');
    var feedback = u.$('#social-feedback');
    var RESPONSES = {
      A: { text: 'AI offers gentle guidance: "Think about how the new student might feel. Try a friendlier approach!" +5 points', tone: 'warn', points: 5 },
      B: { text: '🌟 Perfect! AI celebrates your empathy and kindness. This builds social confidence! +30 points', tone: 'good', points: 30, badge: 'kind-heart' },
      C: { text: 'Good thinking! AI notes you value advice, and also suggests being brave to help others. +15 points', tone: 'info', points: 15 }
    };
    var timer;
    options.forEach(function (option) {
      option.addEventListener('click', function () {
        var r = RESPONSES[option.textContent.trim().charAt(0)];
        var text = r.text;
        State.addPoints(r.points);
        if (r.badge && award(r.badge)) text += ' You unlocked the Kind Heart badge!';
        setFeedback(feedback, text, r.tone);
        options.forEach(function (b) { b.disabled = true; b.classList.remove('is-picked'); });
        option.classList.add('is-picked');
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          var hadFocus = options.indexOf(document.activeElement) !== -1 || document.activeElement === document.body;
          options.forEach(function (b) { b.disabled = false; b.classList.remove('is-picked'); });
          setFeedback(feedback, '', '');
          if (hadFocus) option.focus({ preventScroll: true });
        }, 5000);
      });
    });
  })();
})(window.EFA);
