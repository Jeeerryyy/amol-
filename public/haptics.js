/*!
 * Amol Veg Resto — Subtle Tactile Haptics & Preloaded Web Audio Helper
 * - Meaningful feedback only (Select, Toggle/Confirm, Star, Success); zero global tap listeners
 * - Android: [8], [10, 30, 12], [12, 40, 12, 40, 24] via navigator.vibrate
 * - iPhone Safari (17.4+): single light <input type="checkbox" switch> click on Select & Success only
 * - Sounds: preloaded MP3s in /public/sounds/ via Web Audio API, Off by default, volume capped at 0.30
 * - Honors prefers-reduced-motion and enforces 60ms cooldown
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'amol_ui_sound';
  var COOLDOWN_MS = 60;
  var VOLUME = 0.30;

  var PATTERNS = {
    select: [8],
    toggle: [10, 30, 12],
    success: [12, 40, 12, 40, 24],
  };

  var SOUND_FILES = {
    select: '/sounds/select.mp3',
    toggle: '/sounds/toggle.mp3',
    star: '/sounds/star.mp3',
    success: '/sounds/success.mp3',
  };

  var STAR_PITCH_RATES = [1.0, 1.12, 1.25, 1.41, 1.59];

  var audioCtx = null;
  var bufferCache = {};
  var inflightLoads = {};
  var lastTriggerAt = 0;
  var switchLabelEl = null;

  function isReducedMotion() {
    try {
      return Boolean(
        global.matchMedia &&
        global.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch {
      return false;
    }
  }

  function isSoundEnabled() {
    try {
      return Boolean(
        global.localStorage &&
        global.localStorage.getItem(STORAGE_KEY) === '1'
      );
    } catch {
      return false;
    }
  }

  function writeSoundEnabled(enabled) {
    try {
      if (!global.localStorage) return;
      global.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }

  function detectCapabilities() {
    try {
      var nav = global.navigator || {};
      var ua = String(nav.userAgent || '');
      var hasVibrateFn = typeof nav.vibrate === 'function';
      var isAndroid = /Android/i.test(ua);
      var isIOS =
        /iPhone|iPad|iPod/i.test(ua) ||
        (nav.platform === 'MacIntel' && Number(nav.maxTouchPoints || 0) > 1);
      var isCoarse = Boolean(
        global.matchMedia && global.matchMedia('(pointer: coarse)').matches
      );
      var canAndroidVibrate = Boolean(hasVibrateFn && (isAndroid || isCoarse));
      var canIOSSwitch = Boolean(
        isIOS && !canAndroidVibrate && typeof global.document !== 'undefined'
      );
      return {
        isAndroid: isAndroid,
        isIOS: isIOS,
        isCoarse: isCoarse,
        canAndroidVibrate: canAndroidVibrate,
        canIOSSwitch: canIOSSwitch,
        isSupported: canAndroidVibrate || canIOSSwitch,
      };
    } catch {
      return {
        isAndroid: false,
        isIOS: false,
        isCoarse: false,
        canAndroidVibrate: false,
        canIOSSwitch: false,
        isSupported: false,
      };
    }
  }

  function ensureIOSSwitchLabel() {
    var doc = global.document;
    if (!doc || !doc.body) return null;
    if (switchLabelEl && doc.body.contains(switchLabelEl)) {
      return switchLabelEl;
    }

    var existing = doc.getElementById('amol-haptic-switch-label');
    if (existing) {
      switchLabelEl = existing;
      return switchLabelEl;
    }

    var wrap = doc.createElement('div');
    wrap.id = 'amol-haptic-switch-wrap';
    wrap.setAttribute('data-haptic-internal', '1');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText =
      'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0.001;pointer-events:none;overflow:hidden;margin:0;padding:0;z-index:-1;';

    var label = doc.createElement('label');
    label.id = 'amol-haptic-switch-label';
    label.setAttribute('for', 'amol-haptic-switch');
    label.setAttribute('data-haptic-internal', '1');

    var input = doc.createElement('input');
    input.id = 'amol-haptic-switch';
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.setAttribute('data-haptic-internal', '1');
    input.setAttribute('aria-hidden', 'true');
    input.tabIndex = -1;

    var stopInternal = function (ev) {
      if (ev && typeof ev.stopPropagation === 'function') {
        ev.stopPropagation();
      }
    };
    wrap.addEventListener('click', stopInternal);
    label.addEventListener('click', stopInternal);
    input.addEventListener('click', stopInternal);

    label.appendChild(input);
    wrap.appendChild(label);
    doc.body.appendChild(wrap);
    switchLabelEl = label;
    return switchLabelEl;
  }

  function fireHaptic(kind) {
    var pattern = PATTERNS[kind];
    if (!pattern) return false;

    var caps = detectCapabilities();
    if (caps.canAndroidVibrate) {
      try {
        global.navigator.vibrate(pattern.slice());
        return true;
      } catch {
        return false;
      }
    }

    // iPhone Safari: single light switch tick on Select & Success moments only (never Toggle or patterns)
    if (caps.canIOSSwitch && (kind === 'select' || kind === 'success')) {
      try {
        var label = ensureIOSSwitchLabel();
        if (!label) return false;
        label.click();
        return true;
      } catch {
        return false;
      }
    }

    return false;
  }

  function ensureAudioContext() {
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (typeof AudioCtx !== 'function') return null;
    try {
      if (!audioCtx || audioCtx.state === 'closed') {
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        var resumePromise = audioCtx.resume();
        if (resumePromise && typeof resumePromise.catch === 'function') {
          resumePromise.catch(function () {});
        }
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function decodeBufferCompat(ctx, arrayBuf) {
    return new Promise(function (resolve, reject) {
      try {
        var maybePromise = ctx.decodeAudioData(
          arrayBuf,
          function (decoded) {
            resolve(decoded);
          },
          function (err) {
            reject(err);
          }
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(resolve, reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  function loadSound(soundKey) {
    var src = SOUND_FILES[soundKey];
    if (!src) return Promise.resolve(null);
    if (bufferCache[soundKey]) {
      return Promise.resolve(bufferCache[soundKey]);
    }
    if (inflightLoads[soundKey]) {
      return inflightLoads[soundKey];
    }

    var ctx = ensureAudioContext();
    if (!ctx || typeof global.fetch !== 'function') {
      return Promise.resolve(null);
    }

    var promise = global
      .fetch(src, { credentials: 'same-origin' })
      .then(function (res) {
        if (!res || !res.ok) return null;
        return res.arrayBuffer();
      })
      .then(function (arr) {
        if (!arr) return null;
        return decodeBufferCompat(ctx, arr);
      })
      .then(function (decoded) {
        if (decoded) {
          bufferCache[soundKey] = decoded;
        }
        delete inflightLoads[soundKey];
        return decoded || null;
      })
      .catch(function () {
        delete inflightLoads[soundKey];
        return null;
      });

    inflightLoads[soundKey] = promise;
    return promise;
  }

  function preloadSounds() {
    if (isReducedMotion() || !isSoundEnabled()) {
      return Promise.resolve([]);
    }
    var keys = Object.keys(SOUND_FILES);
    var tasks = [];
    for (var i = 0; i < keys.length; i++) {
      tasks.push(loadSound(keys[i]));
    }
    return Promise.all(tasks);
  }

  function playDecodedBuffer(ctx, decoded, playbackRate) {
    try {
      var source = ctx.createBufferSource();
      source.buffer = decoded;
      if (source.playbackRate && typeof playbackRate === 'number' && playbackRate > 0) {
        source.playbackRate.value = playbackRate;
      }
      var gainNode = ctx.createGain();
      var clampedVol = Math.min(0.35, Math.max(0.25, VOLUME));
      gainNode.gain.setValueAtTime(clampedVol, ctx.currentTime || 0);
      source.connect(gainNode);
      gainNode.connect(ctx.destination);
      source.start(0);
      return true;
    } catch {
      return false;
    }
  }

  function playSound(soundKey, playbackRate) {
    if (isReducedMotion() || !isSoundEnabled()) return false;
    if (!SOUND_FILES[soundKey]) return false;

    var ctx = ensureAudioContext();
    if (!ctx) return false;

    var cached = bufferCache[soundKey];
    if (cached) {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try {
          var rp = ctx.resume();
          if (rp && typeof rp.then === 'function') {
            rp.then(function () {
              if (!isReducedMotion() && isSoundEnabled()) {
                playDecodedBuffer(ctx, cached, playbackRate);
              }
            }).catch(function () {});
            return true;
          }
        } catch {
          // Fall through cleanly
        }
      }
      return playDecodedBuffer(ctx, cached, playbackRate);
    }

    loadSound(soundKey).then(function (decoded) {
      if (decoded && !isReducedMotion() && isSoundEnabled()) {
        playDecodedBuffer(ctx, decoded, playbackRate);
      }
    });
    return true;
  }

  function runMoment(hapticKind, soundKey, options) {
    var opts = options || {};
    if (isReducedMotion()) {
      return { haptics: false, sound: false, skipped: 'reduced-motion' };
    }

    var now = Date.now();
    if (!opts.ignoreCooldown && now - lastTriggerAt < COOLDOWN_MS) {
      return { haptics: false, sound: false, skipped: 'cooldown' };
    }
    lastTriggerAt = now;

    var didHaptic = opts.haptics === false ? false : fireHaptic(hapticKind);
    var didSound = opts.sound === false ? false : playSound(soundKey, opts.playbackRate);
    return {
      haptics: didHaptic,
      sound: didSound,
      kind: hapticKind,
      soundKey: soundKey,
    };
  }

  function select(options) {
    return runMoment('select', 'select', options);
  }

  function toggle(options) {
    return runMoment('toggle', 'toggle', options);
  }

  function star(rating, options) {
    var num = Number(rating) || 1;
    var idx = Math.max(0, Math.min(STAR_PITCH_RATES.length - 1, Math.round(num) - 1));
    var opts = Object.assign({}, options || {}, {
      playbackRate: STAR_PITCH_RATES[idx],
    });
    return runMoment('success', 'star', opts);
  }

  function success(options) {
    return runMoment('success', 'success', options);
  }

  function syncToggleButtons() {
    var doc = global.document;
    if (!doc || typeof doc.querySelectorAll !== 'function') return;
    var enabled = isSoundEnabled();
    var btns = doc.querySelectorAll('[data-haptic-sound-toggle], #menuSoundToggleBtn');
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      btn.setAttribute(
        'aria-label',
        enabled ? 'Mute interface sounds' : 'Unmute interface sounds'
      );
      btn.setAttribute(
        'title',
        enabled ? 'Sound On (tap to mute)' : 'Sound Off (tap to enable)'
      );
      btn.classList.toggle('is-sound-on', enabled);
      var offIcon = btn.querySelector('.sound-icon-off');
      var onIcon = btn.querySelector('.sound-icon-on');
      if (offIcon) offIcon.style.display = enabled ? 'none' : '';
      if (onIcon) onIcon.style.display = enabled ? '' : 'none';
    }
  }

  function setSoundEnabled(enabled) {
    var next = Boolean(enabled);
    writeSoundEnabled(next);
    if (next && !isReducedMotion()) {
      ensureAudioContext();
      preloadSounds();
    }
    syncToggleButtons();
    try {
      global.dispatchEvent(
        new CustomEvent('amol:soundchange', { detail: { enabled: next } })
      );
    } catch {
      // Ignore environments without CustomEvent
    }
    return next;
  }

  function toggleSound() {
    var next = !isSoundEnabled();
    setSoundEnabled(next);
    if (next && !isReducedMotion()) {
      playSound('select');
    }
    return next;
  }

  function setupFirstTapUnlock() {
    var doc = global.document;
    if (!doc || typeof doc.addEventListener !== 'function') return;
    if (doc.__amolAudioInitDone) return;
    doc.__amolAudioInitDone = true;

    var syncNow = function () {
      syncToggleButtons();
      if (isSoundEnabled() && !isReducedMotion()) {
        var unlockOnce = function () {
          ensureAudioContext();
          preloadSounds();
        };
        doc.addEventListener('pointerdown', unlockOnce, { once: true, capture: true, passive: true });
        doc.addEventListener('click', unlockOnce, { once: true, capture: true, passive: true });
      }
    };

    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', syncNow, { once: true });
    } else {
      syncNow();
    }

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('storage', function (ev) {
        if (!ev || ev.key === STORAGE_KEY) {
          syncToggleButtons();
          if (isSoundEnabled() && !isReducedMotion()) {
            preloadSounds();
          }
        }
      });
    }
  }

  var api = {
    select: select,
    toggle: toggle,
    star: star,
    success: success,
    isSoundEnabled: isSoundEnabled,
    setSoundEnabled: setSoundEnabled,
    toggleSound: toggleSound,
    syncToggleButtons: syncToggleButtons,
    preloadSounds: preloadSounds,
    isReducedMotion: isReducedMotion,
    detectCapabilities: detectCapabilities,
    isHapticsSupported: function () {
      return detectCapabilities().isSupported;
    },
    PATTERNS: PATTERNS,
    SOUND_FILES: SOUND_FILES,
    STAR_PITCH_RATES: STAR_PITCH_RATES,
    COOLDOWN_MS: COOLDOWN_MS,
    VOLUME: VOLUME,
    STORAGE_KEY: STORAGE_KEY,
  };

  global.AmolHaptics = api;
  setupFirstTapUnlock();
})(typeof window !== 'undefined' ? window : globalThis);
