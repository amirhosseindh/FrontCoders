/**
 * Inline script injected before paint to avoid FOUC for dark mode.
 * Keep in sync with the theme logic in NavBar.
 */
export const themeInitScript = `
(function() {
  try {
    var saved = window.localStorage.getItem('theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;
