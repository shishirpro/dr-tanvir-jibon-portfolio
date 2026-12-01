(() => {
  const root = document.documentElement;
  const storageKey = 'doctor-portfolio-theme';
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeColor.content = theme === 'light' ? '#f8fbff' : '#070b16';
  }

  let savedTheme;
  try {
    savedTheme = localStorage.getItem(storageKey);
  } catch {
    // The switch still works when storage is unavailable.
  }
  applyTheme(savedTheme === 'light' ? 'light' : 'dark');

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('.theme-toggle');
    const updateSwitch = () => toggle.setAttribute('aria-checked', String(root.dataset.theme === 'dark'));
    updateSwitch();
    toggle.hidden = false;

    toggle.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(theme);
      updateSwitch();
      try {
        localStorage.setItem(storageKey, theme);
      } catch {
        // Keep the selected theme for this page.
      }
    });
  });
})();
