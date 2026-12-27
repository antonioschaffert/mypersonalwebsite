// Runs before first paint: which ideas are on, and page-to-page transitions for idea 1.
(() => {
  const root = document.documentElement;
  const read = () => { try { return JSON.parse(localStorage.getItem('motion-sample')) || {}; } catch { return {}; } };
  const state = Object.assign({ screens: true, wind: true, blue: true }, read());
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pageStyle = document.createElement('style');
  pageStyle.textContent = '@view-transition{navigation:auto}';
  const apply = () => {
    for (const key of Object.keys(state)) root.classList.toggle('m-' + key, state[key] && !reduced.matches);
    if (state.screens && !reduced.matches) document.head.append(pageStyle); else pageStyle.remove();
  };
  apply();
  window.motionSample = {
    state, reduced,
    set(key, on) { state[key] = on; try { localStorage.setItem('motion-sample', JSON.stringify(state)); } catch {} apply(); }
  };
})();
