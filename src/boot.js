(function () {
  try {
    var root = document.documentElement;
    var theme = localStorage.getItem('lunara-theme');
    if (theme !== 'sage' && theme !== 'night' && theme !== 'blush') theme = 'blush';
    root.dataset.theme = theme;

    var lang = localStorage.getItem('lunara-language') === 'id' ? 'id' : 'en';
    root.lang = lang;

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.content = theme === 'night' ? '#1b161a' : theme === 'sage' ? '#f5f9f6' : '#fcf9f6';
    }
  } catch {}
})();
