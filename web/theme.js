(() => {
  'use strict';
  const key = 'anthesis.theme';
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const normalize = value => value === 'light' || value === 'dark' ? value : 'system';
  let mode = 'system';
  try { mode = normalize(window.localStorage.getItem(key)); } catch { /* Optional preference. */ }
  const effective = () => mode === 'system' ? (media.matches ? 'dark' : 'light') : mode;
  function apply() {
    if (mode === 'system') root.removeAttribute('data-phyllotaxis-scheme');
    else root.dataset.phyllotaxisScheme = mode;
    const toggle = document.getElementById('theme-toggle');
    const state = document.getElementById('theme-state');
    if (toggle) toggle.setAttribute('aria-pressed', String(effective() === 'dark'));
    if (state) state.textContent = (mode === 'system' ? 'System: ' : 'Selected: ') + effective();
  }
  function select(value) {
    mode = normalize(value);
    try {
      if (mode === 'system') window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, mode);
    } catch { /* Preference still works for this document. */ }
    apply();
  }
  apply(); // Set the explicit carrier before styles and the first paint.
  media.addEventListener('change', () => { if (mode === 'system') apply(); });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    try { if (event.storageArea !== window.localStorage) return; } catch { return; }
    mode = normalize(event.newValue);
    apply();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const settings = document.getElementById('theme-settings');
    const toggle = document.getElementById('theme-toggle');
    if (!settings || !toggle) return;
    if (!getComputedStyle(root).getPropertyValue('--phyllotaxis-color-canvas').trim()) return;
    // Commit a long press only on release. Movement or interruption cancels it.
    let press = null;
    let suppressPointerClick = false;
    let resetKey = null;
    function cancelPress() {
      if (press) suppressPointerClick = true;
      press = null;
    }
    function moved(event) {
      return Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10;
    }
    toggle.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) {
        cancelPress();
        return;
      }
      suppressPointerClick = false;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, start: performance.now() };
    });
    toggle.addEventListener('pointermove', event => {
      if (press?.id === event.pointerId && moved(event)) cancelPress();
    });
    for (const type of ['pointerleave', 'pointercancel', 'lostpointercapture']) {
      toggle.addEventListener(type, event => {
        if (press?.id === event.pointerId) cancelPress();
      });
    }
    toggle.addEventListener('pointerup', event => {
      if (press?.id !== event.pointerId) return;
      const bounds = toggle.getBoundingClientRect();
      if (moved(event) || event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) cancelPress();
      else {
        const held = performance.now() - press.start >= 500;
        press = null;
        if (held) {
          suppressPointerClick = true;
          select('system');
        }
      }
    });
    // Prevent the native hold menu only on this control, not on the page.
    toggle.addEventListener('contextmenu', event => {
      if (press && event.pointerType !== 'mouse') event.preventDefault();
    });
    toggle.addEventListener('blur', () => {
      cancelPress();
      resetKey = null;
    });
    window.addEventListener('blur', cancelPress);
    toggle.addEventListener('keydown', event => {
      if (event.shiftKey && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        if (!event.repeat) {
          resetKey = event.key;
          select('system');
        }
      }
    });
    toggle.addEventListener('keyup', event => {
      if (event.key === resetKey) {
        event.preventDefault();
        resetKey = null;
      }
    });
    toggle.addEventListener('click', event => {
      // Keyboard and assistive-technology activation retain ordinary button semantics.
      const suppressed = event.detail > 0 && suppressPointerClick;
      suppressPointerClick = false;
      press = null;
      if (!suppressed) select(effective() === 'dark' ? 'light' : 'dark');
    });
    apply();
    settings.hidden = false;
  });
})();
