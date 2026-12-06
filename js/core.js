/* Core: shared helpers and the single demo State store.
   Every module is a classic script that hangs off window.EFA, so the site works from file:// with no build step. */
(function (global) {
  'use strict';

  var EFA = global.EFA = global.EFA || {};
  var doc = document;
  var root = doc.documentElement;
  var motionQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener: function () {} };

  /* ------------------------------------------------------------- DOM utils */
  var $ = function (sel, scope) { return (scope || doc).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(sel)); };
  var clamp = function (n, lo, hi) { return Math.min(hi, Math.max(lo, n)); };
  var reducedMotion = function () { return motionQuery.matches; };

  /* localStorage can throw (private mode, blocked storage): never let that break the page. */
  var storage = {
    get: function (k) { try { return global.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { global.localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    remove: function (k) { try { global.localStorage.removeItem(k); } catch (e) { /* ignore */ } },
    getJSON: function (k, fallback) { try { var v = JSON.parse(storage.get(k)); return v == null ? fallback : v; } catch (e) { return fallback; } }
  };

  /* ---------------------------------------------- screen reader + toast */
  function announce(message) {
    var live = $('#sr-live');
    if (!live) return;
    live.textContent = '';
    global.setTimeout(function () { live.textContent = message; }, 40); // re-set so repeats are read
  }

  var toastTimer;
  function toast(message, ms) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    global.clearTimeout(toastTimer);
    toastTimer = global.setTimeout(function () { el.hidden = true; }, ms || 5000);
  }
  function hideToast() { var el = $('#toast'); if (el) el.hidden = true; }

  /* ------------------------------------------------------ counter tween */
  function animateNumber(el, to, opts) {
    if (!el) return;
    opts = opts || {};
    var suffix = opts.suffix || '';
    var from = Number(el.dataset.value || 0);
    el.dataset.value = String(to);
    if (reducedMotion() || from === to) { el.textContent = Math.round(to) + suffix; return; }
    var start = null;
    var dur = opts.duration || 650;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    function frame(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (to - from) * eased) + suffix;
      if (p < 1 && el.dataset.value === String(to)) global.requestAnimationFrame(frame);
    }
    global.requestAnimationFrame(frame);
  }

  /* --------------------------------------- roving tabindex for toolbars
     One Tab stop per group; Arrow keys, Home and End move between buttons. */
  function roving(group) {
    var items = function () { return $$('button:not([disabled])', group); };
    group.addEventListener('keydown', function (e) {
      var list = items();
      var i = list.indexOf(doc.activeElement);
      if (i === -1) return;
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % list.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + list.length) % list.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = list.length - 1;
      if (next === null) return;
      e.preventDefault();
      focusItem(list, next);
    });
    group.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b && group.contains(b)) focusItem(items(), items().indexOf(b), true);
    });
  }
  function focusItem(list, index, noFocus) {
    list.forEach(function (b, j) { b.tabIndex = j === index ? 0 : -1; });
    if (!noFocus && list[index]) list[index].focus();
  }

  /* ------------------------------------------------------------- State
     A tiny observable store for the demo: modules dispatch changes, views subscribe. */
  var State = (function () {
    var state = { points: 0, progress: 0, streak: 0, badges: {} };
    var listeners = [];
    function get() { return { points: state.points, progress: state.progress, streak: state.streak, badges: Object.assign({}, state.badges) }; }
    function emit(change) { var snap = get(); listeners.forEach(function (fn) { fn(snap, change); }); }
    return {
      get: get,
      subscribe: function (fn) { listeners.push(fn); fn(get(), {}); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
      addPoints: function (n) {
        state.points += n;
        state.progress = clamp(state.progress + n, 0, 100);
        emit({ points: n });
      },
      streak: function (correct) { state.streak = correct ? state.streak + 1 : 0; emit({ streak: state.streak }); },
      /* Returns true only the first time a badge is earned. */
      unlock: function (id) {
        if (state.badges[id]) return false;
        state.badges[id] = true;
        emit({ badge: id });
        return true;
      }
    };
  })();

  EFA.util = { $: $, $$: $$, clamp: clamp, reducedMotion: reducedMotion, motionQuery: motionQuery, storage: storage, announce: announce, toast: toast, hideToast: hideToast, animateNumber: animateNumber, roving: roving, root: root };
  EFA.State = State;

  /* Wire every [data-roving] toolbar on the page. */
  $$('[data-roving]').forEach(roving);
})(window);
