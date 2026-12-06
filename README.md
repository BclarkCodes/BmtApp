# BmtApp
Believe, Motivate, and Thrive (BMT) is a digital learning companion designed to advance the mission of UN Sustainable Development Goal #4: Quality Education. We aim to dismantle the invisible barriers—low self-confidence, lack of motivation, and insufficient personal guidance—that prevent learners from achieving their full potential.

**Live site:** https://bclarkcodes.github.io/BmtApp/

## What the site demonstrates

- **Live hero check-in.** Pick Emma's mood: happy and okay keep her learning; sad, anxious or angry switch to a calm break with a 10-second reset.
- **Adaptive Engine.** A three-tier math bank (Easy, Medium, Challenge). A wrong answer steps down, explains why, and draws the problem as dots. The next question comes with its own picture. A correct answer steps up. A correct Challenge answer unlocks Math Champion.
- **Guided breathing.** Sad, anxious or angry in the mood tracker opens a breathing coach: inhale 4s, hold 4s, exhale 4s, three rounds. Finishing it earns Mindful Moment.
- **Accessibility controls.** Font size, dyslexia-friendly spacing and high contrast change the whole page and are saved in `localStorage`, with a Reset defaults button. Read Page Aloud uses the browser's `speechSynthesis` and highlights each block as it is read.
- **Navigation.** The active nav pill slides with the section in view, cards reveal on scroll, and English, Spanish and French switch live without a reload.
- **Accessibility details.** Polite live regions for quiz, adaptation and breathing feedback. Arrow keys, Home and End move between mood buttons, with one Tab stop per group. Every animation is off under `prefers-reduced-motion`. Text contrast is at least 7:1 (4.5:1 for large text) in normal and high-contrast modes.

## Code layout

No framework, no build step. Classic scripts, so the page also works when opened straight from disk.

| File | Responsibility |
|---|---|
| `js/core.js` | Shared helpers, `localStorage` wrapper, live-region announcer, counter tween, roving tabindex, and the observable demo **State** |
| `js/engine.js` | **Adaptive Engine**: pure logic (question bank, tier changes, scoring, scaffolds). No DOM, so it runs in Node tests |
| `js/i18n.js` | Live language switching with an English fallback notice |
| `js/nav.js` | Mobile menu, self-fitting nav, **Scrollspy** with sliding pill, staggered reveal, timeline |
| `js/hero.js` | Hero check-in card and pointer parallax |
| `js/demo.js` | Stats view, adaptive math UI, breathing coach, mood tracker, social scenario |
| `js/a11y.js` | **Accessibility Controller**: saved preferences, Reset defaults, Read Page Aloud |
| `js/translations.js` | English, Spanish and French strings |

## Run and test

```bash
python3 -m http.server 8000   # open http://localhost:8000
npm test                      # Node 18+, no dependencies: tests the Adaptive Engine
```

This is a conceptual academic demonstration (HON490), not a clinical or educational product.
