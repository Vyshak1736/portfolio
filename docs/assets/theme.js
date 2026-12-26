// Runs in <head> so the saved theme applies before first paint. Dark is the default.
(() => {
  const root = document.documentElement;
  let theme = 'dark';
  try { theme = localStorage.getItem('theme') || theme; } catch {}
  root.dataset.theme = theme;
  addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme');
    if (!button) return;
    const label = () => { button.textContent = root.dataset.theme === 'dark' ? 'Light theme' : 'Dark theme'; };
    label();
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch {}
      label();
    });
  });
})();
