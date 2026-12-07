/*!
 * Amol Veg Resto — Lightweight Haptics & Web Audio Feedback Helper
 * - Android: navigator.vibrate (25ms / 50ms / 90ms) on touch devices
 * - iOS Safari 17.4+: synchronous <input type="checkbox" switch> label click inside tap event
 * - Optional Web Audio soft tick/pop (<100ms), On by default (mutable & remembered in localStorage)
 * - Honors prefers-reduced-motion, 50ms tap cooldown, passive capture listener (preserves Safari redirects/popups)
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'amol_sound_enabled';
  var COOLDOWN_MS = 50;
  var LEVELS = {
    light: 25,
    medium: 50,
    strong: 90,
  };

  var audioCtx = null;
  var lastTriggerAt = 0;
  var internalDispatch = false;
  var handledEvents = typeof WeakSet === 'function' ? new WeakSet() : null;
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

  function readSoundSetting() {
    try {
      if (!global.localStorage) return true;
      return global.localStorage.getItem(STORAGE_KEY) !== '0';
    } catch {
      return true;
    }
  }

  function writeSoundSetting(enabled) {
    try {
      if (!global.localStorage) return;
      global.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore private browsing / storage quota errors cleanly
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

  function fireHapticHardware(level) {
    var ms = LEVELS[level] || LEVELS.light;
    var caps = detectCapabilities();

    if (caps.canAndroidVibrate) {
      try {
        global.navigator.vibrate(ms);
        return true;
      } catch {
        return false;
      }
    }

    if (caps.canIOSSwitch) {
      try {
        var label = ensureIOSSwitchLabel();
        if (!label) return false;
        internalDispatch = true;
        label.click();
        return true;
      } catch {
        return false;
      } finally {
        internalDispatch = false;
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
        var p = audioCtx.resume();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {});
        }
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function scheduleTone(ctx, level) {
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var dur = 0.036;

      if (level === 'strong') {
        dur = 0.072;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + dur);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.085, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      } else if (level === 'medium') {
        dur = 0.058;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.022);
        osc.frequency.exponentialRampToValueAtTime(300, now + dur);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.007);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      } else {
        dur = 0.036;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(860, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + dur);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.005);
      return true;
    } catch {
      return false;
    }
  }

  function playTone(level) {
    if (isReducedMotion() || !readSoundSetting()) return false;
    var ctx = ensureAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      try {
        var p = ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(function () {
            if (!isReducedMotion() && readSoundSetting()) {
              scheduleTone(ctx, level);
            }
          }).catch(function () {});
          return true;
        }
      } catch {
        // Fall through cleanly
      }
    }
    return scheduleTone(ctx, level);
  }

  function trigger(level, options) {
    var lvl = LEVELS[level] ? level : 'light';
    var opts = options || {};

    if (isReducedMotion()) {
      return { haptics: false, sound: false, skipped: 'reduced-motion' };
    }

    var now = Date.now();
    if (!opts.ignoreCooldown && now - lastTriggerAt < COOLDOWN_MS) {
      return { haptics: false, sound: false, skipped: 'cooldown' };
    }
    lastTriggerAt = now;

    var didHaptic = opts.haptics === false ? false : fireHapticHardware(lvl);
    var didSound = opts.sound === false ? false : playTone(lvl);
    return { haptics: didHaptic, sound: didSound, level: lvl };
  }

  function isAdminRoute() {
    try {
      var loc = global.location || {};
      var p = String(loc.pathname || '/');
      var h = String(loc.hash || '');
      return (
        p === '/admin' ||
        p.indexOf('/admin/') === 0 ||
        h === '#/admin' ||
        h.indexOf('#/admin/') === 0
      );
    } catch {
      return false;
    }
  }

  function isInteractiveAdminTick(target) {
    if (!target || typeof target.closest !== 'function') return false;
    var input = target.closest('input[type="checkbox"]');
    if (input && !input.disabled) return true;
    var roleBox = target.closest('[role="checkbox"], [role="switch"]');
    if (roleBox && roleBox.getAttribute('aria-disabled') !== 'true') return true;
    var label = target.closest('label');
    if (label) {
      var ctrl = label.control || label.querySelector('input[type="checkbox"]');
      if (ctrl && ctrl.type === 'checkbox' && !ctrl.disabled) return true;
    }
    return false;
  }

  function resolveElementText(el) {
    var aria = el.getAttribute ? el.getAttribute('aria-label') || '' : '';
    var txt = el.textContent || '';
    return (aria + ' ' + txt).replace(/\s+/g, ' ').trim();
  }

  function classifyTapTarget(target) {
    if (!target || typeof target.closest !== 'function') return null;
    if (target.closest('[data-haptic-internal]')) return null;

    if (isAdminRoute()) {
      return isInteractiveAdminTick(target)
        ? { level: 'medium', sound: false }
        : null;
    }

    var textInput = target.closest(
      'input:not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]), textarea, select'
    );
    if (textInput && !target.closest('button')) return null;

    var el = target.closest(
      'button, a, [role="button"], [role="tab"], input[type="checkbox"], input[type="radio"], [role="checkbox"], [role="switch"], label, summary, [data-haptic], .menu-category-card, .menu-dish-card, .dish-text-card'
    );
    if (!el) return null;

    // If a label does not actually wrap or point to a checkbox/radio control, only react if it contains an interactive control
    if (el.tagName === 'LABEL') {
      var ctrl = el.control || el.querySelector('input[type="checkbox"], input[type="radio"]');
      if (!ctrl) return null;
      el = ctrl;
    }

    if (
      el.disabled ||
      (el.getAttribute && el.getAttribute('aria-disabled') === 'true')
    ) {
      return null;
    }

    var explicit = el.getAttribute && el.getAttribute('data-haptic');
    if (explicit === 'none') return null;
    if (explicit === 'light' || explicit === 'medium' || explicit === 'strong') {
      return { level: explicit, sound: true };
    }

    var cls = typeof el.className === 'string' ? el.className : '';
    var id = el.id || '';
    var href = (el.getAttribute && el.getAttribute('href')) || '';
    var lowerHref = href.toLowerCase();
    var combinedText = resolveElementText(el).toLowerCase();

    // Strong: Review Us, Reserve, Call, WhatsApp (keep Explore drawer nav list items light unless tel:)
    var isDrawerNavLink = Boolean(
      el.closest('[role="dialog"][aria-label="Site navigation"] nav')
    );

    if (
      lowerHref.indexOf('tel:') === 0 ||
      lowerHref.indexOf('wa.me/') !== -1 ||
      lowerHref.indexOf('whatsapp.com') !== -1 ||
      id === 'modalWhatsAppBtn' ||
      cls.indexOf('btn-review-us') !== -1
    ) {
      return { level: 'strong', sound: true };
    }

    if (
      !isDrawerNavLink &&
      /\b(review\s*us|submit to google review|open google again|open google\s*(&|and)?\s*post|reserve(\s*a?\s*table)?|book\s*a?\s*table|whatsapp|call\s*(waiter|us|now|\+?\d))\b/i.test(
        combinedText
      )
    ) {
      return { level: 'strong', sound: true };
    }

    if (
      (el.tagName === 'BUTTON' && el.type === 'submit') ||
      (el.closest && el.closest('#review-page') && /\b(post|submit)\b/i.test(combinedText))
    ) {
      return { level: 'strong', sound: true };
    }

    // Medium: Filter apply/clear, sound toggle, checkboxes/radios, ingredient/tag/vibe/star toggles
    if (
      el.type === 'checkbox' ||
      el.type === 'radio' ||
      (el.getAttribute &&
        (el.getAttribute('role') === 'checkbox' ||
          el.getAttribute('role') === 'switch' ||
          el.getAttribute('role') === 'radio')) ||
      cls.indexOf('menu-filter-apply-btn') !== -1 ||
      cls.indexOf('filter-clear-link') !== -1 ||
      cls.indexOf('option-chip') !== -1 ||
      cls.indexOf('star-btn') !== -1 ||
      id === 'menuSoundToggleBtn' ||
      (el.closest && el.closest('#menuEmptyState'))
    ) {
      return { level: 'medium', sound: true };
    }

    // Light: Category cards, tabs, filter chips, hamburger open/close, dish open, modal controls, normal public links/buttons
    return { level: 'light', sound: true };
  }

  function handleGlobalTap(ev) {
    if (!ev || internalDispatch) return;
    if (handledEvents && handledEvents.has(ev)) return;
    if (handledEvents) handledEvents.add(ev);

    var target = ev.target;
    if (!target) return;

    // Let dedicated sound toggle handle its own click without colliding with cooldown
    if (
      target.closest &&
      target.closest('[data-haptic-sound-toggle], #menuSoundToggleBtn')
    ) {
      return;
    }

    var match = classifyTapTarget(target);
    if (!match) return;

    trigger(match.level, {
      haptics: true,
      sound: match.sound !== false,
    });
  }

  function syncToggleButtons() {
    var doc = global.document;
    if (!doc || typeof doc.querySelectorAll !== 'function') return;
    var enabled = readSoundSetting();
    var btns = doc.querySelectorAll('[data-haptic-sound-toggle], #menuSoundToggleBtn');
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      btn.setAttribute(
        'aria-label',
        enabled ? 'Mute interface tap sounds' : 'Unmute interface tap sounds'
      );
      btn.setAttribute(
        'title',
        enabled ? 'UI Sound On (tap to mute)' : 'UI Sound Off (tap to enable)'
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
    writeSoundSetting(next);
    if (next) {
      ensureAudioContext();
    }
    syncToggleButtons();
    try {
      global.dispatchEvent(
        new CustomEvent('amol:soundchange', { detail: { enabled: next } })
      );
    } catch {
      // Ignore CustomEvent issues in constrained environments
    }
    return next;
  }

  function toggleSound() {
    var next = !readSoundSetting();
    setSoundEnabled(next);
    trigger('medium', {
      haptics: true,
      sound: next,
      ignoreCooldown: true,
    });
    return next;
  }

  function attachGlobalListeners() {
    var doc = global.document;
    if (!doc || typeof doc.addEventListener !== 'function') return;
    if (doc.__amolHapticsAttached) return;
    doc.__amolHapticsAttached = true;

    // Capture phase ensures interactive controls inside stopPropagation() modals/lightboxes still trigger haptics cleanly,
    // while passive + non-canceling execution never blocks Safari redirects, tel:/wa.me links, or window.open popups.
    doc.addEventListener('click', handleGlobalTap, { capture: true, passive: true });

    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', syncToggleButtons, { once: true });
    } else {
      syncToggleButtons();
    }

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('storage', function (ev) {
        if (!ev || ev.key === STORAGE_KEY) {
          syncToggleButtons();
        }
      });
    }
  }

  var api = {
    trigger: trigger,
    light: function (opts) {
      return trigger('light', opts);
    },
    medium: function (opts) {
      return trigger('medium', opts);
    },
    strong: function (opts) {
      return trigger('strong', opts);
    },
    isSoundEnabled: readSoundSetting,
    setSoundEnabled: setSoundEnabled,
    toggleSound: toggleSound,
    syncToggleButtons: syncToggleButtons,
    isHapticsSupported: function () {
      return detectCapabilities().isSupported;
    },
    isReducedMotion: isReducedMotion,
    detectCapabilities: detectCapabilities,
    classifyTapTarget: classifyTapTarget,
    LEVELS: LEVELS,
    COOLDOWN_MS: COOLDOWN_MS,
    STORAGE_KEY: STORAGE_KEY,
  };

  global.AmolHaptics = api;
  attachGlobalListeners();
})(typeof window !== 'undefined' ? window : globalThis);
