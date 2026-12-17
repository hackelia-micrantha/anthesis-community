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
    const reset = document.getElementById('theme-system');
    const state = document.getElementById('theme-state');
    if (toggle) toggle.setAttribute('aria-pressed', String(effective() === 'dark'));
    if (reset) reset.setAttribute('aria-pressed', String(mode === 'system'));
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
    const reset = document.getElementById('theme-system');
    if (!settings || !toggle || !reset) return;
    if (!getComputedStyle(root).getPropertyValue('--phyllotaxis-color-canvas').trim()) return;
    toggle.addEventListener('click', () => select(effective() === 'dark' ? 'light' : 'dark'));
    reset.addEventListener('click', () => select('system'));
    apply();
    settings.hidden = false;
  });
})();
