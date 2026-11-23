/**
 * JavaScript injected into the website once each page has loaded. It makes the website behave
 * like an app and reports back to React Native through `window.ReactNativeWebView.postMessage`:
 *
 * - `PAGE_READY`   the page has painted and stopped changing, so the launch screen can fade out
 * - `THEME_CHANGE` the website's theme, used to colour the status bar area
 *
 * Android's WebView has no pull-to-refresh, so it is implemented here, inside the page, where it
 * can tell a pull at the top of the page apart from scrolling a drawer list or dragging a slider.
 */
export const WEB_SHELL_SCRIPT = `
(function () {
  if (window.PeacefulQuranApp) return; // Already set up for this page.
  // Lets the website know it runs inside this app build (it then uses history entries for
  // drawers, so the Android back button closes them).
  window.PeacefulQuranApp = { version: 2 };

  function post(message) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(message));
    }
  }

  // ── App-like behaviour ───────────────────────────────────────────────────
  // No long-press menu, text selection, scrollbars or overscroll glow, and no pinch zoom.
  document.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });

  var style = document.createElement('style');
  style.textContent = [
    '* { -webkit-user-select: none !important; user-select: none !important; -webkit-touch-callout: none !important; }',
    'input, textarea { -webkit-user-select: text !important; user-select: text !important; }',
    '::-webkit-scrollbar { display: none !important; }',
    'html, body { overscroll-behavior: none !important; }',
    '.pq-ptr { position: fixed; top: 0; left: 50%; z-index: 2147483647; width: 40px; height: 40px;',
    '  display: flex; align-items: center; justify-content: center; border-radius: 50%;',
    '  background: #ffffff; box-shadow: 0 2px 10px rgba(15, 23, 42, 0.18); pointer-events: none;',
    '  opacity: 0; transform: translate3d(-50%, -44px, 0); will-change: transform, opacity; }',
    '.pq-ptr svg { width: 24px; height: 24px; fill: var(--primary-start, #0d9488); opacity: 0.45; transition: opacity 150ms; }',
    '.pq-ptr.is-armed svg, .pq-ptr.is-refreshing svg { opacity: 1; }',
    '.pq-ptr.is-refreshing svg { animation: pq-ptr-spin 0.8s linear infinite; }',
    '@keyframes pq-ptr-spin { to { transform: rotate(360deg); } }'
  ].join('\\n');
  (document.head || document.documentElement).appendChild(style);

  var viewport = document.querySelector('meta[name="viewport"]');
  if (viewport) {
    viewport.setAttribute(
      'content',
      'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'
    );
  }

  // ── Theme ────────────────────────────────────────────────────────────────
  function sendThemeUpdate() {
    var themeKey = document.body.getAttribute('data-theme') || 'mint';
    post({
      type: 'THEME_CHANGE',
      theme: themeKey,
      isDark: document.body.classList.contains('dark') || themeKey === 'dark'
    });
  }
  sendThemeUpdate();
  new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      if (mutation.attributeName === 'data-theme' || mutation.attributeName === 'class') {
        sendThemeUpdate();
      }
    });
  }).observe(document.body, { attributes: true });

  // ── Launch readiness ─────────────────────────────────────────────────────
  // Waits until the page has stopped changing (hydration, restored settings) and a frame has
  // been painted, so the launch screen fades into finished content rather than a blank page.
  var QUIET_MS = 150;
  var MAX_SETTLE_MS = 1500;
  function reportReadyWhenSettled() {
    var done = false;
    var quietTimer = 0;
    var observer = new MutationObserver(function () {
      clearTimeout(quietTimer);
      quietTimer = setTimeout(fire, QUIET_MS);
    });
    var maxTimer = setTimeout(fire, MAX_SETTLE_MS);
    function fire() {
      if (done) return;
      done = true;
      clearTimeout(quietTimer);
      clearTimeout(maxTimer);
      observer.disconnect();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          post({ type: 'PAGE_READY' });
        });
      });
      setTimeout(function () {
        post({ type: 'PAGE_READY' }); // In case frames are not being produced.
      }, 600);
    }
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true
    });
    quietTimer = setTimeout(fire, QUIET_MS);
  }
  if (document.readyState === 'complete') {
    reportReadyWhenSettled();
  } else {
    window.addEventListener('load', reportReadyWhenSettled);
  }

  // ── Pull to refresh ──────────────────────────────────────────────────────
  var SLOP = 8; // px of finger travel before a pull starts
  var RESISTANCE = 0.5; // indicator travel per px of finger travel
  var THRESHOLD = 64; // indicator travel that triggers a refresh on release
  var MAX_PULL = 100;
  var REFRESHING_PULL = 68;

  var indicator = document.createElement('div');
  indicator.className = 'pq-ptr';
  indicator.setAttribute('aria-hidden', 'true');
  indicator.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>';
  document.body.appendChild(indicator);

  var tracking = false;
  var pulling = false;
  var refreshing = false;
  var startX = 0;
  var startY = 0;
  var pull = 0;
  var frame = 0;

  function atTop() {
    return (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
  }

  // A reload would cut off the recitation, so refreshing waits until playback is paused.
  function isPlayingAudio() {
    return !!(navigator.mediaSession && navigator.mediaSession.playbackState === 'playing');
  }

  function canPullFrom(target) {
    if (refreshing || !atTop() || isPlayingAudio()) return false;
    if (document.querySelector('[aria-modal="true"]:not([inert])')) return false; // A drawer is open.
    for (var el = target; el && el.nodeType === 1 && el !== document.body; el = el.parentElement) {
      if (el.matches('input, textarea, select, [contenteditable="true"], [role="slider"], [data-orientation]')) {
        return false;
      }
      var overflowY = getComputedStyle(el).overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight) {
        return false; // Inside a list that scrolls on its own.
      }
    }
    return true;
  }

  function render() {
    frame = 0;
    indicator.style.transform =
      'translate3d(-50%, ' + (pull - 44) + 'px, 0) rotate(' + pull * 3.6 + 'deg)';
    indicator.style.opacity = String(Math.min(1, pull / 32));
    indicator.classList.toggle('is-armed', pull >= THRESHOLD);
  }

  function update() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function settle(target) {
    indicator.style.transition = 'transform 220ms ease-out, opacity 220ms ease-out';
    pull = target;
    update();
  }

  document.addEventListener(
    'touchstart',
    function (e) {
      pulling = false;
      tracking = e.touches.length === 1 && canPullFrom(e.target);
      if (!tracking) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    },
    { passive: true }
  );

  document.addEventListener(
    'touchmove',
    function (e) {
      if (!tracking) return;
      var dx = e.touches[0].clientX - startX;
      var dy = e.touches[0].clientY - startY;
      if (!pulling) {
        if (Math.abs(dx) > Math.abs(dy) || dy < 0) {
          // A sideways swipe or an upward scroll is not a pull.
          if (Math.abs(dx) > SLOP || dy < -SLOP) tracking = false;
          return;
        }
        if (dy < SLOP) return;
        pulling = true;
        indicator.style.transition = 'none';
      }
      if (!atTop()) {
        tracking = false;
        pulling = false;
        settle(0);
        return;
      }
      pull = Math.max(0, Math.min(MAX_PULL, (dy - SLOP) * RESISTANCE));
      update();
    },
    { passive: true }
  );

  function endPull(allowRefresh) {
    var wasPulling = tracking && pulling;
    tracking = false;
    pulling = false;
    if (!wasPulling) return;
    if (allowRefresh && pull >= THRESHOLD) {
      refreshing = true;
      indicator.classList.add('is-refreshing');
      settle(REFRESHING_PULL);
      setTimeout(function () {
        location.reload();
      }, 400);
    } else {
      settle(0);
    }
  }

  document.addEventListener('touchend', function () { endPull(true); }, { passive: true });
  document.addEventListener('touchcancel', function () { endPull(false); }, { passive: true });

  true;
})();
`;
